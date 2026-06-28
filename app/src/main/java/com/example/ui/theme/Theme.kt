package com.example.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable

private val DarkColorScheme = darkColorScheme(
    primary = ZaraPureWhite,
    onPrimary = ZaraCharcoalBlack,
    secondary = ZaraSilverLine,
    onSecondary = ZaraCharcoalBlack,
    tertiary = BanarasGold,
    onTertiary = ZaraCharcoalBlack,
    background = ZaraBlackBackground,
    onBackground = ZaraPureWhite,
    surface = ZaraDarkSurface,
    onSurface = ZaraPureWhite,
    outline = ZaraDarkDivider
)

private val LightColorScheme = lightColorScheme(
    primary = ZaraCharcoalBlack,
    onPrimary = ZaraPureWhite,
    secondary = ZaraDarkGrey,
    onSecondary = ZaraPureWhite,
    tertiary = BanarasGold,
    onTertiary = ZaraPureWhite,
    background = ZaraWhiteBackground,
    onBackground = ZaraCharcoalBlack,
    surface = ZaraLightSurface,
    onSurface = ZaraCharcoalBlack,
    outline = ZaraLightDivider
)

@Composable
fun MyApplicationTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) {
        DarkColorScheme
    } else {
        LightColorScheme
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = Typography,
        content = content
    )
}
