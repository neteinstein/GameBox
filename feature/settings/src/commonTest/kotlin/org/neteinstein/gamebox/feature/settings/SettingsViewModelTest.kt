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
import org.neteinstein.gamebox.feature.settings.domain.GetOfflineGamesUseCase
import org.neteinstein.gamebox.feature.settings.domain.OfflineGame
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
    private val games =
        listOf(
            OfflineGame("MathClash", "1.4.0 (46c1db2)", "2026-12-10", downloaded = true),
            OfflineGame("Halloween Minder", "30373325bb2a7379", null, downloaded = false),
        )
    private val offlineGames = GetOfflineGamesUseCase { games }

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun startsFromThePersistedChoices() {
        theme.setThemeMode(ThemeMode.LIGHT)
        language.setLanguage(AppLanguage.PT)
        val state = SettingsViewModel(theme, language, offlineGames).state.value
        assertEquals(ThemeMode.LIGHT, state.themeMode)
        assertEquals(AppLanguage.PT, state.language)
    }

    @Test
    fun selectionsUpdateTheRepositoriesAndTheState() =
        runTest(UnconfinedTestDispatcher()) {
            val vm = SettingsViewModel(theme, language, offlineGames)
            val collector = launch { vm.state.collect {} }

            vm.onThemeModeSelect(ThemeMode.DARK)
            vm.onLanguageSelect(AppLanguage.EN)
            assertEquals(SettingsUiState(ThemeMode.DARK, AppLanguage.EN, games), vm.state.value)
            assertEquals(ThemeMode.DARK, theme.themeMode.value)

            vm.onLanguageSelect(null)
            assertEquals(SettingsUiState(ThemeMode.DARK, null, games), vm.state.value)
            collector.cancel()
        }

    @Test
    fun listsEachScreenGamesVersionOnTheDevice() =
        runTest(UnconfinedTestDispatcher()) {
            val vm = SettingsViewModel(theme, language, offlineGames)
            val collector = launch { vm.state.collect {} }
            assertEquals(games, vm.state.value.offlineGames)
            collector.cancel()
        }
}
