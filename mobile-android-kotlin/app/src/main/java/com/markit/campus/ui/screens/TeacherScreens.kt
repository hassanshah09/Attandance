package com.markit.campus.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.markit.campus.model.*
import com.markit.campus.ui.theme.*
import com.markit.campus.viewmodel.MarkItUiState
import com.markit.campus.viewmodel.MarkItViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TeacherPortalScreen(
    ui: MarkItUiState,
    vm: MarkItViewModel,
    selectedTab: Int = 0,
    onTabChange: (Int) -> Unit = {},
    showBottomBar: Boolean = true
) {
    val activeClass = ui.classes.find { it.id == ui.activeTeacherClassId }

    if (activeClass != null) {
        TeacherRollCallFlow(
            cls = activeClass,
            selectedDate = ui.selectedDate,
            isReviewStage = ui.teacherReviewStage,
            onMarkStudent = { stuId, status, remark, reason ->
                vm.markStudent(activeClass.id, stuId, status, remark = remark, leaveReason = reason)
            },
            onBatchStatus = { st -> vm.batchMark(activeClass.id, st) },
            onProceedReview = { vm.setTeacherReviewStage(true) },
            onBackToMark = { vm.setTeacherReviewStage(false) },
            onSubmit = { vm.submitClassAttendance(activeClass.id) },
            onExit = { vm.closeTeacherRollCall() }
        )
        return
    }

    val context = LocalContext.current
    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            if (showBottomBar) {
                NavigationBar(
                    containerColor = SidebarDarkBlue,
                    contentColor = SidebarYellowActive
                ) {
                    val navColors = NavigationBarItemDefaults.colors(
                        selectedIconColor = SidebarYellowActive,
                        selectedTextColor = SidebarYellowActive,
                        indicatorColor = SidebarActiveGlass,
                        unselectedIconColor = SidebarTextMuted,
                        unselectedTextColor = SidebarTextMuted
                    )
                    NavigationBarItem(
                        selected = selectedTab == 0,
                        onClick = { onTabChange(0) },
                        icon = { Icon(Icons.Rounded.Schedule, contentDescription = "Classes") },
                        label = { Text("Classes") },
                        colors = navColors
                    )
                    NavigationBarItem(
                        selected = selectedTab == 1,
                        onClick = { onTabChange(1) },
                        icon = { Icon(Icons.Rounded.Notifications, contentDescription = "Alerts") },
                        label = { Text("Alerts (${ui.notifications.count { !it.read }})") },
                        colors = navColors
                    )
                    NavigationBarItem(
                        selected = selectedTab == 2,
                        onClick = { onTabChange(2) },
                        icon = { Icon(Icons.Rounded.Person, contentDescription = "Profile") },
                        label = { Text("Profile") },
                        colors = navColors
                    )
                }
            }
        }
    ) { padding ->
        Column(modifier = Modifier.fillMaxSize().padding(padding)) {
            DateSelectorBar(
                selectedDate = ui.selectedDate,
                availableDates = ui.availableDates,
                onSelectDate = { vm.selectDate(it) }
            )

            when (selectedTab) {
                0 -> {
                    val myClasses = ui.classes.filter {
                        it.teacherId.equals(ui.currentUser.id, ignoreCase = true)
                    }
                    LazyColumn(
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("Assigned Classes (${myClasses.size})", style = MaterialTheme.typography.titleLarge)
                                OutlinedButton(onClick = { vm.exportAttendanceExcel(context) }) {
                                    Icon(Icons.Rounded.Download, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("CSV")
                                }
                            }
                        }
                        if (myClasses.isEmpty()) {
                            item {
                                Card(shape = RoundedCornerShape(16.dp)) {
                                    Text(
                                        "No sections assigned yet. Ask Admin to assign sections to ${ui.currentUser.id}.",
                                        modifier = Modifier.padding(16.dp)
                                    )
                                }
                            }
                        } else {
                            items(myClasses, key = { it.id }) { cls ->
                                Card(
                                    shape = RoundedCornerShape(18.dp),
                                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                                    border = CardDefaults.outlinedCardBorder()
                                ) {
                                    Column(
                                        modifier = Modifier.padding(16.dp),
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text("${cls.gradeLabel} · ${cls.subject}", fontWeight = FontWeight.Bold)
                                            AssistChip(
                                                onClick = {},
                                                label = {
                                                    Text(if (cls.status == "marked") "Submitted" else "Pending")
                                                }
                                            )
                                        }
                                        Text(
                                            "${cls.room} · ${cls.timeRange} · ${cls.totalStudents} students",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                        Button(
                                            onClick = { vm.openTeacherRollCall(cls.id) },
                                            modifier = Modifier.fillMaxWidth(),
                                            shape = RoundedCornerShape(12.dp)
                                        ) {
                                            Text(if (cls.status == "marked") "Edit Attendance (24h Window)" else "Start Roll Call")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                1 -> {
                    LazyColumn(
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        item {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("Admin Reminders & Alerts", style = MaterialTheme.typography.titleLarge)
                                TextButton(onClick = { vm.markNotificationsRead() }) { Text("Mark Read") }
                            }
                        }
                        if (ui.notifications.isEmpty()) {
                            item {
                                Card(shape = RoundedCornerShape(14.dp)) {
                                    Text(
                                        "No alerts yet. Admin reminders and roster updates appear here instantly.",
                                        modifier = Modifier.padding(16.dp),
                                        style = MaterialTheme.typography.bodySmall
                                    )
                                }
                            }
                        } else {
                            items(ui.notifications, key = { it.id }) { n ->
                                Card(
                                    shape = RoundedCornerShape(14.dp),
                                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                                    border = CardDefaults.outlinedCardBorder()
                                ) {
                                    Column(modifier = Modifier.padding(14.dp)) {
                                        Text(n.title, fontWeight = FontWeight.Bold)
                                        Text(n.message, style = MaterialTheme.typography.bodySmall)
                                        Text(
                                            n.createdAt,
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                2 -> StudentProfileTab(ui, vm)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TeacherRollCallFlow(
    cls: ClassSection,
    selectedDate: String,
    isReviewStage: Boolean,
    onMarkStudent: (String, AttendanceStatus, String?, String?) -> Unit,
    onBatchStatus: (AttendanceStatus) -> Unit,
    onProceedReview: () -> Unit,
    onBackToMark: () -> Unit,
    onSubmit: () -> Unit,
    onExit: () -> Unit
) {
    var leaveSheetStudent by remember { mutableStateOf<StudentRosterItem?>(null) }
    var search by remember { mutableStateOf("") }
    var noteInput by remember { mutableStateOf("") }

    val filteredStudents = cls.students.filter {
        search.isBlank() ||
            it.name.contains(search, ignoreCase = true) ||
            it.id.contains(search, ignoreCase = true)
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text("${cls.gradeLabel} · ${cls.subject}", style = MaterialTheme.typography.titleMedium)
                        Text("Date: $selectedDate", style = MaterialTheme.typography.labelSmall)
                    }
                },
                navigationIcon = {
                    IconButton(onClick = if (isReviewStage) onBackToMark else onExit) {
                        Icon(Icons.Rounded.ArrowBack, contentDescription = "Back")
                    }
                },
                actions = {
                    if (!isReviewStage) {
                        TextButton(onClick = { onBatchStatus(AttendanceStatus.P) }) { Text("All P") }
                        TextButton(onClick = { onBatchStatus(AttendanceStatus.A) }) { Text("All A") }
                    }
                }
            )
        },
        bottomBar = {
            Surface(tonalElevation = 3.dp) {
                Box(modifier = Modifier.fillMaxWidth().padding(16.dp)) {
                    if (!isReviewStage) {
                        Button(
                            onClick = onProceedReview,
                            modifier = Modifier.fillMaxWidth().height(50.dp),
                            shape = RoundedCornerShape(14.dp)
                        ) {
                            Text("Review & Submit Roll Call")
                        }
                    } else {
                        Button(
                            onClick = onSubmit,
                            modifier = Modifier.fillMaxWidth().height(50.dp),
                            shape = RoundedCornerShape(14.dp)
                        ) {
                            Icon(Icons.Rounded.Send, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("Submit Attendance & Notify Admin")
                        }
                    }
                }
            }
        }
    ) { padding ->
        if (!isReviewStage) {
            LazyColumn(
                modifier = Modifier.fillMaxSize().padding(padding),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                item {
                    OutlinedTextField(
                        value = search,
                        onValueChange = { search = it },
                        placeholder = { Text("Search student name or ID...") },
                        leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp)
                    )
                }
                items(filteredStudents, key = { it.id }) { stu ->
                    Card(
                        shape = RoundedCornerShape(16.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        border = CardDefaults.outlinedCardBorder()
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${stu.name} (${stu.id})", fontWeight = FontWeight.Bold)
                                    Text(
                                        "${stu.rollCode} · ${stu.guardianName}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    if (stu.status == AttendanceStatus.L && !stu.leaveReason.isNullOrBlank()) {
                                        Text(
                                            "Leave: ${stu.leaveReason}${if (!stu.remark.isNullOrBlank()) " (${stu.remark})" else ""}",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = AmberWarning
                                        )
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    AttendanceStatus.entries.forEach { st ->
                                        val selected = stu.status == st
                                        FilterChip(
                                            selected = selected,
                                            onClick = {
                                                if (st == AttendanceStatus.L) {
                                                    noteInput = stu.remark ?: ""
                                                    leaveSheetStudent = stu
                                                } else {
                                                    onMarkStudent(stu.id, st, null, null)
                                                }
                                            },
                                            label = { Text(st.name, fontWeight = FontWeight.Bold) }
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        } else {
            val present = cls.students.count { it.status == AttendanceStatus.P }
            val absent = cls.students.count { it.status == AttendanceStatus.A }
            val leave = cls.students.count { it.status == AttendanceStatus.L }
            val flagged = cls.students.filter { it.status != AttendanceStatus.P }
            LazyColumn(
                modifier = Modifier.fillMaxSize().padding(padding),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item { Text("Final Roll Call Summary", style = MaterialTheme.typography.titleLarge) }
                item {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        StatSummaryBox("Present", "$present", EmeraldSuccess, Modifier.weight(1f))
                        StatSummaryBox("Absent", "$absent", CrimsonAlert, Modifier.weight(1f))
                        StatSummaryBox("Leave", "$leave", AmberWarning, Modifier.weight(1f))
                    }
                }
                item {
                    Text(
                        "Tapping Submit immediately syncs to Cloud Firestore and sends a real-time push alert to Admin/Principal.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                if (flagged.isNotEmpty()) {
                    item { Text("Absent / Leave Exceptions (${flagged.size})", style = MaterialTheme.typography.titleMedium) }
                    items(flagged, key = { it.id }) { stu ->
                        Card(
                            shape = RoundedCornerShape(12.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(12.dp),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text("${stu.name} (${stu.id})", fontWeight = FontWeight.SemiBold)
                                Text(
                                    if (stu.status == AttendanceStatus.A) "Absent"
                                    else "Leave: ${stu.leaveReason ?: "Excused"}",
                                    color = if (stu.status == AttendanceStatus.A) CrimsonAlert else AmberWarning,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    leaveSheetStudent?.let { stu ->
        ModalBottomSheet(onDismissRequest = { leaveSheetStudent = null }) {
            Column(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text("Select Leave Reason — ${stu.name}", style = MaterialTheme.typography.titleMedium)
                OutlinedTextField(
                    value = noteInput,
                    onValueChange = { noteInput = it },
                    label = { Text("Optional Note") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                LEAVE_ISSUE_REASONS.forEach { reason ->
                    OutlinedButton(
                        onClick = {
                            onMarkStudent(stu.id, AttendanceStatus.L, noteInput.ifBlank { null }, reason)
                            leaveSheetStudent = null
                        },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text(reason)
                    }
                }
                Spacer(Modifier.height(16.dp))
            }
        }
    }
}

@Composable
private fun StatSummaryBox(
    label: String,
    value: String,
    color: androidx.compose.ui.graphics.Color,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier,
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = CardDefaults.outlinedCardBorder()
    ) {
        Column(modifier = Modifier.padding(14.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(value, style = MaterialTheme.typography.headlineMedium, color = color)
            Text(label, style = MaterialTheme.typography.labelSmall)
        }
    }
}
