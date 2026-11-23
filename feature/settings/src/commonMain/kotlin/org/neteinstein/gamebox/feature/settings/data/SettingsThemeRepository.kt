package org.neteinstein.gamebox.feature.settings.data

import com.russhwolf.settings.Settings
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.neteinstein.gamebox.core.model.ThemeMode
import org.neteinstein.gamebox.feature.settings.domain.ThemeRepository

/** Persists the theme choice in platform key-value storage (SharedPreferences, NSUserDefaults, localStorage). */
class SettingsThemeRepository(
    private val settings: Settings,
) : ThemeRepository {
    private val _themeMode =
        MutableStateFlow(
            settings.getStringOrNull(KEY)?.let { stored -> ThemeMode.entries.firstOrNull { it.name == stored } } ?: ThemeMode.SYSTEM,
        )
    override val themeMode: StateFlow<ThemeMode> = _themeMode.asStateFlow()

    override fun setThemeMode(mode: ThemeMode) {
        settings.putString(KEY, mode.name)
        _themeMode.value = mode
    }

    private companion object {
        const val KEY = "theme_mode"
    }
}
