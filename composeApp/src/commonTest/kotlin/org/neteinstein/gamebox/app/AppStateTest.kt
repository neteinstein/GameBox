package org.neteinstein.gamebox.app

import com.russhwolf.settings.MapSettings
import org.neteinstein.gamebox.app.data.AppLanguageProvider
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.core.model.ThemeMode
import org.neteinstein.gamebox.feature.settings.data.SettingsLanguageRepository
import org.neteinstein.gamebox.feature.settings.data.SettingsThemeRepository
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class AppStateTest {
    @Test
    fun contentFollowsTheDeviceUntilALanguageIsChosen() {
        val repo = SettingsLanguageRepository(MapSettings())
        val provider = AppLanguageProvider(repo) { AppLanguage.PT }
        assertEquals(AppLanguage.PT, provider.current())

        repo.setLanguage(AppLanguage.EN)
        assertEquals(AppLanguage.EN, provider.current())

        repo.setLanguage(null)
        assertEquals(AppLanguage.PT, provider.current())
    }

    @Test
    fun appViewModelExposesThemeAndLanguage() {
        val settings = MapSettings()
        val theme = SettingsThemeRepository(settings)
        val language = SettingsLanguageRepository(settings)
        val vm = AppViewModel(theme, language)
        assertEquals(ThemeMode.SYSTEM, vm.themeMode.value)
        assertNull(vm.language.value)

        theme.setThemeMode(ThemeMode.DARK)
        language.setLanguage(AppLanguage.PT)
        assertEquals(ThemeMode.DARK, vm.themeMode.value)
        assertEquals(AppLanguage.PT, vm.language.value)
    }
}
