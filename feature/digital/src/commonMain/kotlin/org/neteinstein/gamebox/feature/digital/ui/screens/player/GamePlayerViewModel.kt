package org.neteinstein.gamebox.feature.digital.ui.screens.player

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.neteinstein.gamebox.core.model.DigitalGame
import org.neteinstein.gamebox.feature.digital.domain.GameFiles
import org.neteinstein.gamebox.feature.digital.domain.GetDigitalGameUseCase
import org.neteinstein.gamebox.feature.digital.domain.GetLocalGameCopyUseCase

data class GamePlayerUiState(
    val game: DigitalGame? = null,
    /** The game's copy on the device, played when its site can't be reached. */
    val localCopy: GameFiles? = null,
    val notFound: Boolean = false,
    val pageLoading: Boolean = true,
    val error: Boolean = false,
    /** Bumped by [GamePlayerViewModel.onRetry] so the web view reloads. */
    val reloadKey: Int = 0,
)

class GamePlayerViewModel(
    gameId: String,
    private val getGame: GetDigitalGameUseCase,
    private val getLocalCopy: GetLocalGameCopyUseCase,
) : ViewModel() {
    private val _state = MutableStateFlow(GamePlayerUiState())
    val state: StateFlow<GamePlayerUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            val game = getGame(gameId)
            val localCopy = game?.let { getLocalCopy(it.id) }
            _state.update { it.copy(game = game, localCopy = localCopy, notFound = game == null) }
        }
    }

    fun onLoadingChange(loading: Boolean) =
        _state.update {
            // A finished load after an error (e.g. the browser's error page) must not hide the error.
            it.copy(pageLoading = loading)
        }

    fun onError() = _state.update { it.copy(error = true, pageLoading = false) }

    fun onRetry() = _state.update { it.copy(error = false, pageLoading = true, reloadKey = it.reloadKey + 1) }
}
