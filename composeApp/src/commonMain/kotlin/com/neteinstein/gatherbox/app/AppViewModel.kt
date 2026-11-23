package com.neteinstein.gatherbox.app

import androidx.lifecycle.ViewModel
import com.neteinstein.gatherbox.app.domain.CycleThemeUseCase
import com.neteinstein.gatherbox.app.domain.ThemeRepository
import com.neteinstein.gatherbox.core.model.ThemeMode
import kotlinx.coroutines.flow.StateFlow

/** App-wide state shared by every screen: today just the theme. */
class AppViewModel(
    repository: ThemeRepository,
    private val cycleTheme: CycleThemeUseCase,
) : ViewModel() {
    val themeMode: StateFlow<ThemeMode> = repository.themeMode

    fun onToggleTheme() = cycleTheme()
}
