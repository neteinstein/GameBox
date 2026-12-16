package org.neteinstein.gamebox.feature.digital

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.core.model.DigitalSection
import org.neteinstein.gamebox.feature.digital.data.DigitalGameRepositoryImpl
import org.neteinstein.gamebox.feature.digital.domain.GetDigitalGameUseCase
import org.neteinstein.gamebox.feature.digital.domain.GetDigitalGamesUseCase
import org.neteinstein.gamebox.feature.digital.domain.GetLocalGameCopyUseCase
import org.neteinstein.gamebox.feature.digital.domain.RefreshDigitalGamesUseCase
import org.neteinstein.gamebox.feature.digital.ui.screens.list.DigitalGamesViewModel
import org.neteinstein.gamebox.feature.digital.ui.screens.player.GamePlayerViewModel
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

@OptIn(ExperimentalCoroutinesApi::class)
class DigitalTest {
    private var language = AppLanguage.EN

    // Offline with nothing cached: the bundled list.
    private val repo = DigitalGameRepositoryImpl({ language }, { error("offline") }, MemoryCache())
    private val localCopy = GetLocalGameCopyUseCase(FakeOfflineGames())

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun catalogListsTheGamesByAgeThenAlphabetically() =
        runTest {
            for (lang in AppLanguage.entries) {
                language = lang
                val games = repo.games()
                assertEquals(
                    listOf("memory-clash", "halloween-minder", "abecedario", "math-clash", "desvio-fatal", "pensatempo"),
                    games.map { it.id },
                    "$lang",
                )
                assertTrue(games.all { it.playUrl.startsWith("https://") && it.playUrl.endsWith("/") })
            }
        }

    @Test
    fun eachGameHasTheAgesItIsFor() =
        runTest {
            val ages = repo.games().associate { it.id to (it.minAge to it.maxAge) }
            assertEquals(
                mapOf(
                    "abecedario" to (5 to 6),
                    "math-clash" to (5 to 99),
                    "memory-clash" to (3 to 99),
                    "pensatempo" to (7 to 99),
                    "halloween-minder" to (4 to 99),
                    "desvio-fatal" to (6 to 99),
                ),
                ages,
            )
        }

    @Test
    fun desvioFatalIsForTwoToSevenPlayersOnItsOwnDomain() =
        runTest {
            val game = repo.game("desvio-fatal")!!
            assertEquals("Desvio Fatal", game.title)
            assertEquals("https://desviofatal.pedrovicente.pt/", game.playUrl)
            assertEquals(2, game.minPlayers)
            assertEquals(7, game.maxPlayers)
            assertEquals("desvio_fatal", game.iconKey)
        }

    @Test
    fun abecedarioIsForOneOrTwoPlayers() =
        runTest {
            val game = repo.game("abecedario")!!
            assertEquals("Abecedário", game.title)
            assertEquals("https://abecedario.pedrovicente.pt/", game.playUrl)
            assertEquals(DigitalSection.EDUCATION, game.section)
            assertEquals(1, game.minPlayers)
            assertEquals(2, game.maxPlayers)
            assertEquals("abecedario", game.iconKey)
        }

    @Test
    fun clashGamesUseTheirOwnDomains() =
        runTest {
            // neteinstein.github.io/{MathClash,MemoryClash}/ now 301 to cleartext http://, which
            // Android WebView, iOS ATS and the web iframe (mixed content) all refuse to follow.
            assertEquals("https://mathclash.pedrovicente.pt/", repo.game("math-clash")!!.playUrl)
            assertEquals("https://memoryclash.pedrovicente.pt/", repo.game("memory-clash")!!.playUrl)
            assertTrue(repo.games().none { "neteinstein.github.io" in it.playUrl })
        }

    @Test
    fun descriptionsFollowTheDeviceLanguage() =
        runTest {
            val en = repo.game("math-clash")!!.description
            language = AppLanguage.PT
            val pt = repo.game("math-clash")!!.description
            assertTrue(en.startsWith("A maths game"))
            assertTrue(pt.startsWith("Um jogo de matemática"))
            assertNotEquals(en, pt)
        }

    @Test
    fun unknownGameIsNull() = runTest { assertNull(GetDigitalGameUseCase(repo)("nope")) }

    @Test
    fun listViewModelGroupsByMinimumAgeThenAlphabetically() =
        runTest {
            val vm = DigitalGamesViewModel(GetDigitalGamesUseCase(repo), RefreshDigitalGamesUseCase(repo))
            val s = vm.state.value
            assertFalse(s.loading)
            assertEquals(listOf(3, 4, 5, 6, 7), s.ageGroups.map { it.first })
            assertEquals(
                listOf("Abecedário", "MathClash"),
                s.ageGroups
                    .single { it.first == 5 }
                    .second
                    .map { it.title },
            )
        }

    @Test
    fun playerTracksLoadingErrorAndRetry() =
        runTest {
            val vm = GamePlayerViewModel("pensatempo", GetDigitalGameUseCase(repo), localCopy)
            assertEquals(
                "Pensatempo",
                vm.state.value.game
                    ?.title,
            )
            assertTrue(vm.state.value.pageLoading)
            vm.onLoadingChange(false)
            assertFalse(vm.state.value.pageLoading)
            vm.onError()
            assertTrue(vm.state.value.error)
            vm.onLoadingChange(false)
            assertTrue(vm.state.value.error, "a late page-finished must not clear the error")
            vm.onRetry()
            assertFalse(vm.state.value.error)
            assertTrue(vm.state.value.pageLoading)
            assertEquals(1, vm.state.value.reloadKey)
        }

    @Test
    fun playerReportsAnUnknownGame() =
        runTest {
            val state = GamePlayerViewModel("nope", GetDigitalGameUseCase(repo), localCopy).state.value
            assertTrue(state.notFound)
            assertNull(state.localCopy)
        }

    @Test
    fun playerHasTheGamesCopyOnTheDeviceForOffline() =
        runTest {
            val copy = GamePlayerViewModel("math-clash", GetDigitalGameUseCase(repo), localCopy).state.value.localCopy
            assertEquals("math-clash:index.html", copy?.read("index.html")?.decodeToString())
        }
}
