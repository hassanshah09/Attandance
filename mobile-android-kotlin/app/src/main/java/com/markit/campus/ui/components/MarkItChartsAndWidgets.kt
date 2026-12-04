package com.markit.campus.ui.components

import android.graphics.BitmapFactory
import android.util.Base64
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.markit.campus.R
import com.markit.campus.model.*
import com.markit.campus.ui.theme.*
import com.markit.campus.viewmodel.MarkItUiState
import com.markit.campus.viewmodel.MarkItViewModel
import java.util.Locale

@Composable
fun AttendanceWheelChart(
    title: String,
    subtitle: String,
    present: Int,
    absent: Int,
    leave: Int,
    modifier: Modifier = Modifier
) {
    val total = present + absent + leave
    val rate = if (total > 0) (present * 100.0 / total) else 100.0
    val presentSweep = if (total > 0) (present.toFloat() / total) * 360f else 360f
    val absentSweep = if (total > 0) (absent.toFloat() / total) * 360f else 0f
    val leaveSweep = if (total > 0) (leave.toFloat() / total) * 360f else 0f

    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = CardDefaults.outlinedCardBorder()
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Column {
                Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                Text(
                    subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(18.dp)
            ) {
                Box(modifier = Modifier.size(116.dp), contentAlignment = Alignment.Center) {
                    val trackColor = MaterialTheme.colorScheme.surfaceVariant
                    Canvas(modifier = Modifier.fillMaxSize()) {
                        val stroke = Stroke(width = 22f, cap = StrokeCap.Butt)
                        if (total == 0) {
                            drawArc(
                                color = trackColor,
                                startAngle = -90f,
                                sweepAngle = 360f,
                                useCenter = false,
                                style = stroke
                            )
                        } else {
                            var start = -90f
                            if (presentSweep > 0f) {
                                drawArc(
                                    color = EmeraldSuccess,
                                    startAngle = start,
                                    sweepAngle = presentSweep,
                                    useCenter = false,
                                    style = stroke
                                )
                                start += presentSweep
                            }
                            if (absentSweep > 0f) {
                                drawArc(
                                    color = CrimsonAlert,
                                    startAngle = start,
                                    sweepAngle = absentSweep,
                                    useCenter = false,
                                    style = stroke
                                )
                                start += absentSweep
                            }
                            if (leaveSweep > 0f) {
                                drawArc(
                                    color = AmberWarning,
                                    startAngle = start,
                                    sweepAngle = leaveSweep,
                                    useCenter = false,
                                    style = stroke
                                )
                            }
                        }
                    }
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = if (total > 0) String.format(Locale.US, "%.0f%%", rate) else "—",
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "Present",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }

                Column(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    LegendRow("Present Days", "$present", EmeraldSuccess, total)
                    LegendRow("Absent / Holidays", "$absent", CrimsonAlert, total)
                    LegendRow("Leave Days", "$leave", AmberWarning, total)
                }
            }
        }
    }
}

@Composable
private fun LegendRow(label: String, value: String, color: Color, total: Int) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(10.dp)
                    .clip(CircleShape)
                    .background(color)
            )
            Text(label, style = MaterialTheme.typography.bodySmall)
        }
        val pct = if (total > 0) {
            val n = value.toIntOrNull() ?: 0
            " (${(n * 100 / total)}%)"
        } else ""
        Text(
            text = "$value$pct",
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight.Bold
        )
    }
}

@Composable
fun MonthlyCatalogBarChart(
    title: String,
    subtitle: String,
    points: List<MonthlyCatalogPoint>,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = CardDefaults.outlinedCardBorder()
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Column {
                Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                Text(
                    subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            if (points.isEmpty() || points.all { it.present + it.absent + it.leave == 0 }) {
                Text(
                    "Monthly bars will appear once daily attendance records are saved.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            } else {
                Row(
                    modifier = Modifier.fillMaxWidth().height(124.dp),
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                    verticalAlignment = Alignment.Bottom
                ) {
                    points.forEach { pt ->
                        val hasData = (pt.present + pt.absent + pt.leave) > 0
                        val barFraction = if (hasData) (pt.rate / 100.0).toFloat().coerceIn(0.14f, 1f) else 0.08f
                        Column(
                            modifier = Modifier.weight(1f),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.Bottom
                        ) {
                            Text(
                                text = if (hasData) "${pt.rate.toInt()}%" else "—",
                                fontSize = 9.sp,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1
                            )
                            Spacer(Modifier.height(2.dp))
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth(0.72f)
                                    .height((76f * barFraction).dp)
                                    .clip(RoundedCornerShape(topStart = 5.dp, topEnd = 5.dp))
                                    .background(
                                        when {
                                            !hasData -> MaterialTheme.colorScheme.surfaceVariant
                                            pt.rate >= 85.0 -> EmeraldSuccess
                                            pt.rate >= 70.0 -> NavyPrimary
                                            else -> CrimsonAlert
                                        }
                                    )
                            )
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = pt.label,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Medium,
                                maxLines = 1
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun LockedModulesGrid(
    onOpenModule: (LockedModuleItem) -> Unit,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("More School Features", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        Text(
            "These upcoming modules are locked right now. Tap any item to preview what is coming next.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        LOCKED_MODULES.forEach { mod ->
            Card(
                modifier = Modifier.fillMaxWidth().clickable { onOpenModule(mod) },
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = CardDefaults.outlinedCardBorder()
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        modifier = Modifier.weight(1f),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(40.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(MaterialTheme.colorScheme.surfaceVariant),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                Icons.Rounded.Lock,
                                contentDescription = null,
                                tint = NavyPrimary,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                mod.title,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                mod.subtitle,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                    AssistChip(onClick = { onOpenModule(mod) }, label = { Text("Soon") })
                }
            }
        }
    }
}

@Composable
fun ProfileEditorTab(ui: MarkItUiState, vm: MarkItViewModel) {
    val user = ui.currentUser
    var name by remember(user.id, user.name) { mutableStateOf(user.name) }
    var nickname by remember(user.id, user.nickname) { mutableStateOf(user.nickname ?: "") }
    var bio by remember(user.id, user.bio) { mutableStateOf(user.bio ?: "") }
    var subjectDetails by remember(user.id, user.subjectDetails) { mutableStateOf(user.subjectDetails ?: "") }
    var newPwd by remember { mutableStateOf("") }
    var showForgotDialog by remember { mutableStateOf(false) }

    val context = LocalContext.current
    val present = ui.studentYearSummary?.presentDays
        ?: ui.studentRecentDays.count { it.status == "Present" }
    val absent = ui.studentYearSummary?.absentDays
        ?: ui.studentRecentDays.count { it.status == "Absent" }
    val leave = ui.studentYearSummary?.leaveDays
        ?: ui.studentRecentDays.count { it.status == "Leave" || it.status == "Late" }
    val total = present + absent + leave
    val rate = if (total > 0) (present * 100.0 / total) else 100.0

    Column(
        modifier = Modifier.fillMaxSize().padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Card(
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = CardDefaults.outlinedCardBorder()
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(50.dp)
                            .clip(CircleShape)
                            .background(NavyPrimary),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = user.initials.ifBlank { "MK" },
                            color = GoldAccent,
                            fontWeight = FontWeight.Bold,
                            style = MaterialTheme.typography.titleMedium
                        )
                    }
                    Column {
                        Text(user.name, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                        if (!user.nickname.isNullOrBlank()) {
                            Text(
                                "Nickname: ${user.nickname}",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                        Text(
                            "ID: ${user.id} · ${user.className ?: user.subtitle}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }

                HorizontalDivider()

                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("Full Name") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = nickname,
                    onValueChange = { nickname = it },
                    label = { Text("Nickname (Optional)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                if (user.role == UserRole.teacher) {
                    OutlinedTextField(
                        value = subjectDetails,
                        onValueChange = { subjectDetails = it },
                        label = { Text("Subjects & Teaching Info") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
                OutlinedTextField(
                    value = bio,
                    onValueChange = { bio = it },
                    label = { Text("Short Intro / Bio") },
                    minLines = 2,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = newPwd,
                    onValueChange = { newPwd = it },
                    label = { Text("New Password (optional — removes old password)") },
                    visualTransformation = PasswordVisualTransformation(),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                Button(
                    onClick = {
                        vm.updateProfile(
                            name = name.trim(),
                            nickname = nickname.trim(),
                            bio = bio.trim(),
                            subjectDetails = if (user.role == UserRole.teacher) subjectDetails.trim() else null,
                            newPassword = newPwd.trim().ifBlank { null }
                        )
                        newPwd = ""
                    },
                    modifier = Modifier.fillMaxWidth().height(48.dp),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text("Save My Profile & Password")
                }
            }
        }

        if (user.role == UserRole.student) {
            OutlinedButton(
                onClick = { vm.shareStudentAttendanceCard(context, present, absent, leave, rate) },
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(Icons.Rounded.Download, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Download / Share My Attendance Card")
            }
        }

        OutlinedButton(
            onClick = { showForgotDialog = true },
            modifier = Modifier.fillMaxWidth().height(48.dp),
            shape = RoundedCornerShape(12.dp)
        ) {
            Icon(Icons.Rounded.HelpOutline, contentDescription = null)
            Spacer(Modifier.width(8.dp))
            Text("Forgot Password? Ask Admin")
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

    if (showForgotDialog) {
        var note by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = {
                vm.clearForgotStatus()
                showForgotDialog = false
            },
            title = { Text("Ask Admin to Reset Password") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "Admin will see this request came from inside your app (${user.id}).",
                        style = MaterialTheme.typography.bodySmall
                    )
                    OutlinedTextField(
                        value = note,
                        onValueChange = { note = it },
                        label = { Text("Reason (optional)") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (ui.forgotStatusMessage != null) {
                        Text(
                            ui.forgotStatusMessage,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.primary
                        )
                    }
                }
            },
            confirmButton = {
                Button(onClick = {
                    vm.submitForgotPassword(user.id, "inner_side", note.ifBlank { null })
                }) { Text("Send Request") }
            },
            dismissButton = {
                TextButton(onClick = {
                    vm.clearForgotStatus()
                    showForgotDialog = false
                }) { Text("Close") }
            }
        )
    }
}

@Composable
fun rememberDecodedDataImage(dataUri: String?): ImageBitmap? {
    return remember(dataUri) {
        if (dataUri.isNullOrBlank()) null
        else runCatching {
            val base64Part = if (dataUri.startsWith("data:", ignoreCase = true) && dataUri.contains(",")) {
                dataUri.substringAfter(",")
            } else {
                dataUri
            }
            val bytes = Base64.decode(base64Part, Base64.DEFAULT)
            BitmapFactory.decodeByteArray(bytes, 0, bytes.size)?.asImageBitmap()
        }.getOrNull()
    }
}

@Composable
fun SchoolLogoBadge(
    logoDataUri: String?,
    contentDescription: String = "School Logo",
    sizeDp: Dp = 44.dp,
    modifier: Modifier = Modifier
) {
    val decoded = rememberDecodedDataImage(logoDataUri)
    if (decoded != null) {
        Image(
            bitmap = decoded,
            contentDescription = contentDescription,
            contentScale = ContentScale.Crop,
            modifier = modifier
                .size(sizeDp)
                .clip(RoundedCornerShape(12.dp))
        )
    } else {
        Image(
            painter = painterResource(id = R.drawable.markit_logo),
            contentDescription = contentDescription,
            contentScale = ContentScale.Crop,
            modifier = modifier
                .size(sizeDp)
                .clip(RoundedCornerShape(12.dp))
        )
    }
}

@Composable
fun SchoolAnnouncementCard(
    announcement: SchoolAnnouncement,
    currentUserId: String,
    fallbackSchoolName: String? = null,
    fallbackSchoolLogo: String? = null,
    onAcknowledge: (() -> Unit)? = null,
    onDelete: (() -> Unit)? = null
) {
    val isAcked = announcement.acknowledgedBy.any { it.equals(currentUserId, ignoreCase = true) }
    val audienceLabel = when (announcement.targetAudience.lowercase(Locale.US)) {
        "teachers" -> "Teachers Only"
        "students" -> "Students Only"
        else -> "Teachers & Students"
    }
    val attachedBitmap = rememberDecodedDataImage(announcement.imageUrl)
    val schoolLabel = announcement.schoolName?.takeIf { it.isNotBlank() }
        ?: fallbackSchoolName?.takeIf { it.isNotBlank() }
        ?: "School Notice"
    val logoSource = announcement.schoolLogo?.takeIf { it.isNotBlank() } ?: fallbackSchoolLogo

    Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = CardDefaults.outlinedCardBorder()
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(SidebarDarkBlue)
                    .padding(horizontal = 14.dp, vertical = 12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        modifier = Modifier.weight(1f),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        SchoolLogoBadge(logoDataUri = logoSource, sizeDp = 38.dp)
                        Column {
                            Text(
                                text = schoolLabel,
                                color = Color.White,
                                fontWeight = FontWeight.Bold,
                                style = MaterialTheme.typography.labelLarge,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = "From ${announcement.createdByName} · $audienceLabel",
                                color = SidebarYellowActive,
                                style = MaterialTheme.typography.labelSmall,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                    if (onDelete != null) {
                        IconButton(onClick = onDelete) {
                            Icon(
                                imageVector = Icons.Rounded.DeleteOutline,
                                contentDescription = "Delete announcement",
                                tint = Color(0xFFFCA5A5)
                            )
                        }
                    }
                }
            }

            Column(
                modifier = Modifier.padding(horizontal = 14.dp, vertical = 4.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text(
                    text = announcement.title,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = announcement.message,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )

                if (attachedBitmap != null) {
                    Image(
                        bitmap = attachedBitmap,
                        contentDescription = announcement.title,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(max = 260.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(MaterialTheme.colorScheme.surfaceVariant)
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth().padding(bottom = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = announcement.createdAt,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    if (onAcknowledge != null && !isAcked) {
                        FilledTonalButton(onClick = onAcknowledge) {
                            Icon(Icons.Rounded.DoneAll, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Acknowledge")
                        }
                    } else if (isAcked) {
                        Text(
                            text = "Acknowledged",
                            style = MaterialTheme.typography.labelSmall,
                            color = EmeraldSuccess,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }
    }
}
