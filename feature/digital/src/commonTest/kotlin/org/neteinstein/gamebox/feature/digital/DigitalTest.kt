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
    private val repo = DigitalGameRepositoryImpl { language }
    private val localCopy = GetLocalGameCopyUseCase(FakeOfflineGames())

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun catalogHasTheFourEducationGamesAndHalloweenMinder() =
        runTest {
            val games = repo.games()
            assertEquals(listOf("abecedario", "math-clash", "memory-clash", "pensatempo", "halloween-minder"), games.map { it.id })
            assertEquals(4, games.count { it.section == DigitalSection.EDUCATION })
            assertEquals(DigitalSection.FESTIVE, games.last().section)
            assertTrue(games.all { it.playUrl.startsWith("https://") && it.playUrl.endsWith("/") })
        }

    @Test
    fun eachSectionIsSortedAlphabeticallyInBothLanguages() =
        runTest {
            for (lang in AppLanguage.entries) {
                language = lang
                val games = repo.games()
                assertEquals(games.sortedBy { it.section }, games, "sections stay grouped in DigitalSection order")
                games.groupBy { it.section }.values.forEach { section ->
                    val titles = section.map { it.title.lowercase() }
                    assertEquals(titles.sorted(), titles, "$lang ${section.first().section}")
                }
            }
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
    fun listViewModelGroupsBySectionInOrder() =
        runTest {
            val vm = DigitalGamesViewModel(GetDigitalGamesUseCase(repo))
            val s = vm.state.value
            assertFalse(s.loading)
            assertEquals(listOf(DigitalSection.EDUCATION, DigitalSection.FESTIVE), s.sections.map { it.first })
            assertEquals(
                4,
                s.sections
                    .first()
                    .second.size,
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
