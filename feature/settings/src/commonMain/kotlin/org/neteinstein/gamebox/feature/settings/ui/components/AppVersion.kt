package org.neteinstein.gamebox.feature.settings.ui.components

import androidx.compose.runtime.Composable

/** The installed build's version name (e.g. "1.0.42"), shown in Settings → About. */
@Composable
expect fun rememberAppVersion(): String
