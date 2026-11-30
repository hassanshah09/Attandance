package com.markit.campus.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.markit.campus.model.*
import com.markit.campus.ui.theme.*
import com.markit.campus.viewmodel.MarkItUiState
import com.markit.campus.viewmodel.MarkItViewModel
import java.util.Locale

@Composable
fun AdminPortalScreen(
    ui: MarkItUiState,
    vm: MarkItViewModel,
    selectedTab: Int = 0,
    onTabChange: (Int) -> Unit = {},
    showBottomBar: Boolean = true
) {
    val tabs = listOf("Overview", "Classes", "IDs & Excel", "Roster", "Audit")

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            if (showBottomBar) {
                NavigationBar(
                    containerColor = SidebarDarkBlue,
                    contentColor = SidebarYellowActive
                ) {
                    val icons = listOf(
                        Icons.Rounded.Dashboard,
                        Icons.Rounded.FactCheck,
                        Icons.Rounded.Badge,
                        Icons.Rounded.SwapHoriz,
                        Icons.Rounded.History
                    )
                    tabs.forEachIndexed { idx, label ->
                        NavigationBarItem(
                            selected = selectedTab == idx,
                            onClick = { onTabChange(idx) },
                            icon = { Icon(icons[idx], contentDescription = label) },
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
            DateSelectorBar(
                selectedDate = ui.selectedDate,
                availableDates = ui.availableDates,
                onSelectDate = { vm.selectDate(it) }
            )

            when (selectedTab) {
                0 -> AdminOverviewTab(ui, vm)
                1 -> AdminClassesTab(ui, vm)
                2 -> AdminDirectoryTab(ui, vm)
                3 -> AdminRosterTab(ui, vm)
                4 -> AdminAuditTab(ui, vm)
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
private fun AdminOverviewTab(ui: MarkItUiState, vm: MarkItViewModel) {
    val context = LocalContext.current
    val markedClasses = ui.classes.filter { it.status == "marked" }
    val pendingClasses = ui.classes.filter { it.status != "marked" }
    val allMarkedStudents = markedClasses.flatMap { it.students }
    val presentCount = allMarkedStudents.count { it.status == AttendanceStatus.P }
    val absentCount = allMarkedStudents.count { it.status == AttendanceStatus.A }
    val leaveCount = allMarkedStudents.count { it.status == AttendanceStatus.L }
    val rate = if (allMarkedStudents.isNotEmpty()) (presentCount * 100.0 / allMarkedStudents.size) else 0.0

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
                            Text("Campus Attendance (${ui.selectedDate})", style = MaterialTheme.typography.labelMedium)
                            Text(
                                text = if (allMarkedStudents.isNotEmpty()) String.format(Locale.US, "%.1f%%", rate) else "—",
                                style = MaterialTheme.typography.headlineMedium,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                        FilledTonalButton(onClick = { vm.exportAttendanceExcel(context) }) {
                            Icon(Icons.Rounded.Download, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Excel")
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        StatChip("Classes", "${markedClasses.size}/${ui.classes.size}", Modifier.weight(1f))
                        StatChip("Present", "$presentCount", Modifier.weight(1f))
                        StatChip("Absent", "$absentCount", Modifier.weight(1f))
                        StatChip("Leave", "$leaveCount", Modifier.weight(1f))
                    }
                }
            }
        }

        if (ui.dailyTrend.isNotEmpty()) {
            item {
                Card(
                    shape = RoundedCornerShape(18.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = CardDefaults.outlinedCardBorder()
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("Recorded Days Trend", style = MaterialTheme.typography.titleMedium)
                        Row(
                            modifier = Modifier.fillMaxWidth().height(92.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.Bottom
                        ) {
                            ui.dailyTrend.forEach { pt ->
                                val barFraction = (pt.rate / 100.0).toFloat().coerceIn(0.12f, 1f)
                                Column(
                                    modifier = Modifier
                                        .weight(1f)
                                        .clip(RoundedCornerShape(8.dp))
                                        .clickable { vm.selectDate(pt.dateKey) },
                                    horizontalAlignment = Alignment.CenterHorizontally
                                ) {
                                    Text(
                                        "${pt.rate.toInt()}%",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    Box(
                                        modifier = Modifier
                                            .fillMaxWidth(0.65f)
                                            .height((54 * barFraction).dp)
                                            .clip(RoundedCornerShape(topStart = 6.dp, topEnd = 6.dp))
                                            .background(
                                                if (pt.dateKey == ui.selectedDate) GoldAccent else NavyPrimary
                                            )
                                    )
                                    Text(pt.day, style = MaterialTheme.typography.labelSmall)
                                }
                            }
                        }
                    }
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    "Pending Sections (${pendingClasses.size})",
                    style = MaterialTheme.typography.titleMedium
                )
                if (pendingClasses.isNotEmpty()) {
                    Button(
                        onClick = { vm.broadcastReminder() },
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Rounded.NotificationsActive, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Broadcast Remind")
                    }
                }
            }
        }

        if (pendingClasses.isEmpty()) {
            item {
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = EmeraldSoft.copy(alpha = 0.4f))
                ) {
                    Text(
                        "All sections submitted for ${ui.selectedDate}!",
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
                            Text("${cls.gradeLabel} · ${cls.subject}", fontWeight = FontWeight.Bold)
                            Text(
                                "${cls.teacherName} (${cls.teacherId}) · ${cls.totalStudents} students",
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
                Text("Shortage Watchlist (${ui.watchlist.size})", style = MaterialTheme.typography.titleMedium)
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
                                "${stu.gradeSection} · ${stu.consecutiveDays}d absent",
                                style = MaterialTheme.typography.bodySmall,
                                color = CrimsonAlert
                            )
                        }
                        OutlinedButton(
                            enabled = !stu.notified,
                            onClick = { vm.notifyWatchlistGuardian(stu.id) }
                        ) {
                            Text(if (stu.notified) "Notified" else "Alert Guardian")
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
                Text("Per-Day Class Breakdown", style = MaterialTheme.typography.titleLarge)
                OutlinedButton(onClick = { vm.exportAttendanceExcel(context) }) {
                    Icon(Icons.Rounded.Download, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Export CSV")
                }
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("all" to "All", "marked" to "Marked", "pending" to "Pending").forEach { (id, label) ->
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
                        Text("${cls.gradeLabel} · ${cls.subject}", fontWeight = FontWeight.Bold)
                        AssistChip(
                            onClick = { inspectingClass = cls },
                            label = {
                                Text(if (cls.status == "marked") "Marked ${cls.submittedTime ?: ""}" else "Pending")
                            }
                        )
                    }
                    Text(
                        "${cls.teacherName} (${cls.teacherId}) · ${cls.room} · ${cls.timeRange}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        "Present: $p  ·  Absent: $a  ·  Leave: $l  (Tap to view students)",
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
                Text("${cls.gradeLabel} Roster (${ui.selectedDate})", style = MaterialTheme.typography.titleLarge)
                Text("${cls.teacherName} · ${cls.students.size} students", style = MaterialTheme.typography.bodySmall)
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
                                    if (!stu.leaveReason.isNullOrBlank()) {
                                        Text(stu.leaveReason, style = MaterialTheme.typography.labelSmall, color = AmberWarning)
                                    }
                                }
                                Text(
                                    text = stu.status.name,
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
private fun AdminDirectoryTab(ui: MarkItUiState, vm: MarkItViewModel) {
    val context = LocalContext.current
    var selectedGrade by remember { mutableStateOf("Nursery") }
    var searchQuery by remember { mutableStateOf("") }
    var newId by remember { mutableStateOf("") }
    var newName by remember { mutableStateOf("") }
    var newRole by remember { mutableStateOf(UserRole.student) }
    var newPass by remember { mutableStateOf("") }
    var showCreateDialog by remember { mutableStateOf(false) }

    val matchingUsers = ui.directory.filter { u ->
        val gradeMatch = if (u.role == UserRole.teacher) true else u.className == selectedGrade
        val queryMatch = searchQuery.isBlank() ||
            u.name.contains(searchQuery, ignoreCase = true) ||
            u.id.contains(searchQuery, ignoreCase = true)
        gradeMatch && queryMatch
    }

    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(GRADE_CATALOG) { g ->
                    FilterChip(
                        selected = g.name == selectedGrade,
                        onClick = { selectedGrade = g.name },
                        label = { Text(g.name) }
                    )
                }
            }
        }

        item {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = { Text("Search ID or name...") },
                leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(14.dp)
            )
        }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                Button(
                    onClick = { vm.issueAndShareClassExcel(context, selectedGrade) },
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Icon(Icons.Rounded.TableView, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Issue & Share Excel")
                }
                OutlinedButton(
                    onClick = { vm.promoteClass(selectedGrade) },
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Icon(Icons.Rounded.Upgrade, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Promote")
                }
                FilledTonalIconButton(onClick = { showCreateDialog = true }) {
                    Icon(Icons.Rounded.PersonAdd, contentDescription = "Add ID")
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
                    Column(modifier = Modifier.weight(1f)) {
                        Text("${user.name} (${user.id})", fontWeight = FontWeight.Bold)
                        Text(
                            "${user.className} · ${if (user.hasPassword) "Password Active" else "Pending Issue"}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    if (user.role != UserRole.admin) {
                        TextButton(onClick = { vm.resetUserPassword(user.id) }) {
                            Text(if (user.hasPassword) "Reset Pwd" else "Issue Pwd")
                        }
                    }
                }
            }
        }
    }

    if (showCreateDialog) {
        AlertDialog(
            onDismissRequest = { showCreateDialog = false },
            title = { Text("Create ID & Password") },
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
                    OutlinedTextField(
                        value = newId,
                        onValueChange = { newId = it },
                        label = { Text(if (newRole == UserRole.student) "ID (e.g. Std0005)" else "ID (e.g. teacher016)") },
                        singleLine = true
                    )
                    OutlinedTextField(
                        value = newName,
                        onValueChange = { newName = it },
                        label = { Text("Full Name") },
                        singleLine = true
                    )
                    OutlinedTextField(
                        value = newPass,
                        onValueChange = { newPass = it },
                        label = { Text("Password (blank = auto-generate)") },
                        singleLine = true
                    )
                }
            },
            confirmButton = {
                Button(onClick = {
                    vm.provisionUser(
                        id = newId.trim(),
                        role = newRole,
                        name = newName.trim(),
                        className = selectedGrade,
                        password = newPass.ifBlank { null },
                        subject = null,
                        guardianName = null,
                        guardianContact = null
                    )
                    showCreateDialog = false
                    newId = ""
                    newName = ""
                    newPass = ""
                }) { Text("Create") }
            },
            dismissButton = {
                TextButton(onClick = { showCreateDialog = false }) { Text("Cancel") }
            }
        )
    }

    ui.latestIssuedCredential?.let { cred ->
        AlertDialog(
            onDismissRequest = { vm.dismissIssuedCredential() },
            title = { Text("Credential Issued") },
            text = {
                Text("ID: ${cred.id}\nName: ${cred.name}\nClass: ${cred.className}\nPassword: ${cred.password}")
            },
            confirmButton = {
                Button(onClick = { vm.dismissIssuedCredential() }) { Text("Done") }
            }
        )
    }
}

@Composable
private fun AdminRosterTab(ui: MarkItUiState, vm: MarkItViewModel) {
    var editingTeacher by remember { mutableStateOf<TeacherAllocation?>(null) }
    var selectedCodes by remember { mutableStateOf<Set<String>>(emptySet()) }

    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            Text("Teacher Allocations", style = MaterialTheme.typography.titleLarge)
        }
        items(ui.teacherAllocations, key = { it.teacherId }) { t ->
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
                            Text("${t.name} (${t.teacherId})", fontWeight = FontWeight.Bold)
                            Text("${t.subject} · ${t.wing}", style = MaterialTheme.typography.bodySmall)
                        }
                        FilledTonalButton(onClick = {
                            selectedCodes = t.assignedSectionCodes.toSet()
                            editingTeacher = t
                        }) { Text("Edit & Publish") }
                    }
                    Text(
                        "Sections: ${t.assignedSectionCodes.joinToString(", ").ifBlank { "None assigned" }}",
                        style = MaterialTheme.typography.labelMedium
                    )
                }
            }
        }
    }

    editingTeacher?.let { teacher ->
        AlertDialog(
            onDismissRequest = { editingTeacher = null },
            title = { Text("Assign Sections — ${teacher.name}") },
            text = {
                LazyColumn(modifier = Modifier.heightIn(max = 320.dp)) {
                    items(GRADE_CATALOG) { g ->
                        val checked = selectedCodes.contains(g.code)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    selectedCodes = if (checked) selectedCodes - g.code else selectedCodes + g.code
                                }
                                .padding(vertical = 4.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Checkbox(
                                checked = checked,
                                onCheckedChange = {
                                    selectedCodes = if (it) selectedCodes + g.code else selectedCodes - g.code
                                }
                            )
                            Text("${g.name} (${g.code})")
                        }
                    }
                }
            },
            confirmButton = {
                Button(onClick = {
                    vm.assignTeacherSections(teacher.teacherId, selectedCodes.toList())
                    editingTeacher = null
                }) { Text("Publish Roster") }
            },
            dismissButton = {
                TextButton(onClick = { editingTeacher = null }) { Text("Cancel") }
            }
        )
    }
}

@Composable
private fun AdminAuditTab(ui: MarkItUiState, vm: MarkItViewModel) {
    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        if (ui.leaveRequests.isNotEmpty()) {
            item { Text("Student Leave Requests", style = MaterialTheme.typography.titleMedium) }
            items(ui.leaveRequests, key = { it.id }) { req ->
                Card(
                    shape = RoundedCornerShape(14.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = CardDefaults.outlinedCardBorder()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text("${req.studentName} (${req.studentId}) · ${req.type} Leave", fontWeight = FontWeight.Bold)
                        Text("${req.fromDate} → ${req.toDate} (${req.days}d): ${req.reason}", style = MaterialTheme.typography.bodySmall)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            AssistChip(onClick = {}, label = { Text(req.status) })
                            if (req.status == "Pending") {
                                Button(onClick = { vm.updateLeaveStatus(req.id, "Approved") }) {
                                    Text("Approve")
                                }
                            }
                        }
                    }
                }
            }
        }

        item { Text("Campus Audit Log", style = MaterialTheme.typography.titleMedium) }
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
                        TextButton(onClick = { vm.acknowledgeAudit(evt.id) }) { Text("Acknowledge") }
                    }
                }
            }
        }
    }
}
