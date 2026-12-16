package org.neteinstein.gamebox.app

import com.russhwolf.settings.MapSettings
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceTimeBy
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.neteinstein.gamebox.app.data.AppLanguageProvider
import org.neteinstein.gamebox.app.data.OfflineGamesProviderImpl
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.core.model.DigitalGame
import org.neteinstein.gamebox.core.model.ThemeMode
import org.neteinstein.gamebox.feature.digital.data.DigitalGameRepositoryImpl
import org.neteinstein.gamebox.feature.digital.data.SettingsDigitalCatalogCache
import org.neteinstein.gamebox.feature.digital.domain.GameFiles
import org.neteinstein.gamebox.feature.digital.domain.KeepOfflineGamesFreshUseCase
import org.neteinstein.gamebox.feature.digital.domain.LocalCopyInfo
import org.neteinstein.gamebox.feature.digital.domain.OfflineGameRepository
import org.neteinstein.gamebox.feature.digital.domain.RefreshOutcome
import org.neteinstein.gamebox.feature.settings.data.SettingsLanguageRepository
import org.neteinstein.gamebox.feature.settings.data.SettingsThemeRepository
import org.neteinstein.gamebox.feature.settings.domain.OfflineGame
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.time.Duration.Companion.minutes

/** Never reaches a site; a copy is on the device for every game but Halloween Minder. */
private class OfflineEverywhere : OfflineGameRepository {
    var refreshes = 0

    override suspend fun localCopy(gameId: String) = GameFiles { null }

    override suspend fun copyInfo(gameId: String) =
        if (gameId == "halloween-minder") null else LocalCopyInfo("1.0.0 ($gameId)", "2026-12-10", downloaded = gameId == "pensatempo")

    override suspend fun refresh(games: List<DigitalGame>): RefreshOutcome {
        refreshes++
        return RefreshOutcome.UNREACHABLE
    }
}

@OptIn(ExperimentalCoroutinesApi::class)
class AppStateTest {
    private val games = DigitalGameRepositoryImpl({ AppLanguage.EN }, { error("offline") }, SettingsDigitalCatalogCache(MapSettings()))
    private val offline = OfflineEverywhere()

    @BeforeTest
    fun setUp() = Dispatchers.setMain(StandardTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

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
        val vm = AppViewModel(theme, language, KeepOfflineGamesFreshUseCase(games, offline))
        assertEquals(ThemeMode.SYSTEM, vm.themeMode.value)
        assertNull(vm.language.value)

        theme.setThemeMode(ThemeMode.DARK)
        language.setLanguage(AppLanguage.PT)
        assertEquals(ThemeMode.DARK, vm.themeMode.value)
        assertEquals(AppLanguage.PT, vm.language.value)
    }

    @Test
    fun offlineCopiesAreCheckedInTheForegroundOnly() =
        runTest {
            Dispatchers.setMain(StandardTestDispatcher(testScheduler))
            val settings = MapSettings()
            val keepFresh = KeepOfflineGamesFreshUseCase(games, offline)
            val vm = AppViewModel(SettingsThemeRepository(settings), SettingsLanguageRepository(settings), keepFresh)

            vm.onForeground()
            vm.onForeground()
            runCurrent()
            assertEquals(1, offline.refreshes, "a second foreground while checking doesn't start another loop")

            advanceTimeBy(1.minutes + 1.minutes / 2)
            assertEquals(2, offline.refreshes, "offline: tries again a minute later")

            vm.onBackground()
            advanceTimeBy(10.minutes)
            assertEquals(2, offline.refreshes, "no checks in the background")
        }

    @Test
    fun settingsListsTheVersionOfEachGamesCopy() =
        runTest {
            val listed = OfflineGamesProviderImpl(games, offline).offlineGames()
            assertEquals(5, listed.size, "a game without a copy isn't listed")
            assertEquals(OfflineGame("Memory Clash", "1.0.0 (memory-clash)", "2026-12-10", downloaded = false), listed.first())
            assertEquals(true, listed.single { it.title == "Pensatempo" }.downloaded)
        }
}
