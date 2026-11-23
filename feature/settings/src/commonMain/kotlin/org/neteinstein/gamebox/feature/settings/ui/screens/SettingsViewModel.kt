package org.neteinstein.gamebox.feature.settings.ui.screens

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.core.model.ThemeMode
import org.neteinstein.gamebox.feature.settings.domain.LanguageRepository
import org.neteinstein.gamebox.feature.settings.domain.ThemeRepository

data class SettingsUiState(
    val themeMode: ThemeMode = ThemeMode.SYSTEM,
    /** The in-app language override, or `null` to follow the device language. */
    val language: AppLanguage? = null,
)

class SettingsViewModel(
    private val themeRepository: ThemeRepository,
    private val languageRepository: LanguageRepository,
) : ViewModel() {
    val state: StateFlow<SettingsUiState> =
        combine(themeRepository.themeMode, languageRepository.language, ::SettingsUiState)
            .stateIn(
                viewModelScope,
                SharingStarted.WhileSubscribed(STOP_TIMEOUT_MS),
                SettingsUiState(themeRepository.themeMode.value, languageRepository.language.value),
            )

    fun onThemeModeSelect(mode: ThemeMode) = themeRepository.setThemeMode(mode)

    fun onLanguageSelect(language: AppLanguage?) = languageRepository.setLanguage(language)

    private companion object {
        const val STOP_TIMEOUT_MS = 5_000L
    }
}
