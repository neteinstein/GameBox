package com.neteinstein.gatherbox.feature.inperson.ui.screens.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.neteinstein.gatherbox.core.model.Category
import com.neteinstein.gatherbox.core.model.GameFilter
import com.neteinstein.gatherbox.core.model.GroupSize
import com.neteinstein.gatherbox.core.model.InPersonGame
import com.neteinstein.gatherbox.core.model.Place
import com.neteinstein.gatherbox.core.model.YoungestPlayer
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.FilterGamesUseCase
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.GetCategoriesUseCase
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

data class InPersonHomeUiState(
    val loading: Boolean = true,
    val categories: List<Category> = emptyList(),
    val filter: GameFilter = GameFilter(),
    /** Null while no search or filter is active: the screen then shows the category grid. */
    val results: List<InPersonGame>? = null,
    /** Set by "Surprise me"; the screen navigates and calls [InPersonHomeViewModel.onNavigated]. */
    val openGameId: String? = null,
    val noMatchForSurprise: Boolean = false,
) {
    val totalGames: Int get() = categories.sumOf { it.gameCount }
}

@OptIn(ExperimentalCoroutinesApi::class)
class InPersonHomeViewModel(
    private val getCategories: GetCategoriesUseCase,
    private val filterGames: FilterGamesUseCase,
    private val pickRandomGame: PickRandomGameUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(InPersonHomeUiState())
    val state: StateFlow<InPersonHomeUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            val categories = getCategories()
            _state.update { it.copy(loading = false, categories = categories) }
        }
        _state
            .mapLatest { it.filter }
            .distinctUntilChanged()
            .onEach { filter ->
                val results = if (filter.isActive) filterGames(filter) else null
                _state.update { if (it.filter == filter) it.copy(results = results) else it }
            }.launchIn(viewModelScope)
    }

    fun onQueryChange(query: String) = updateFilter { it.copy(query = query) }

    fun onPlaceSelected(place: Place?) = updateFilter { it.copy(place = place) }

    fun onYoungestPlayerSelected(youngest: YoungestPlayer?) = updateFilter { it.copy(youngestPlayer = youngest) }

    fun onGroupSizeSelected(size: GroupSize?) = updateFilter { it.copy(groupSize = size) }

    fun onNoMaterialsToggled() = updateFilter { it.copy(noMaterialsOnly = !it.noMaterialsOnly) }

    fun onClearFilters() = updateFilter { GameFilter() }

    fun onSurpriseMe() {
        viewModelScope.launch {
            val pick = pickRandomGame(_state.value.filter)
            _state.update { it.copy(openGameId = pick?.id, noMatchForSurprise = pick == null) }
        }
    }

    fun onNavigated() = _state.update { it.copy(openGameId = null, noMatchForSurprise = false) }

    private fun updateFilter(change: (GameFilter) -> GameFilter) = _state.update { it.copy(filter = change(it.filter)) }
}
