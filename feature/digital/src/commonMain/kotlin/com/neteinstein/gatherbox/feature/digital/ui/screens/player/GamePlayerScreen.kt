package com.neteinstein.gatherbox.feature.digital.ui.screens.player

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.neteinstein.gatherbox.core.designsystem.components.EmptyState
import com.neteinstein.gatherbox.core.designsystem.components.WorldDecoration
import com.neteinstein.gatherbox.core.designsystem.motion.sharedElementIfAvailable
import com.neteinstein.gatherbox.core.designsystem.theme.GatherBoxTheme
import com.neteinstein.gatherbox.core.designsystem.theme.World
import com.neteinstein.gatherbox.core.webview.GameWebView
import com.neteinstein.gatherbox.core.webview.GameWebViewLabels
import com.neteinstein.gatherbox.core.webview.ImmersiveSystemBars
import com.neteinstein.gatherbox.core.webview.drawsOwnChrome
import com.neteinstein.gatherbox.feature.digital.resources.Res
import com.neteinstein.gatherbox.feature.digital.resources.close
import com.neteinstein.gatherbox.feature.digital.resources.error_body
import com.neteinstein.gatherbox.feature.digital.resources.error_title
import com.neteinstein.gatherbox.feature.digital.resources.loading_game
import com.neteinstein.gatherbox.feature.digital.resources.not_found_title
import com.neteinstein.gatherbox.feature.digital.resources.open_in_new_tab
import com.neteinstein.gatherbox.feature.digital.resources.retry
import com.neteinstein.gatherbox.feature.digital.ui.components.GameIcon
import com.neteinstein.gatherbox.feature.digital.ui.components.digitalIconKey
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf

@Composable
fun GamePlayerScreen(
    gameId: String,
    onClose: () -> Unit,
    modifier: Modifier = Modifier,
    viewModel: GamePlayerViewModel = koinViewModel(key = "player-$gameId") { parametersOf(gameId) },
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    ImmersiveSystemBars()
    GamePlayerContent(
        state = state,
        onClose = onClose,
        onLoadingChange = viewModel::onLoadingChange,
        onError = viewModel::onError,
        onRetry = viewModel::onRetry,
        modifier = modifier,
    )
}

@Composable
fun GamePlayerContent(
    state: GamePlayerUiState,
    onClose: () -> Unit,
    onLoadingChange: (Boolean) -> Unit,
    onError: () -> Unit,
    onRetry: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = GatherBoxTheme.world(World.DIGITAL)
    val labels = GameWebViewLabels(close = stringResource(Res.string.close), openInNewTab = stringResource(Res.string.open_in_new_tab))
    Box(modifier.fillMaxSize().background(Color(0xFF0B0A12))) {
        val game = state.game
        if (game != null && !state.error) {
            GameWebView(
                url = game.playUrl,
                reloadKey = state.reloadKey,
                labels = labels,
                onLoadingChange = onLoadingChange,
                onError = onError,
                onClose = onClose,
                modifier = Modifier.fillMaxSize(),
            )
        }
        AnimatedVisibility(game != null && state.pageLoading && !state.error, enter = fadeIn(), exit = fadeOut()) {
            Box(Modifier.fillMaxSize().background(colors.verticalGradient), contentAlignment = Alignment.Center) {
                WorldDecoration(World.DIGITAL)
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(20.dp)) {
                    val pulse by rememberInfiniteTransition(label = "pulse").animateFloat(
                        initialValue = 0.92f,
                        targetValue = 1.06f,
                        animationSpec = infiniteRepeatable(tween(700), RepeatMode.Reverse),
                        label = "scale",
                    )
                    if (game != null) {
                        GameIcon(
                            game.iconKey,
                            Modifier
                                .size(112.dp)
                                .sharedElementIfAvailable(digitalIconKey(game.id))
                                .graphicsLayer {
                                    scaleX = pulse
                                    scaleY = pulse
                                },
                        )
                        Text(game.title, style = MaterialTheme.typography.headlineMedium, color = colors.onAccent)
                    }
                    Text(stringResource(Res.string.loading_game), style = MaterialTheme.typography.bodyLarge, color = colors.onAccent)
                }
            }
        }
        if (state.error || state.notFound) {
            Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background), contentAlignment = Alignment.Center) {
                if (state.notFound) {
                    EmptyState("🧭", stringResource(Res.string.not_found_title), "")
                } else {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        EmptyState(
                            emoji = "📡",
                            title = stringResource(Res.string.error_title),
                            body = stringResource(Res.string.error_body),
                            actionLabel = stringResource(Res.string.retry),
                            onAction = onRetry,
                        )
                        OutlinedButton(onClick = onClose) { Text(labels.close) }
                    }
                }
            }
        }
        // The web build draws its own close pill above the game (see GameWebView.wasmJs.kt), except
        // when the game is not showing.
        if (!drawsOwnChrome || state.error || state.notFound || state.game == null) {
            Row(Modifier.safeDrawingPadding().padding(12.dp)) {
                FilledIconButton(
                    onClick = onClose,
                    colors =
                        IconButtonDefaults.filledIconButtonColors(
                            containerColor = Color.Black.copy(alpha = 0.45f),
                            contentColor = Color.White,
                        ),
                    modifier = Modifier.size(44.dp),
                ) {
                    Icon(Icons.Filled.Close, contentDescription = labels.close)
                }
            }
        }
    }
}
