package com.neteinstein.gatherbox.feature.digital.ui.screens.list

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.neteinstein.gatherbox.core.designsystem.components.WorldHeader
import com.neteinstein.gatherbox.core.designsystem.components.fullBleed
import com.neteinstein.gatherbox.core.designsystem.components.staggeredEntrance
import com.neteinstein.gatherbox.core.designsystem.motion.sharedBoundsIfAvailable
import com.neteinstein.gatherbox.core.designsystem.theme.GatherBoxTheme
import com.neteinstein.gatherbox.core.designsystem.theme.World
import com.neteinstein.gatherbox.core.model.DigitalGame
import com.neteinstein.gatherbox.core.model.DigitalSection
import com.neteinstein.gatherbox.feature.digital.resources.Res
import com.neteinstein.gatherbox.feature.digital.resources.back
import com.neteinstein.gatherbox.feature.digital.resources.credit
import com.neteinstein.gatherbox.feature.digital.resources.digital_eyebrow
import com.neteinstein.gatherbox.feature.digital.resources.digital_subtitle
import com.neteinstein.gatherbox.feature.digital.resources.digital_title
import com.neteinstein.gatherbox.feature.digital.resources.section_education
import com.neteinstein.gatherbox.feature.digital.resources.section_festive
import com.neteinstein.gatherbox.feature.digital.ui.components.DigitalGameCard
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.viewmodel.koinViewModel

/** Shared-bounds key the landing card uses to grow into this screen's header. */
const val DIGITAL_WORLD_KEY = "world-DIGITAL"

private val GridPadding = 16.dp

@Composable
fun DigitalGamesScreen(
    onBack: () -> Unit,
    onPlay: (String) -> Unit,
    modifier: Modifier = Modifier,
    viewModel: DigitalGamesViewModel = koinViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val uriHandler = LocalUriHandler.current
    DigitalGamesContent(state, onBack, onPlay, onOpenSource = { uriHandler.openUri(it) }, modifier = modifier)
}

@Composable
fun DigitalGamesContent(
    state: DigitalGamesUiState,
    onBack: () -> Unit,
    onPlay: (String) -> Unit,
    onOpenSource: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    Scaffold(modifier = modifier, contentWindowInsets = WindowInsets(0)) { padding ->
        LazyVerticalGrid(
            columns = GridCells.Adaptive(340.dp),
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(start = GridPadding, end = GridPadding, bottom = 32.dp),
            horizontalArrangement = Arrangement.spacedBy(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            item(key = "header", span = { GridItemSpan(maxLineSpan) }) {
                WorldHeader(
                    world = World.DIGITAL,
                    eyebrow = stringResource(Res.string.digital_eyebrow),
                    title = stringResource(Res.string.digital_title),
                    subtitle = stringResource(Res.string.digital_subtitle),
                    onBack = onBack,
                    backLabel = stringResource(Res.string.back),
                    modifier = Modifier.fullBleed(GridPadding).sharedBoundsIfAvailable(DIGITAL_WORLD_KEY),
                )
            }
            var index = 0
            state.sections.forEach { (section, games) ->
                item(key = "section-$section", span = { GridItemSpan(maxLineSpan) }) {
                    Text(
                        stringResource(
                            if (section ==
                                DigitalSection.EDUCATION
                            ) {
                                Res.string.section_education
                            } else {
                                Res.string.section_festive
                            },
                        ),
                        style = MaterialTheme.typography.titleLarge,
                        modifier = Modifier.padding(top = 8.dp),
                    )
                }
                val start = index
                itemsIndexed(games, key = { _, g -> g.id }) { i, game ->
                    DigitalGameCard(
                        game = game,
                        onPlay = { onPlay(game.id) },
                        onOpenSource = onOpenSource,
                        modifier = Modifier.staggeredEntrance(start + i),
                    )
                }
                index += games.size
            }
            item(key = "credit", span = { GridItemSpan(maxLineSpan) }) {
                Text(
                    stringResource(Res.string.credit),
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(vertical = 16.dp).navigationBarsPadding(),
                )
            }
        }
    }
}

@Preview
@Composable
private fun DigitalGamesPreview() {
    GatherBoxTheme {
        DigitalGamesContent(
            state =
                DigitalGamesUiState(
                    loading = false,
                    sections =
                        listOf(
                            DigitalSection.EDUCATION to
                                listOf(
                                    DigitalGame(
                                        "math-clash",
                                        "MathClash",
                                        "A maths game for 2 to 4 players at the same time.",
                                        "https://neteinstein.github.io/MathClash/",
                                        DigitalSection.EDUCATION,
                                        2,
                                        4,
                                        "math_clash",
                                    ),
                                ),
                        ),
                ),
            onBack = {},
            onPlay = {},
            onOpenSource = {},
        )
    }
}
