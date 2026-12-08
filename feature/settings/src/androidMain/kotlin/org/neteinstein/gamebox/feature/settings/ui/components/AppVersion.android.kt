package org.neteinstein.gamebox.feature.settings.ui.components

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext

// getPackageInfo(String, Int) is deprecated in favour of the PackageInfoFlags overload added in
// API 33, but minSdk is 29, so there is no non-deprecated way to read it below API 33.
@Suppress("DEPRECATION")
@Composable
actual fun rememberAppVersion(): String {
    val context = LocalContext.current
    return remember(context) {
        runCatching { context.packageManager.getPackageInfo(context.packageName, 0).versionName }.getOrNull() ?: "—"
    }
}
