package org.neteinstein.gamebox.feature.settings.domain

import kotlinx.coroutines.flow.StateFlow
import org.neteinstein.gamebox.core.model.ThemeMode

/** The user’s light/dark/system choice, persisted across launches. */
interface ThemeRepository {
    val themeMode: StateFlow<ThemeMode>

    fun setThemeMode(mode: ThemeMode)
}
