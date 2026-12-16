package org.neteinstein.gamebox.feature.digital.ui.screens.player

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
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf
import org.neteinstein.gamebox.core.designsystem.components.EmptyState
import org.neteinstein.gamebox.core.designsystem.components.WorldDecoration
import org.neteinstein.gamebox.core.designsystem.motion.sharedElementIfAvailable
import org.neteinstein.gamebox.core.designsystem.theme.GameBoxTheme
import org.neteinstein.gamebox.core.designsystem.theme.World
import org.neteinstein.gamebox.core.webview.GameWebView
import org.neteinstein.gamebox.core.webview.GameWebViewLabels
import org.neteinstein.gamebox.core.webview.ImmersiveSystemBars
import org.neteinstein.gamebox.core.webview.drawsOwnChrome
import org.neteinstein.gamebox.feature.digital.resources.Res
import org.neteinstein.gamebox.feature.digital.resources.close
import org.neteinstein.gamebox.feature.digital.resources.error_body
import org.neteinstein.gamebox.feature.digital.resources.error_title
import org.neteinstein.gamebox.feature.digital.resources.loading_game
import org.neteinstein.gamebox.feature.digital.resources.not_found_title
import org.neteinstein.gamebox.feature.digital.resources.open_in_new_tab
import org.neteinstein.gamebox.feature.digital.resources.retry
import org.neteinstein.gamebox.feature.digital.ui.components.GameIcon
import org.neteinstein.gamebox.feature.digital.ui.components.digitalIconKey
import org.neteinstein.gamebox.feature.digital.ui.components.rememberLocalGameCopy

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
    val colors = GameBoxTheme.world(World.DIGITAL)
    val labels = GameWebViewLabels(close = stringResource(Res.string.close), openInNewTab = stringResource(Res.string.open_in_new_tab))
    Box(modifier.fillMaxSize().background(Color(0xFF0B0A12))) {
        val game = state.game
        if (game != null && !state.error) {
            GameWebView(
                url = game.playUrl,
                localCopy = rememberLocalGameCopy(game.id, state.localCopy),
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
                            game.iconUrl,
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
        // On Android and iOS there is no close button: players leave with the system back
        // gesture/button. The web build draws its own close pill above the game (see
        // GameWebView.wasmJs.kt), so this one only covers the web while the game isn't showing.
        if (drawsOwnChrome && (state.error || state.notFound || state.game == null)) {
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
