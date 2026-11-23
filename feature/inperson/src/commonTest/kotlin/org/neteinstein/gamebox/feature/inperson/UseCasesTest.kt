package org.neteinstein.gamebox.feature.inperson

import kotlinx.coroutines.test.runTest
import org.neteinstein.gamebox.core.model.GameFilter
import org.neteinstein.gamebox.core.model.Place
import org.neteinstein.gamebox.feature.inperson.domain.usecase.FilterGamesUseCase
import org.neteinstein.gamebox.feature.inperson.domain.usecase.GetCategoriesUseCase
import org.neteinstein.gamebox.feature.inperson.domain.usecase.GetGameUseCase
import org.neteinstein.gamebox.feature.inperson.domain.usecase.PickRandomGameUseCase
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class UseCasesTest {
    private val repo =
        FakeRepository(
            listOf(
                game("a", categoryId = "family", facets = facets(outdoor = false)),
                game("b", categoryId = "family", facets = facets(outdoor = true)),
                game("c", categoryId = "camp", facets = facets(outdoor = true)),
            ),
        )

    @Test
    fun filterKeepsCatalogOrder() =
        runTest {
            val result = FilterGamesUseCase(repo)(GameFilter(place = Place.OUTDOORS))
            assertEquals(listOf("b", "c"), result.map { it.id })
        }

    @Test
    fun getCategoriesAndGamePassThrough() =
        runTest {
            assertEquals(listOf("family", "camp"), GetCategoriesUseCase(repo)().map { it.id })
            assertEquals("c", GetGameUseCase(repo)("c")?.id)
            assertNull(GetGameUseCase(repo)("zzz"))
        }

    @Test
    fun randomPickRespectsTheFilter() =
        runTest {
            val pick = PickRandomGameUseCase(repo, Random(1))
            repeat(20) {
                val g = pick(GameFilter(categoryId = "family", place = Place.OUTDOORS))
                assertEquals("b", g?.id)
            }
        }

    @Test
    fun randomPickAvoidsTheExcludedGameWhenPossible() =
        runTest {
            val pick = PickRandomGameUseCase(repo, Random(7))
            repeat(30) { assertNotEquals("a", pick(excludeId = "a")?.id) }
        }

    @Test
    fun randomPickFallsBackToTheExcludedGameWhenItIsTheOnlyMatch() =
        runTest {
            val pick = PickRandomGameUseCase(repo)
            assertEquals("c", pick(GameFilter(categoryId = "camp"), excludeId = "c")?.id)
        }

    @Test
    fun randomPickIsNullWhenNothingMatches() =
        runTest {
            assertNull(PickRandomGameUseCase(repo)(GameFilter(categoryId = "none")))
        }

    @Test
    fun randomPickCoversEveryCandidate() =
        runTest {
            val pick = PickRandomGameUseCase(repo, Random(42))
            val seen = (1..60).mapNotNull { pick()?.id }.toSet()
            assertTrue(seen.containsAll(listOf("a", "b", "c")))
        }
}
