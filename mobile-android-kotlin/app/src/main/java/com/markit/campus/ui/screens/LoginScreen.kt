package com.markit.campus.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.markit.campus.R
import com.markit.campus.viewmodel.MarkItUiState

@Composable
fun LoginScreen(
    ui: MarkItUiState,
    onLogin: (String, String) -> Unit,
    onSetupAdmin: (String, String, String) -> Unit,
    onSubmitForgotPassword: (String, String?) -> Unit,
    onCheckForgotStatus: (String) -> Unit,
    onClearForgotStatus: () -> Unit,
    onUpdateServerUrl: (String) -> Unit,
    onToggleTheme: () -> Unit
) {
    var userId by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var adminName by remember { mutableStateOf("School Principal & Admin") }
    var showPassword by remember { mutableStateOf(false) }
    var showServerDialog by remember { mutableStateOf(false) }
    var showForgotDialog by remember { mutableStateOf(false) }
    var forgotId by remember { mutableStateOf("") }
    var forgotReason by remember { mutableStateOf("") }
    var serverInput by remember(ui.serverUrl) { mutableStateOf(ui.serverUrl) }
    var forceLoginMode by remember { mutableStateOf(false) }
    val showSetupForm = ui.adminSetupRequired && !forceLoginMode

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .systemBarsPadding()
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.markit_logo),
                        contentDescription = "MarkIt Logo",
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .size(44.dp)
                            .clip(RoundedCornerShape(12.dp))
                    )
                    Column {
                        Text(
                            text = "MarkIt",
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "School Attendance Portal",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }

                Row {
                    IconButton(onClick = { showServerDialog = true }) {
                        Icon(Icons.Rounded.SettingsEthernet, contentDescription = "Server Address")
                    }
                    IconButton(onClick = onToggleTheme) {
                        Icon(
                            imageVector = if (ui.darkTheme) Icons.Rounded.LightMode else Icons.Rounded.DarkMode,
                            contentDescription = "Toggle Theme"
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(28.dp))

            Card(
                modifier = Modifier.widthIn(max = 460.dp).fillMaxWidth(),
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = CardDefaults.outlinedCardBorder()
            ) {
                Column(
                    modifier = Modifier.padding(24.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    Text(
                        text = if (showSetupForm) "Set Up Admin Account" else "Sign In to MarkIt",
                        style = MaterialTheme.typography.headlineMedium,
                        fontSize = 22.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = if (showSetupForm)
                            "Create your Admin account once to manage teachers, students, and daily attendance."
                        else
                            "Enter your User ID and password to continue.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )

                    if (ui.errorMessage != null) {
                        Surface(
                            color = MaterialTheme.colorScheme.error.copy(alpha = 0.12f),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Text(
                                text = ui.errorMessage,
                                color = MaterialTheme.colorScheme.error,
                                style = MaterialTheme.typography.bodySmall,
                                modifier = Modifier.padding(12.dp)
                            )
                        }
                    }

                    if (showSetupForm) {
                        OutlinedTextField(
                            value = adminName,
                            onValueChange = { adminName = it },
                            label = { Text("Administrator Name") },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(14.dp)
                        )
                    }

                    OutlinedTextField(
                        value = userId,
                        onValueChange = { userId = it },
                        label = {
                            Text(if (showSetupForm) "Admin ID" else "User ID")
                        },
                        leadingIcon = { Icon(Icons.Rounded.Badge, contentDescription = null) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp)
                    )

                    OutlinedTextField(
                        value = password,
                        onValueChange = { password = it },
                        label = { Text("Password") },
                        leadingIcon = { Icon(Icons.Rounded.Lock, contentDescription = null) },
                        trailingIcon = {
                            IconButton(onClick = { showPassword = !showPassword }) {
                                Icon(
                                    imageVector = if (showPassword) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                                    contentDescription = "Show password"
                                )
                            }
                        },
                        visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp)
                    )

                    Button(
                        onClick = {
                            if (showSetupForm) {
                                onSetupAdmin(userId.ifBlank { "admin" }, adminName, password)
                            } else {
                                onLogin(userId.trim(), password)
                            }
                        },
                        enabled = !ui.isLoading && password.isNotBlank() && (showSetupForm || userId.isNotBlank()),
                        modifier = Modifier.fillMaxWidth().height(52.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        if (ui.isLoading) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(20.dp),
                                color = MaterialTheme.colorScheme.onPrimary,
                                strokeWidth = 2.dp
                            )
                        } else {
                            Text(
                                text = if (showSetupForm) "Create Admin & Open" else "Sign In",
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }

                    if (!showSetupForm) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = if (ui.adminSetupRequired) Arrangement.SpaceBetween else Arrangement.End,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            if (ui.adminSetupRequired) {
                                TextButton(onClick = { forceLoginMode = false }) {
                                    Text("Admin Setup")
                                }
                            }
                            TextButton(onClick = {
                                forgotId = userId.trim()
                                showForgotDialog = true
                            }) {
                                Text("Forgot Password?")
                            }
                        }
                    } else {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.Center
                        ) {
                            TextButton(onClick = { forceLoginMode = true }) {
                                Text("Teacher or Student? Sign In instead")
                            }
                        }
                    }
                }
            }
        }
    }

    if (showForgotDialog) {
        AlertDialog(
            onDismissRequest = {
                onClearForgotStatus()
                showForgotDialog = false
            },
            title = { Text("Forgot Password — Ask Admin") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "Enter your User ID to send a reset request to Admin (marked as from Login Screen).",
                        style = MaterialTheme.typography.bodySmall
                    )
                    OutlinedTextField(
                        value = forgotId,
                        onValueChange = { forgotId = it },
                        label = { Text("Your User ID") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = forgotReason,
                        onValueChange = { forgotReason = it },
                        label = { Text("Note for Admin (optional)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (ui.forgotStatusMessage != null) {
                        Surface(
                            color = MaterialTheme.colorScheme.surfaceVariant,
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Text(
                                text = ui.forgotStatusMessage,
                                style = MaterialTheme.typography.bodySmall,
                                modifier = Modifier.padding(10.dp)
                            )
                        }
                    }
                }
            },
            confirmButton = {
                Button(
                    enabled = forgotId.isNotBlank(),
                    onClick = { onSubmitForgotPassword(forgotId, forgotReason.ifBlank { null }) }
                ) { Text("Ask Admin") }
            },
            dismissButton = {
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    TextButton(
                        enabled = forgotId.isNotBlank(),
                        onClick = { onCheckForgotStatus(forgotId) }
                    ) { Text("Check Status") }
                    TextButton(onClick = {
                        onClearForgotStatus()
                        showForgotDialog = false
                    }) { Text("Close") }
                }
            }
        )
    }

    if (showServerDialog) {
        AlertDialog(
            onDismissRequest = { showServerDialog = false },
            title = { Text("Server Address") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "Choose Shared Cloud Server or enter your local PC/LAN address for phone testing.",
                        style = MaterialTheme.typography.bodySmall
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        FilterChip(
                            selected = serverInput.contains("workers.dev"),
                            onClick = { serverInput = com.markit.campus.BuildConfig.MARKIT_BASE_URL },
                            label = { Text("Live Cloud") }
                        )
                    }
                    OutlinedTextField(
                        value = serverInput,
                        onValueChange = { serverInput = it },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(onClick = {
                    onUpdateServerUrl(serverInput)
                    showServerDialog = false
                }) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { showServerDialog = false }) { Text("Cancel") }
            }
        )
    }
}
