package com.neteinstein.gatherbox.app.domain

import com.neteinstein.gatherbox.core.model.ThemeMode
import kotlinx.coroutines.flow.StateFlow

interface ThemeRepository {
    val themeMode: StateFlow<ThemeMode>

    fun setThemeMode(mode: ThemeMode)
}

/** System → Light → Dark → System. */
class CycleThemeUseCase(
    private val repository: ThemeRepository,
) {
    operator fun invoke() {
        val next =
            when (repository.themeMode.value) {
                ThemeMode.SYSTEM -> ThemeMode.LIGHT
                ThemeMode.LIGHT -> ThemeMode.DARK
                ThemeMode.DARK -> ThemeMode.SYSTEM
            }
        repository.setThemeMode(next)
    }
}
