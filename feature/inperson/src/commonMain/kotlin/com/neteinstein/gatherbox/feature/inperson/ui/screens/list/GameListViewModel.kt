package com.neteinstein.gatherbox.feature.inperson.ui.screens.list

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.neteinstein.gatherbox.core.model.Category
import com.neteinstein.gatherbox.core.model.GameFilter
import com.neteinstein.gatherbox.core.model.GroupSize
import com.neteinstein.gatherbox.core.model.InPersonGame
import com.neteinstein.gatherbox.core.model.Place
import com.neteinstein.gatherbox.core.model.YoungestPlayer
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.FilterGamesUseCase
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.GetCategoryUseCase
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.PickRandomGameUseCase
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.mapLatest
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class GameListUiState(
    val loading: Boolean = true,
    val category: Category? = null,
    val filter: GameFilter = GameFilter(),
    val games: List<InPersonGame> = emptyList(),
    val openGameId: String? = null,
    val notFound: Boolean = false,
)

/** One category's games, refined by the filter chips. */
@OptIn(ExperimentalCoroutinesApi::class)
class GameListViewModel(
    categoryId: String,
    private val getCategory: GetCategoryUseCase,
    private val filterGames: FilterGamesUseCase,
    private val pickRandomGame: PickRandomGameUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(GameListUiState(filter = GameFilter(categoryId = categoryId)))
    val state: StateFlow<GameListUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            val category = getCategory(categoryId)
            _state.update { it.copy(category = category, notFound = category == null) }
        }
        _state
            .mapLatest { it.filter }
            .distinctUntilChanged()
            .onEach { filter ->
                val games = filterGames(filter)
                _state.update { if (it.filter == filter) it.copy(loading = false, games = games) else it }
            }.launchIn(viewModelScope)
    }

    fun onPlaceSelected(place: Place?) = updateFilter { it.copy(place = place) }

    fun onYoungestPlayerSelected(youngest: YoungestPlayer?) = updateFilter { it.copy(youngestPlayer = youngest) }

    fun onGroupSizeSelected(size: GroupSize?) = updateFilter { it.copy(groupSize = size) }

    fun onNoMaterialsToggled() = updateFilter { it.copy(noMaterialsOnly = !it.noMaterialsOnly) }

    fun onClearFilters() = updateFilter { GameFilter(categoryId = it.categoryId) }

    fun onSurpriseMe() {
        viewModelScope.launch {
            val pick = pickRandomGame(_state.value.filter)
            _state.update { it.copy(openGameId = pick?.id) }
        }
    }

    fun onNavigated() = _state.update { it.copy(openGameId = null) }

    private fun updateFilter(change: (GameFilter) -> GameFilter) = _state.update { it.copy(filter = change(it.filter)) }
}
