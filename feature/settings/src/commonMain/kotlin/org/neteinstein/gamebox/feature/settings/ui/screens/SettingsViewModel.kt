package org.neteinstein.gamebox.feature.settings.ui.screens

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.core.model.ThemeMode
import org.neteinstein.gamebox.feature.settings.domain.GetOfflineGamesUseCase
import org.neteinstein.gamebox.feature.settings.domain.LanguageRepository
import org.neteinstein.gamebox.feature.settings.domain.OfflineGame
import org.neteinstein.gamebox.feature.settings.domain.ThemeRepository

data class SettingsUiState(
    val themeMode: ThemeMode = ThemeMode.SYSTEM,
    /** The in-app language override, or `null` to follow the device language. */
    val language: AppLanguage? = null,
    /** The screen games' copies on the device: which version, and when it was published. */
    val offlineGames: List<OfflineGame> = emptyList(),
)

class SettingsViewModel(
    private val themeRepository: ThemeRepository,
    private val languageRepository: LanguageRepository,
    getOfflineGames: GetOfflineGamesUseCase,
) : ViewModel() {
    private val offlineGames = MutableStateFlow<List<OfflineGame>>(emptyList())

    val state: StateFlow<SettingsUiState> =
        combine(themeRepository.themeMode, languageRepository.language, offlineGames, ::SettingsUiState)
            .stateIn(
                viewModelScope,
                SharingStarted.WhileSubscribed(STOP_TIMEOUT_MS),
                SettingsUiState(themeRepository.themeMode.value, languageRepository.language.value),
            )

    init {
        viewModelScope.launch { offlineGames.value = getOfflineGames() }
    }

    fun onThemeModeSelect(mode: ThemeMode) = themeRepository.setThemeMode(mode)

    fun onLanguageSelect(language: AppLanguage?) = languageRepository.setLanguage(language)

    private companion object {
        const val STOP_TIMEOUT_MS = 5_000L
    }
}
