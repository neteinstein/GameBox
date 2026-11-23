package org.neteinstein.gamebox.app

import androidx.lifecycle.ViewModel
import kotlinx.coroutines.flow.StateFlow
import org.neteinstein.gamebox.app.domain.CycleThemeUseCase
import org.neteinstein.gamebox.app.domain.ThemeRepository
import org.neteinstein.gamebox.core.model.ThemeMode

/** App-wide state shared by every screen: today just the theme. */
class AppViewModel(
    repository: ThemeRepository,
    private val cycleTheme: CycleThemeUseCase,
) : ViewModel() {
    val themeMode: StateFlow<ThemeMode> = repository.themeMode

    fun onToggleTheme() = cycleTheme()
}
