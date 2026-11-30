package com.markit.campus

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.markit.campus.fcm.MarkItNotificationHelper
import com.markit.campus.model.UserRole
import com.markit.campus.ui.screens.AdminPortalScreen
import com.markit.campus.ui.screens.LoginScreen
import com.markit.campus.ui.screens.StudentPortalScreen
import com.markit.campus.ui.screens.TeacherPortalScreen
import com.markit.campus.ui.theme.*
import com.markit.campus.viewmodel.MarkItViewModel
import kotlinx.coroutines.launch

data class SidebarNavItem(
    val index: Int,
    val label: String,
    val icon: ImageVector
)

class MainActivity : ComponentActivity() {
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

            var adminTab by remember { mutableIntStateOf(0) }
            var teacherTab by remember { mutableIntStateOf(0) }
            var studentTab by remember { mutableIntStateOf(0) }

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
                if (!ui.isAuthenticated) {
                    Scaffold(snackbarHost = { SnackbarHost(snackbarHostState) }) { padding ->
                        Box(modifier = Modifier.fillMaxSize().padding(padding)) {
                            LoginScreen(
                                ui = ui,
                                onLogin = { id, pwd -> vm.login(id, pwd) },
                                onSetupAdmin = { id, name, pwd -> vm.setupAdmin(id, name, pwd) },
                                onUpdateServerUrl = { vm.updateServerUrl(it) },
                                onToggleTheme = { vm.toggleTheme() }
                            )
                        }
                    }
                } else {
                    val navItems = when (ui.currentUser.role) {
                        UserRole.admin -> listOf(
                            SidebarNavItem(0, "Overview", Icons.Rounded.Dashboard),
                            SidebarNavItem(1, "Live Classes", Icons.Rounded.FactCheck),
                            SidebarNavItem(2, "IDs & Promote", Icons.Rounded.School),
                            SidebarNavItem(3, "Roster", Icons.Rounded.Group),
                            SidebarNavItem(4, "Audit Log", Icons.Rounded.History)
                        )

                        UserRole.teacher -> listOf(
                            SidebarNavItem(0, "Today's Classes", Icons.Rounded.Schedule),
                            SidebarNavItem(1, "Alerts & Reminders", Icons.Rounded.Notifications),
                            SidebarNavItem(2, "Profile", Icons.Rounded.Person)
                        )

                        UserRole.student -> listOf(
                            SidebarNavItem(0, "Home", Icons.Rounded.Home),
                            SidebarNavItem(1, "Apply Leave", Icons.Rounded.EventNote),
                            SidebarNavItem(2, "Profile", Icons.Rounded.Person)
                        )
                    }

                    val activeTab = when (ui.currentUser.role) {
                        UserRole.admin -> adminTab
                        UserRole.teacher -> teacherTab
                        UserRole.student -> studentTab
                    }

                    val onSelectTab: (Int) -> Unit = { idx ->
                        when (ui.currentUser.role) {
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
                                            Box(
                                                modifier = Modifier
                                                    .padding(top = 12.dp, bottom = 8.dp)
                                                    .size(40.dp)
                                                    .clip(RoundedCornerShape(12.dp))
                                                    .background(SidebarActiveGlass),
                                                contentAlignment = Alignment.Center
                                            ) {
                                                Icon(
                                                    imageVector = Icons.Rounded.VerifiedUser,
                                                    contentDescription = "MarkIt",
                                                    tint = SidebarYellowActive
                                                )
                                            }
                                        }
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

                                Scaffold(
                                    modifier = Modifier.weight(1f),
                                    containerColor = MaterialTheme.colorScheme.background,
                                    snackbarHost = { SnackbarHost(snackbarHostState) },
                                    topBar = {
                                        MarkItTopBar(
                                            title = when (ui.currentUser.role) {
                                                UserRole.admin -> "Admin & Principal"
                                                UserRole.teacher -> "Faculty Workspace"
                                                UserRole.student -> "Student Portal"
                                            },
                                            roleLabel = when (ui.currentUser.role) {
                                                UserRole.admin -> "Admin"
                                                UserRole.teacher -> "Teacher"
                                                UserRole.student -> "Student"
                                            },
                                            unreadCount = ui.notifications.count { !it.read },
                                            darkTheme = ui.darkTheme,
                                            onOpenDrawer = { scope.launch { drawerState.open() } },
                                            onToggleTheme = { vm.toggleTheme() },
                                            onAlertsClick = {
                                                vm.markNotificationsRead()
                                                if (ui.currentUser.role == UserRole.admin) adminTab = 4
                                                else if (ui.currentUser.role == UserRole.teacher) teacherTab = 1
                                            }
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
            }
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
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 6.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(SidebarActiveGlass),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.VerifiedUser,
                            contentDescription = null,
                            tint = SidebarYellowActive
                        )
                    }
                    Column {
                        Text(
                            text = "MarkIt",
                            style = MaterialTheme.typography.titleLarge,
                            color = Color.White,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = when (role) {
                                UserRole.admin -> "Admin & Principal"
                                UserRole.teacher -> "Faculty Portal"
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
                    Icon(Icons.Rounded.Menu, contentDescription = "Open Sidebar")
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
                        color = if (darkTheme) SidebarTextMuted else MutedSlate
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
                        Icon(Icons.Rounded.Notifications, contentDescription = "Alerts")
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
        HorizontalDivider(thickness = 1.dp, color = borderColor)
    }
}
