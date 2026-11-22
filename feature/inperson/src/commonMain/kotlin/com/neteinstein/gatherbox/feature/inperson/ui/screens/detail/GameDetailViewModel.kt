package com.neteinstein.gatherbox.feature.inperson.ui.screens.detail

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.neteinstein.gatherbox.core.model.Category
import com.neteinstein.gatherbox.core.model.InPersonGame
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.GetCategoryUseCase
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.GetGameUseCase
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.PickRandomGameUseCase
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class GameDetailUiState(
    val loading: Boolean = true,
    val game: InPersonGame? = null,
    val category: Category? = null,
    val notFound: Boolean = false,
    /** Indexes of the materials ticked off while gathering them. Kept on screen only. */
    val gatheredMaterials: Set<Int> = emptySet(),
    val openGameId: String? = null,
)

class GameDetailViewModel(
    private val gameId: String,
    private val getGame: GetGameUseCase,
    private val getCategory: GetCategoryUseCase,
    private val pickRandomGame: PickRandomGameUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(GameDetailUiState())
    val state: StateFlow<GameDetailUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            val game = getGame(gameId)
            val category = game?.let { getCategory(it.categoryId) }
            _state.update { it.copy(loading = false, game = game, category = category, notFound = game == null) }
        }
    }

    fun onMaterialToggled(index: Int) =
        _state.update {
            val gathered = if (index in it.gatheredMaterials) it.gatheredMaterials - index else it.gatheredMaterials + index
            it.copy(gatheredMaterials = gathered)
        }

    /** Any other game, from anywhere in the catalog. */
    fun onAnotherGame() {
        viewModelScope.launch {
            val pick = pickRandomGame(excludeId = gameId)
            _state.update { it.copy(openGameId = pick?.id) }
        }
    }

    fun onNavigated() = _state.update { it.copy(openGameId = null) }
}
