package org.neteinstein.gamebox.feature.digital

import com.russhwolf.settings.MapSettings
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.advanceTimeBy
import kotlinx.coroutines.test.currentTime
import kotlinx.coroutines.test.runTest
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.feature.digital.data.DigitalGameRepositoryImpl
import org.neteinstein.gamebox.feature.digital.data.SettingsDigitalCatalogCache
import org.neteinstein.gamebox.feature.digital.domain.KeepOfflineGamesFreshUseCase
import org.neteinstein.gamebox.feature.digital.domain.RefreshOutcome.CHECKED
import org.neteinstein.gamebox.feature.digital.domain.RefreshOutcome.UNREACHABLE
import org.neteinstein.gamebox.feature.digital.domain.RefreshOutcome.UNSUPPORTED
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.time.Duration.Companion.hours
import kotlin.time.Duration.Companion.minutes

@OptIn(ExperimentalCoroutinesApi::class)
class KeepOfflineGamesFreshTest {
    private val games = DigitalGameRepositoryImpl({ AppLanguage.EN }, { error("offline") }, SettingsDigitalCatalogCache(MapSettings()))

    @Test
    fun whileOfflineItTriesAgainEveryMinuteUntilASiteAnswers() =
        runTest {
            val offline = FakeOfflineGames(UNREACHABLE, UNREACHABLE, CHECKED)
            KeepOfflineGamesFreshUseCase(games, offline, testScheduler.timeSource)()
            assertEquals(3, offline.refreshes)
            assertEquals(2.minutes.inWholeMilliseconds, currentTime)
        }

    @Test
    fun afterACheckItWaitsAnHourBeforeCheckingAgain() =
        runTest {
            val offline = FakeOfflineGames()
            val keepFresh = KeepOfflineGamesFreshUseCase(games, offline, testScheduler.timeSource)
            keepFresh()
            advanceTimeBy(30.minutes)
            keepFresh()
            assertEquals(1, offline.refreshes, "back in the foreground soon after: no new check")
            advanceTimeBy(31.minutes)
            keepFresh()
            assertEquals(2, offline.refreshes)
        }

    @Test
    fun withoutDownloadsItStopsAtOnce() =
        runTest {
            val offline = FakeOfflineGames(UNSUPPORTED)
            val keepFresh = KeepOfflineGamesFreshUseCase(games, offline, testScheduler.timeSource)
            keepFresh()
            assertEquals(1, offline.refreshes)
            assertEquals(0L, currentTime)
        }

    @Test
    fun goingToTheBackgroundStopsTheRetries() =
        runTest {
            val offline = FakeOfflineGames(*Array(100) { UNREACHABLE })
            val job = launch { KeepOfflineGamesFreshUseCase(games, offline, testScheduler.timeSource)() }
            advanceTimeBy(4.minutes + 1.minutes / 2)
            job.cancel()
            val tries = offline.refreshes
            advanceTimeBy(1.hours)
            assertEquals(5, tries)
            assertEquals(tries, offline.refreshes)
        }
}
