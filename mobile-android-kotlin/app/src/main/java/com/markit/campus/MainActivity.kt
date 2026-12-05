package com.markit.campus

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.markit.campus.fcm.MarkItNotificationHelper
import com.markit.campus.model.UserRole
import com.markit.campus.ui.components.SchoolLogoBadge
import com.markit.campus.ui.components.rememberDecodedDataImage
import com.markit.campus.ui.screens.AdminPortalScreen
import com.markit.campus.ui.screens.LoginScreen
import com.markit.campus.ui.screens.StudentPortalScreen
import com.markit.campus.ui.screens.SuperAdminPortalScreen
import com.markit.campus.ui.screens.TeacherPortalScreen
import com.markit.campus.ui.theme.*
import com.markit.campus.viewmodel.MarkItViewModel
import kotlinx.coroutines.launch
import java.util.Locale

data class SidebarNavItem(
    val index: Int,
    val label: String,
    val icon: ImageVector
)

class MainActivity : ComponentActivity() {
    @OptIn(ExperimentalMaterial3Api::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        MarkItNotificationHelper.ensureChannels(this)
        setContent {
            val vm: MarkItViewModel = viewModel()
            val ui by vm.ui.collectAsStateWithLifecycle()
            val snackbarHostState = remember { SnackbarHostState() }
            val context = LocalContext.current
            val drawerState = rememberDrawerState(initialValue = DrawerValue.Closed)
            val scope = rememberCoroutineScope()

            var superAdminTab by remember { mutableIntStateOf(0) }
            var adminTab by remember { mutableIntStateOf(0) }
            var teacherTab by remember { mutableIntStateOf(0) }
            var studentTab by remember { mutableIntStateOf(0) }
            var showNotificationsSheet by remember { mutableStateOf(false) }

            val notifLauncher = rememberLauncherForActivityResult(
                ActivityResultContracts.RequestPermission()
            ) { }

            LaunchedEffect(Unit) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    val granted = ContextCompat.checkSelfPermission(
                        context,
                        Manifest.permission.POST_NOTIFICATIONS
                    ) == PackageManager.PERMISSION_GRANTED
                    if (!granted) {
                        notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                    }
                }
            }

            LaunchedEffect(ui.toastMessage) {
                ui.toastMessage?.let { msg ->
                    snackbarHostState.showSnackbar(msg)
                    vm.clearToast()
                }
            }

            MarkItTheme(darkTheme = ui.darkTheme) {
                Box(modifier = Modifier.fillMaxSize()) {
                    if (!ui.isAuthenticated) {
                        Scaffold(snackbarHost = { SnackbarHost(snackbarHostState) }) { padding ->
                            Box(modifier = Modifier.fillMaxSize().padding(padding)) {
                                LoginScreen(
                                    ui = ui,
                                    onLogin = { id, pwd -> vm.login(id, pwd) },
                                    onVerifyAdminOtp = { otp, newPwd, confirmPwd ->
                                        vm.verifyAdminOtp(otp, newPwd, confirmPwd)
                                    },
                                    onResendAdminOtp = { vm.resendAdminOtp() },
                                    onCancelAdminOtp = { vm.cancelAdminOtp() },
                                    onSubmitForgotPassword = { id, reason ->
                                        vm.submitForgotPassword(id, "login_side", reason)
                                    },
                                    onCheckForgotStatus = { id -> vm.checkForgotStatus(id) },
                                    onClearForgotStatus = { vm.clearForgotStatus() },
                                    onUpdateServerUrl = { vm.updateServerUrl(it) },
                                    onToggleTheme = { vm.toggleTheme() }
                                )
                            }
                        }
                    } else {
                        val navItems = when (ui.currentUser.role) {
                            UserRole.superadmin -> listOf(
                                SidebarNavItem(0, "Schools Overview", Icons.Rounded.Domain),
                                SidebarNavItem(1, "Add School", Icons.Rounded.AddBusiness)
                            )

                            UserRole.admin -> listOf(
                                SidebarNavItem(0, "Dashboard", Icons.Rounded.Dashboard),
                                SidebarNavItem(1, "Today's Attendance", Icons.Rounded.FactCheck),
                                SidebarNavItem(2, "Yearly Attendance", Icons.Rounded.BarChart),
                                SidebarNavItem(3, "Class Teachers", Icons.Rounded.SupervisorAccount),
                                SidebarNavItem(4, "Class Subjects", Icons.Rounded.MenuBook),
                                SidebarNavItem(5, "Users & Passwords", Icons.Rounded.Badge),
                                SidebarNavItem(6, "Leaves & Activity", Icons.Rounded.EventAvailable),
                                SidebarNavItem(7, "Announcements", Icons.Rounded.Campaign),
                                SidebarNavItem(8, "More Features", Icons.Rounded.Lock)
                            )

                            UserRole.teacher -> listOf(
                                SidebarNavItem(0, "Today's Roll Call", Icons.Rounded.Schedule),
                                SidebarNavItem(1, "Leave Requests", Icons.Rounded.EventNote),
                                SidebarNavItem(2, "My Subjects", Icons.Rounded.MenuBook),
                                SidebarNavItem(3, "More Features", Icons.Rounded.Lock),
                                SidebarNavItem(4, "My Profile", Icons.Rounded.Person)
                            )

                            UserRole.student -> listOf(
                                SidebarNavItem(0, "Home", Icons.Rounded.Home),
                                SidebarNavItem(1, "My Subjects", Icons.Rounded.MenuBook),
                                SidebarNavItem(2, "Apply Leave", Icons.Rounded.EventNote),
                                SidebarNavItem(3, "More Features", Icons.Rounded.Lock),
                                SidebarNavItem(4, "My Profile", Icons.Rounded.Person)
                            )
                        }

                        val activeTab = when (ui.currentUser.role) {
                            UserRole.superadmin -> superAdminTab
                            UserRole.admin -> adminTab
                            UserRole.teacher -> teacherTab
                            UserRole.student -> studentTab
                        }

                        val onSelectTab: (Int) -> Unit = { idx ->
                            when (ui.currentUser.role) {
                                UserRole.superadmin -> superAdminTab = idx
                                UserRole.admin -> adminTab = idx
                                UserRole.teacher -> teacherTab = idx
                                UserRole.student -> studentTab = idx
                            }
                            scope.launch { drawerState.close() }
                        }

                        BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
                            val isTablet = maxWidth >= 600.dp

                            ModalNavigationDrawer(
                                drawerState = drawerState,
                                drawerContent = {
                                    MarkItDarkBlueYellowSidebar(
                                        role = ui.currentUser.role,
                                        userName = ui.currentUser.name,
                                        userId = ui.currentUser.id,
                                        initials = ui.currentUser.initials,
                                        items = navItems,
                                        selectedIndex = activeTab,
                                        onSelectItem = onSelectTab,
                                        onLogout = {
                                            scope.launch { drawerState.close() }
                                            vm.logout()
                                        }
                                    )
                                }
                            ) {
                                Row(modifier = Modifier.fillMaxSize()) {
                                    if (isTablet) {
                                        NavigationRail(
                                            containerColor = SidebarDarkBlue,
                                            contentColor = Color.White,
                                            header = {
                                                Image(
                                                    painter = painterResource(id = R.drawable.markit_logo),
                                                    contentDescription = "MarkIt",
                                                    contentScale = ContentScale.Crop,
                                                    modifier = Modifier
                                                        .padding(top = 12.dp, bottom = 8.dp)
                                                        .size(40.dp)
                                                        .clip(RoundedCornerShape(12.dp))
                                                )
                                            }
                                        ) {
                                            Column(
                                                modifier = Modifier.verticalScroll(rememberScrollState()),
                                                horizontalAlignment = Alignment.CenterHorizontally
                                            ) {
                                                navItems.forEach { item ->
                                                    val selected = item.index == activeTab
                                                    NavigationRailItem(
                                                        selected = selected,
                                                        onClick = { onSelectTab(item.index) },
                                                        icon = {
                                                            Icon(
                                                                imageVector = item.icon,
                                                                contentDescription = item.label
                                                            )
                                                        },
                                                        label = { Text(item.label, maxLines = 1) },
                                                        colors = NavigationRailItemDefaults.colors(
                                                            selectedIconColor = SidebarYellowActive,
                                                            selectedTextColor = Color.White,
                                                            indicatorColor = SidebarActiveGlass,
                                                            unselectedIconColor = SidebarTextMuted,
                                                            unselectedTextColor = SidebarTextMuted
                                                        )
                                                    )
                                                }
                                            }
                                        }
                                    }

                                    Scaffold(
                                        modifier = Modifier.weight(1f),
                                        containerColor = MaterialTheme.colorScheme.background,
                                        snackbarHost = { SnackbarHost(snackbarHostState) },
                                        topBar = {
                                            MarkItTopBar(
                                                title = when (ui.currentUser.role) {
                                                    UserRole.superadmin -> "Super Admin"
                                                    UserRole.admin -> "Admin Portal"
                                                    UserRole.teacher -> "Teacher Portal"
                                                    UserRole.student -> "Student Portal"
                                                },
                                                roleLabel = ui.currentUser.nickname?.takeIf { it.isNotBlank() }
                                                    ?: ui.currentUser.name,
                                                unreadCount = ui.notifications.count { !it.read },
                                                darkTheme = ui.darkTheme,
                                                isOffline = ui.isOffline,
                                                pendingSyncCount = ui.pendingSyncCount,
                                                onOpenDrawer = { scope.launch { drawerState.open() } },
                                                onToggleTheme = { vm.toggleTheme() },
                                                onAlertsClick = { showNotificationsSheet = true }
                                            )
                                        }
                                    ) { padding ->
                                        Box(
                                            modifier = Modifier
                                                .fillMaxSize()
                                                .background(MaterialTheme.colorScheme.background)
                                                .padding(padding)
                                        ) {
                                            when (ui.currentUser.role) {
                                                UserRole.superadmin -> SuperAdminPortalScreen(
                                                    ui = ui,
                                                    vm = vm,
                                                    selectedTab = superAdminTab,
                                                    onTabChange = { superAdminTab = it },
                                                    showBottomBar = !isTablet
                                                )

                                                UserRole.admin -> AdminPortalScreen(
                                                    ui = ui,
                                                    vm = vm,
                                                    selectedTab = adminTab,
                                                    onTabChange = { adminTab = it },
                                                    showBottomBar = !isTablet
                                                )

                                                UserRole.teacher -> TeacherPortalScreen(
                                                    ui = ui,
                                                    vm = vm,
                                                    selectedTab = teacherTab,
                                                    onTabChange = { teacherTab = it },
                                                    showBottomBar = !isTablet
                                                )

                                                UserRole.student -> StudentPortalScreen(
                                                    ui = ui,
                                                    vm = vm,
                                                    selectedTab = studentTab,
                                                    onTabChange = { studentTab = it },
                                                    showBottomBar = !isTablet
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // Coming Soon Modal for Locked Modules
                    ui.lockedModuleModal?.let { mod ->
                        AlertDialog(
                            onDismissRequest = { vm.dismissLockedModule() },
                            icon = { Icon(Icons.Rounded.Lock, contentDescription = null, tint = NavyPrimary) },
                            title = { Text("${mod.title} — Coming Soon") },
                            text = { Text(mod.description) },
                            confirmButton = {
                                Button(onClick = { vm.dismissLockedModule() }) { Text("Got It") }
                            }
                        )
                    }

                    // Notification Reading Panel (Single Mark Read + Mark All Read)
                    if (showNotificationsSheet && ui.isAuthenticated) {
                        ModalBottomSheet(onDismissRequest = { showNotificationsSheet = false }) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 16.dp, vertical = 8.dp),
                                verticalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        "Alerts for ${ui.currentUser.id}",
                                        style = MaterialTheme.typography.titleLarge,
                                        fontWeight = FontWeight.Bold
                                    )
                                    TextButton(onClick = { vm.markNotificationsRead() }) {
                                        Text("Mark All Read")
                                    }
                                }

                                if (ui.notifications.isEmpty()) {
                                    Card(shape = RoundedCornerShape(14.dp)) {
                                        Text(
                                            "No alerts right now. Reminders, leave updates, and attendance notices appear here.",
                                            modifier = Modifier.padding(16.dp),
                                            style = MaterialTheme.typography.bodySmall
                                        )
                                    }
                                } else {
                                    LazyColumn(
                                        modifier = Modifier.heightIn(max = 420.dp),
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        items(ui.notifications, key = { it.id }) { n ->
                                            Card(
                                                shape = RoundedCornerShape(14.dp),
                                                colors = CardDefaults.cardColors(
                                                    containerColor = if (n.read)
                                                        MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f)
                                                    else MaterialTheme.colorScheme.surface
                                                ),
                                                border = CardDefaults.outlinedCardBorder()
                                            ) {
                                                Row(
                                                    modifier = Modifier.fillMaxWidth().padding(12.dp),
                                                    horizontalArrangement = Arrangement.SpaceBetween,
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    Column(modifier = Modifier.weight(1f)) {
                                                        Text(n.title, fontWeight = FontWeight.Bold)
                                                        Text(n.message, style = MaterialTheme.typography.bodySmall)
                                                        Text(
                                                            n.createdAt,
                                                            style = MaterialTheme.typography.labelSmall,
                                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                                        )
                                                    }
                                                    if (!n.read) {
                                                        FilledTonalButton(
                                                            onClick = { vm.markSingleNotificationRead(n.id) }
                                                        ) {
                                                            Text("Mark Read")
                                                        }
                                                    } else {
                                                        Text(
                                                            "Read",
                                                            style = MaterialTheme.typography.labelSmall,
                                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                                        )
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                                Spacer(Modifier.height(16.dp))
                            }
                        }
                    }

                    // Mandatory First-Login Setup Dialog for Students
                    if (ui.isAuthenticated &&
                        ui.currentUser.role == UserRole.student &&
                        ui.currentUser.mustSetupProfile
                    ) {
                        var nick by remember { mutableStateOf("") }
                        var newPass by remember { mutableStateOf("") }
                        var confirmPass by remember { mutableStateOf("") }
                        var localError by remember { mutableStateOf<String?>(null) }

                        Dialog(
                            onDismissRequest = {},
                            properties = DialogProperties(
                                dismissOnBackPress = false,
                                dismissOnClickOutside = false
                            )
                        ) {
                            Card(
                                shape = RoundedCornerShape(22.dp),
                                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                            ) {
                                Column(
                                    modifier = Modifier.padding(20.dp),
                                    verticalArrangement = Arrangement.spacedBy(12.dp)
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        SchoolLogoBadge(
                                            logoDataUri = ui.currentUser.schoolLogo,
                                            sizeDp = 42.dp
                                        )
                                        Column {
                                            Text(
                                                text = "First-Time Student Setup",
                                                style = MaterialTheme.typography.titleMedium,
                                                fontWeight = FontWeight.Bold
                                            )
                                            Text(
                                                text = ui.currentUser.schoolName ?: "School Portal",
                                                style = MaterialTheme.typography.labelSmall,
                                                color = MaterialTheme.colorScheme.primary
                                            )
                                        }
                                    }
                                    Text(
                                        text = "Choose your Nickname and set a personal password before entering your portal. Your updated password also updates in Admin records.",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    OutlinedTextField(
                                        value = nick,
                                        onValueChange = { nick = it },
                                        label = { Text("Preferred Nickname") },
                                        singleLine = true,
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    OutlinedTextField(
                                        value = newPass,
                                        onValueChange = { newPass = it },
                                        label = { Text("New Password (min 6 characters)") },
                                        visualTransformation = PasswordVisualTransformation(),
                                        singleLine = true,
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    OutlinedTextField(
                                        value = confirmPass,
                                        onValueChange = { confirmPass = it },
                                        label = { Text("Confirm Password") },
                                        visualTransformation = PasswordVisualTransformation(),
                                        singleLine = true,
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    if (!localError.isNullOrBlank()) {
                                        Text(
                                            text = localError!!,
                                            color = CrimsonAlert,
                                            style = MaterialTheme.typography.labelMedium
                                        )
                                    }
                                    Button(
                                        onClick = {
                                            when {
                                                nick.trim().length < 2 ->
                                                    localError = "Please enter a nickname (at least 2 characters)."
                                                newPass.length < 6 ->
                                                    localError = "New password must be at least 6 characters."
                                                newPass != confirmPass ->
                                                    localError = "New password and confirm password do not match."
                                                else -> {
                                                    localError = null
                                                    vm.completeStudentFirstLogin(nick, newPass, confirmPass)
                                                }
                                            }
                                        },
                                        modifier = Modifier.fillMaxWidth().height(48.dp),
                                        shape = RoundedCornerShape(12.dp)
                                    ) {
                                        Text("Save Profile & Enter Portal", fontWeight = FontWeight.Bold)
                                    }
                                }
                            }
                        }
                    }

                    // Centered Important Announcement Alert Card Dialog for targeted Teacher/Student
                    if (ui.isAuthenticated &&
                        !ui.currentUser.mustSetupProfile &&
                        (ui.currentUser.role == UserRole.teacher || ui.currentUser.role == UserRole.student)
                    ) {
                        val expectedAudience = if (ui.currentUser.role == UserRole.teacher) "teachers" else "students"
                        val pendingPopup = ui.announcements.firstOrNull { ann ->
                            val aud = ann.targetAudience.lowercase(Locale.US)
                            val audienceMatches = aud == "all" || aud == expectedAudience
                            val acked = ann.acknowledgedBy.any { it.equals(ui.currentUser.id, ignoreCase = true) }
                            ann.showAsPopup && audienceMatches && !acked
                        }
                        pendingPopup?.let { ann ->
                            val popupBitmap = rememberDecodedDataImage(ann.imageUrl)
                            val logoSrc = ann.schoolLogo?.takeIf { it.isNotBlank() } ?: ui.currentUser.schoolLogo
                            val schoolTitle = ann.schoolName?.takeIf { it.isNotBlank() }
                                ?: ui.currentUser.schoolName?.takeIf { it.isNotBlank() }
                                ?: "School Announcement"

                            Dialog(onDismissRequest = { vm.acknowledgeAnnouncement(ann.id) }) {
                                Card(
                                    shape = RoundedCornerShape(22.dp),
                                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                                ) {
                                    Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                                        Box(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .background(SidebarDarkBlue)
                                                .padding(18.dp),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Column(
                                                horizontalAlignment = Alignment.CenterHorizontally,
                                                verticalArrangement = Arrangement.spacedBy(8.dp)
                                            ) {
                                                SchoolLogoBadge(logoDataUri = logoSrc, sizeDp = 56.dp)
                                                Text(
                                                    text = schoolTitle,
                                                    color = Color.White,
                                                    style = MaterialTheme.typography.titleMedium,
                                                    fontWeight = FontWeight.Bold,
                                                    textAlign = TextAlign.Center
                                                )
                                                Surface(
                                                    shape = RoundedCornerShape(8.dp),
                                                    color = SidebarActiveGlass
                                                ) {
                                                    Text(
                                                        text = "IMPORTANT ANNOUNCEMENT",
                                                        color = SidebarYellowActive,
                                                        style = MaterialTheme.typography.labelSmall,
                                                        fontWeight = FontWeight.Bold,
                                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                                    )
                                                }
                                            }
                                        }

                                        Column(
                                            modifier = Modifier.padding(18.dp),
                                            verticalArrangement = Arrangement.spacedBy(10.dp)
                                        ) {
                                            Text(
                                                text = ann.title,
                                                style = MaterialTheme.typography.titleLarge,
                                                fontWeight = FontWeight.Bold
                                            )
                                            Text(
                                                text = ann.message,
                                                style = MaterialTheme.typography.bodyMedium,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                            if (popupBitmap != null) {
                                                Image(
                                                    bitmap = popupBitmap,
                                                    contentDescription = ann.title,
                                                    contentScale = ContentScale.Fit,
                                                    modifier = Modifier
                                                        .fillMaxWidth()
                                                        .heightIn(max = 280.dp)
                                                        .clip(RoundedCornerShape(12.dp))
                                                        .background(MaterialTheme.colorScheme.surfaceVariant)
                                                )
                                            }
                                            Text(
                                                text = "Issued by ${ann.createdByName} · ${ann.createdAt}",
                                                style = MaterialTheme.typography.labelSmall,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                            Button(
                                                onClick = { vm.acknowledgeAnnouncement(ann.id) },
                                                modifier = Modifier.fillMaxWidth().height(48.dp),
                                                shape = RoundedCornerShape(12.dp)
                                            ) {
                                                Icon(Icons.Rounded.DoneAll, contentDescription = null, modifier = Modifier.size(18.dp))
                                                Spacer(Modifier.width(8.dp))
                                                Text("Acknowledge & Continue", fontWeight = FontWeight.Bold)
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // 7-Second Animated Branded Splash Overlay
                    AnimatedVisibility(
                        visible = ui.isSplashVisible,
                        exit = fadeOut(animationSpec = tween(400))
                    ) {
                        MarkItSplashOverlay(onSkip = { vm.dismissSplash() })
                    }
                }
            }
        }
    }
}

@Composable
private fun MarkItSplashOverlay(onSkip: () -> Unit) {
    val progress = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        progress.animateTo(
            targetValue = 1f,
            animationSpec = tween(durationMillis = 7000, easing = LinearEasing)
        )
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(SidebarDarkBlue)
            .clickable { onSkip() }
            .padding(32.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(18.dp)
        ) {
            Image(
                painter = painterResource(id = R.drawable.markit_logo),
                contentDescription = "MarkIt Logo",
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .size(116.dp)
                    .clip(RoundedCornerShape(26.dp))
            )
            Text(
                text = "MarkIt",
                style = MaterialTheme.typography.headlineLarge,
                color = Color.White,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = "Simple Daily School Attendance & Leave Tracking",
                style = MaterialTheme.typography.bodyMedium,
                color = SidebarYellowActive,
                textAlign = TextAlign.Center
            )
            Spacer(Modifier.height(12.dp))
            LinearProgressIndicator(
                progress = { progress.value },
                modifier = Modifier
                    .width(220.dp)
                    .height(6.dp)
                    .clip(RoundedCornerShape(4.dp)),
                color = SidebarYellowActive,
                trackColor = Color.White.copy(alpha = 0.2f)
            )
            Text(
                text = "Tap anywhere to continue",
                style = MaterialTheme.typography.labelSmall,
                color = SidebarTextMuted
            )
        }
    }
}

@Composable
private fun MarkItDarkBlueYellowSidebar(
    role: UserRole,
    userName: String,
    userId: String,
    initials: String,
    items: List<SidebarNavItem>,
    selectedIndex: Int,
    onSelectItem: (Int) -> Unit,
    onLogout: () -> Unit
) {
    ModalDrawerSheet(
        modifier = Modifier.width(288.dp),
        drawerContainerColor = SidebarDarkBlue,
        drawerContentColor = Color.White
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(SidebarDarkBlue)
                .padding(horizontal = 14.dp, vertical = 18.dp),
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Column(
                modifier = Modifier.weight(1f).verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 6.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.markit_logo),
                        contentDescription = "MarkIt",
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .size(40.dp)
                            .clip(RoundedCornerShape(12.dp))
                    )
                    Column {
                        Text(
                            text = "MarkIt",
                            style = MaterialTheme.typography.titleLarge,
                            color = Color.White,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = when (role) {
                                UserRole.superadmin -> "Super Admin"
                                UserRole.admin -> "Admin Portal"
                                UserRole.teacher -> "Teacher Portal"
                                UserRole.student -> "Student Portal"
                            },
                            style = MaterialTheme.typography.labelSmall,
                            color = SidebarYellowActive,
                            fontWeight = FontWeight.Medium
                        )
                    }
                }

                HorizontalDivider(
                    color = Color.White.copy(alpha = 0.12f),
                    modifier = Modifier.padding(vertical = 8.dp)
                )

                items.forEach { item ->
                    val isSelected = item.index == selectedIndex
                    NavigationDrawerItem(
                        selected = isSelected,
                        onClick = { onSelectItem(item.index) },
                        icon = {
                            Icon(
                                imageVector = item.icon,
                                contentDescription = item.label,
                                tint = if (isSelected) SidebarYellowActive else SidebarTextMuted
                            )
                        },
                        label = {
                            Text(
                                text = item.label,
                                fontWeight = if (isSelected) FontWeight.SemiBold else FontWeight.Medium,
                                color = if (isSelected) Color.White else SidebarTextMuted
                            )
                        },
                        shape = RoundedCornerShape(12.dp),
                        colors = NavigationDrawerItemDefaults.colors(
                            selectedContainerColor = SidebarActiveGlass,
                            unselectedContainerColor = Color.Transparent,
                            selectedIconColor = SidebarYellowActive,
                            unselectedIconColor = SidebarTextMuted,
                            selectedTextColor = Color.White,
                            unselectedTextColor = SidebarTextMuted
                        )
                    )
                }
            }

            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = SidebarDarkBlueSurface
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(36.dp)
                                .clip(CircleShape)
                                .background(SidebarActiveGlass),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = initials.ifBlank { "MK" },
                                color = SidebarYellowActive,
                                fontWeight = FontWeight.Bold
                            )
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = userName,
                                color = Color.White,
                                fontWeight = FontWeight.SemiBold,
                                maxLines = 1
                            )
                            Text(
                                text = userId,
                                color = SidebarTextMuted,
                                style = MaterialTheme.typography.labelSmall
                            )
                        }
                    }
                }

                OutlinedButton(
                    onClick = onLogout,
                    modifier = Modifier.fillMaxWidth().height(44.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = Color.White.copy(alpha = 0.06f),
                        contentColor = Color(0xFFFEE2E2)
                    )
                ) {
                    Icon(Icons.Rounded.Logout, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text("Sign Out", fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun MarkItTopBar(
    title: String,
    roleLabel: String,
    unreadCount: Int,
    darkTheme: Boolean,
    isOffline: Boolean,
    pendingSyncCount: Int,
    onOpenDrawer: () -> Unit,
    onToggleTheme: () -> Unit,
    onAlertsClick: () -> Unit
) {
    val bgColor = if (darkTheme) TopBarDarkBg else TopBarLightBg
    val inkColor = if (darkTheme) Color.White else InkSlate
    val borderColor = if (darkTheme) DarkBorder else CardBorderLight

    Column {
        TopAppBar(
            colors = TopAppBarDefaults.topAppBarColors(
                containerColor = bgColor,
                titleContentColor = inkColor,
                navigationIconContentColor = inkColor,
                actionIconContentColor = inkColor
            ),
            navigationIcon = {
                IconButton(onClick = onOpenDrawer) {
                    Icon(Icons.Rounded.Menu, contentDescription = "Open Menu")
                }
            },
            title = {
                Column {
                    Text(
                        text = title,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1
                    )
                    Text(
                        text = roleLabel,
                        style = MaterialTheme.typography.labelSmall,
                        color = if (darkTheme) SidebarTextMuted else MutedSlate,
                        maxLines = 1
                    )
                }
            },
            actions = {
                IconButton(onClick = onAlertsClick) {
                    BadgedBox(
                        badge = {
                            if (unreadCount > 0) {
                                Badge(
                                    containerColor = NavyPrimary,
                                    contentColor = SidebarYellowActive
                                ) {
                                    Text(if (unreadCount > 9) "9+" else "$unreadCount")
                                }
                            }
                        }
                    ) {
                        Icon(Icons.Rounded.Notifications, contentDescription = "Notifications")
                    }
                }
                IconButton(onClick = onToggleTheme) {
                    Icon(
                        imageVector = if (darkTheme) Icons.Rounded.LightMode else Icons.Rounded.DarkMode,
                        contentDescription = "Theme"
                    )
                }
            }
        )
        if (isOffline || pendingSyncCount > 0) {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                color = if (isOffline) AmberWarning.copy(alpha = 0.2f) else EmeraldSoft
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        imageVector = if (isOffline) Icons.Rounded.WifiOff else Icons.Rounded.Sync,
                        contentDescription = null,
                        modifier = Modifier.size(16.dp),
                        tint = if (isOffline) AmberWarning else EmeraldSuccess
                    )
                    Text(
                        text = if (isOffline)
                            "Offline Mode (${pendingSyncCount} change(s) waiting to sync once internet connects)"
                        else
                            "Online — syncing $pendingSyncCount offline change(s)...",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.SemiBold
                    )
                }
            }
        }
        HorizontalDivider(thickness = 1.dp, color = borderColor)
    }
}
