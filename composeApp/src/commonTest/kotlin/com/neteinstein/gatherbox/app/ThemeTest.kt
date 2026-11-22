package com.neteinstein.gatherbox.app

import com.neteinstein.gatherbox.app.data.SettingsThemeRepository
import com.neteinstein.gatherbox.app.domain.CycleThemeUseCase
import com.neteinstein.gatherbox.core.model.ThemeMode
import com.russhwolf.settings.MapSettings
import kotlin.test.Test
import kotlin.test.assertEquals

class ThemeTest {
    @Test
    fun defaultsToSystem() = assertEquals(ThemeMode.SYSTEM, SettingsThemeRepository(MapSettings()).themeMode.value)

    @Test
    fun persistsAcrossInstances() {
        val settings = MapSettings()
        SettingsThemeRepository(settings).setThemeMode(ThemeMode.DARK)
        assertEquals(ThemeMode.DARK, SettingsThemeRepository(settings).themeMode.value)
    }

    @Test
    fun ignoresAnUnknownStoredValue() {
        val settings = MapSettings("theme_mode" to "PURPLE")
        assertEquals(ThemeMode.SYSTEM, SettingsThemeRepository(settings).themeMode.value)
    }

    @Test
    fun cyclesSystemLightDark() {
        val repo = SettingsThemeRepository(MapSettings())
        val cycle = CycleThemeUseCase(repo)
        val seen = List(4) { cycle().let { repo.themeMode.value } }
        assertEquals(listOf(ThemeMode.LIGHT, ThemeMode.DARK, ThemeMode.SYSTEM, ThemeMode.LIGHT), seen)
    }

    @Test
    fun appViewModelExposesAndTogglesTheTheme() {
        val repo = SettingsThemeRepository(MapSettings())
        val vm = AppViewModel(repo, CycleThemeUseCase(repo))
        vm.onToggleTheme()
        assertEquals(ThemeMode.LIGHT, vm.themeMode.value)
    }
}
