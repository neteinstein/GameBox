package com.neteinstein.gatherbox.feature.inperson.ui.screens.list

import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.neteinstein.gatherbox.core.designsystem.components.EmptyState
import com.neteinstein.gatherbox.core.designsystem.components.WorldHeader
import com.neteinstein.gatherbox.core.designsystem.components.fullBleed
import com.neteinstein.gatherbox.core.designsystem.components.staggeredEntrance
import com.neteinstein.gatherbox.core.designsystem.motion.sharedElementIfAvailable
import com.neteinstein.gatherbox.core.designsystem.theme.GatherBoxTheme
import com.neteinstein.gatherbox.core.designsystem.theme.World
import com.neteinstein.gatherbox.core.model.Category
import com.neteinstein.gatherbox.core.model.GameFilter
import com.neteinstein.gatherbox.feature.inperson.resources.Res
import com.neteinstein.gatherbox.feature.inperson.resources.back
import com.neteinstein.gatherbox.feature.inperson.resources.empty_body
import com.neteinstein.gatherbox.feature.inperson.resources.empty_title
import com.neteinstein.gatherbox.feature.inperson.resources.filters_clear
import com.neteinstein.gatherbox.feature.inperson.resources.not_found_body
import com.neteinstein.gatherbox.feature.inperson.resources.not_found_title
import com.neteinstein.gatherbox.feature.inperson.resources.results_count
import com.neteinstein.gatherbox.feature.inperson.resources.surprise_me
import com.neteinstein.gatherbox.feature.inperson.ui.components.FilterActions
import com.neteinstein.gatherbox.feature.inperson.ui.components.FilterBar
import com.neteinstein.gatherbox.feature.inperson.ui.components.GameCard
import com.neteinstein.gatherbox.feature.inperson.ui.components.SurpriseButton
import com.neteinstein.gatherbox.feature.inperson.ui.components.categoryEmojiKey
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf

private val GridPadding = 16.dp

@Composable
fun GameListScreen(
    categoryId: String,
    onBack: () -> Unit,
    onOpenGame: (String) -> Unit,
    modifier: Modifier = Modifier,
    viewModel: GameListViewModel = koinViewModel(key = "list-$categoryId") { parametersOf(categoryId) },
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val openGame by rememberUpdatedState(onOpenGame)
    LaunchedEffect(state.openGameId) {
        state.openGameId?.let {
            openGame(it)
            viewModel.onNavigated()
        }
    }
    GameListContent(
        state = state,
        onBack = onBack,
        onOpenGame = onOpenGame,
        filterActions =
            FilterActions(
                onPlace = viewModel::onPlaceSelected,
                onYoungest = viewModel::onYoungestPlayerSelected,
                onGroupSize = viewModel::onGroupSizeSelected,
                onNoMaterials = viewModel::onNoMaterialsToggled,
                onClear = viewModel::onClearFilters,
            ),
        onSurpriseMe = viewModel::onSurpriseMe,
        modifier = modifier,
    )
}

@Composable
fun GameListContent(
    state: GameListUiState,
    onBack: () -> Unit,
    onOpenGame: (String) -> Unit,
    filterActions: FilterActions,
    onSurpriseMe: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val category = state.category
    Scaffold(
        modifier = modifier,
        contentWindowInsets = WindowInsets(0),
        floatingActionButton = {
            if (state.games.isNotEmpty()) SurpriseButton(stringResource(Res.string.surprise_me), onSurpriseMe)
        },
    ) { padding ->
        LazyVerticalGrid(
            columns = GridCells.Adaptive(300.dp),
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(start = GridPadding, end = GridPadding, bottom = 120.dp),
            horizontalArrangement = Arrangement.spacedBy(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            item(key = "header", span = { GridItemSpan(maxLineSpan) }) {
                WorldHeader(
                    world = World.IN_PERSON,
                    eyebrow = category?.let { "${it.gameCount} · ${it.shortTitle}" },
                    title = category?.title.orEmpty(),
                    subtitle = category?.description,
                    onBack = onBack,
                    backLabel = stringResource(Res.string.back),
                    modifier = Modifier.fullBleed(GridPadding),
                    actions = {
                        if (category != null) {
                            Text(
                                category.emoji,
                                style = MaterialTheme.typography.displaySmall,
                                modifier = Modifier.padding(end = 8.dp).sharedElementIfAvailable(categoryEmojiKey(category.id)),
                            )
                        }
                    },
                )
            }
            if (state.notFound) {
                item(key = "not-found", span = { GridItemSpan(maxLineSpan) }) {
                    EmptyState("🧭", stringResource(Res.string.not_found_title), stringResource(Res.string.not_found_body))
                }
                return@LazyVerticalGrid
            }
            item(key = "filters", span = { GridItemSpan(maxLineSpan) }) {
                FilterBar(state.filter, filterActions, Modifier.fullBleed(GridPadding), PaddingValues(horizontal = GridPadding))
            }
            if (state.filter.hasRefinements) {
                item(key = "count", span = { GridItemSpan(maxLineSpan) }) {
                    AnimatedContent(state.games.size, label = "count") { n ->
                        Text(
                            stringResource(Res.string.results_count, n),
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
            if (!state.loading && state.games.isEmpty()) {
                item(key = "empty", span = { GridItemSpan(maxLineSpan) }) {
                    EmptyState(
                        emoji = "🔍",
                        title = stringResource(Res.string.empty_title),
                        body = stringResource(Res.string.empty_body),
                        actionLabel = stringResource(Res.string.filters_clear),
                        onAction = filterActions.onClear,
                    )
                }
            }
            itemsIndexed(state.games, key = { _, g -> g.id }) { i, game ->
                GameCard(
                    game = game,
                    emoji = category?.emoji.orEmpty(),
                    onClick = { onOpenGame(game.id) },
                    modifier = Modifier.animateItem().staggeredEntrance(i),
                )
            }
        }
    }
}

@Preview
@Composable
private fun GameListPreview() {
    GatherBoxTheme(darkTheme = true) {
        GameListContent(
            state =
                GameListUiState(
                    loading = false,
                    category = Category("family", "🎄", "Family Games", "Family", "Quick, very visual parlour games.", 129),
                    filter = GameFilter(categoryId = "family"),
                ),
            onBack = {},
            onOpenGame = {},
            filterActions = FilterActions({}, {}, {}, {}, {}),
            onSurpriseMe = {},
        )
    }
}
