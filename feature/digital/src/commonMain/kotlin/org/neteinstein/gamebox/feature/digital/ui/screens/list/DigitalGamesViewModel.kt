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
import org.neteinstein.gamebox.feature.digital.domain.RefreshDigitalGamesUseCase

data class DigitalGamesUiState(
    val loading: Boolean = true,
    /** Games grouped by minimum age, youngest first; each group alphabetical by title. */
    val ageGroups: List<Pair<Int, List<DigitalGame>>> = emptyList(),
)

class DigitalGamesViewModel(
    private val getGames: GetDigitalGamesUseCase,
    private val refreshGames: RefreshDigitalGamesUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(DigitalGamesUiState())
    val state: StateFlow<DigitalGamesUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            // The list it already has first (cached or bundled), then the site's, if it changed.
            show()
            if (refreshGames()) show()
        }
    }

    private suspend fun show() {
        val ageGroups =
            getGames()
                .sortedWith(compareBy({ it.minAge }, { it.title.lowercase() }))
                .groupBy { it.minAge }
                .toList()
        _state.update { it.copy(loading = false, ageGroups = ageGroups) }
    }
}
