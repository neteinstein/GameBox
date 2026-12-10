package org.neteinstein.gamebox.app

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.core.model.ThemeMode
import org.neteinstein.gamebox.feature.digital.domain.KeepOfflineGamesFreshUseCase
import org.neteinstein.gamebox.feature.settings.domain.LanguageRepository
import org.neteinstein.gamebox.feature.settings.domain.ThemeRepository

/**
 * App-wide state shared by every screen: the theme and the language override (set in Settings).
 * While the app is in the foreground it also keeps the screen games' offline copies up to date.
 */
class AppViewModel(
    themeRepository: ThemeRepository,
    languageRepository: LanguageRepository,
    private val keepOfflineGamesFresh: KeepOfflineGamesFreshUseCase,
) : ViewModel() {
    val themeMode: StateFlow<ThemeMode> = themeRepository.themeMode

    /** `null` = follow the device language. */
    val language: StateFlow<AppLanguage?> = languageRepository.language

    private var offlineUpdates: Job? = null

    /** The app came to the foreground: update the offline copies (and keep trying while offline). */
    fun onForeground() {
        if (offlineUpdates?.isActive == true) return
        offlineUpdates = viewModelScope.launch { keepOfflineGamesFresh() }
    }

    /** The app went to the background: stop checking until it's back. */
    fun onBackground() {
        offlineUpdates?.cancel()
        offlineUpdates = null
    }
}
