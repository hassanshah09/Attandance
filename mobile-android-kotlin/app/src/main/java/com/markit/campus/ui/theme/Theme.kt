package com.markit.campus.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

val NavyPrimary = Color(0xFF0A2463)
val NavyDeep = Color(0xFF071A4A)
val NavyLight = Color(0xFF13368A)
val GoldAccent = Color(0xFFEAB308)
val GoldBright = Color(0xFFFBBF24)
val GoldSoft = Color(0xFFFEF3C7)

// Sidebar & Rail tokens across ALL roles: Executive Midnight Navy + Subtle Gold accent
val SidebarDarkBlue = Color(0xFF091D4A)
val SidebarDarkBlueSurface = Color(0xFF132C66)
val SidebarActiveGlass = Color(0x24FFFFFF)
val SidebarYellowActive = Color(0xFFFBBF24)
val SidebarYellowInk = Color(0xFF091D4A)
val SidebarTextMuted = Color(0xFFCBD5E1)

// Light Theme crisp White Top Bar + pure White base canvas
val TopBarLightBg = Color(0xFFFFFFFF)
val TopBarDarkBg = Color(0xFF0B1428)
val WhiteBaseCanvas = Color(0xFFFFFFFF)
val CrispWhiteCard = Color(0xFFFFFFFF)
val CardBorderLight = Color(0xFFE2E8F0)
val InkSlate = Color(0xFF0F172A)
val MutedSlate = Color(0xFF64748B)

val DarkCanvas = Color(0xFF070D1B)
val DarkCard = Color(0xFF0F172A)
val DarkSurfaceVariant = Color(0xFF1E293B)
val DarkBorder = Color(0xFF23304A)

val EmeraldSuccess = Color(0xFF059669)
val EmeraldSoft = Color(0xFFD1FAE5)
val CrimsonAlert = Color(0xFFDC2626)
val CrimsonSoft = Color(0xFFFEE2E2)
val AmberWarning = Color(0xFFD97706)
val AmberSoft = Color(0xFFFEF3C7)

private val LightColorScheme = lightColorScheme(
    primary = NavyPrimary,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFE0E7FF),
    onPrimaryContainer = NavyPrimary,
    secondary = GoldAccent,
    onSecondary = InkSlate,
    secondaryContainer = GoldSoft,
    onSecondaryContainer = Color(0xFF78350F),
    background = WhiteBaseCanvas,
    onBackground = InkSlate,
    surface = CrispWhiteCard,
    onSurface = InkSlate,
    surfaceVariant = Color(0xFFF8FAFC),
    onSurfaceVariant = MutedSlate,
    outline = CardBorderLight,
    error = CrimsonAlert,
    onError = Color.White
)

private val DarkColorScheme = darkColorScheme(
    primary = GoldBright,
    onPrimary = DarkCanvas,
    primaryContainer = Color(0xFF172554),
    onPrimaryContainer = GoldBright,
    secondary = GoldAccent,
    onSecondary = DarkCanvas,
    background = DarkCanvas,
    onBackground = Color(0xFFF1F5F9),
    surface = DarkCard,
    onSurface = Color(0xFFF1F5F9),
    surfaceVariant = DarkSurfaceVariant,
    onSurfaceVariant = Color(0xFF94A3B8),
    outline = DarkBorder,
    error = Color(0xFFF87171),
    onError = DarkCanvas
)

private val MarkItTypography = Typography(
    headlineMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 22.sp,
        lineHeight = 28.sp
    ),
    titleLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 18.sp,
        lineHeight = 24.sp
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 15.sp,
        lineHeight = 20.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 12.sp,
        lineHeight = 16.sp
    )
)

@Composable
fun MarkItTheme(
    darkTheme: Boolean = false,
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme,
        typography = MarkItTypography,
        content = content
    )
}
