package com.neteinstein.gatherbox.feature.home.ui.screens

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.neteinstein.gatherbox.feature.home.domain.GetPlayCountsUseCase
import com.neteinstein.gatherbox.feature.home.domain.PlayCounts
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class HomeUiState(
    val counts: PlayCounts? = null,
)

class HomeViewModel(
    private val getPlayCounts: GetPlayCountsUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(HomeUiState())
    val state: StateFlow<HomeUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            val counts = getPlayCounts()
            _state.update { it.copy(counts = counts) }
        }
    }
}
