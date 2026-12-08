package org.neteinstein.gamebox.android

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import org.neteinstein.gamebox.app.App

// androidx.activity's default navigation-bar scrims (internal there). From API 29 the system draws
// its own contrast scrim for 3-button navigation instead, so at minSdk 29 they are never shown.
private val lightScrim = Color.argb(0xe6, 0xFF, 0xFF, 0xFF)
private val darkScrim = Color.argb(0x80, 0x1b, 0x1b, 0x1b)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        // Edge to edge: Compose draws behind the system bars and pads with window insets.
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        setContent { App(onDarkThemeChange = ::styleSystemBars) }
    }

    /**
     * Plain enableEdgeToEdge() picks dark or light bar icons (and the navigation scrim) from the
     * device's dark mode. Settings → Theme can differ from it, and `uiMode` is in the manifest's
     * configChanges, so the activity isn't recreated when the device's mode flips either. App()
     * calls this with the theme it draws, at start and on every change.
     */
    private fun styleSystemBars(darkTheme: Boolean) {
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT) { darkTheme },
            navigationBarStyle = SystemBarStyle.auto(lightScrim, darkScrim) { darkTheme },
        )
    }
}
