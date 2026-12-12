package org.neteinstein.gamebox.feature.digital.ui.screens.list

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.neteinstein.gamebox.core.model.DigitalGame
import org.neteinstein.gamebox.feature.digital.domain.GetDigitalGamesUseCase

data class DigitalGamesUiState(
    val loading: Boolean = true,
    /** Games grouped by minimum age, youngest first; each group alphabetical by title. */
    val ageGroups: List<Pair<Int, List<DigitalGame>>> = emptyList(),
)

class DigitalGamesViewModel(
    private val getGames: GetDigitalGamesUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(DigitalGamesUiState())
    val state: StateFlow<DigitalGamesUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            val games = getGames()
            val ageGroups =
                games
                    .sortedWith(compareBy({ it.minAge }, { it.title.lowercase() }))
                    .groupBy { it.minAge }
                    .toList()
            _state.update { it.copy(loading = false, ageGroups = ageGroups) }
        }
    }
}
