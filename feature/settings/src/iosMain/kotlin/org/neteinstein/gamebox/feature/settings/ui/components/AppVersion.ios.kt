package org.neteinstein.gamebox.feature.settings.ui.components

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import platform.Foundation.NSBundle

@Composable
actual fun rememberAppVersion(): String =
    remember {
        NSBundle.mainBundle.infoDictionary?.get("CFBundleShortVersionString") as? String ?: "—"
    }
