package com.markit.campus.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.markit.campus.model.SchoolTenantRecord
import com.markit.campus.model.SuperAdminTotals
import com.markit.campus.ui.theme.*
import com.markit.campus.viewmodel.MarkItUiState
import com.markit.campus.viewmodel.MarkItViewModel
import java.net.URLEncoder
import java.time.Instant

@Composable
fun SuperAdminPortalScreen(
    ui: MarkItUiState,
    vm: MarkItViewModel,
    selectedTab: Int = 0,
    onTabChange: (Int) -> Unit = {},
    showBottomBar: Boolean = true
) {
    val bottomTabs = listOf(
        Triple(0, "Schools", Icons.Rounded.Domain),
        Triple(1, "Add School", Icons.Rounded.AddBusiness)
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
        Box(modifier = Modifier.fillMaxSize().padding(padding)) {
            when (selectedTab) {
                0 -> SuperAdminSchoolsTab(ui = ui, vm = vm, onSwitchToCreate = { onTabChange(1) })
                else -> SuperAdminCreateSchoolTab(vm = vm, onCreated = { onTabChange(0) })
            }
        }
    }
}

@Composable
private fun SuperAdminSchoolsTab(
    ui: MarkItUiState,
    vm: MarkItViewModel,
    onSwitchToCreate: () -> Unit
) {
    val overview = ui.superAdminOverview
    val schools = overview?.schools ?: emptyList()
    val totals = overview?.totals ?: SuperAdminTotals(totalSchools = schools.size)
    var schoolToDelete by remember { mutableStateOf<SchoolTenantRecord?>(null) }
    var schoolToLock by remember { mutableStateOf<SchoolTenantRecord?>(null) }
    var lockReasonInput by remember { mutableStateOf("") }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Card(
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = SidebarDarkBlue)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(18.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            text = "Multi-School Control",
                            style = MaterialTheme.typography.titleLarge,
                            color = Color.White,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "Create campuses, manage access plans & contact principals",
                            style = MaterialTheme.typography.bodySmall,
                            color = SidebarTextMuted
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        IconButton(onClick = { vm.refreshSuperAdminOverview() }) {
                            Icon(
                                Icons.Rounded.Refresh,
                                contentDescription = "Refresh",
                                tint = SidebarYellowActive
                            )
                        }
                        IconButton(onClick = onSwitchToCreate) {
                            Icon(
                                Icons.Rounded.AddCircle,
                                contentDescription = "Add School",
                                tint = SidebarYellowActive
                            )
                        }
                    }
                }
            }
        }

        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    SuperAdminStatCard(
                        label = "Total Schools",
                        value = totals.totalSchools.toString(),
                        accent = NavyPrimary,
                        modifier = Modifier.weight(1f)
                    )
                    SuperAdminStatCard(
                        label = "Active",
                        value = totals.activeSchools.toString(),
                        accent = EmeraldSuccess,
                        modifier = Modifier.weight(1f)
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    SuperAdminStatCard(
                        label = "Locked / Expired",
                        value = "${totals.lockedSchools} / ${totals.expiredSchools}",
                        accent = CrimsonAlert,
                        modifier = Modifier.weight(1f)
                    )
                    SuperAdminStatCard(
                        label = "Total Users",
                        value = "${totals.totalTeachers + totals.totalStudents}",
                        accent = AmberWarning,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }

        if (schools.isEmpty()) {
            item {
                Card(
                    shape = RoundedCornerShape(16.dp),
                    border = CardDefaults.outlinedCardBorder()
                ) {
                    Column(
                        modifier = Modifier.fillMaxWidth().padding(20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text(
                            text = "No school campuses registered yet.",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.SemiBold
                        )
                        Button(onClick = onSwitchToCreate) {
                            Icon(Icons.Rounded.AddBusiness, contentDescription = null)
                            Spacer(Modifier.width(8.dp))
                            Text("Add First School")
                        }
                    }
                }
            }
        } else {
            items(schools, key = { it.id }) { school ->
                SchoolTenantCard(
                    school = school,
                    onToggleLock = {
                        if (school.isLocked) {
                            vm.toggleSchoolLock(school.id, false)
                        } else {
                            lockReasonInput = school.lockReason?.takeIf { it.isNotBlank() }
                                ?: "Your school plan has expired or is locked. Contact Super Admin to recharge."
                            schoolToLock = school
                        }
                    },
                    onExtend30 = { vm.extendSchoolDays(school.id, 30) },
                    onDeleteRequest = { schoolToDelete = school }
                )
            }
        }
    }

    schoolToLock?.let { target ->
        AlertDialog(
            onDismissRequest = { schoolToLock = null },
            title = { Text("Lock ${target.name}") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "Blocking this school prevents its Admin, Teachers, and Students from signing in.",
                        style = MaterialTheme.typography.bodySmall
                    )
                    OutlinedTextField(
                        value = lockReasonInput,
                        onValueChange = { lockReasonInput = it },
                        label = { Text("Notice shown on login screen") },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        vm.toggleSchoolLock(target.id, true, lockReasonInput)
                        schoolToLock = null
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = CrimsonAlert)
                ) {
                    Text("Lock School")
                }
            },
            dismissButton = {
                TextButton(onClick = { schoolToLock = null }) { Text("Cancel") }
            }
        )
    }

    schoolToDelete?.let { target ->
        AlertDialog(
            onDismissRequest = { schoolToDelete = null },
            icon = { Icon(Icons.Rounded.Warning, contentDescription = null, tint = CrimsonAlert) },
            title = { Text("Delete ${target.name}?") },
            text = {
                Text("This permanently deletes the school campus, its Admin, all teachers, students, attendance records, and fees.")
            },
            confirmButton = {
                Button(
                    onClick = {
                        vm.deleteSchool(target.id)
                        schoolToDelete = null
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = CrimsonAlert)
                ) {
                    Text("Delete Permanently")
                }
            },
            dismissButton = {
                TextButton(onClick = { schoolToDelete = null }) { Text("Cancel") }
            }
        )
    }
}

@Composable
private fun SuperAdminStatCard(
    label: String,
    value: String,
    accent: Color,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier,
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = CardDefaults.outlinedCardBorder()
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Text(
                text = value,
                style = MaterialTheme.typography.headlineMedium,
                color = accent,
                fontWeight = FontWeight.Bold
            )
        }
    }
}

@Composable
private fun SchoolTenantCard(
    school: SchoolTenantRecord,
    onToggleLock: () -> Unit,
    onExtend30: () -> Unit,
    onDeleteRequest: () -> Unit
) {
    val context = LocalContext.current
    val isExpired = remember(school.expiresAt) {
        val exp = school.expiresAt
        if (exp.isNullOrBlank()) false
        else runCatching { Instant.parse(exp).isBefore(Instant.now()) }.getOrDefault(false)
    }
    val statusLabel = when {
        school.isLocked -> "LOCKED"
        isExpired -> "EXPIRED"
        else -> "ACTIVE"
    }
    val statusBg = when {
        school.isLocked -> CrimsonSoft
        isExpired -> AmberSoft
        else -> EmeraldSoft
    }
    val statusInk = when {
        school.isLocked -> CrimsonAlert
        isExpired -> AmberWarning
        else -> EmeraldSuccess
    }

    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = CardDefaults.outlinedCardBorder()
    ) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = school.name,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "${school.code} · Principal: ${school.principalName}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Surface(shape = RoundedCornerShape(8.dp), color = statusBg) {
                    Text(
                        text = statusLabel,
                        color = statusInk,
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                    )
                }
            }

            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                    text = "Admin ID: ${school.adminId}${school.adminEmail?.takeIf { it.isNotBlank() && !it.equals(school.adminId, ignoreCase = true) }?.let { " ($it)" } ?: ""}",
                    style = MaterialTheme.typography.bodySmall
                )
                if (!school.adminPhone.isNullOrBlank()) {
                    Text(
                        text = "WhatsApp: ${school.adminPhone}",
                        style = MaterialTheme.typography.bodySmall,
                        color = EmeraldSuccess,
                        fontWeight = FontWeight.SemiBold
                    )
                }
                Text(
                    text = "Plan: ${school.planType.uppercase()} · Expires: ${school.expiresAt?.take(10) ?: "Lifetime"}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Text(
                    text = "Teachers: ${school.teacherCount} · Students: ${school.studentCount}",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedButton(
                    onClick = onToggleLock,
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                ) {
                    Icon(
                        imageVector = if (school.isLocked) Icons.Rounded.LockOpen else Icons.Rounded.Lock,
                        contentDescription = null,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(Modifier.width(4.dp))
                    Text(if (school.isLocked) "Unlock" else "Lock")
                }

                FilledTonalButton(
                    onClick = onExtend30,
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                ) {
                    Text("+30d")
                }

                if (!school.adminPhone.isNullOrBlank()) {
                    val digits = school.adminPhone.filter { it.isDigit() }
                    val waNumber = if (digits.startsWith("0") && digits.length >= 10) "92${digits.drop(1)}" else digits
                    if (waNumber.isNotBlank()) {
                        FilledTonalButton(
                            onClick = {
                                val msg = URLEncoder.encode(
                                    "Hello ${school.principalName}, regarding ${school.name} (${school.code}) MarkIt portal.",
                                    "UTF-8"
                                )
                                val intent = Intent(
                                    Intent.ACTION_VIEW,
                                    Uri.parse("https://api.whatsapp.com/send?phone=$waNumber&text=$msg")
                                ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                                runCatching { context.startActivity(intent) }
                            },
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                        ) {
                            Icon(Icons.Rounded.Chat, contentDescription = "WhatsApp", modifier = Modifier.size(16.dp))
                        }
                    }
                }

                Spacer(Modifier.weight(1f))

                IconButton(onClick = onDeleteRequest) {
                    Icon(
                        imageVector = Icons.Rounded.DeleteOutline,
                        contentDescription = "Delete School",
                        tint = CrimsonAlert
                    )
                }
            }
        }
    }
}

@Composable
private fun SuperAdminCreateSchoolTab(
    vm: MarkItViewModel,
    onCreated: () -> Unit
) {
    var schoolName by remember { mutableStateOf("") }
    var principalName by remember { mutableStateOf("") }
    var adminIdOrEmail by remember { mutableStateOf("") }
    var adminPhone by remember { mutableStateOf("") }
    var adminPassword by remember { mutableStateOf("") }
    var planType by remember { mutableStateOf("yearly") }
    var customDaysText by remember { mutableStateOf("60") }

    val plans = listOf(
        "monthly" to "Monthly (30d)",
        "yearly" to "Yearly (365d)",
        "lifetime" to "Lifetime",
        "custom" to "Custom Days"
    )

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
                Column(
                    modifier = Modifier.fillMaxWidth().padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text(
                        text = "Add New School Campus",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "Enter an Admin Login ID (or optional email) and WhatsApp number. No email OTP required.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )

                    OutlinedTextField(
                        value = schoolName,
                        onValueChange = { schoolName = it },
                        label = { Text("School Name *") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = principalName,
                        onValueChange = { principalName = it },
                        label = { Text("Principal / Admin Name *") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = adminIdOrEmail,
                        onValueChange = { adminIdOrEmail = it },
                        label = { Text("Admin Login ID or Email *") },
                        supportingText = { Text("e.g. alnoor_admin or principal@school.edu") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = adminPhone,
                        onValueChange = { adminPhone = it },
                        label = { Text("Admin / Principal WhatsApp Number") },
                        placeholder = { Text("03001234567") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    OutlinedTextField(
                        value = adminPassword,
                        onValueChange = { adminPassword = it },
                        label = { Text("Admin Password (optional)") },
                        supportingText = { Text("Leave blank to use default password") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Text(
                        text = "Access Plan Duration",
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.SemiBold
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        plans.take(2).forEach { (key, label) ->
                            FilterChip(
                                selected = planType == key,
                                onClick = { planType = key },
                                label = { Text(label) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        plans.drop(2).forEach { (key, label) ->
                            FilterChip(
                                selected = planType == key,
                                onClick = { planType = key },
                                label = { Text(label) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }

                    if (planType == "custom") {
                        OutlinedTextField(
                            value = customDaysText,
                            onValueChange = { customDaysText = it.filter { ch -> ch.isDigit() } },
                            label = { Text("Custom Access Days") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    Button(
                        onClick = {
                            vm.createSchool(
                                name = schoolName,
                                adminIdOrEmail = adminIdOrEmail,
                                principalName = principalName,
                                adminPhone = adminPhone.ifBlank { null },
                                adminPassword = adminPassword.ifBlank { null },
                                planType = planType,
                                customDays = customDaysText.toIntOrNull(),
                                onSuccess = {
                                    schoolName = ""
                                    principalName = ""
                                    adminIdOrEmail = ""
                                    adminPhone = ""
                                    adminPassword = ""
                                    onCreated()
                                }
                            )
                        },
                        enabled = schoolName.trim().length >= 2 &&
                            principalName.trim().length >= 2 &&
                            adminIdOrEmail.trim().length >= 2,
                        modifier = Modifier.fillMaxWidth().height(50.dp),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Rounded.AddBusiness, contentDescription = null)
                        Spacer(Modifier.width(8.dp))
                        Text("Create School Campus", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}
