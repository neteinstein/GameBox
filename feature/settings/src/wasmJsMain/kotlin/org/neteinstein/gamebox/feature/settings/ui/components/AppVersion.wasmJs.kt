package org.neteinstein.gamebox.feature.settings.ui.components

import androidx.compose.runtime.Composable

// The web build is deployed straight from main and has no installed-package version to read.
// Matches androidApp/build.gradle.kts's default versionName; bump it by hand with notable web releases.
private const val WEB_VERSION_NAME = "1.0.0"

@Composable
actual fun rememberAppVersion(): String = WEB_VERSION_NAME
