package com.markit.campus.ui.screens

import androidx.compose.foundation.Canvas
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
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.markit.campus.model.todayDateKey
import com.markit.campus.ui.theme.*
import com.markit.campus.viewmodel.MarkItUiState
import com.markit.campus.viewmodel.MarkItViewModel
import java.util.Locale

@Composable
fun StudentPortalScreen(
    ui: MarkItUiState,
    vm: MarkItViewModel,
    selectedTab: Int = 0,
    onTabChange: (Int) -> Unit = {},
    showBottomBar: Boolean = true
) {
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
                        icon = { Icon(Icons.Rounded.Home, contentDescription = "Home") },
                        label = { Text("Home") },
                        colors = navColors
                    )
                    NavigationBarItem(
                        selected = selectedTab == 1,
                        onClick = { onTabChange(1) },
                        icon = { Icon(Icons.Rounded.EventNote, contentDescription = "Leave") },
                        label = { Text("Leave") },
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
        Box(modifier = Modifier.fillMaxSize().padding(padding)) {
            when (selectedTab) {
                0 -> StudentDashboardTab(ui)
                1 -> StudentLeaveTab(ui, vm)
                2 -> StudentProfileTab(ui, vm)
            }
        }
    }
}

@Composable
private fun StudentDashboardTab(ui: MarkItUiState) {
    val present = ui.studentRecentDays.count { it.status == "Present" }
    val absent = ui.studentRecentDays.count { it.status == "Absent" }
    val leave = ui.studentRecentDays.count { it.status == "Late" }
    val total = present + absent + leave
    val rate = if (total > 0) (present * 100.0 / total) else 100.0
    val shortage = total > 0 && rate < 75.0
    val ringColor = if (shortage) CrimsonAlert else MaterialTheme.colorScheme.primary
    val trackColor = MaterialTheme.colorScheme.outline.copy(alpha = 0.4f)

    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Card(
                shape = RoundedCornerShape(20.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = CardDefaults.outlinedCardBorder()
            ) {
                Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("Hello, ${ui.currentUser.name}", style = MaterialTheme.typography.titleLarge)
                    Text(
                        "${ui.currentUser.className ?: ""} · ${ui.currentUser.id}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(16.dp)
                    ) {
                        Box(modifier = Modifier.size(84.dp), contentAlignment = Alignment.Center) {
                            Canvas(modifier = Modifier.fillMaxSize()) {
                                val stroke = Stroke(width = 14f, cap = StrokeCap.Round)
                                drawArc(
                                    color = trackColor,
                                    startAngle = -90f,
                                    sweepAngle = 360f,
                                    useCenter = false,
                                    style = stroke
                                )
                                drawArc(
                                    color = ringColor,
                                    startAngle = -90f,
                                    sweepAngle = ((rate / 100.0).toFloat().coerceIn(0f, 1f)) * 360f,
                                    useCenter = false,
                                    style = stroke
                                )
                            }
                            Text(
                                text = if (total > 0) String.format(Locale.US, "%.0f%%", rate) else "—",
                                fontWeight = FontWeight.Bold
                            )
                        }
                        Column {
                            Text(
                                text = if (total > 0) String.format(Locale.US, "%.1f%% Overall", rate)
                                else "No Sessions Marked Yet",
                                style = MaterialTheme.typography.titleLarge,
                                color = ringColor
                            )
                            Text(
                                "Present: $present · Absent: $absent · Leave: $leave",
                                style = MaterialTheme.typography.bodySmall
                            )
                        }
                    }
                }
            }
        }

        if (shortage) {
            item {
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = CrimsonSoft)
                ) {
                    Text(
                        "Shortage Alert: Below 75% threshold. Guardian & Admin notified.",
                        color = CrimsonAlert,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.padding(14.dp)
                    )
                }
            }
        }

        if (ui.studentSubjects.isNotEmpty()) {
            item { Text("Subject-Wise Standing", style = MaterialTheme.typography.titleMedium) }
            items(ui.studentSubjects, key = { it.subject }) { subj ->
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
                            Text(subj.subject, fontWeight = FontWeight.Bold)
                            Text(
                                String.format(Locale.US, "%.1f%% (%d/%d)", subj.percentage, subj.attended, subj.total),
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                        LinearProgressIndicator(
                            progress = { (subj.percentage / 100.0).toFloat().coerceIn(0f, 1f) },
                            modifier = Modifier.fillMaxWidth().height(6.dp)
                        )
                    }
                }
            }
        }

        item { Text("Recent Sessions", style = MaterialTheme.typography.titleMedium) }
        if (ui.studentRecentDays.isEmpty()) {
            item {
                Card(shape = RoundedCornerShape(14.dp)) {
                    Text(
                        "Attendance sessions appear here once your class teacher submits roll call.",
                        modifier = Modifier.padding(14.dp),
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }
        } else {
            items(ui.studentRecentDays, key = { it.id }) { day ->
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
                        Column {
                            Text("${day.subject} (${day.dateLabel})", fontWeight = FontWeight.Bold)
                            Text("${day.teacher} · ${day.period}", style = MaterialTheme.typography.bodySmall)
                        }
                        AssistChip(onClick = {}, label = { Text(day.status) })
                    }
                }
            }
        }
    }
}

@Composable
private fun StudentLeaveTab(ui: MarkItUiState, vm: MarkItViewModel) {
    var leaveType by remember { mutableStateOf("Sick") }
    var fromDate by remember { mutableStateOf(todayDateKey()) }
    var toDate by remember { mutableStateOf(todayDateKey()) }
    var reason by remember { mutableStateOf("") }

    val myLeaves = ui.leaveRequests.filter { it.studentId.equals(ui.currentUser.id, ignoreCase = true) }

    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Card(
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = CardDefaults.outlinedCardBorder()
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Apply for Leave", style = MaterialTheme.typography.titleLarge)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("Sick", "Family", "Other").forEach { type ->
                            FilterChip(
                                selected = leaveType == type,
                                onClick = { leaveType = type },
                                label = { Text(type) }
                            )
                        }
                    }
                    OutlinedTextField(
                        value = fromDate,
                        onValueChange = { fromDate = it },
                        label = { Text("From Date (YYYY-MM-DD)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = toDate,
                        onValueChange = { toDate = it },
                        label = { Text("To Date (YYYY-MM-DD)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = reason,
                        onValueChange = { reason = it },
                        label = { Text("Reason") },
                        minLines = 3,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Button(
                        onClick = {
                            vm.submitLeaveRequest(
                                type = leaveType,
                                fromDate = fromDate,
                                toDate = toDate,
                                days = 1,
                                reason = reason.ifBlank { "Leave requested by student" }
                            )
                            reason = ""
                        },
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(12.dp)
                    ) { Text("Submit Leave Request") }
                }
            }
        }

        item { Text("Submitted History", style = MaterialTheme.typography.titleMedium) }
        items(myLeaves, key = { it.id }) { req ->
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
                        Text("${req.type} Leave · ${req.fromDate}", fontWeight = FontWeight.Bold)
                        Text(req.reason, style = MaterialTheme.typography.bodySmall)
                    }
                    AssistChip(onClick = {}, label = { Text(req.status) })
                }
            }
        }
    }
}

@Composable
fun StudentProfileTab(ui: MarkItUiState, vm: MarkItViewModel) {
    var showPwdDialog by remember { mutableStateOf(false) }
    var newPwd by remember { mutableStateOf("") }
    val context = LocalContext.current
    val present = ui.studentRecentDays.count { it.status == "Present" }
    val absent = ui.studentRecentDays.count { it.status == "Absent" }
    val leave = ui.studentRecentDays.count { it.status == "Late" }
    val total = present + absent + leave
    val rate = if (total > 0) (present * 100.0 / total) else 100.0

    Column(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Card(
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = CardDefaults.outlinedCardBorder()
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(ui.currentUser.name, style = MaterialTheme.typography.titleLarge)
                Text("ID: ${ui.currentUser.id}", style = MaterialTheme.typography.bodyMedium)
                Text(
                    ui.currentUser.className ?: ui.currentUser.subtitle,
                    style = MaterialTheme.typography.bodySmall
                )
            }
        }

        if (ui.currentUser.role == com.markit.campus.model.UserRole.student) {
            OutlinedButton(
                onClick = { vm.shareStudentAttendanceCard(context, present, absent, leave, rate) },
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(Icons.Rounded.Download, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Download / Share Attendance Card")
            }
        }

        OutlinedButton(
            onClick = { showPwdDialog = true },
            modifier = Modifier.fillMaxWidth().height(48.dp),
            shape = RoundedCornerShape(12.dp)
        ) {
            Icon(Icons.Rounded.Key, contentDescription = null)
            Spacer(Modifier.width(8.dp))
            Text("Change Portal Password")
        }

        OutlinedButton(
            onClick = { vm.toggleTheme() },
            modifier = Modifier.fillMaxWidth().height(48.dp),
            shape = RoundedCornerShape(12.dp)
        ) {
            Icon(Icons.Rounded.Contrast, contentDescription = null)
            Spacer(Modifier.width(8.dp))
            Text(if (ui.darkTheme) "Switch to Light Theme" else "Switch to Dark Theme")
        }

        Button(
            onClick = { vm.logout() },
            colors = ButtonDefaults.buttonColors(containerColor = CrimsonAlert),
            modifier = Modifier.fillMaxWidth().height(48.dp),
            shape = RoundedCornerShape(12.dp)
        ) {
            Icon(Icons.Rounded.Logout, contentDescription = null)
            Spacer(Modifier.width(8.dp))
            Text("Sign Out")
        }
    }

    if (showPwdDialog) {
        AlertDialog(
            onDismissRequest = { showPwdDialog = false },
            title = { Text("Change Password") },
            text = {
                OutlinedTextField(
                    value = newPwd,
                    onValueChange = { newPwd = it },
                    label = { Text("New Password (min 6 chars)") },
                    singleLine = true
                )
            },
            confirmButton = {
                Button(
                    enabled = newPwd.length >= 6,
                    onClick = {
                        vm.changePassword(newPwd)
                        showPwdDialog = false
                        newPwd = ""
                    }
                ) { Text("Update") }
            },
            dismissButton = {
                TextButton(onClick = { showPwdDialog = false }) { Text("Cancel") }
            }
        )
    }
}
