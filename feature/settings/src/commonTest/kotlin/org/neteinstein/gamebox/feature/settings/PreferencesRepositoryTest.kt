package org.neteinstein.gamebox.feature.settings

import com.russhwolf.settings.MapSettings
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.core.model.ThemeMode
import org.neteinstein.gamebox.feature.settings.data.SettingsLanguageRepository
import org.neteinstein.gamebox.feature.settings.data.SettingsThemeRepository
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull

class PreferencesRepositoryTest {
    @Test
    fun themeDefaultsToSystem() = assertEquals(ThemeMode.SYSTEM, SettingsThemeRepository(MapSettings()).themeMode.value)

    @Test
    fun themePersistsAcrossInstances() {
        val settings = MapSettings()
        SettingsThemeRepository(settings).setThemeMode(ThemeMode.DARK)
        assertEquals(ThemeMode.DARK, SettingsThemeRepository(settings).themeMode.value)
    }

    @Test
    fun themeIgnoresAnUnknownStoredValue() {
        val settings = MapSettings("theme_mode" to "PURPLE")
        assertEquals(ThemeMode.SYSTEM, SettingsThemeRepository(settings).themeMode.value)
    }

    @Test
    fun languageDefaultsToFollowingTheDevice() = assertNull(SettingsLanguageRepository(MapSettings()).language.value)

    @Test
    fun languagePersistsAcrossInstances() {
        val settings = MapSettings()
        SettingsLanguageRepository(settings).setLanguage(AppLanguage.PT)
        assertEquals(AppLanguage.PT, SettingsLanguageRepository(settings).language.value)
    }

    @Test
    fun clearingTheLanguageRemovesTheStoredValue() {
        val settings = MapSettings()
        val repo = SettingsLanguageRepository(settings)
        repo.setLanguage(AppLanguage.EN)
        repo.setLanguage(null)
        assertNull(repo.language.value)
        assertFalse(settings.hasKey("app_language"))
        assertNull(SettingsLanguageRepository(settings).language.value)
    }

    @Test
    fun languageIgnoresAnUnknownStoredValue() {
        val settings = MapSettings("app_language" to "klingon")
        assertNull(SettingsLanguageRepository(settings).language.value)
    }
}
