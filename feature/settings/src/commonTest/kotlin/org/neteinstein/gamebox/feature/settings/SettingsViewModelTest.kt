package org.neteinstein.gamebox.feature.settings

import com.russhwolf.settings.MapSettings
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.core.model.ThemeMode
import org.neteinstein.gamebox.feature.settings.data.SettingsLanguageRepository
import org.neteinstein.gamebox.feature.settings.data.SettingsThemeRepository
import org.neteinstein.gamebox.feature.settings.ui.screens.SettingsUiState
import org.neteinstein.gamebox.feature.settings.ui.screens.SettingsViewModel
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals

@OptIn(ExperimentalCoroutinesApi::class)
class SettingsViewModelTest {
    private val settings = MapSettings()
    private val theme = SettingsThemeRepository(settings)
    private val language = SettingsLanguageRepository(settings)

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun startsFromThePersistedChoices() {
        theme.setThemeMode(ThemeMode.LIGHT)
        language.setLanguage(AppLanguage.PT)
        assertEquals(SettingsUiState(ThemeMode.LIGHT, AppLanguage.PT), SettingsViewModel(theme, language).state.value)
    }

    @Test
    fun selectionsUpdateTheRepositoriesAndTheState() =
        runTest(UnconfinedTestDispatcher()) {
            val vm = SettingsViewModel(theme, language)
            val collector = launch { vm.state.collect {} }

            vm.onThemeModeSelect(ThemeMode.DARK)
            vm.onLanguageSelect(AppLanguage.EN)
            assertEquals(SettingsUiState(ThemeMode.DARK, AppLanguage.EN), vm.state.value)
            assertEquals(ThemeMode.DARK, theme.themeMode.value)

            vm.onLanguageSelect(null)
            assertEquals(SettingsUiState(ThemeMode.DARK, null), vm.state.value)
            collector.cancel()
        }
}
