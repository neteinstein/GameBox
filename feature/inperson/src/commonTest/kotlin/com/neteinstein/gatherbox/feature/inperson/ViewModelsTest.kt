package com.neteinstein.gatherbox.feature.inperson

import com.neteinstein.gatherbox.core.model.GroupSize
import com.neteinstein.gatherbox.core.model.Place
import com.neteinstein.gatherbox.core.model.YoungestPlayer
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.FilterGamesUseCase
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.GetCategoriesUseCase
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.GetCategoryUseCase
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.GetGameUseCase
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.PickRandomGameUseCase
import com.neteinstein.gatherbox.feature.inperson.ui.screens.detail.GameDetailViewModel
import com.neteinstein.gatherbox.feature.inperson.ui.screens.home.InPersonHomeViewModel
import com.neteinstein.gatherbox.feature.inperson.ui.screens.list.GameListViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import kotlin.random.Random
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

@OptIn(ExperimentalCoroutinesApi::class)
class ViewModelsTest {
    private val repo =
        FakeRepository(
            listOf(
                game("balloon", categoryId = "family", title = "Jogo do Balão", facets = facets(minAge = 5)),
                game("relay", categoryId = "family", title = "Relay", facets = facets(outdoor = true, minAge = 8, maxPlayers = 20)),
                game("tag", categoryId = "camp", title = "Giant Tag", facets = facets(outdoor = true, needsMaterials = false)),
            ),
        )

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    private fun homeVm(random: Random = Random(1)) =
        InPersonHomeViewModel(GetCategoriesUseCase(repo), FilterGamesUseCase(repo), PickRandomGameUseCase(repo, random))

    @Test
    fun homeLoadsCategoriesAndShowsNoResultsUntilAFilterIsActive() =
        runTest {
            val vm = homeVm()
            val s = vm.state.value
            assertFalse(s.loading)
            assertEquals(listOf("family", "camp"), s.categories.map { it.id })
            assertEquals(3, s.totalGames)
            assertNull(s.results)
        }

    @Test
    fun homeSearchIsAccentInsensitive() =
        runTest {
            val vm = homeVm()
            vm.onQueryChange("balao")
            assertEquals(
                listOf("balloon"),
                vm.state.value.results
                    ?.map { it.id },
            )
            vm.onQueryChange("")
            assertNull(vm.state.value.results)
        }

    @Test
    fun homeChipsCombineAndClear() =
        runTest {
            val vm = homeVm()
            vm.onPlaceSelected(Place.OUTDOORS)
            assertEquals(
                listOf("relay", "tag"),
                vm.state.value.results
                    ?.map { it.id },
            )
            vm.onGroupSizeSelected(GroupSize.LARGE)
            assertEquals(
                listOf("relay"),
                vm.state.value.results
                    ?.map { it.id },
            )
            vm.onYoungestPlayerSelected(YoungestPlayer.AGE_5)
            assertEquals(
                emptyList(),
                vm.state.value.results
                    ?.map { it.id },
            )
            vm.onClearFilters()
            assertNull(vm.state.value.results)
            vm.onNoMaterialsToggled()
            assertEquals(
                listOf("tag"),
                vm.state.value.results
                    ?.map { it.id },
            )
        }

    @Test
    fun homeSurpriseOpensAMatchingGameOrReportsNone() =
        runTest {
            val vm = homeVm()
            vm.onNoMaterialsToggled()
            vm.onSurpriseMe()
            assertEquals("tag", vm.state.value.openGameId)
            vm.onNavigated()
            assertNull(vm.state.value.openGameId)

            vm.onQueryChange("no such game")
            vm.onSurpriseMe()
            assertNull(vm.state.value.openGameId)
            assertTrue(vm.state.value.noMatchForSurprise)
            vm.onNavigated()
            assertFalse(vm.state.value.noMatchForSurprise)
        }

    @Test
    fun listShowsOnlyItsCategoryAndKeepsItWhenClearing() =
        runTest {
            val vm = GameListViewModel("family", GetCategoryUseCase(repo), FilterGamesUseCase(repo), PickRandomGameUseCase(repo))
            assertEquals(
                "family",
                vm.state.value.category
                    ?.id,
            )
            assertEquals(
                listOf("balloon", "relay"),
                vm.state.value.games
                    .map { it.id },
            )
            vm.onPlaceSelected(Place.OUTDOORS)
            assertEquals(
                listOf("relay"),
                vm.state.value.games
                    .map { it.id },
            )
            vm.onClearFilters()
            assertEquals("family", vm.state.value.filter.categoryId)
            assertEquals(2, vm.state.value.games.size)
        }

    @Test
    fun listSurprisePicksFromTheCategory() =
        runTest {
            val vm = GameListViewModel("camp", GetCategoryUseCase(repo), FilterGamesUseCase(repo), PickRandomGameUseCase(repo))
            vm.onSurpriseMe()
            assertEquals("tag", vm.state.value.openGameId)
        }

    @Test
    fun listReportsAnUnknownCategory() =
        runTest {
            val vm = GameListViewModel("nope", GetCategoryUseCase(repo), FilterGamesUseCase(repo), PickRandomGameUseCase(repo))
            assertTrue(vm.state.value.notFound)
        }

    @Test
    fun detailLoadsTheGameAndItsCategoryAndTicksMaterials() =
        runTest {
            val vm = GameDetailViewModel("relay", GetGameUseCase(repo), GetCategoryUseCase(repo), PickRandomGameUseCase(repo))
            val s = vm.state.value
            assertEquals("relay", s.game?.id)
            assertEquals("family", s.category?.id)
            vm.onMaterialToggled(1)
            vm.onMaterialToggled(2)
            vm.onMaterialToggled(1)
            assertEquals(setOf(2), vm.state.value.gatheredMaterials)
        }

    @Test
    fun detailAnotherGameNeverReturnsTheSameOne() =
        runTest {
            val vm = GameDetailViewModel("relay", GetGameUseCase(repo), GetCategoryUseCase(repo), PickRandomGameUseCase(repo, Random(3)))
            repeat(10) {
                vm.onAnotherGame()
                val next = assertNotNull(vm.state.value.openGameId)
                assertTrue(next != "relay")
                vm.onNavigated()
            }
        }

    @Test
    fun detailReportsAnUnknownGame() =
        runTest {
            val vm = GameDetailViewModel("nope", GetGameUseCase(repo), GetCategoryUseCase(repo), PickRandomGameUseCase(repo))
            assertTrue(vm.state.value.notFound)
            assertFalse(vm.state.value.loading)
        }
}
