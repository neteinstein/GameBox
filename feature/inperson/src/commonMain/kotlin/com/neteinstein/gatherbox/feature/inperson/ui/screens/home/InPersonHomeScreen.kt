package com.neteinstein.gatherbox.feature.inperson.ui.screens.home

import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyGridScope
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.neteinstein.gatherbox.core.designsystem.components.EmptyState
import com.neteinstein.gatherbox.core.designsystem.components.WorldHeader
import com.neteinstein.gatherbox.core.designsystem.components.fullBleed
import com.neteinstein.gatherbox.core.designsystem.components.staggeredEntrance
import com.neteinstein.gatherbox.core.designsystem.motion.sharedBoundsIfAvailable
import com.neteinstein.gatherbox.core.designsystem.theme.GatherBoxTheme
import com.neteinstein.gatherbox.core.designsystem.theme.World
import com.neteinstein.gatherbox.core.model.Category
import com.neteinstein.gatherbox.feature.inperson.resources.Res
import com.neteinstein.gatherbox.feature.inperson.resources.back
import com.neteinstein.gatherbox.feature.inperson.resources.empty_body
import com.neteinstein.gatherbox.feature.inperson.resources.empty_title
import com.neteinstein.gatherbox.feature.inperson.resources.filters_clear
import com.neteinstein.gatherbox.feature.inperson.resources.inperson_eyebrow
import com.neteinstein.gatherbox.feature.inperson.resources.inperson_subtitle
import com.neteinstein.gatherbox.feature.inperson.resources.inperson_title
import com.neteinstein.gatherbox.feature.inperson.resources.results_count
import com.neteinstein.gatherbox.feature.inperson.resources.search_clear
import com.neteinstein.gatherbox.feature.inperson.resources.search_hint
import com.neteinstein.gatherbox.feature.inperson.resources.surprise_me
import com.neteinstein.gatherbox.feature.inperson.resources.surprise_none
import com.neteinstein.gatherbox.feature.inperson.ui.components.CategoryTile
import com.neteinstein.gatherbox.feature.inperson.ui.components.FilterActions
import com.neteinstein.gatherbox.feature.inperson.ui.components.FilterBar
import com.neteinstein.gatherbox.feature.inperson.ui.components.GameCard
import com.neteinstein.gatherbox.feature.inperson.ui.components.SearchField
import com.neteinstein.gatherbox.feature.inperson.ui.components.SurpriseButton
import org.jetbrains.compose.resources.getString
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.viewmodel.koinViewModel

/** Shared-bounds key the landing card uses to grow into this screen's header. */
const val IN_PERSON_WORLD_KEY = "world-IN_PERSON"

private val GridPadding = 16.dp

@Composable
fun InPersonHomeScreen(
    onBack: () -> Unit,
    onOpenCategory: (String) -> Unit,
    onOpenGame: (String) -> Unit,
    modifier: Modifier = Modifier,
    viewModel: InPersonHomeViewModel = koinViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val openGame by rememberUpdatedState(onOpenGame)
    LaunchedEffect(state.openGameId) {
        state.openGameId?.let {
            openGame(it)
            viewModel.onNavigated()
        }
    }
    InPersonHomeContent(
        state = state,
        onBack = onBack,
        onOpenCategory = onOpenCategory,
        onOpenGame = onOpenGame,
        onQueryChange = viewModel::onQueryChange,
        filterActions =
            FilterActions(
                onPlace = viewModel::onPlaceSelected,
                onYoungest = viewModel::onYoungestPlayerSelected,
                onGroupSize = viewModel::onGroupSizeSelected,
                onNoMaterials = viewModel::onNoMaterialsToggled,
                onClear = viewModel::onClearFilters,
            ),
        onSurpriseMe = viewModel::onSurpriseMe,
        onDismissSurpriseMessage = viewModel::onNavigated,
        modifier = modifier,
    )
}

@Composable
fun InPersonHomeContent(
    state: InPersonHomeUiState,
    onBack: () -> Unit,
    onOpenCategory: (String) -> Unit,
    onOpenGame: (String) -> Unit,
    onQueryChange: (String) -> Unit,
    filterActions: FilterActions,
    onSurpriseMe: () -> Unit,
    onDismissSurpriseMessage: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val snackbar = remember { SnackbarHostState() }
    val dismissSurpriseMessage by rememberUpdatedState(onDismissSurpriseMessage)
    LaunchedEffect(state.noMatchForSurprise) {
        if (state.noMatchForSurprise) {
            dismissSurpriseMessage()
            snackbar.showSnackbar(getString(Res.string.surprise_none))
        }
    }
    val emojiByCategory = remember(state.categories) { state.categories.associate { it.id to it.emoji } }
    Scaffold(
        modifier = modifier,
        contentWindowInsets = WindowInsets(0),
        floatingActionButton = { SurpriseButton(stringResource(Res.string.surprise_me), onSurpriseMe) },
        snackbarHost = { SnackbarHost(snackbar) },
    ) { padding ->
        LazyVerticalGrid(
            columns = GridCells.Adaptive(170.dp),
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(start = GridPadding, end = GridPadding, bottom = 120.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            fullWidth("header") {
                WorldHeader(
                    world = World.IN_PERSON,
                    eyebrow = stringResource(Res.string.inperson_eyebrow),
                    title = stringResource(Res.string.inperson_title),
                    subtitle = if (state.loading) null else stringResource(Res.string.inperson_subtitle, state.totalGames),
                    onBack = onBack,
                    backLabel = stringResource(Res.string.back),
                    modifier = Modifier.fullBleed(GridPadding).sharedBoundsIfAvailable(IN_PERSON_WORLD_KEY),
                ) {
                    SearchField(
                        query = state.filter.query,
                        hint = stringResource(Res.string.search_hint),
                        clearLabel = stringResource(Res.string.search_clear),
                        onQueryChange = onQueryChange,
                        modifier = Modifier.padding(top = 12.dp, end = 8.dp),
                    )
                }
            }
            fullWidth("filters") {
                FilterBar(state.filter, filterActions, Modifier.fullBleed(GridPadding), PaddingValues(horizontal = GridPadding))
            }
            val results = state.results
            if (results == null) {
                categoryTiles(state.categories, onOpenCategory)
            } else {
                fullWidth("count") {
                    AnimatedContent(results.size, label = "count") { n ->
                        Text(
                            stringResource(Res.string.results_count, n),
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
                if (results.isEmpty()) {
                    fullWidth("empty") {
                        EmptyState(
                            emoji = "🔍",
                            title = stringResource(Res.string.empty_title),
                            body = stringResource(Res.string.empty_body),
                            actionLabel = stringResource(Res.string.filters_clear),
                            onAction = {
                                onQueryChange("")
                                filterActions.onClear()
                            },
                        )
                    }
                }
                itemsIndexed(results, key = { _, g -> g.id }, span = { _, _ -> GridItemSpan(minOf(2, maxLineSpan)) }) { i, game ->
                    GameCard(
                        game = game,
                        emoji = emojiByCategory[game.categoryId].orEmpty(),
                        onClick = { onOpenGame(game.id) },
                        modifier = Modifier.animateItem().staggeredEntrance(i),
                    )
                }
            }
        }
    }
}

private fun LazyGridScope.fullWidth(
    key: String,
    content: @Composable () -> Unit,
) = item(key = key, span = { GridItemSpan(maxLineSpan) }) { content() }

private fun LazyGridScope.categoryTiles(
    categories: List<Category>,
    onOpenCategory: (String) -> Unit,
) = itemsIndexed(categories, key = { _, c -> c.id }) { i, category ->
    CategoryTile(category, onClick = { onOpenCategory(category.id) }, modifier = Modifier.animateItem().staggeredEntrance(i))
}

@Preview
@Composable
private fun InPersonHomePreview() {
    GatherBoxTheme {
        InPersonHomeContent(
            state =
                InPersonHomeUiState(
                    loading = false,
                    categories =
                        listOf(
                            Category("family", "🎄", "Family Games", "Family", "Quick, very visual parlour games.", 129),
                            Category("camp", "⛺", "Large groups", "Large groups", "Big crowds.", 44),
                        ),
                ),
            onBack = {},
            onOpenCategory = {},
            onOpenGame = {},
            onQueryChange = {},
            filterActions = FilterActions({}, {}, {}, {}, {}),
            onSurpriseMe = {},
            onDismissSurpriseMessage = {},
        )
    }
}
