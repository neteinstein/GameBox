package com.neteinstein.gatherbox.feature.digital.ui.screens.list

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.neteinstein.gatherbox.core.model.DigitalGame
import com.neteinstein.gatherbox.core.model.DigitalSection
import com.neteinstein.gatherbox.feature.digital.domain.GetDigitalGamesUseCase
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class DigitalGamesUiState(
    val loading: Boolean = true,
    /** Games grouped by section, in [DigitalSection] order; empty sections are left out. */
    val sections: List<Pair<DigitalSection, List<DigitalGame>>> = emptyList(),
)

class DigitalGamesViewModel(
    private val getGames: GetDigitalGamesUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(DigitalGamesUiState())
    val state: StateFlow<DigitalGamesUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            val games = getGames()
            val sections = DigitalSection.entries.map { s -> s to games.filter { it.section == s } }.filter { it.second.isNotEmpty() }
            _state.update { it.copy(loading = false, sections = sections) }
        }
    }
}
