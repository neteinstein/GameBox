package org.neteinstein.gamebox.feature.digital

import com.russhwolf.settings.MapSettings
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.core.model.DigitalSection
import org.neteinstein.gamebox.feature.digital.data.DigitalGameRepositoryImpl
import org.neteinstein.gamebox.feature.digital.data.SettingsDigitalCatalogCache
import org.neteinstein.gamebox.feature.digital.domain.GetDigitalGamesUseCase
import org.neteinstein.gamebox.feature.digital.domain.RefreshDigitalGamesUseCase
import org.neteinstein.gamebox.feature.digital.ui.screens.list.DigitalGamesViewModel
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

private fun game(
    id: String,
    title: String = id.replaceFirstChar { it.uppercase() },
    playUrl: String = "https://$id.example.com/",
    pt: String? = "Jogo $title",
    players: String = "\"minPlayers\": 2, \"maxPlayers\": 4",
) = """
    {
      "id": "$id",
      "title": { "en": "$title"${pt?.let { ", \"pt\": \"$it\"" } ?: ""} },
      "description": { "en": "About $title"${pt?.let { ", \"pt\": \"Sobre $it\"" } ?: ""} },
      "playUrl": "$playUrl",
      "iconUrl": "https://www.pedrovicente.pt/_astro/$id.webp",
      $players
    }
    """.trimIndent()

private fun feed(
    vararg sections: Pair<String, List<String>>,
    version: Int = 1,
) = """
    {
      "version": $version,
      "sections": [${sections.joinToString { (id, games) ->
    """{"id": "$id", "games": [${games.joinToString()}]}"""
}}],
      "somethingNew": true
    }
    """.trimIndent()

@OptIn(ExperimentalCoroutinesApi::class)
class RemoteCatalogTest {
    private var language = AppLanguage.EN
    private val cache = MemoryCache()
    private var fetches = 0
    private var body: String? = null
    private val repo =
        DigitalGameRepositoryImpl({ language }, {
            fetches++
            body ?: error("offline")
        }, cache)

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun offlineWithNoCacheServesTheBundledList() =
        runTest {
            assertFalse(repo.refresh())
            assertEquals(5, repo.games().size)
            assertNull(repo.games().first().iconUrl)
        }

    @Test
    fun aFetchedFeedReplacesTheListAndIsCached() =
        runTest {
            body = feed("education" to listOf(game("zeta"), game("alpha")), "festive" to listOf(game("boo")))
            assertTrue(repo.refresh())
            val games = repo.games()
            assertEquals(listOf("alpha", "zeta", "boo"), games.map { it.id })
            assertEquals(DigitalSection.FESTIVE, games.last().section)
            assertEquals("https://www.pedrovicente.pt/_astro/alpha.webp", games.first().iconUrl)
            assertEquals(2, games.first().minPlayers)
            assertEquals(body, cache.raw)
            assertFalse(repo.refresh(), "the same feed again changes nothing")
            assertEquals(1, cache.writes)
        }

    @Test
    fun theCachedFeedIsServedOffline() =
        runTest {
            cache.raw = feed("education" to listOf(game("new-game")))
            val game = repo.game("new-game")!!
            assertEquals("new_game", game.iconKey)
            assertFalse(repo.refresh())
            assertEquals(listOf("new-game"), repo.games().map { it.id })
        }

    @Test
    fun textFollowsTheLanguageAndFallsBackToEnglish() =
        runTest {
            body = feed("education" to listOf(game("alpha"), game("beta", pt = null)))
            repo.refresh()
            language = AppLanguage.PT
            val games = repo.games().associateBy { it.id }
            assertEquals("Jogo Alpha", games.getValue("alpha").title)
            assertEquals("Sobre Jogo Alpha", games.getValue("alpha").description)
            assertEquals("Beta", games.getValue("beta").title)
            assertEquals("About Beta", games.getValue("beta").description)
        }

    @Test
    fun unusableFeedsNeverReplaceTheList() =
        runTest {
            for (bad in listOf(
                "not json",
                feed("education" to listOf(game("alpha")), version = 2),
                feed(),
                feed("party" to listOf(game("bachelor-party-box"))),
                feed("education" to listOf(game("insecure", playUrl = "http://insecure.example.com/"))),
            )) {
                body = bad
                assertFalse(repo.refresh(), bad)
                assertEquals(5, repo.games().size, bad)
            }
            assertNull(cache.raw)
        }

    @Test
    fun invalidGamesAndUnknownSectionsAreDroppedOneByOne() =
        runTest {
            body =
                feed(
                    "education" to listOf(game("good", players = "\"minPlayers\": null"), game("bad", playUrl = "ftp://x/")),
                    "brand-new-section" to listOf(game("later")),
                )
            assertTrue(repo.refresh())
            val games = repo.games()
            assertEquals(listOf("good"), games.map { it.id })
            assertNull(games.single().minPlayers)
            assertNull(games.single().maxPlayers)
        }

    @Test
    fun aBadFeedAfterAGoodOneKeepsTheGoodOne() =
        runTest {
            body = feed("education" to listOf(game("alpha")))
            repo.refresh()
            body = "{}"
            assertFalse(repo.refresh())
            assertEquals(listOf("alpha"), repo.games().map { it.id })
        }

    @Test
    fun listViewModelShowsTheNewListAfterRefreshing() =
        runTest {
            body = feed("festive" to listOf(game("boo")))
            val vm = DigitalGamesViewModel(GetDigitalGamesUseCase(repo), RefreshDigitalGamesUseCase(repo))
            assertEquals(1, fetches)
            assertEquals(
                listOf(DigitalSection.FESTIVE),
                vm.state.value.sections
                    .map { it.first },
            )
            assertEquals(
                "boo",
                vm.state.value.sections
                    .single()
                    .second
                    .single()
                    .id,
            )
        }

    @Test
    fun settingsCacheRoundTrips() {
        val settingsCache = SettingsDigitalCatalogCache(MapSettings())
        assertNull(settingsCache.read())
        settingsCache.write("{}")
        assertEquals("{}", settingsCache.read())
    }
}
