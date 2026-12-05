package com.markit.campus.viewmodel

import android.app.Application
import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import androidx.core.content.FileProvider
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import com.google.firebase.firestore.ListenerRegistration
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import com.markit.campus.BuildConfig
import com.markit.campus.data.FirebaseRepository
import com.markit.campus.data.LoginOutcome
import com.markit.campus.data.MarkItApiClient
import com.markit.campus.data.WsEvent
import com.markit.campus.fcm.MarkItNotificationHelper
import com.markit.campus.fcm.MarkItNotificationWorker
import com.markit.campus.model.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.io.File
import java.time.LocalDate
import java.util.UUID
import java.util.concurrent.TimeUnit

data class OfflineQueueEntry(
    val id: String,
    val kind: String, // "markStudent" | "batchMark" | "submitClass" | "submitLeave" | "leaveStatus"
    val classId: String = "",
    val studentId: String = "",
    val status: String = "",
    val dateKey: String = "",
    val remark: String? = null,
    val leaveReason: String? = null,
    val leaveType: String = "",
    val fromDate: String = "",
    val toDate: String = "",
    val days: Int = 1,
    val reason: String = "",
    val leaveId: String = ""
)

data class MarkItUiState(
    val isSplashVisible: Boolean = true,
    val isLoading: Boolean = true,
    val isAuthenticated: Boolean = false,
    val adminSetupRequired: Boolean = false,
    val darkTheme: Boolean = false,
    val isOffline: Boolean = false,
    val pendingSyncCount: Int = 0,
    val wsConnected: Boolean = false,
    val serverUrl: String = BuildConfig.MARKIT_BASE_URL,
    val selectedDate: String = todayDateKey(),
    val selectedYear: Int = LocalDate.now().year,
    val availableDates: List<String> = listOf(todayDateKey()),
    val dailyTrend: List<DailyTrendPoint> = emptyList(),
    val annualLeaveLimit: Int = DEFAULT_ANNUAL_LEAVE_LIMIT,
    val yearAnalytics: YearAnalyticsPayload? = null,
    val currentUser: UserProfile = UserProfile(),
    val classes: List<ClassSection> = emptyList(),
    val classIncharges: List<ClassInchargeAssignment> = emptyList(),
    val subjectClasses: List<SubjectClass> = emptyList(),
    val leaveRequests: List<StudentLeaveRequest> = emptyList(),
    val passwordResetRequests: List<PasswordResetRequest> = emptyList(),
    val teacherAllocations: List<TeacherAllocation> = emptyList(),
    val auditEvents: List<AuditLogEvent> = emptyList(),
    val watchlist: List<WatchlistStudent> = emptyList(),
    val directory: List<ProvisionedUser> = emptyList(),
    val notifications: List<UserNotification> = emptyList(),
    val announcements: List<SchoolAnnouncement> = emptyList(),
    val adminOtpChallenge: AdminOtpChallenge? = null,
    val studentRecentDays: List<StudentRecentDay> = emptyList(),
    val studentSubjects: List<StudentSubjectStat> = emptyList(),
    val studentYearSummary: StudentYearSummary? = null,
    val studentLeaveQuota: UserLeaveQuota? = null,
    val activeTeacherClassId: String? = null,
    val teacherReviewStage: Boolean = false,
    val latestIssuedCredential: IssuedCredential? = null,
    val lockedModuleModal: LockedModuleItem? = null,
    val forgotStatusMessage: String? = null,
    val superAdminOverview: SuperAdminOverview? = null,
    val toastMessage: String? = null,
    val errorMessage: String? = null
)

class MarkItViewModel(app: Application) : AndroidViewModel(app) {
    private val prefs = app.getSharedPreferences("markit_prefs", Context.MODE_PRIVATE)
    private val gson = Gson()
    private var apiClient = MarkItApiClient(
        prefs.getString("server_url", BuildConfig.MARKIT_BASE_URL) ?: BuildConfig.MARKIT_BASE_URL
    )
    private val firestoreRepo = FirebaseRepository(app)
    private var firestoreListener: ListenerRegistration? = null
    private val connectivityManager =
        app.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager

    private val deviceId: String = prefs.getString("device_id", null) ?: run {
        val created = "and-${UUID.randomUUID()}"
        prefs.edit().putString("device_id", created).apply()
        created
    }

    private val _ui = MutableStateFlow(
        MarkItUiState(
            darkTheme = prefs.getBoolean("dark_theme", false),
            serverUrl = prefs.getString("server_url", BuildConfig.MARKIT_BASE_URL)
                ?: BuildConfig.MARKIT_BASE_URL,
            isOffline = !isNetworkCurrentlyAvailable(),
            pendingSyncCount = loadOfflineQueue().size
        )
    )
    val ui: StateFlow<MarkItUiState> = _ui.asStateFlow()

    private val networkCallback = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) {
            val wasOffline = _ui.value.isOffline
            _ui.update { it.copy(isOffline = false) }
            if ((wasOffline || loadOfflineQueue().isNotEmpty()) && _ui.value.isAuthenticated) {
                flushOfflineQueueAndRefresh()
            }
        }

        override fun onLost(network: Network) {
            _ui.update { it.copy(isOffline = !isNetworkCurrentlyAvailable(), wsConnected = false) }
        }
    }

    init {
        runCatching {
            val req = NetworkRequest.Builder()
                .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                .build()
            connectivityManager.registerNetworkCallback(req, networkCallback)
        }
        viewModelScope.launch {
            delay(7000)
            _ui.update { it.copy(isSplashVisible = false) }
        }
        bootstrap()
    }

    override fun onCleared() {
        super.onCleared()
        runCatching { connectivityManager.unregisterNetworkCallback(networkCallback) }
    }

    private fun isNetworkCurrentlyAvailable(): Boolean {
        val net = connectivityManager.activeNetwork ?: return false
        val caps = connectivityManager.getNetworkCapabilities(net) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    fun dismissSplash() {
        _ui.update { it.copy(isSplashVisible = false) }
    }

    private fun bootstrap() {
        viewModelScope.launch {
            val savedToken = prefs.getString("auth_token", null)
            val needsSetup = runCatching { apiClient.checkAuthStatus() }.getOrDefault(false)
            _ui.update { it.copy(adminSetupRequired = needsSetup) }

            if (!savedToken.isNullOrBlank()) {
                apiClient.authToken = savedToken
                val res = apiClient.fetchWorkspace(_ui.value.selectedDate, _ui.value.selectedYear)
                if (res.isSuccess) {
                    val payload = res.getOrThrow()
                    bindDeviceSession(payload.user.id)
                    saveCachedWorkspace(payload)
                    applyWorkspace(payload)
                    startLiveSync(savedToken, payload.selectedDate)
                    if (! _ui.value.isOffline && loadOfflineQueue().isNotEmpty()) {
                        flushOfflineQueueAndRefresh()
                    }
                } else {
                    val cached = loadCachedWorkspace()
                    if (cached != null) {
                        applyWorkspace(cached)
                        _ui.update {
                            it.copy(
                                isOffline = true,
                                toastMessage = "Offline mode: loaded cached attendance data"
                            )
                        }
                    } else {
                        prefs.edit().remove("auth_token").remove("active_user_id").apply()
                        apiClient.authToken = null
                    }
                }
            }
            _ui.update { it.copy(isLoading = false) }
        }
    }

    private fun saveCachedWorkspace(payload: WorkspacePayload) {
        runCatching {
            prefs.edit().putString("cached_workspace_json", gson.toJson(payload)).apply()
        }
    }

    private fun persistCurrentWorkspaceSnapshot() {
        val s = _ui.value
        if (!s.isAuthenticated) return
        saveCachedWorkspace(
            WorkspacePayload(
                selectedDate = s.selectedDate,
                availableDates = s.availableDates,
                dailyTrend = s.dailyTrend,
                annualLeaveLimit = s.annualLeaveLimit,
                yearAnalytics = s.yearAnalytics,
                user = s.currentUser,
                classes = s.classes,
                classIncharges = s.classIncharges,
                subjectClasses = s.subjectClasses,
                leaveRequests = s.leaveRequests,
                passwordResetRequests = s.passwordResetRequests,
                teacherAllocations = s.teacherAllocations,
                auditEvents = s.auditEvents,
                watchlist = s.watchlist,
                directory = s.directory,
                notifications = s.notifications,
                announcements = s.announcements,
                studentRecentDays = s.studentRecentDays,
                studentSubjects = s.studentSubjects,
                studentYearSummary = s.studentYearSummary,
                studentLeaveQuota = s.studentLeaveQuota,
                superAdminOverview = s.superAdminOverview
            )
        )
    }

    private fun loadCachedWorkspace(): WorkspacePayload? {
        val json = prefs.getString("cached_workspace_json", null) ?: return null
        return runCatching { gson.fromJson(json, WorkspacePayload::class.java) }.getOrNull()
    }

    private fun loadOfflineQueue(): MutableList<OfflineQueueEntry> {
        val json = prefs.getString("offline_queue_json", null) ?: return mutableListOf()
        val type = object : TypeToken<MutableList<OfflineQueueEntry>>() {}.type
        return runCatching { gson.fromJson<MutableList<OfflineQueueEntry>>(json, type) }
            .getOrElse { mutableListOf() }
    }

    private fun saveOfflineQueue(list: List<OfflineQueueEntry>) {
        prefs.edit().putString("offline_queue_json", gson.toJson(list)).apply()
        _ui.update { it.copy(pendingSyncCount = list.size) }
    }

    private fun enqueueOffline(entry: OfflineQueueEntry) {
        val current = loadOfflineQueue()
        current.add(entry)
        saveOfflineQueue(current)
    }

    private fun flushOfflineQueueAndRefresh() {
        val queue = loadOfflineQueue()
        if (queue.isEmpty()) {
            refreshWorkspace()
            return
        }
        viewModelScope.launch {
            var synced = 0
            val remaining = mutableListOf<OfflineQueueEntry>()
            val syncedClassIds = mutableSetOf<Pair<String, String>>()
            for (item in queue) {
                val res = when (item.kind) {
                    "markStudent" -> apiClient.updateStudentStatus(
                        classId = item.classId,
                        studentId = item.studentId,
                        status = runCatching { AttendanceStatus.valueOf(item.status) }.getOrDefault(AttendanceStatus.P),
                        dateKey = item.dateKey,
                        remark = item.remark,
                        leaveReason = item.leaveReason
                    )
                    "batchMark" -> apiClient.batchMarkClass(
                        classId = item.classId,
                        status = runCatching { AttendanceStatus.valueOf(item.status) }.getOrDefault(AttendanceStatus.P),
                        dateKey = item.dateKey
                    )
                    "submitClass" -> apiClient.submitClassAttendance(item.classId, item.dateKey)
                    "submitLeave" -> apiClient.submitLeaveRequest(
                        item.leaveType, item.fromDate, item.toDate, item.days, item.reason
                    )
                    "leaveStatus" -> apiClient.updateLeaveStatus(item.leaveId, item.status)
                    else -> Result.success(Unit)
                }
                if (res.isSuccess) {
                    synced++
                    if (item.classId.isNotBlank() && item.dateKey.isNotBlank()) {
                        syncedClassIds.add(item.dateKey to item.classId)
                    }
                } else {
                    remaining.add(item)
                }
            }
            for ((dateKey, classId) in syncedClassIds) {
                val cls = _ui.value.classes.find { it.id == classId }
                if (cls != null) {
                    viewModelScope.launch {
                        firestoreRepo.syncClassAttendance(dateKey, cls)
                    }
                }
            }
            saveOfflineQueue(remaining)
            if (synced > 0) {
                _ui.update { it.copy(toastMessage = "Back online: synced $synced offline changes to server & Firestore") }
            }
            refreshWorkspace()
        }
    }

    private fun bindDeviceSession(userId: String) {
        val prevUser = prefs.getString("active_user_id", null)
        if (!prevUser.equals(userId, ignoreCase = true)) {
            prefs.edit().remove("shown_bg_notif_ids").apply()
        }
        prefs.edit().putString("active_user_id", userId).apply()
        viewModelScope.launch {
            apiClient.registerDevice(deviceId)
        }
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()
        val req = PeriodicWorkRequestBuilder<MarkItNotificationWorker>(15, TimeUnit.MINUTES)
            .setConstraints(constraints)
            .build()
        WorkManager.getInstance(getApplication()).enqueueUniquePeriodicWork(
            "markit_bg_notifications",
            ExistingPeriodicWorkPolicy.UPDATE,
            req
        )
    }

    fun updateServerUrl(newUrl: String) {
        val clean = newUrl.trim().trimEnd('/')
        if (clean.isBlank()) return
        prefs.edit().putString("server_url", clean).apply()
        apiClient = MarkItApiClient(clean)
        _ui.update { it.copy(serverUrl = clean, toastMessage = "Server address saved") }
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

    fun openLockedModule(item: LockedModuleItem) {
        _ui.update { it.copy(lockedModuleModal = item) }
    }

    fun dismissLockedModule() {
        _ui.update { it.copy(lockedModuleModal = null) }
    }

    fun login(userId: String, password: String) {
        viewModelScope.launch {
            _ui.update { it.copy(isLoading = true, errorMessage = null) }
            val result = apiClient.login(userId, password, deviceId)
            if (result.isSuccess) {
                when (val outcome = result.getOrThrow()) {
                    is LoginOutcome.OtpRequired -> {
                        _ui.update {
                            it.copy(
                                isLoading = false,
                                adminOtpChallenge = outcome.challenge,
                                toastMessage = "6-digit verification OTP sent to ${outcome.challenge.maskedEmail}"
                            )
                        }
                    }

                    is LoginOutcome.Authenticated -> {
                        val (token, user) = outcome.token to outcome.user
                        prefs.edit().putString("auth_token", token).apply()
                        bindDeviceSession(user.id)
                        val ws = apiClient.fetchWorkspace(_ui.value.selectedDate, _ui.value.selectedYear)
                        if (ws.isSuccess) {
                            val payload = ws.getOrThrow()
                            saveCachedWorkspace(payload)
                            applyWorkspace(payload)
                            startLiveSync(token, payload.selectedDate)
                        }
                        _ui.update { it.copy(isLoading = false, adminOtpChallenge = null) }
                    }
                }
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

    fun verifyAdminOtp(otp: String, newPassword: String, confirmPassword: String) {
        val challenge = _ui.value.adminOtpChallenge ?: return
        viewModelScope.launch {
            if (newPassword != confirmPassword) {
                _ui.update { it.copy(errorMessage = "New password and confirm password do not match.") }
                return@launch
            }
            _ui.update { it.copy(isLoading = true, errorMessage = null) }
            val result = apiClient.verifyAdminOtp(
                email = challenge.email,
                schoolId = challenge.schoolId,
                otp = otp.trim(),
                newPassword = newPassword,
                confirmPassword = confirmPassword,
                deviceId = deviceId
            )
            if (result.isSuccess) {
                val (token, user) = result.getOrThrow()
                prefs.edit().putString("auth_token", token).apply()
                bindDeviceSession(user.id)
                val ws = apiClient.fetchWorkspace(_ui.value.selectedDate, _ui.value.selectedYear)
                if (ws.isSuccess) {
                    val payload = ws.getOrThrow()
                    saveCachedWorkspace(payload)
                    applyWorkspace(payload)
                    startLiveSync(token, payload.selectedDate)
                }
                _ui.update {
                    it.copy(
                        isLoading = false,
                        adminOtpChallenge = null,
                        toastMessage = "Email verified & custom password saved!"
                    )
                }
            } else {
                _ui.update {
                    it.copy(
                        isLoading = false,
                        errorMessage = result.exceptionOrNull()?.message ?: "OTP verification failed"
                    )
                }
            }
        }
    }

    fun resendAdminOtp() {
        val challenge = _ui.value.adminOtpChallenge ?: return
        viewModelScope.launch {
            val res = apiClient.resendAdminOtp(challenge.email, challenge.schoolId)
            _ui.update {
                it.copy(toastMessage = res.getOrNull() ?: res.exceptionOrNull()?.message ?: "Resend failed")
            }
        }
    }

    fun cancelAdminOtp() {
        _ui.update { it.copy(adminOtpChallenge = null, errorMessage = null) }
    }

    fun completeStudentFirstLogin(nickname: String, newPassword: String, confirmPassword: String) {
        viewModelScope.launch {
            val res = apiClient.completeStudentFirstLogin(nickname.trim(), newPassword, confirmPassword)
            if (res.isSuccess) {
                val updated = res.getOrThrow()
                _ui.update {
                    it.copy(
                        currentUser = updated,
                        toastMessage = "Welcome ${updated.nickname ?: updated.name}! Password synced with Admin."
                    )
                }
                refreshWorkspace()
            } else {
                _ui.update {
                    it.copy(toastMessage = res.exceptionOrNull()?.message ?: "Could not save profile setup")
                }
            }
        }
    }

    fun createAnnouncement(
        title: String,
        message: String,
        imageUrl: String?,
        targetAudience: String,
        showAsPopup: Boolean
    ) {
        viewModelScope.launch {
            val res = apiClient.createAnnouncement(title.trim(), message.trim(), imageUrl, targetAudience, showAsPopup)
            if (res.isSuccess) {
                _ui.update { it.copy(toastMessage = "Announcement launched & notifications sent!") }
                refreshWorkspace()
            } else {
                _ui.update {
                    it.copy(toastMessage = res.exceptionOrNull()?.message ?: "Could not publish announcement")
                }
            }
        }
    }

    fun acknowledgeAnnouncement(id: String) {
        val uid = _ui.value.currentUser.id
        _ui.update { state ->
            state.copy(
                announcements = state.announcements.map { ann ->
                    if (ann.id == id) ann.copy(acknowledgedBy = ann.acknowledgedBy + uid)
                    else ann
                }
            )
        }
        viewModelScope.launch {
            apiClient.acknowledgeAnnouncement(id)
        }
    }

    fun deleteAnnouncement(id: String) {
        viewModelScope.launch {
            val res = apiClient.deleteAnnouncement(id)
            if (res.isSuccess) {
                _ui.update { it.copy(toastMessage = "Announcement removed") }
                refreshWorkspace()
            }
        }
    }

    fun logout() {
        val prevDevice = deviceId
        viewModelScope.launch {
            apiClient.logout(prevDevice)
            apiClient.unregisterDevice(prevDevice)
        }
        WorkManager.getInstance(getApplication()).cancelUniqueWork("markit_bg_notifications")
        apiClient.disconnectWebSocket()
        firestoreListener?.remove()
        firestoreListener = null
        apiClient.authToken = null
        prefs.edit()
            .remove("auth_token")
            .remove("active_user_id")
            .remove("cached_workspace_json")
            .remove("shown_bg_notif_ids")
            .apply()
        _ui.update {
            MarkItUiState(
                isSplashVisible = false,
                isLoading = false,
                darkTheme = it.darkTheme,
                serverUrl = it.serverUrl,
                isOffline = it.isOffline,
                adminSetupRequired = it.adminSetupRequired
            )
        }
    }

    fun selectDate(dateKey: String) {
        _ui.update { it.copy(selectedDate = dateKey) }
        apiClient.sendWsDateUpdate(dateKey)
        refreshWorkspace(dateKey, _ui.value.selectedYear)
        attachFirestoreListener(dateKey)
    }

    fun setSelectedYear(year: Int) {
        _ui.update { it.copy(selectedYear = year) }
        refreshWorkspace(_ui.value.selectedDate, year)
    }

    fun refreshWorkspace(
        dateKey: String = _ui.value.selectedDate,
        year: Int = _ui.value.selectedYear
    ) {
        viewModelScope.launch {
            val res = apiClient.fetchWorkspace(dateKey, year)
            if (res.isSuccess) {
                val payload = res.getOrThrow()
                saveCachedWorkspace(payload)
                applyWorkspace(payload)
                _ui.update { it.copy(isOffline = false) }
            } else if (!isNetworkCurrentlyAvailable()) {
                _ui.update { it.copy(isOffline = true) }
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
                annualLeaveLimit = p.annualLeaveLimit,
                yearAnalytics = p.yearAnalytics,
                currentUser = p.user,
                classes = p.classes,
                classIncharges = p.classIncharges,
                subjectClasses = p.subjectClasses,
                leaveRequests = p.leaveRequests,
                passwordResetRequests = p.passwordResetRequests,
                teacherAllocations = p.teacherAllocations,
                auditEvents = p.auditEvents,
                watchlist = p.watchlist,
                directory = p.directory,
                notifications = p.notifications,
                announcements = p.announcements,
                studentRecentDays = p.studentRecentDays,
                studentSubjects = p.studentSubjects,
                studentYearSummary = p.studentYearSummary,
                studentLeaveQuota = p.studentLeaveQuota,
                superAdminOverview = p.superAdminOverview ?: it.superAdminOverview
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
                            val isAnnouncement = alert.title.contains("📢") || event.kind.contains("announcement", ignoreCase = true)
                            MarkItNotificationHelper.showPushNotification(
                                context = getApplication(),
                                title = alert.title,
                                body = alert.body,
                                isReminder = isReminder,
                                tag = alert.tag ?: alert.id ?: "sync_${System.currentTimeMillis()}",
                                isAnnouncement = isAnnouncement
                            )
                            _ui.update { it.copy(toastMessage = "${alert.title}: ${alert.body}") }
                        }
                    }
                    refreshWorkspace(_ui.value.selectedDate, _ui.value.selectedYear)
                }
            }
        }
        attachFirestoreListener(dateKey)
    }

    private fun attachFirestoreListener(dateKey: String) {
        firestoreListener?.remove()
        firestoreListener = firestoreRepo.listenDailyAttendance(dateKey) {
            refreshWorkspace(dateKey, _ui.value.selectedYear)
        }
    }

    // Teacher Roll Call Actions (Supports Offline Queue!)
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
        persistCurrentWorkspaceSnapshot()
        viewModelScope.launch {
            val res = apiClient.updateStudentStatus(classId, studentId, status, dateKey, remark, leaveReason)
            if (res.isFailure) {
                enqueueOffline(
                    OfflineQueueEntry(
                        id = "q_${System.currentTimeMillis()}",
                        kind = "markStudent",
                        classId = classId,
                        studentId = studentId,
                        status = status.name,
                        dateKey = dateKey,
                        remark = remark,
                        leaveReason = leaveReason
                    )
                )
            }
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
        persistCurrentWorkspaceSnapshot()
        viewModelScope.launch {
            val res = apiClient.batchMarkClass(classId, status, dateKey)
            if (res.isFailure) {
                enqueueOffline(
                    OfflineQueueEntry(
                        id = "q_${System.currentTimeMillis()}",
                        kind = "batchMark",
                        classId = classId,
                        status = status.name,
                        dateKey = dateKey
                    )
                )
            }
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
                        toastMessage = "Day-wise attendance submitted & Admin notified"
                    )
                }
                refreshWorkspace(dateKey, _ui.value.selectedYear)
            } else {
                enqueueOffline(
                    OfflineQueueEntry(
                        id = "q_${System.currentTimeMillis()}",
                        kind = "submitClass",
                        classId = classId,
                        dateKey = dateKey
                    )
                )
                _ui.update { state ->
                    state.copy(
                        activeTeacherClassId = null,
                        teacherReviewStage = false,
                        isOffline = true,
                        classes = state.classes.map { if (it.id == classId) it.copy(status = "marked") else it },
                        toastMessage = "Saved offline. Will auto-sync to Firestore & server when internet returns."
                    )
                }
                persistCurrentWorkspaceSnapshot()
                val updatedCls = _ui.value.classes.find { it.id == classId }
                if (updatedCls != null) {
                    viewModelScope.launch {
                        firestoreRepo.syncClassAttendance(dateKey, updatedCls)
                    }
                }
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
                    toastMessage = if (res.isSuccess) "Reminder sent to Class Teacher"
                    else "Reminder failed"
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
                    toastMessage = if (res.isSuccess) "Reminder sent to all pending Class Teachers"
                    else "Broadcast failed"
                )
            }
        }
    }

    fun assignClassIncharge(gradeCode: String, teacherId: String) {
        viewModelScope.launch {
            val res = apiClient.assignClassIncharge(gradeCode, teacherId)
            _ui.update {
                it.copy(
                    toastMessage = if (res.isSuccess) "Class Teacher updated"
                    else res.exceptionOrNull()?.message ?: "Could not save"
                )
            }
            if (res.isSuccess) refreshWorkspace()
        }
    }

    fun createSubjectClass(
        className: String,
        subjectName: String,
        teacherId: String,
        schedule: String?,
        room: String?
    ) {
        viewModelScope.launch {
            val res = apiClient.createSubjectClass(className, subjectName, teacherId, schedule, room)
            _ui.update {
                it.copy(
                    toastMessage = if (res.isSuccess) {
                        val sc = res.getOrThrow()
                        "${sc.subjectName} created for ${sc.className} (${sc.enrolledCount} students enrolled)"
                    } else {
                        res.exceptionOrNull()?.message ?: "Could not create subject"
                    }
                )
            }
            if (res.isSuccess) refreshWorkspace()
        }
    }

    fun deleteSubjectClass(subjectId: String) {
        viewModelScope.launch {
            val res = apiClient.deleteSubjectClass(subjectId)
            if (res.isSuccess) {
                _ui.update { it.copy(toastMessage = "Subject removed") }
                refreshWorkspace()
            } else {
                _ui.update { it.copy(toastMessage = res.exceptionOrNull()?.message ?: "Remove failed") }
            }
        }
    }

    fun setAnnualLeaveLimit(limit: Int) {
        viewModelScope.launch {
            val res = apiClient.setAnnualLeaveLimit(limit)
            _ui.update {
                it.copy(
                    toastMessage = if (res.isSuccess) "Yearly leave limit set to ${res.getOrThrow()} days/year"
                    else res.exceptionOrNull()?.message ?: "Update failed"
                )
            }
            if (res.isSuccess) refreshWorkspace()
        }
    }

    fun resolvePasswordReset(requestId: String, action: String, newPassword: String? = null) {
        viewModelScope.launch {
            val res = apiClient.resolvePasswordReset(requestId, action, newPassword)
            _ui.update {
                it.copy(
                    toastMessage = res.getOrNull() ?: res.exceptionOrNull()?.message ?: "Action failed"
                )
            }
            if (res.isSuccess) refreshWorkspace()
        }
    }

    fun submitForgotPassword(userId: String, source: String, reason: String? = null) {
        viewModelScope.launch {
            val res = apiClient.submitForgotPassword(userId.trim(), source, reason)
            _ui.update {
                it.copy(
                    forgotStatusMessage = if (res.isSuccess) {
                        "Request sent to Admin! Once Admin approves, sign in with the new password."
                    } else {
                        res.exceptionOrNull()?.message ?: "Could not submit request"
                    }
                )
            }
        }
    }

    fun checkForgotStatus(userId: String) {
        viewModelScope.launch {
            val res = apiClient.checkForgotStatus(userId.trim())
            _ui.update {
                it.copy(
                    forgotStatusMessage = res.getOrNull() ?: res.exceptionOrNull()?.message ?: "Check failed"
                )
            }
        }
    }

    fun clearForgotStatus() {
        _ui.update { it.copy(forgotStatusMessage = null) }
    }

    fun updateProfile(
        name: String? = null,
        nickname: String? = null,
        bio: String? = null,
        subjectDetails: String? = null,
        newPassword: String? = null
    ) {
        viewModelScope.launch {
            val res = apiClient.updateProfile(name, nickname, bio, subjectDetails, newPassword)
            if (res.isSuccess) {
                val updatedUser = res.getOrThrow()
                _ui.update {
                    it.copy(
                        currentUser = updatedUser,
                        toastMessage = if (!newPassword.isNullOrBlank())
                            "Profile & new password saved! Old password is removed."
                        else "Profile updated"
                    )
                }
                refreshWorkspace()
            } else {
                _ui.update { it.copy(toastMessage = res.exceptionOrNull()?.message ?: "Profile update failed") }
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
                        toastMessage = "Added ${issued.id} (Password: ${issued.password})"
                    )
                }
                refreshWorkspace()
            } else {
                _ui.update { it.copy(toastMessage = res.exceptionOrNull()?.message ?: "Could not add user") }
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
                        toastMessage = "Password set for ${cred.id}: ${cred.password}"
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
            _ui.update { it.copy(toastMessage = "Parent notice sent for $studentId") }
            refreshWorkspace()
        }
    }

    fun shareStudentAttendanceCard(context: Context, present: Int, absent: Int, leave: Int, rate: Double) {
        val user = _ui.value.currentUser
        val total = present + absent + leave
        val txt = buildString {
            appendLine("MARKIT STUDENT ATTENDANCE CARD")
            appendLine("-----------------------------------")
            appendLine("Name     : ${user.name}")
            if (!user.nickname.isNullOrBlank()) appendLine("Nickname : ${user.nickname}")
            appendLine("ID       : ${user.id}")
            appendLine("Class    : ${user.className ?: user.subtitle}")
            appendLine("Rate     : ${if (total > 0) String.format(java.util.Locale.US, "%.1f%% (%dP / %dA / %dL)", rate, present, absent, leave) else "No sessions recorded"}")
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
                    append('\uFEFF')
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
            appendLine("Date,Section,Class,Class Teacher,Status,Student ID,Student Name,Attendance,Leave Reason")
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
                        "$dateKey,${cls.code},${cls.gradeLabel},${cls.teacherName},${cls.status},${stu.id},\"$sName\",$statusLabel,\"$reason\""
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
            _ui.update { it.copy(toastMessage = "Updated teacher class list for $teacherId") }
            refreshWorkspace()
        }
    }

    fun updateLeaveStatus(id: String, status: String) {
        viewModelScope.launch {
            val res = apiClient.updateLeaveStatus(id, status)
            if (res.isSuccess) {
                val msg = if (status == "Approved") "Leave Accepted — Student auto-marked Present!"
                else "Leave $status"
                _ui.update { it.copy(toastMessage = msg) }
                refreshWorkspace()
            } else {
                enqueueOffline(
                    OfflineQueueEntry(
                        id = "q_${System.currentTimeMillis()}",
                        kind = "leaveStatus",
                        leaveId = id,
                        status = status
                    )
                )
                _ui.update { it.copy(toastMessage = "Saved offline. Will sync once online.") }
            }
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

    fun markSingleNotificationRead(notificationId: String) {
        viewModelScope.launch {
            apiClient.markSingleNotificationRead(notificationId)
            _ui.update { state ->
                state.copy(
                    notifications = state.notifications.map {
                        if (it.id == notificationId) it.copy(read = true) else it
                    }
                )
            }
        }
    }

    // Student Actions
    fun submitLeaveRequest(type: String, fromDate: String, toDate: String, days: Int, reason: String) {
        viewModelScope.launch {
            val res = apiClient.submitLeaveRequest(type, fromDate, toDate, days, reason)
            if (res.isSuccess) {
                _ui.update { it.copy(toastMessage = "Leave request sent to Class Teacher & Admin") }
                refreshWorkspace()
            } else {
                val msg = res.exceptionOrNull()?.message ?: "Leave submission failed"
                if (isNetworkCurrentlyAvailable()) {
                    _ui.update { it.copy(toastMessage = msg) }
                } else {
                    enqueueOffline(
                        OfflineQueueEntry(
                            id = "q_${System.currentTimeMillis()}",
                            kind = "submitLeave",
                            leaveType = type,
                            fromDate = fromDate,
                            toDate = toDate,
                            days = days,
                            reason = reason
                        )
                    )
                    _ui.update { it.copy(toastMessage = "Leave saved offline. Will send automatically when online.") }
                }
            }
        }
    }

    fun changePassword(newPassword: String) {
        viewModelScope.launch {
            val res = apiClient.changeOwnPassword(newPassword)
            _ui.update {
                it.copy(
                    toastMessage = if (res.isSuccess) "Password updated. Old password removed."
                    else res.exceptionOrNull()?.message ?: "Failed to update password"
                )
            }
        }
    }

    // SuperAdmin Actions
    fun refreshSuperAdminOverview() {
        viewModelScope.launch {
            val res = apiClient.fetchSuperAdminOverview()
            if (res.isSuccess) {
                _ui.update { it.copy(superAdminOverview = res.getOrThrow()) }
                persistCurrentWorkspaceSnapshot()
            } else {
                _ui.update { it.copy(toastMessage = res.exceptionOrNull()?.message ?: "Could not refresh schools") }
            }
        }
    }

    fun createSchool(
        name: String,
        adminIdOrEmail: String,
        principalName: String,
        adminPhone: String?,
        adminPassword: String?,
        planType: String,
        customDays: Int? = null,
        onSuccess: () -> Unit = {}
    ) {
        viewModelScope.launch {
            val res = apiClient.createSchool(
                name = name,
                adminIdOrEmail = adminIdOrEmail,
                principalName = principalName,
                adminPhone = adminPhone,
                adminPassword = adminPassword,
                planType = planType,
                customDays = customDays
            )
            if (res.isSuccess) {
                _ui.update {
                    it.copy(
                        superAdminOverview = res.getOrThrow(),
                        toastMessage = "School campus \"$name\" created successfully!"
                    )
                }
                persistCurrentWorkspaceSnapshot()
                onSuccess()
            } else {
                _ui.update {
                    it.copy(toastMessage = res.exceptionOrNull()?.message ?: "Could not create school")
                }
            }
        }
    }

    fun toggleSchoolLock(schoolId: String, locked: Boolean, lockReason: String? = null) {
        viewModelScope.launch {
            val res = apiClient.toggleSchoolLock(schoolId, locked, lockReason)
            if (res.isSuccess) {
                _ui.update {
                    it.copy(
                        superAdminOverview = res.getOrThrow(),
                        toastMessage = if (locked) "School portal locked" else "School portal unlocked"
                    )
                }
                persistCurrentWorkspaceSnapshot()
            } else {
                _ui.update { it.copy(toastMessage = res.exceptionOrNull()?.message ?: "Lock toggle failed") }
            }
        }
    }

    fun extendSchoolDays(schoolId: String, extendDays: Int) {
        viewModelScope.launch {
            val res = apiClient.extendSchoolDays(schoolId, extendDays)
            if (res.isSuccess) {
                _ui.update {
                    it.copy(
                        superAdminOverview = res.getOrThrow(),
                        toastMessage = "Extended school plan by +$extendDays days"
                    )
                }
                persistCurrentWorkspaceSnapshot()
            } else {
                _ui.update { it.copy(toastMessage = res.exceptionOrNull()?.message ?: "Extend plan failed") }
            }
        }
    }

    fun deleteSchool(schoolId: String) {
        viewModelScope.launch {
            val res = apiClient.deleteSchool(schoolId)
            if (res.isSuccess) {
                _ui.update {
                    it.copy(
                        superAdminOverview = res.getOrThrow(),
                        toastMessage = "School campus deleted completely"
                    )
                }
                persistCurrentWorkspaceSnapshot()
            } else {
                _ui.update { it.copy(toastMessage = res.exceptionOrNull()?.message ?: "Delete school failed") }
            }
        }
    }
}
