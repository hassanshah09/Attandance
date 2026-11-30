package com.markit.campus.viewmodel

import android.app.Application
import android.content.Context
import android.content.Intent
import androidx.core.content.FileProvider
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.google.firebase.firestore.ListenerRegistration
import com.markit.campus.BuildConfig
import com.markit.campus.data.FirebaseRepository
import com.markit.campus.data.MarkItApiClient
import com.markit.campus.data.WsEvent
import com.markit.campus.fcm.MarkItNotificationHelper
import com.markit.campus.model.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.io.File

data class MarkItUiState(
    val isLoading: Boolean = true,
    val isAuthenticated: Boolean = false,
    val adminSetupRequired: Boolean = false,
    val darkTheme: Boolean = false,
    val wsConnected: Boolean = false,
    val serverUrl: String = BuildConfig.MARKIT_BASE_URL,
    val selectedDate: String = todayDateKey(),
    val availableDates: List<String> = listOf(todayDateKey()),
    val dailyTrend: List<DailyTrendPoint> = emptyList(),
    val currentUser: UserProfile = UserProfile(),
    val classes: List<ClassSection> = emptyList(),
    val leaveRequests: List<StudentLeaveRequest> = emptyList(),
    val teacherAllocations: List<TeacherAllocation> = emptyList(),
    val auditEvents: List<AuditLogEvent> = emptyList(),
    val watchlist: List<WatchlistStudent> = emptyList(),
    val directory: List<ProvisionedUser> = emptyList(),
    val notifications: List<UserNotification> = emptyList(),
    val studentRecentDays: List<StudentRecentDay> = emptyList(),
    val studentSubjects: List<StudentSubjectStat> = emptyList(),
    val activeTeacherClassId: String? = null,
    val teacherReviewStage: Boolean = false,
    val latestIssuedCredential: IssuedCredential? = null,
    val toastMessage: String? = null,
    val errorMessage: String? = null
)

class MarkItViewModel(app: Application) : AndroidViewModel(app) {
    private val prefs = app.getSharedPreferences("markit_prefs", Context.MODE_PRIVATE)
    private var apiClient = MarkItApiClient(
        prefs.getString("server_url", BuildConfig.MARKIT_BASE_URL) ?: BuildConfig.MARKIT_BASE_URL
    )
    private val firestoreRepo = FirebaseRepository(app)
    private var firestoreListener: ListenerRegistration? = null

    private val _ui = MutableStateFlow(
        MarkItUiState(
            darkTheme = prefs.getBoolean("dark_theme", false),
            serverUrl = prefs.getString("server_url", BuildConfig.MARKIT_BASE_URL)
                ?: BuildConfig.MARKIT_BASE_URL
        )
    )
    val ui: StateFlow<MarkItUiState> = _ui.asStateFlow()

    init {
        bootstrap()
    }

    private fun bootstrap() {
        viewModelScope.launch {
            val savedToken = prefs.getString("auth_token", null)
            val needsSetup = runCatching { apiClient.checkAuthStatus() }.getOrDefault(false)
            _ui.update { it.copy(adminSetupRequired = needsSetup) }

            if (!savedToken.isNullOrBlank()) {
                apiClient.authToken = savedToken
                val res = apiClient.fetchWorkspace(_ui.value.selectedDate)
                if (res.isSuccess) {
                    val payload = res.getOrThrow()
                    applyWorkspace(payload)
                    startLiveSync(savedToken, payload.selectedDate)
                } else {
                    prefs.edit().remove("auth_token").apply()
                    apiClient.authToken = null
                }
            }
            _ui.update { it.copy(isLoading = false) }
        }
    }

    fun updateServerUrl(newUrl: String) {
        val clean = newUrl.trim().trimEnd('/')
        if (clean.isBlank()) return
        prefs.edit().putString("server_url", clean).apply()
        apiClient = MarkItApiClient(clean)
        _ui.update { it.copy(serverUrl = clean, toastMessage = "Server URL updated") }
        bootstrap()
    }

    fun toggleTheme() {
        val next = !_ui.value.darkTheme
        prefs.edit().putBoolean("dark_theme", next).apply()
        _ui.update { it.copy(darkTheme = next) }
    }

    fun clearToast() {
        _ui.update { it.copy(toastMessage = null, errorMessage = null) }
    }

    fun login(userId: String, password: String) {
        viewModelScope.launch {
            _ui.update { it.copy(isLoading = true, errorMessage = null) }
            val result = apiClient.login(userId, password)
            if (result.isSuccess) {
                val (token, _) = result.getOrThrow()
                prefs.edit().putString("auth_token", token).apply()
                val ws = apiClient.fetchWorkspace(_ui.value.selectedDate)
                if (ws.isSuccess) {
                    val payload = ws.getOrThrow()
                    applyWorkspace(payload)
                    startLiveSync(token, payload.selectedDate)
                }
                _ui.update { it.copy(isLoading = false) }
            } else {
                _ui.update {
                    it.copy(
                        isLoading = false,
                        errorMessage = result.exceptionOrNull()?.message ?: "Sign in failed"
                    )
                }
            }
        }
    }

    fun setupAdmin(adminId: String, name: String, password: String) {
        viewModelScope.launch {
            _ui.update { it.copy(isLoading = true, errorMessage = null) }
            val result = apiClient.setupAdmin(adminId, name, password)
            if (result.isSuccess) {
                val (token, _) = result.getOrThrow()
                prefs.edit().putString("auth_token", token).apply()
                val ws = apiClient.fetchWorkspace(_ui.value.selectedDate)
                if (ws.isSuccess) {
                    val payload = ws.getOrThrow()
                    applyWorkspace(payload)
                    startLiveSync(token, payload.selectedDate)
                }
                _ui.update { it.copy(isLoading = false, adminSetupRequired = false) }
            } else {
                _ui.update {
                    it.copy(
                        isLoading = false,
                        errorMessage = result.exceptionOrNull()?.message ?: "Setup failed"
                    )
                }
            }
        }
    }

    fun logout() {
        apiClient.disconnectWebSocket()
        firestoreListener?.remove()
        firestoreListener = null
        apiClient.authToken = null
        prefs.edit().remove("auth_token").apply()
        _ui.update {
            MarkItUiState(
                isLoading = false,
                darkTheme = it.darkTheme,
                serverUrl = it.serverUrl,
                adminSetupRequired = it.adminSetupRequired
            )
        }
    }

    fun selectDate(dateKey: String) {
        _ui.update { it.copy(selectedDate = dateKey) }
        apiClient.sendWsDateUpdate(dateKey)
        refreshWorkspace(dateKey)
        attachFirestoreListener(dateKey)
    }

    fun refreshWorkspace(dateKey: String = _ui.value.selectedDate) {
        viewModelScope.launch {
            val res = apiClient.fetchWorkspace(dateKey)
            if (res.isSuccess) {
                applyWorkspace(res.getOrThrow())
            }
        }
    }

    private fun applyWorkspace(p: WorkspacePayload) {
        _ui.update {
            it.copy(
                isAuthenticated = true,
                selectedDate = p.selectedDate,
                availableDates = p.availableDates.ifEmpty { listOf(p.selectedDate) },
                dailyTrend = p.dailyTrend,
                currentUser = p.user,
                classes = p.classes,
                leaveRequests = p.leaveRequests,
                teacherAllocations = p.teacherAllocations,
                auditEvents = p.auditEvents,
                watchlist = p.watchlist,
                directory = p.directory,
                notifications = p.notifications,
                studentRecentDays = p.studentRecentDays,
                studentSubjects = p.studentSubjects
            )
        }
    }

    private fun startLiveSync(token: String, dateKey: String) {
        apiClient.connectWebSocket(token, dateKey) { event ->
            when (event) {
                is WsEvent.ConnectionChanged -> {
                    _ui.update { it.copy(wsConnected = event.connected) }
                }

                is WsEvent.Sync -> {
                    val user = _ui.value.currentUser
                    val alert = event.pushAlert
                    if (alert != null) {
                        val roleMatch = alert.targetRole == null || alert.targetRole == user.role.name
                        val userMatch = alert.targetUserIds.isNullOrEmpty() ||
                            alert.targetUserIds.any { it.equals(user.id, ignoreCase = true) }
                        if (roleMatch && userMatch) {
                            val isReminder = alert.title.contains("Reminder", ignoreCase = true)
                            MarkItNotificationHelper.showPushNotification(
                                context = getApplication(),
                                title = alert.title,
                                body = alert.body,
                                isReminder = isReminder,
                                tag = alert.tag ?: alert.id ?: "sync"
                            )
                            _ui.update { it.copy(toastMessage = "${alert.title}: ${alert.body}") }
                        }
                    } else if (event.message.isNotBlank()) {
                        _ui.update { it.copy(toastMessage = event.message) }
                    }
                    refreshWorkspace(_ui.value.selectedDate)
                }
            }
        }
        attachFirestoreListener(dateKey)
    }

    private fun attachFirestoreListener(dateKey: String) {
        firestoreListener?.remove()
        firestoreListener = firestoreRepo.listenDailyAttendance(dateKey) {
            refreshWorkspace(dateKey)
        }
    }

    // Teacher Roll Call Actions
    fun openTeacherRollCall(classId: String) {
        _ui.update { it.copy(activeTeacherClassId = classId, teacherReviewStage = false) }
    }

    fun closeTeacherRollCall() {
        _ui.update { it.copy(activeTeacherClassId = null, teacherReviewStage = false) }
    }

    fun setTeacherReviewStage(review: Boolean) {
        _ui.update { it.copy(teacherReviewStage = review) }
    }

    fun markStudent(
        classId: String,
        studentId: String,
        status: AttendanceStatus,
        remark: String? = null,
        leaveReason: String? = null
    ) {
        val dateKey = _ui.value.selectedDate
        // Optimistic update
        _ui.update { state ->
            state.copy(
                classes = state.classes.map { c ->
                    if (c.id != classId) c
                    else c.copy(
                        students = c.students.map { s ->
                            if (s.id != studentId) s
                            else s.copy(status = status, remark = remark, leaveReason = leaveReason)
                        }
                    )
                }
            )
        }
        viewModelScope.launch {
            apiClient.updateStudentStatus(classId, studentId, status, dateKey, remark, leaveReason)
        }
    }

    fun batchMark(classId: String, status: AttendanceStatus) {
        val dateKey = _ui.value.selectedDate
        _ui.update { state ->
            state.copy(
                classes = state.classes.map { c ->
                    if (c.id != classId) c
                    else c.copy(students = c.students.map { it.copy(status = status) })
                }
            )
        }
        viewModelScope.launch {
            apiClient.batchMarkClass(classId, status, dateKey)
        }
    }

    fun submitClassAttendance(classId: String) {
        val dateKey = _ui.value.selectedDate
        val cls = _ui.value.classes.find { it.id == classId }
        viewModelScope.launch {
            val res = apiClient.submitClassAttendance(classId, dateKey)
            if (res.isSuccess) {
                if (cls != null) firestoreRepo.syncClassAttendance(dateKey, cls.copy(status = "marked"))
                _ui.update {
                    it.copy(
                        activeTeacherClassId = null,
                        teacherReviewStage = false,
                        toastMessage = "Attendance submitted & Admin notified!"
                    )
                }
                refreshWorkspace(dateKey)
            } else {
                _ui.update { it.copy(toastMessage = "Failed to submit attendance") }
            }
        }
    }

    // Admin Actions
    fun nudgeTeacher(classId: String) {
        val dateKey = _ui.value.selectedDate
        viewModelScope.launch {
            val res = apiClient.nudgeTeacher(classId, dateKey)
            _ui.update {
                it.copy(
                    toastMessage = if (res.isSuccess) "Push reminder sent to teacher" else "Reminder failed"
                )
            }
        }
    }

    fun broadcastReminder() {
        val dateKey = _ui.value.selectedDate
        viewModelScope.launch {
            val res = apiClient.broadcastReminder(dateKey)
            _ui.update {
                it.copy(
                    toastMessage = if (res.isSuccess) "Broadcast reminder sent to all pending teachers"
                    else "Broadcast failed"
                )
            }
        }
    }

    fun provisionUser(
        id: String,
        role: UserRole,
        name: String,
        className: String,
        password: String?,
        subject: String?,
        guardianName: String?,
        guardianContact: String?
    ) {
        viewModelScope.launch {
            val res = apiClient.provisionUser(
                id, role, name, className, password, subject, guardianName, guardianContact
            )
            if (res.isSuccess) {
                val issued = res.getOrThrow()
                _ui.update {
                    it.copy(
                        latestIssuedCredential = issued,
                        toastMessage = "Issued ${issued.id} (${issued.password})"
                    )
                }
                refreshWorkspace()
            } else {
                _ui.update { it.copy(toastMessage = res.exceptionOrNull()?.message ?: "Provision failed") }
            }
        }
    }

    fun dismissIssuedCredential() {
        _ui.update { it.copy(latestIssuedCredential = null) }
    }

    fun resetUserPassword(userId: String, customPassword: String? = null) {
        viewModelScope.launch {
            val res = apiClient.resetUserPassword(userId, customPassword)
            if (res.isSuccess) {
                val cred = res.getOrThrow()
                _ui.update {
                    it.copy(
                        latestIssuedCredential = cred,
                        toastMessage = "Password issued for ${cred.id}"
                    )
                }
                refreshWorkspace()
            } else {
                _ui.update { it.copy(toastMessage = res.exceptionOrNull()?.message ?: "Reset failed") }
            }
        }
    }

    fun notifyWatchlistGuardian(studentId: String) {
        viewModelScope.launch {
            apiClient.notifyWatchlistGuardian(studentId)
            _ui.update { it.copy(toastMessage = "Guardian alert dispatched for $studentId") }
            refreshWorkspace()
        }
    }

    fun shareStudentAttendanceCard(context: Context, present: Int, absent: Int, leave: Int, rate: Double) {
        val user = _ui.value.currentUser
        val total = present + absent + leave
        val txt = buildString {
            appendLine("MARKIT STUDENT ATTENDANCE CARD")
            appendLine("-----------------------------------")
            appendLine("Name   : ${user.name}")
            appendLine("ID     : ${user.id}")
            appendLine("Class  : ${user.className ?: user.subtitle}")
            appendLine("Rate   : ${if (total > 0) String.format(java.util.Locale.US, "%.1f%% (%dP / %dA / %dL)", rate, present, absent, leave) else "No sessions recorded"}")
            appendLine("-----------------------------------")
        }
        shareCsvFile(
            context = context,
            fileName = "${user.id}_Attendance_Card.txt",
            content = txt,
            chooserTitle = "Share Attendance Card",
            mimeType = "text/plain"
        )
    }

    fun issueAndShareClassExcel(context: Context, className: String) {
        viewModelScope.launch {
            val res = apiClient.bulkIssueExcelCredentials(className, reissueAll = true)
            if (res.isSuccess) {
                val list = res.getOrThrow()
                if (list.isEmpty()) {
                    _ui.update { it.copy(toastMessage = "No students enrolled in $className") }
                    return@launch
                }
                val csv = buildString {
                    append('\uFEFF') // UTF-8 BOM for Microsoft Excel
                    appendLine("Student ID,Student Name,Class,Assigned Password,Portal URL")
                    list.forEach { item ->
                        val safeName = item.name.replace("\"", "\"\"")
                        appendLine("${item.id},\"$safeName\",${item.className},${item.password},${_ui.value.serverUrl}/student")
                    }
                }
                shareCsvFile(
                    context = context,
                    fileName = "${className.replace(" ", "_")}_Student_Credentials.csv",
                    content = csv,
                    chooserTitle = "Share $className Credentials Excel Sheet"
                )
                _ui.update { it.copy(toastMessage = "Excel sheet generated for ${list.size} students") }
                refreshWorkspace()
            } else {
                _ui.update { it.copy(toastMessage = "Could not issue credentials sheet") }
            }
        }
    }

    fun exportAttendanceExcel(context: Context) {
        val dateKey = _ui.value.selectedDate
        val csv = buildString {
            append('\uFEFF')
            appendLine("Date,Section,Grade,Subject,Teacher,Status,Student ID,Student Name,Attendance,Leave Reason")
            _ui.value.classes.forEach { cls ->
                cls.students.forEach { stu ->
                    val statusLabel = when (stu.status) {
                        AttendanceStatus.P -> "Present"
                        AttendanceStatus.A -> "Absent"
                        AttendanceStatus.L -> "Leave"
                    }
                    val reason = (stu.leaveReason ?: stu.remark ?: "").replace("\"", "\"\"")
                    val sName = stu.name.replace("\"", "\"\"")
                    appendLine(
                        "$dateKey,${cls.code},${cls.gradeLabel},${cls.subject},${cls.teacherName},${cls.status},${stu.id},\"$sName\",$statusLabel,\"$reason\""
                    )
                }
            }
        }
        shareCsvFile(
            context = context,
            fileName = "MarkIt_Attendance_$dateKey.csv",
            content = csv,
            chooserTitle = "Share Attendance Excel Sheet ($dateKey)"
        )
    }

    private fun shareCsvFile(
        context: Context,
        fileName: String,
        content: String,
        chooserTitle: String,
        mimeType: String = "text/csv"
    ) {
        runCatching {
            val exportDir = File(context.cacheDir, "exports").apply { mkdirs() }
            val file = File(exportDir, fileName)
            file.writeText(content, Charsets.UTF_8)
            val uri = FileProvider.getUriForFile(
                context,
                "${context.packageName}.fileprovider",
                file
            )
            val sendIntent = Intent(Intent.ACTION_SEND).apply {
                type = mimeType
                putExtra(Intent.EXTRA_STREAM, uri)
                putExtra(Intent.EXTRA_SUBJECT, fileName)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            context.startActivity(
                Intent.createChooser(sendIntent, chooserTitle).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            )
        }.onFailure {
            _ui.update { state -> state.copy(toastMessage = "Export error: ${it.message}") }
        }
    }

    fun promoteClass(fromClassName: String) {
        viewModelScope.launch {
            val res = apiClient.promoteClass(fromClassName)
            _ui.update {
                it.copy(
                    toastMessage = res.getOrNull() ?: res.exceptionOrNull()?.message ?: "Promotion failed"
                )
            }
            if (res.isSuccess) refreshWorkspace()
        }
    }

    fun assignTeacherSections(teacherId: String, sectionCodes: List<String>) {
        viewModelScope.launch {
            apiClient.publishRosterChanges(teacherId, sectionCodes)
            _ui.update { it.copy(toastMessage = "Published roster update to $teacherId") }
            refreshWorkspace()
        }
    }

    fun updateLeaveStatus(id: String, status: String) {
        viewModelScope.launch {
            apiClient.updateLeaveStatus(id, status)
            _ui.update { it.copy(toastMessage = "Leave request $status") }
            refreshWorkspace()
        }
    }

    fun acknowledgeAudit(id: String) {
        viewModelScope.launch {
            apiClient.acknowledgeAudit(id)
            refreshWorkspace()
        }
    }

    fun markNotificationsRead() {
        viewModelScope.launch {
            apiClient.markNotificationsRead()
            _ui.update { state ->
                state.copy(notifications = state.notifications.map { it.copy(read = true) })
            }
        }
    }

    // Student Actions
    fun submitLeaveRequest(type: String, fromDate: String, toDate: String, days: Int, reason: String) {
        viewModelScope.launch {
            val res = apiClient.submitLeaveRequest(type, fromDate, toDate, days, reason)
            _ui.update {
                it.copy(
                    toastMessage = if (res.isSuccess) "Leave request submitted to teacher & Admin"
                    else "Leave submission failed"
                )
            }
            if (res.isSuccess) refreshWorkspace()
        }
    }

    fun changePassword(newPassword: String) {
        viewModelScope.launch {
            val res = apiClient.changeOwnPassword(newPassword)
            _ui.update {
                it.copy(
                    toastMessage = if (res.isSuccess) "Portal password updated"
                    else "Failed to update password"
                )
            }
        }
    }
}
