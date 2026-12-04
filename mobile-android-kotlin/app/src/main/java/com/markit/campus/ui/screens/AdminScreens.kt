package com.markit.campus.ui.screens

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.markit.campus.model.*
import com.markit.campus.ui.components.AttendanceWheelChart
import com.markit.campus.ui.components.LockedModulesGrid
import com.markit.campus.ui.components.MonthlyCatalogBarChart
import com.markit.campus.ui.components.SchoolAnnouncementCard
import com.markit.campus.ui.components.rememberDecodedDataImage
import com.markit.campus.ui.theme.*
import com.markit.campus.viewmodel.MarkItUiState
import com.markit.campus.viewmodel.MarkItViewModel
import java.io.ByteArrayOutputStream
import java.util.Locale

@Composable
fun AdminPortalScreen(
    ui: MarkItUiState,
    vm: MarkItViewModel,
    selectedTab: Int = 0,
    onTabChange: (Int) -> Unit = {},
    showBottomBar: Boolean = true
) {
    val bottomTabs = listOf(
        Triple(0, "Home", Icons.Rounded.Dashboard),
        Triple(1, "Today", Icons.Rounded.FactCheck),
        Triple(2, "Yearly", Icons.Rounded.BarChart),
        Triple(5, "Users", Icons.Rounded.Badge),
        Triple(6, "Leaves", Icons.Rounded.EventAvailable)
    )

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            if (showBottomBar) {
                NavigationBar(
                    containerColor = SidebarDarkBlue,
                    contentColor = SidebarYellowActive
                ) {
                    bottomTabs.forEach { (idx, label, icon) ->
                        NavigationBarItem(
                            selected = selectedTab == idx,
                            onClick = { onTabChange(idx) },
                            icon = { Icon(icon, contentDescription = label) },
                            label = { Text(label, maxLines = 1) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = SidebarYellowActive,
                                selectedTextColor = SidebarYellowActive,
                                indicatorColor = SidebarActiveGlass,
                                unselectedIconColor = SidebarTextMuted,
                                unselectedTextColor = SidebarTextMuted
                            )
                        )
                    }
                }
            }
        }
    ) { padding ->
        Column(modifier = Modifier.fillMaxSize().padding(padding)) {
            if (selectedTab == 0 || selectedTab == 1) {
                DateSelectorBar(
                    selectedDate = ui.selectedDate,
                    availableDates = ui.availableDates,
                    onSelectDate = { vm.selectDate(it) }
                )
            }

            when (selectedTab) {
                0 -> AdminOverviewTab(ui, vm, onTabChange)
                1 -> AdminClassesTab(ui, vm)
                2 -> AdminYearlyAttendanceTab(ui, vm)
                3 -> AdminClassTeachersTab(ui, vm)
                4 -> AdminClassSubjectsTab(ui, vm)
                5 -> AdminUsersTab(ui, vm)
                6 -> AdminLeavesAndActivityTab(ui, vm)
                7 -> AdminAnnouncementsTab(ui, vm)
                else -> LazyColumn(contentPadding = PaddingValues(16.dp)) {
                    item { LockedModulesGrid(onOpenModule = { vm.openLockedModule(it) }) }
                }
            }
        }
    }
}

@Composable
fun DateSelectorBar(
    selectedDate: String,
    availableDates: List<String>,
    onSelectDate: (String) -> Unit
) {
    LazyRow(
        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        items(availableDates) { dKey ->
            FilterChip(
                selected = dKey == selectedDate,
                onClick = { onSelectDate(dKey) },
                label = { Text(dKey) },
                leadingIcon = if (dKey == selectedDate) {
                    { Icon(Icons.Rounded.CalendarToday, contentDescription = null, modifier = Modifier.size(16.dp)) }
                } else null
            )
        }
    }
}

@Composable
private fun AdminOverviewTab(
    ui: MarkItUiState,
    vm: MarkItViewModel,
    onTabChange: (Int) -> Unit
) {
    val context = LocalContext.current
    val markedClasses = ui.classes.filter { it.status == "marked" }
    val pendingClasses = ui.classes.filter { it.status != "marked" }
    val allMarkedStudents = markedClasses.flatMap { it.students }
    val presentCount = allMarkedStudents.count { it.status == AttendanceStatus.P }
    val absentCount = allMarkedStudents.count { it.status == AttendanceStatus.A }
    val leaveCount = allMarkedStudents.count { it.status == AttendanceStatus.L }
    val rate = if (allMarkedStudents.isNotEmpty()) (presentCount * 100.0 / allMarkedStudents.size) else 0.0
    val analytics = ui.yearAnalytics
    val pendingLeaves = ui.leaveRequests.count { it.status == "Pending" }
    val pendingResets = ui.passwordResetRequests.count { it.status == "Pending" }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Card(
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = CardDefaults.outlinedCardBorder()
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("Today's Attendance (${ui.selectedDate})", style = MaterialTheme.typography.labelMedium)
                            Text(
                                text = if (allMarkedStudents.isNotEmpty()) String.format(Locale.US, "%.1f%%", rate) else "—",
                                style = MaterialTheme.typography.headlineMedium,
                                color = MaterialTheme.colorScheme.primary,
                                fontWeight = FontWeight.Bold
                            )
                        }
                        FilledTonalButton(onClick = { vm.exportAttendanceExcel(context) }) {
                            Icon(Icons.Rounded.Download, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Excel")
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        StatChip("Submitted", "${markedClasses.size}/${ui.classes.size}", Modifier.weight(1f))
                        StatChip("Present", "$presentCount", Modifier.weight(1f))
                        StatChip("Absent", "$absentCount", Modifier.weight(1f))
                        StatChip("Leave", "$leaveCount", Modifier.weight(1f))
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        OutlinedButton(
                            onClick = { onTabChange(3) },
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(12.dp)
                        ) { Text("Class Teachers", maxLines = 1) }
                        OutlinedButton(
                            onClick = { onTabChange(4) },
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(12.dp)
                        ) { Text("Class Subjects", maxLines = 1) }
                    }
                    FilledTonalButton(
                        onClick = { onTabChange(7) },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Rounded.Campaign, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("School Announcements (${ui.announcements.size})")
                    }
                }
            }
        }

        if (pendingLeaves > 0 || pendingResets > 0) {
            item {
                Card(
                    modifier = Modifier.fillMaxWidth().clickable { onTabChange(6) },
                    shape = RoundedCornerShape(14.dp),
                    colors = CardDefaults.cardColors(containerColor = AmberWarning.copy(alpha = 0.14f))
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            "$pendingLeaves Leave Request(s) · $pendingResets Password Reset(s) waiting",
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.weight(1f)
                        )
                        Text("Open", color = NavyPrimary, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        if (analytics != null) {
            item {
                AttendanceWheelChart(
                    title = "School Yearly Attendance Wheel (${analytics.year})",
                    subtitle = "All day-wise marks across Nursery – Class 12",
                    present = analytics.overallPresent,
                    absent = analytics.overallAbsent,
                    leave = analytics.overallLeave
                )
            }
            item {
                MonthlyCatalogBarChart(
                    title = "Monthly Attendance Catalog (${analytics.year})",
                    subtitle = "Month-by-month attendance across the entire school (Jan – Dec)",
                    points = analytics.monthlyCatalog
                )
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    "Pending Class Teachers (${pendingClasses.size})",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold
                )
                if (pendingClasses.isNotEmpty()) {
                    Button(
                        onClick = { vm.broadcastReminder() },
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Rounded.NotificationsActive, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Remind All")
                    }
                }
            }
        }

        if (pendingClasses.isEmpty()) {
            item {
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = EmeraldSoft.copy(alpha = 0.45f))
                ) {
                    Text(
                        "All classes have submitted attendance for ${ui.selectedDate}!",
                        modifier = Modifier.padding(16.dp),
                        fontWeight = FontWeight.SemiBold,
                        color = EmeraldSuccess
                    )
                }
            }
        } else {
            items(pendingClasses, key = { it.id }) { cls ->
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = CardDefaults.outlinedCardBorder()
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("${cls.gradeLabel} · Daily Roll Call", fontWeight = FontWeight.Bold)
                            Text(
                                "Class Teacher: ${cls.teacherName} (${cls.teacherId}) · ${cls.totalStudents} students",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        FilledTonalButton(onClick = { vm.nudgeTeacher(cls.id) }) {
                            Icon(Icons.Rounded.NotificationsActive, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Remind")
                        }
                    }
                }
            }
        }

        if (ui.watchlist.isNotEmpty()) {
            item {
                Text("Students Missing Multiple Days (${ui.watchlist.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            }
            items(ui.watchlist, key = { it.id }) { stu ->
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = CardDefaults.outlinedCardBorder()
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("${stu.name} (${stu.id})", fontWeight = FontWeight.Bold)
                            Text(
                                "${stu.gradeSection} · ${stu.consecutiveDays} days absent",
                                style = MaterialTheme.typography.bodySmall,
                                color = CrimsonAlert
                            )
                        }
                        OutlinedButton(
                            enabled = !stu.notified,
                            onClick = { vm.notifyWatchlistGuardian(stu.id) }
                        ) {
                            Text(if (stu.notified) "Parent Alerted" else "Alert Parent")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun StatChip(label: String, value: String, modifier: Modifier = Modifier) {
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(12.dp),
        color = MaterialTheme.colorScheme.surfaceVariant
    ) {
        Column(modifier = Modifier.padding(10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(value, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
            Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AdminClassesTab(ui: MarkItUiState, vm: MarkItViewModel) {
    val context = LocalContext.current
    var filterStatus by remember { mutableStateOf("all") }
    var inspectingClass by remember { mutableStateOf<ClassSection?>(null) }

    val filtered = ui.classes.filter {
        when (filterStatus) {
            "marked" -> it.status == "marked"
            "pending" -> it.status != "marked"
            else -> true
        }
    }

    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Today's Class Attendance", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                OutlinedButton(onClick = { vm.exportAttendanceExcel(context) }) {
                    Icon(Icons.Rounded.Download, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Excel")
                }
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("all" to "All Classes", "marked" to "Submitted", "pending" to "Pending").forEach { (id, label) ->
                    FilterChip(
                        selected = filterStatus == id,
                        onClick = { filterStatus = id },
                        label = { Text(label) }
                    )
                }
            }
        }
        items(filtered, key = { it.id }) { cls ->
            val p = cls.students.count { it.status == AttendanceStatus.P }
            val a = cls.students.count { it.status == AttendanceStatus.A }
            val l = cls.students.count { it.status == AttendanceStatus.L }
            Card(
                modifier = Modifier.fillMaxWidth().clickable { inspectingClass = cls },
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = CardDefaults.outlinedCardBorder()
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("${cls.gradeLabel} · Daily Attendance", fontWeight = FontWeight.Bold)
                        AssistChip(
                            onClick = { inspectingClass = cls },
                            label = {
                                Text(if (cls.status == "marked") "Submitted ${cls.submittedTime ?: ""}" else "Pending")
                            }
                        )
                    }
                    Text(
                        "Class Teacher: ${cls.teacherName} (${cls.teacherId}) · ${cls.room}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        "Present: $p · Absent: $a · Leave: $l (Tap to open student list)",
                        style = MaterialTheme.typography.labelMedium
                    )
                }
            }
        }
    }

    inspectingClass?.let { cls ->
        ModalBottomSheet(onDismissRequest = { inspectingClass = null }) {
            Column(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text("${cls.gradeLabel} Students (${ui.selectedDate})", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                Text("Class Teacher: ${cls.teacherName} · ${cls.students.size} students", style = MaterialTheme.typography.bodySmall)
                LazyColumn(
                    modifier = Modifier.heightIn(max = 420.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    items(cls.students, key = { it.id }) { stu ->
                        Card(
                            shape = RoundedCornerShape(12.dp),
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(12.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${stu.name} (${stu.id})", fontWeight = FontWeight.SemiBold)
                                    val note = stu.leaveReason ?: stu.remark
                                    if (!note.isNullOrBlank()) {
                                        Text(note, style = MaterialTheme.typography.labelSmall, color = AmberWarning)
                                    }
                                }
                                Text(
                                    text = when (stu.status) {
                                        AttendanceStatus.P -> "Present"
                                        AttendanceStatus.A -> "Absent"
                                        AttendanceStatus.L -> "Leave"
                                    },
                                    fontWeight = FontWeight.Bold,
                                    color = when (stu.status) {
                                        AttendanceStatus.P -> EmeraldSuccess
                                        AttendanceStatus.A -> CrimsonAlert
                                        AttendanceStatus.L -> AmberWarning
                                    }
                                )
                            }
                        }
                    }
                }
                Spacer(Modifier.height(16.dp))
            }
        }
    }
}

@Composable
private fun AdminYearlyAttendanceTab(ui: MarkItUiState, vm: MarkItViewModel) {
    val analytics = ui.yearAnalytics
    var viewMode by remember { mutableStateOf("by_class") } // "by_class" | "by_student"
    var selectedClassFilter by remember { mutableStateOf("ALL") }
    var studentQuery by remember { mutableStateOf("") }
    var pickedStudentId by remember { mutableStateOf<String?>(null) }

    if (analytics == null) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator()
        }
        return
    }

    val classObj = analytics.byClass.find { it.gradeName == selectedClassFilter }
    val filteredStudents = analytics.students.filter { stu ->
        val matchesClass = selectedClassFilter == "ALL" || stu.className == selectedClassFilter
        val matchesQuery = studentQuery.isBlank() ||
            stu.studentName.contains(studentQuery, ignoreCase = true) ||
            stu.studentId.contains(studentQuery, ignoreCase = true)
        matchesClass && matchesQuery
    }
    val selectedStudent = analytics.students.find { it.studentId == pickedStudentId }
        ?: filteredStudents.firstOrNull()

    val wheelPresent = when {
        viewMode == "by_student" && selectedStudent != null -> selectedStudent.presentDays
        selectedClassFilter != "ALL" && classObj != null -> classObj.presentMarks
        else -> analytics.overallPresent
    }
    val wheelAbsent = when {
        viewMode == "by_student" && selectedStudent != null -> selectedStudent.absentDays
        selectedClassFilter != "ALL" && classObj != null -> classObj.absentMarks
        else -> analytics.overallAbsent
    }
    val wheelLeave = when {
        viewMode == "by_student" && selectedStudent != null -> selectedStudent.leaveDays
        selectedClassFilter != "ALL" && classObj != null -> classObj.leaveMarks
        else -> analytics.overallLeave
    }
    val barPoints = if (viewMode == "by_student" && selectedStudent != null) {
        selectedStudent.monthlyCatalog
    } else analytics.monthlyCatalog

    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Text(
                "Yearly Day-Wise Attendance (${analytics.year})",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold
            )
            Text(
                "Check attendance for the full year by Class or by individual Student, including accepted leaves and remaining leave quota.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        if (analytics.availableYears.size > 1) {
            item {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(analytics.availableYears) { yr ->
                        FilterChip(
                            selected = yr == analytics.year,
                            onClick = { vm.setSelectedYear(yr) },
                            label = { Text("$yr") }
                        )
                    }
                }
            }
        }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(
                    selected = viewMode == "by_class",
                    onClick = { viewMode = "by_class" },
                    label = { Text("By Class") },
                    leadingIcon = { Icon(Icons.Rounded.Class, contentDescription = null, modifier = Modifier.size(16.dp)) }
                )
                FilterChip(
                    selected = viewMode == "by_student",
                    onClick = { viewMode = "by_student" },
                    label = { Text("By Student") },
                    leadingIcon = { Icon(Icons.Rounded.PersonSearch, contentDescription = null, modifier = Modifier.size(16.dp)) }
                )
            }
        }

        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    FilterChip(
                        selected = selectedClassFilter == "ALL",
                        onClick = { selectedClassFilter = "ALL" },
                        label = { Text("All Classes") }
                    )
                }
                items(GRADE_CATALOG) { g ->
                    FilterChip(
                        selected = selectedClassFilter == g.name,
                        onClick = { selectedClassFilter = g.name },
                        label = { Text(g.name) }
                    )
                }
            }
        }

        if (viewMode == "by_student") {
            item {
                OutlinedTextField(
                    value = studentQuery,
                    onValueChange = { studentQuery = it },
                    placeholder = { Text("Search student ID or name...") },
                    leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(14.dp)
                )
            }
            if (filteredStudents.isNotEmpty()) {
                item {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(filteredStudents.take(25), key = { it.studentId }) { stu ->
                            FilterChip(
                                selected = selectedStudent?.studentId == stu.studentId,
                                onClick = { pickedStudentId = stu.studentId },
                                label = { Text("${stu.studentName} (${stu.studentId})") }
                            )
                        }
                    }
                }
            }
        }

        item {
            AttendanceWheelChart(
                title = if (viewMode == "by_student" && selectedStudent != null)
                    "${selectedStudent.studentName} — Wheel Summary"
                else if (selectedClassFilter == "ALL") "All Classes — Wheel Summary"
                else "$selectedClassFilter — Wheel Summary",
                subtitle = "Share of Present Days vs Absent/Holidays vs Leaves (${analytics.year})",
                present = wheelPresent,
                absent = wheelAbsent,
                leave = wheelLeave
            )
        }

        item {
            MonthlyCatalogBarChart(
                title = "Monthly Attendance Catalog (${analytics.year})",
                subtitle = "Jan – Dec day-wise attendance breakdown",
                points = barPoints
            )
        }

        if (viewMode == "by_class") {
            val classesToShow = if (selectedClassFilter == "ALL") analytics.byClass
            else analytics.byClass.filter { it.gradeName == selectedClassFilter }

            item {
                Text("Class-Wise Yearly Report", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            }
            items(classesToShow, key = { it.gradeCode }) { cls ->
                Card(
                    shape = RoundedCornerShape(14.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = CardDefaults.outlinedCardBorder()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("${cls.gradeName} (${cls.totalStudents} students)", fontWeight = FontWeight.Bold)
                            Text(
                                String.format(Locale.US, "%.1f%%", cls.attendanceRate),
                                fontWeight = FontWeight.Bold,
                                color = if (cls.attendanceRate >= 75.0) EmeraldSuccess else CrimsonAlert
                            )
                        }
                        Text(
                            "Class Teacher: ${cls.classInchargeName}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Text(
                            "Present: ${cls.presentMarks} · Absent: ${cls.absentMarks} · Leave: ${cls.leaveMarks}",
                            style = MaterialTheme.typography.labelMedium
                        )
                    }
                }
            }
        } else if (selectedStudent != null) {
            item {
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = CardDefaults.outlinedCardBorder()
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            "${selectedStudent.studentName} (${selectedStudent.studentId})",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            "${selectedStudent.className} · Class Teacher: ${selectedStudent.classInchargeName}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        HorizontalDivider()
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                            StatChip("Present", "${selectedStudent.presentDays}d", Modifier.weight(1f))
                            StatChip("Absent", "${selectedStudent.absentDays}d", Modifier.weight(1f))
                            StatChip("Leaves Sent", "${selectedStudent.leaveRequestsSent}", Modifier.weight(1f))
                            StatChip("Left Quota", "${selectedStudent.remainingLeaves}/${selectedStudent.annualLeaveLimit}", Modifier.weight(1f))
                        }
                        Text(
                            "Accepted Leaves: ${selectedStudent.leaveApproved} · Rejected: ${selectedStudent.leaveRejected} · Pending: ${selectedStudent.leavePending}",
                            style = MaterialTheme.typography.labelMedium
                        )
                    }
                }
            }

            item {
                Text("Recent Daily Records", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            }
            items(selectedStudent.recentDays, key = { it.id }) { day ->
                Card(
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = CardDefaults.outlinedCardBorder()
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("${day.dateLabel} · ${day.dateKey}", fontWeight = FontWeight.SemiBold)
                            if (!day.note.isNullOrBlank()) {
                                Text(day.note, style = MaterialTheme.typography.labelSmall, color = EmeraldSuccess)
                            }
                        }
                        Text(
                            text = day.status,
                            fontWeight = FontWeight.Bold,
                            color = when (day.status) {
                                "Present" -> EmeraldSuccess
                                "Absent" -> CrimsonAlert
                                else -> AmberWarning
                            }
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun AdminClassTeachersTab(ui: MarkItUiState, vm: MarkItViewModel) {
    val teachers = ui.directory.filter { it.role == UserRole.teacher }
    var editingGrade by remember { mutableStateOf<ClassInchargeAssignment?>(null) }

    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            Column {
                Text("Class Teachers (Day-Wise Attendance)", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                Text(
                    "Each class has one Class Teacher who marks daily attendance once per day. Subject teachers do not mark attendance.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
        items(ui.classIncharges, key = { it.gradeCode }) { item ->
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = CardDefaults.outlinedCardBorder()
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("${item.gradeName} (${item.gradeCode}) · ${item.totalStudents} students", fontWeight = FontWeight.Bold)
                        Text(
                            "Incharge: ${item.teacherName} (${item.teacherId})",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.primary
                        )
                    }
                    FilledTonalButton(onClick = { editingGrade = item }) {
                        Text("Change")
                    }
                }
            }
        }
    }

    editingGrade?.let { grade ->
        AlertDialog(
            onDismissRequest = { editingGrade = null },
            title = { Text("Choose Class Teacher — ${grade.gradeName}") },
            text = {
                LazyColumn(modifier = Modifier.heightIn(max = 320.dp)) {
                    items(teachers, key = { it.id }) { t ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    vm.assignClassIncharge(grade.gradeCode, t.id)
                                    editingGrade = null
                                }
                                .padding(vertical = 10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text(t.name, fontWeight = FontWeight.SemiBold)
                                Text("${t.id} · ${t.subjectDetails ?: t.subject ?: "Faculty"}", style = MaterialTheme.typography.labelSmall)
                            }
                            if (t.id.equals(grade.teacherId, ignoreCase = true)) {
                                Icon(Icons.Rounded.Check, contentDescription = null, tint = EmeraldSuccess)
                            }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { editingGrade = null }) { Text("Close") }
            }
        )
    }
}

@Composable
private fun AdminClassSubjectsTab(ui: MarkItUiState, vm: MarkItViewModel) {
    val teachers = ui.directory.filter { it.role == UserRole.teacher }
    var selectedClass by remember { mutableStateOf("Nursery") }
    var subjectName by remember { mutableStateOf("") }
    var selectedTeacherId by remember(teachers) { mutableStateOf(teachers.firstOrNull()?.id ?: "teacher001") }
    var schedule by remember { mutableStateOf("Mon – Fri · 09:00 AM") }
    var room by remember { mutableStateOf("Room 101") }
    var showTeacherPicker by remember { mutableStateOf(false) }

    val pickedTeacherName = teachers.find { it.id == selectedTeacherId }?.name ?: selectedTeacherId

    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Column {
                Text("Class Subjects", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                Text(
                    "Adding a subject to a class automatically enrolls all active students of that class. Attendance remains day-wise only.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
        item {
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = CardDefaults.outlinedCardBorder()
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Add Subject to Class", fontWeight = FontWeight.Bold)
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(GRADE_CATALOG) { g ->
                            FilterChip(
                                selected = selectedClass == g.name,
                                onClick = { selectedClass = g.name },
                                label = { Text(g.name) }
                            )
                        }
                    }
                    OutlinedTextField(
                        value = subjectName,
                        onValueChange = { subjectName = it },
                        label = { Text("Subject Name (e.g. English Reading, Science)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedButton(
                        onClick = { showTeacherPicker = true },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text("Subject Teacher: $pickedTeacherName ($selectedTeacherId)")
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = schedule,
                            onValueChange = { schedule = it },
                            label = { Text("Time / Days") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = room,
                            onValueChange = { room = it },
                            label = { Text("Room") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Button(
                        enabled = subjectName.isNotBlank() && selectedTeacherId.isNotBlank(),
                        onClick = {
                            vm.createSubjectClass(selectedClass, subjectName.trim(), selectedTeacherId, schedule, room)
                            subjectName = ""
                        },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text("Create Subject & Enroll $selectedClass Students")
                    }
                }
            }
        }

        item {
            Text("Created Subjects (${ui.subjectClasses.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        }
        items(ui.subjectClasses, key = { it.id }) { sub ->
            Card(
                shape = RoundedCornerShape(14.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = CardDefaults.outlinedCardBorder()
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("${sub.className} · ${sub.subjectName}", fontWeight = FontWeight.Bold)
                        Text(
                            "Teacher: ${sub.teacherName} · ${sub.enrolledCount} students auto-enrolled",
                            style = MaterialTheme.typography.bodySmall
                        )
                        Text(
                            "${sub.schedule} · ${sub.room}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    IconButton(onClick = { vm.deleteSubjectClass(sub.id) }) {
                        Icon(Icons.Rounded.DeleteOutline, contentDescription = "Remove", tint = CrimsonAlert)
                    }
                }
            }
        }
    }

    if (showTeacherPicker) {
        AlertDialog(
            onDismissRequest = { showTeacherPicker = false },
            title = { Text("Select Subject Teacher") },
            text = {
                LazyColumn(modifier = Modifier.heightIn(max = 320.dp)) {
                    items(teachers, key = { it.id }) { t ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    selectedTeacherId = t.id
                                    showTeacherPicker = false
                                }
                                .padding(vertical = 10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("${t.name} (${t.id})")
                            if (t.id == selectedTeacherId) Icon(Icons.Rounded.Check, contentDescription = null)
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { showTeacherPicker = false }) { Text("Close") }
            }
        )
    }
}

@Composable
private fun AdminUsersTab(ui: MarkItUiState, vm: MarkItViewModel) {
    val context = LocalContext.current
    val clipboard = LocalClipboardManager.current
    var selectedFilter by remember { mutableStateOf("Nursery") } // "TEACHERS" or grade name
    var searchQuery by remember { mutableStateOf("") }
    var newId by remember { mutableStateOf("") }
    var newName by remember { mutableStateOf("") }
    var newRole by remember { mutableStateOf(UserRole.student) }
    var newPass by remember { mutableStateOf("") }
    var showCreateDialog by remember { mutableStateOf(false) }

    val matchingUsers = ui.directory.filter { u ->
        val groupMatch = if (selectedFilter == "TEACHERS") u.role == UserRole.teacher
        else (u.role == UserRole.student && u.className == selectedFilter)
        val queryMatch = searchQuery.isBlank() ||
            u.name.contains(searchQuery, ignoreCase = true) ||
            u.id.contains(searchQuery, ignoreCase = true)
        groupMatch && queryMatch
    }

    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Text("Users, IDs & Passwords", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        }
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    FilterChip(
                        selected = selectedFilter == "TEACHERS",
                        onClick = { selectedFilter = "TEACHERS" },
                        label = { Text("Teachers") }
                    )
                }
                items(GRADE_CATALOG) { g ->
                    FilterChip(
                        selected = g.name == selectedFilter,
                        onClick = { selectedFilter = g.name },
                        label = { Text(g.name) }
                    )
                }
            }
        }

        item {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = { Text("Search User ID or name...") },
                leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(14.dp)
            )
        }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                if (selectedFilter != "TEACHERS") {
                    Button(
                        onClick = { vm.issueAndShareClassExcel(context, selectedFilter) },
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Rounded.TableView, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Excel Sheet")
                    }
                    OutlinedButton(
                        onClick = { vm.promoteClass(selectedFilter) },
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Rounded.Upgrade, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Promote")
                    }
                } else {
                    Spacer(Modifier.weight(1f))
                }
                FilledTonalButton(onClick = { showCreateDialog = true }, shape = RoundedCornerShape(12.dp)) {
                    Icon(Icons.Rounded.PersonAdd, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Add User")
                }
            }
        }

        items(matchingUsers, key = { it.id }) { user ->
            Card(
                shape = RoundedCornerShape(14.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = CardDefaults.outlinedCardBorder()
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text("${user.name} · ${user.id}", fontWeight = FontWeight.Bold)
                        if (!user.nickname.isNullOrBlank()) {
                            Text("Nickname: ${user.nickname}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                        }
                        if (user.mustSetupProfile == true) {
                            Text(
                                "First Login Setup Pending",
                                style = MaterialTheme.typography.labelSmall,
                                color = AmberWarning,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                        Text(
                            "Class: ${user.className} · Status: ${if (user.isActive == false) "Inactive" else "Active"}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        val visiblePwd = user.assignedPassword ?: DEFAULT_RELATIVE_PASSWORD
                        Text(
                            "Password: $visiblePwd",
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.Bold,
                            color = NavyPrimary
                        )
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Row {
                            IconButton(onClick = {
                                val pwd = user.assignedPassword ?: DEFAULT_RELATIVE_PASSWORD
                                clipboard.setText(AnnotatedString("${user.id} / $pwd"))
                            }) {
                                Icon(Icons.Rounded.ContentCopy, contentDescription = "Copy ID & Password")
                            }
                            if (user.role != UserRole.admin) {
                                TextButton(onClick = { vm.resetUserPassword(user.id) }) {
                                    Text("Reset")
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showCreateDialog) {
        val targetClass = if (selectedFilter == "TEACHERS") "Nursery" else selectedFilter
        val schoolBasis = ui.currentUser.schoolPrefix?.takeIf { it.isNotBlank() }
            ?: ui.currentUser.schoolName?.takeIf { it.isNotBlank() }
            ?: "MarkIt"
        val digitsOnly = newId.filter { it.isDigit() }
        val previewFullId = formatSchoolUserId(
            schoolBasis,
            newRole,
            digitsOnly.toIntOrNull() ?: 1
        )
        val previewPrefix = previewFullId.take(2)
        AlertDialog(
            onDismissRequest = { showCreateDialog = false },
            title = { Text("Add Active User & Password") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(
                            selected = newRole == UserRole.student,
                            onClick = { newRole = UserRole.student },
                            label = { Text("Student") }
                        )
                        FilterChip(
                            selected = newRole == UserRole.teacher,
                            onClick = { newRole = UserRole.teacher },
                            label = { Text("Teacher") }
                        )
                    }
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = SidebarDarkBlue
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 8.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                "Auto Prefix: $previewPrefix",
                                color = Color.White,
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.SemiBold
                            )
                            Text(
                                "ID: $previewFullId",
                                color = SidebarYellowActive,
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                    OutlinedTextField(
                        value = newId,
                        onValueChange = { input -> newId = input.filter { it.isDigit() } },
                        label = { Text("Roll / ID Number Only (auto-assigns if blank)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true
                    )
                    OutlinedTextField(
                        value = newName,
                        onValueChange = { newName = it },
                        label = { Text("Full Name (Optional — students set Nickname on first login)") },
                        singleLine = true
                    )
                    OutlinedTextField(
                        value = newPass,
                        onValueChange = { newPass = it },
                        label = { Text("Password (default: academy123)") },
                        singleLine = true
                    )
                }
            },
            confirmButton = {
                Button(onClick = {
                    vm.provisionUser(
                        id = digitsOnly,
                        role = newRole,
                        name = newName.trim(),
                        className = targetClass,
                        password = newPass.ifBlank { DEFAULT_RELATIVE_PASSWORD },
                        subject = null,
                        guardianName = null,
                        guardianContact = null
                    )
                    showCreateDialog = false
                    newId = ""
                    newName = ""
                    newPass = ""
                }) { Text("Create & Activate") }
            },
            dismissButton = {
                TextButton(onClick = { showCreateDialog = false }) { Text("Cancel") }
            }
        )
    }

    ui.latestIssuedCredential?.let { cred ->
        AlertDialog(
            onDismissRequest = { vm.dismissIssuedCredential() },
            title = { Text("Login Details Ready") },
            text = {
                Text("User ID: ${cred.id}\nName: ${cred.name}\nClass: ${cred.className}\nPassword: ${cred.password}")
            },
            confirmButton = {
                Button(onClick = { vm.dismissIssuedCredential() }) { Text("Done") }
            }
        )
    }
}

@Composable
private fun AdminLeavesAndActivityTab(ui: MarkItUiState, vm: MarkItViewModel) {
    var limitInput by remember(ui.annualLeaveLimit) { mutableStateOf(ui.annualLeaveLimit.toString()) }

    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = CardDefaults.outlinedCardBorder()
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Yearly Leave Allowance Limit", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    Text(
                        "Set maximum leave days allowed per student per year. Accepted leaves automatically mark the student Present.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        OutlinedTextField(
                            value = limitInput,
                            onValueChange = { limitInput = it.filter { ch -> ch.isDigit() } },
                            label = { Text("Days / Year (1–60)") },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        Button(onClick = {
                            val num = limitInput.toIntOrNull()
                            if (num != null && num in 1..60) vm.setAnnualLeaveLimit(num)
                        }) { Text("Save Limit") }
                    }
                }
            }
        }

        if (ui.passwordResetRequests.isNotEmpty()) {
            item { Text("Password Reset Requests", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) }
            items(ui.passwordResetRequests, key = { it.id }) { req ->
                val sourceLabel = if (req.source == "login_side") "Requested from Login Screen" else "Requested from Inside App"
                Card(
                    shape = RoundedCornerShape(14.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = CardDefaults.outlinedCardBorder()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text("${req.userName} (${req.userId}) · ${req.userRole.name.uppercase()}", fontWeight = FontWeight.Bold)
                        Text(sourceLabel, style = MaterialTheme.typography.labelMedium, color = NavyPrimary)
                        if (!req.reason.isNullOrBlank()) {
                            Text(req.reason, style = MaterialTheme.typography.bodySmall)
                        }
                        if (req.status == "Pending") {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(
                                    onClick = { vm.resolvePasswordReset(req.id, "approve", DEFAULT_RELATIVE_PASSWORD) },
                                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldSuccess),
                                    modifier = Modifier.weight(1f)
                                ) { Text("Approve (academy123)") }
                                OutlinedButton(
                                    onClick = { vm.resolvePasswordReset(req.id, "reject") },
                                    colors = ButtonDefaults.outlinedButtonColors(contentColor = CrimsonAlert),
                                    modifier = Modifier.weight(1f)
                                ) { Text("Reject") }
                            }
                        } else {
                            Text("Status: ${req.status}${req.issuedPassword?.let { " · Password: $it" } ?: ""}", style = MaterialTheme.typography.labelSmall)
                        }
                    }
                }
            }
        }

        item { Text("Student Leave Requests (${ui.leaveRequests.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) }
        if (ui.leaveRequests.isEmpty()) {
            item {
                Card(shape = RoundedCornerShape(14.dp)) {
                    Text("No leave requests yet.", modifier = Modifier.padding(14.dp))
                }
            }
        } else {
            items(ui.leaveRequests, key = { it.id }) { req ->
                val pillColor = when (req.status) {
                    "Approved" -> EmeraldSuccess
                    "Rejected" -> CrimsonAlert
                    else -> AmberWarning
                }
                Card(
                    shape = RoundedCornerShape(14.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = CardDefaults.outlinedCardBorder()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("${req.studentName} (${req.studentId}) · ${req.gradeSection}", fontWeight = FontWeight.Bold)
                            Surface(shape = RoundedCornerShape(8.dp), color = pillColor.copy(alpha = 0.14f)) {
                                Text(
                                    text = when (req.status) {
                                        "Approved" -> "Accepted"
                                        "Rejected" -> "Declined"
                                        else -> req.status
                                    },
                                    color = pillColor,
                                    fontWeight = FontWeight.Bold,
                                    style = MaterialTheme.typography.labelSmall,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                )
                            }
                        }
                        Text("${req.type} Leave · ${req.fromDate} → ${req.toDate} (${req.days}d): ${req.reason}", style = MaterialTheme.typography.bodySmall)
                        if (req.annualUsedAfter != null && req.annualLimit != null) {
                            Text(
                                "Yearly Quota: ${req.annualUsedAfter} / ${req.annualLimit} days used",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        if (req.autoMarkedPresent == true || req.status == "Approved") {
                            Text(
                                "Student automatically marked Present for these dates",
                                style = MaterialTheme.typography.labelSmall,
                                color = EmeraldSuccess
                            )
                        }
                        if (req.status == "Pending") {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(
                                    onClick = { vm.updateLeaveStatus(req.id, "Approved") },
                                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldSuccess),
                                    modifier = Modifier.weight(1f)
                                ) { Text("Accept") }
                                OutlinedButton(
                                    onClick = { vm.updateLeaveStatus(req.id, "Rejected") },
                                    colors = ButtonDefaults.outlinedButtonColors(contentColor = CrimsonAlert),
                                    modifier = Modifier.weight(1f)
                                ) { Text("Reject") }
                            }
                        }
                    }
                }
            }
        }

        item { Text("Recent School Activity", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) }
        items(ui.auditEvents, key = { it.id }) { evt ->
            Card(
                shape = RoundedCornerShape(14.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = CardDefaults.outlinedCardBorder()
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(evt.title, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                        Text(evt.timestamp, style = MaterialTheme.typography.labelSmall)
                    }
                    Text("${evt.target} · ${evt.changeSummary}", style = MaterialTheme.typography.bodySmall)
                    Text("By ${evt.actor}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (!evt.acknowledged) {
                        TextButton(onClick = { vm.acknowledgeAudit(evt.id) }) { Text("Mark Seen") }
                    }
                }
            }
        }
    }
}

@Composable
private fun AdminAnnouncementsTab(ui: MarkItUiState, vm: MarkItViewModel) {
    val context = LocalContext.current
    var title by remember { mutableStateOf("") }
    var message by remember { mutableStateOf("") }
    var audience by remember { mutableStateOf("all") }
    var showAsPopup by remember { mutableStateOf(true) }
    var imageDataUrl by remember { mutableStateOf<String?>(null) }

    val imagePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        if (uri != null) {
            runCatching {
                context.contentResolver.openInputStream(uri)?.use { stream ->
                    val original = BitmapFactory.decodeStream(stream)
                    if (original != null) {
                        val maxDim = 1000
                        val scale = minOf(1f, maxDim.toFloat() / maxOf(original.width, original.height))
                        val scaled = if (scale < 1f) {
                            Bitmap.createScaledBitmap(
                                original,
                                (original.width * scale).toInt().coerceAtLeast(1),
                                (original.height * scale).toInt().coerceAtLeast(1),
                                true
                            )
                        } else {
                            original
                        }
                        val out = ByteArrayOutputStream()
                        scaled.compress(Bitmap.CompressFormat.JPEG, 82, out)
                        val b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
                        imageDataUrl = "data:image/jpeg;base64,$b64"
                    }
                }
            }
        }
    }

    val previewBitmap = rememberDecodedDataImage(imageDataUrl)

    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Column {
                Text("School Announcements & Alerts", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                Text(
                    "Launch important school notices, alert cards, or images to Teachers, Students, or Both — also triggers background device alerts.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        item {
            Card(
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = CardDefaults.outlinedCardBorder()
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Audience", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("all" to "Both", "teachers" to "Teachers", "students" to "Students").forEach { (key, label) ->
                            FilterChip(
                                selected = audience == key,
                                onClick = { audience = key },
                                label = { Text(label) }
                            )
                        }
                    }

                    OutlinedTextField(
                        value = title,
                        onValueChange = { title = it },
                        label = { Text("Announcement Title") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = message,
                        onValueChange = { message = it },
                        label = { Text("Message / Circular Details") },
                        minLines = 3,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        OutlinedButton(
                            onClick = { imagePicker.launch("image/*") },
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Icon(Icons.Rounded.Image, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(if (imageDataUrl != null) "Change Image" else "Attach Image (Optional)")
                        }
                        if (imageDataUrl != null) {
                            TextButton(onClick = { imageDataUrl = null }) {
                                Text("Remove", color = CrimsonAlert)
                            }
                        }
                    }

                    if (previewBitmap != null) {
                        Image(
                            bitmap = previewBitmap,
                            contentDescription = "Announcement attachment preview",
                            contentScale = ContentScale.Fit,
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(max = 200.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(MaterialTheme.colorScheme.surfaceVariant)
                        )
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Show Center Alert Card", fontWeight = FontWeight.SemiBold)
                            Text(
                                "Displays centered alert modal with school logo when targeted users open the app.",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Switch(checked = showAsPopup, onCheckedChange = { showAsPopup = it })
                    }

                    Button(
                        enabled = title.isNotBlank() && message.isNotBlank(),
                        onClick = {
                            vm.createAnnouncement(
                                title = title,
                                message = message,
                                imageUrl = imageDataUrl,
                                targetAudience = audience,
                                showAsPopup = showAsPopup
                            )
                            title = ""
                            message = ""
                            imageDataUrl = null
                        },
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Rounded.Campaign, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("Publish Announcement & Notify")
                    }
                }
            }
        }

        item {
            Text(
                "Published Announcements (${ui.announcements.size})",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )
        }

        if (ui.announcements.isEmpty()) {
            item {
                Card(shape = RoundedCornerShape(14.dp)) {
                    Text(
                        "No announcements published yet.",
                        modifier = Modifier.padding(16.dp),
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }
        } else {
            items(ui.announcements, key = { it.id }) { ann ->
                SchoolAnnouncementCard(
                    announcement = ann,
                    currentUserId = ui.currentUser.id,
                    fallbackSchoolName = ui.currentUser.schoolName,
                    fallbackSchoolLogo = ui.currentUser.schoolLogo,
                    onDelete = { vm.deleteAnnouncement(ann.id) }
                )
            }
        }
    }
}

