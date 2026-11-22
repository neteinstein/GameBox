package com.neteinstein.gatherbox.feature.inperson.ui.screens.detail

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.neteinstein.gatherbox.core.designsystem.components.EmptyState
import com.neteinstein.gatherbox.core.designsystem.components.RemoteImage
import com.neteinstein.gatherbox.core.designsystem.components.shimmer
import com.neteinstein.gatherbox.core.designsystem.motion.sharedElementIfAvailable
import com.neteinstein.gatherbox.core.designsystem.theme.GatherBoxTheme
import com.neteinstein.gatherbox.core.designsystem.theme.World
import com.neteinstein.gatherbox.core.model.Category
import com.neteinstein.gatherbox.core.model.GameFacets
import com.neteinstein.gatherbox.core.model.InPersonGame
import com.neteinstein.gatherbox.core.model.VideoLink
import com.neteinstein.gatherbox.feature.inperson.resources.Res
import com.neteinstein.gatherbox.feature.inperson.resources.another_game
import com.neteinstein.gatherbox.feature.inperson.resources.back
import com.neteinstein.gatherbox.feature.inperson.resources.fact_age
import com.neteinstein.gatherbox.feature.inperson.resources.fact_duration
import com.neteinstein.gatherbox.feature.inperson.resources.fact_group
import com.neteinstein.gatherbox.feature.inperson.resources.fact_where
import com.neteinstein.gatherbox.feature.inperson.resources.not_found_body
import com.neteinstein.gatherbox.feature.inperson.resources.not_found_title
import com.neteinstein.gatherbox.feature.inperson.resources.original_title
import com.neteinstein.gatherbox.feature.inperson.resources.section_goal
import com.neteinstein.gatherbox.feature.inperson.resources.section_materials
import com.neteinstein.gatherbox.feature.inperson.resources.section_materials_hint
import com.neteinstein.gatherbox.feature.inperson.resources.section_rules
import com.neteinstein.gatherbox.feature.inperson.resources.section_setup
import com.neteinstein.gatherbox.feature.inperson.resources.section_variations
import com.neteinstein.gatherbox.feature.inperson.resources.source_credit
import com.neteinstein.gatherbox.feature.inperson.resources.watch_video
import com.neteinstein.gatherbox.feature.inperson.ui.components.gameImageKey
import com.neteinstein.gatherbox.feature.inperson.ui.components.gamePlaceholderBrush
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.viewmodel.koinViewModel
import org.koin.core.parameter.parametersOf

private val ContentMaxWidth = 760.dp

@Composable
fun GameDetailScreen(
    gameId: String,
    onBack: () -> Unit,
    onOpenGame: (String) -> Unit,
    modifier: Modifier = Modifier,
    viewModel: GameDetailViewModel = koinViewModel(key = "detail-$gameId") { parametersOf(gameId) },
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val uriHandler = LocalUriHandler.current
    val openGame by rememberUpdatedState(onOpenGame)
    LaunchedEffect(state.openGameId) {
        state.openGameId?.let {
            openGame(it)
            viewModel.onNavigated()
        }
    }
    GameDetailContent(
        state = state,
        onBack = onBack,
        onToggleMaterial = viewModel::onMaterialToggled,
        onOpenVideo = { uriHandler.openUri(it) },
        onAnotherGame = viewModel::onAnotherGame,
        modifier = modifier,
    )
}

@Composable
fun GameDetailContent(
    state: GameDetailUiState,
    onBack: () -> Unit,
    onToggleMaterial: (Int) -> Unit,
    onOpenVideo: (String) -> Unit,
    onAnotherGame: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val listState = rememberLazyListState()
    Scaffold(modifier = modifier, contentWindowInsets = WindowInsets(0)) { padding ->
        Box(Modifier.fillMaxSize().padding(padding)) {
            val game = state.game
            when {
                state.notFound -> {
                    EmptyState(
                        "🧭",
                        stringResource(Res.string.not_found_title),
                        stringResource(Res.string.not_found_body),
                        Modifier.align(Alignment.Center),
                    )
                }

                game == null -> {
                    Box(Modifier.fillMaxWidth().aspectRatio(1.38f).shimmer())
                }

                else -> {
                    LazyColumn(
                        state = listState,
                        modifier = Modifier.fillMaxSize(),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        item(key = "hero") {
                            // Parallax: the image scrolls at half speed under the content card.
                            val offset = if (listState.firstVisibleItemIndex == 0) listState.firstVisibleItemScrollOffset else 0
                            RemoteImage(
                                url = game.imageUrl,
                                placeholderEmoji = state.category?.emoji.orEmpty(),
                                contentDescription = null,
                                placeholder = gamePlaceholderBrush(),
                                emojiStyle = MaterialTheme.typography.displayLarge,
                                modifier =
                                    Modifier
                                        .fillMaxWidth()
                                        .heightIn(max = 460.dp)
                                        .aspectRatio(1024f / 740f)
                                        .graphicsLayer { translationY = offset * 0.5f }
                                        .sharedElementIfAvailable(gameImageKey(game.id)),
                            )
                        }
                        item(key = "body") {
                            GameBody(state, game, onToggleMaterial, onOpenVideo, onAnotherGame)
                        }
                    }
                }
            }
            FilledIconButton(
                onClick = onBack,
                colors =
                    IconButtonDefaults.filledIconButtonColors(
                        containerColor = Color.Black.copy(alpha = 0.42f),
                        contentColor = Color.White,
                    ),
                modifier = Modifier.statusBarsPadding().padding(12.dp).size(44.dp),
            ) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(Res.string.back))
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun GameBody(
    state: GameDetailUiState,
    game: InPersonGame,
    onToggleMaterial: (Int) -> Unit,
    onOpenVideo: (String) -> Unit,
    onAnotherGame: () -> Unit,
) {
    Surface(
        shape = RoundedCornerShape(topStart = 32.dp, topEnd = 32.dp),
        color = MaterialTheme.colorScheme.background,
        modifier = Modifier.offset(y = (-32).dp).widthIn(max = ContentMaxWidth).fillMaxWidth(),
    ) {
        Column(
            Modifier.padding(horizontal = 20.dp, vertical = 24.dp).navigationBarsPadding(),
            verticalArrangement = Arrangement.spacedBy(20.dp),
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    "${state.category?.emoji.orEmpty()}  ${state.category?.shortTitle.orEmpty()} · #${game.number}",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary,
                )
                Text(game.title, style = MaterialTheme.typography.headlineLarge)
                game.originalTitle?.let {
                    Text(
                        stringResource(Res.string.original_title, it),
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Fact("👥", stringResource(Res.string.fact_group), game.group)
                Fact("🎂", stringResource(Res.string.fact_age), game.age)
                Fact("⏱", stringResource(Res.string.fact_duration), game.duration)
                Fact("📍", stringResource(Res.string.fact_where), game.where)
            }
            game.goal?.let { goal ->
                Section(stringResource(Res.string.section_goal)) { Text(goal, style = MaterialTheme.typography.bodyLarge) }
            }
            if (game.materials.isNotEmpty()) {
                Section(stringResource(Res.string.section_materials), stringResource(Res.string.section_materials_hint)) {
                    game.materials.forEachIndexed { i, item ->
                        MaterialRow(item, checked = i in state.gatheredMaterials, onToggle = { onToggleMaterial(i) })
                    }
                }
            }
            if (game.setup.isNotEmpty()) {
                Section(stringResource(Res.string.section_setup)) { game.setup.forEach { Bullet(it) } }
            }
            Section(stringResource(Res.string.section_rules)) {
                game.rules.forEachIndexed { i, rule -> RuleStep(i + 1, rule, last = i == game.rules.lastIndex) }
            }
            game.extraSections.forEach { section ->
                Section(section.title) { section.items.forEach { Bullet(it) } }
            }
            if (game.variations.isNotEmpty()) {
                Section(stringResource(Res.string.section_variations)) { game.variations.forEach { Bullet(it, "💡") } }
            }
            if (game.videos.isNotEmpty()) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    game.videos.forEach { video ->
                        OutlinedButton(onClick = { onOpenVideo(video.url) }, modifier = Modifier.fillMaxWidth()) {
                            Text("🎬  " + stringResource(Res.string.watch_video, video.label))
                        }
                    }
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    stringResource(Res.string.source_credit),
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.weight(1f),
                )
                AnotherGameButton(onAnotherGame)
            }
            Spacer(Modifier.height(24.dp))
        }
    }
}

@Composable
private fun AnotherGameButton(onClick: () -> Unit) {
    val colors = GatherBoxTheme.world(World.IN_PERSON)
    Box(
        Modifier
            .background(colors.gradient, CircleShape)
            .clickable(role = Role.Button, onClick = onClick)
            .padding(horizontal = 18.dp, vertical = 12.dp),
    ) {
        Text("🎲  " + stringResource(Res.string.another_game), color = colors.onAccent, style = MaterialTheme.typography.labelLarge)
    }
}

@Composable
private fun Fact(
    emoji: String,
    label: String,
    value: String,
) {
    Column(
        Modifier
            .background(MaterialTheme.colorScheme.surfaceContainerHigh, MaterialTheme.shapes.medium)
            .padding(horizontal = 14.dp, vertical = 10.dp)
            .widthIn(min = 120.dp, max = 220.dp),
    ) {
        Text("$emoji  $label", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value, style = MaterialTheme.typography.titleSmall)
    }
}

@Composable
private fun Section(
    title: String,
    hint: String? = null,
    content: @Composable () -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Column {
            Text(title, style = MaterialTheme.typography.titleLarge)
            hint?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
        }
        content()
    }
}

@Composable
private fun Bullet(
    text: String,
    marker: String = "•",
) {
    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        Text(marker, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.primary)
        Text(text, style = MaterialTheme.typography.bodyLarge)
    }
}

@Composable
private fun MaterialRow(
    text: String,
    checked: Boolean,
    onToggle: () -> Unit,
) {
    val background by animateColorAsState(
        if (checked) MaterialTheme.colorScheme.tertiaryContainer else MaterialTheme.colorScheme.surfaceContainerLow,
        label = "material",
    )
    Row(
        Modifier
            .fillMaxWidth()
            .background(background, MaterialTheme.shapes.small)
            .clickable(role = Role.Checkbox, onClick = onToggle)
            .padding(end = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Checkbox(checked = checked, onCheckedChange = null, modifier = Modifier.padding(12.dp))
        Text(
            text,
            style = MaterialTheme.typography.bodyLarge,
            textDecoration = if (checked) TextDecoration.LineThrough else null,
            color = if (checked) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface,
        )
    }
}

@Composable
private fun RuleStep(
    number: Int,
    text: String,
    last: Boolean,
) {
    val colors = GatherBoxTheme.world(World.IN_PERSON)
    Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Box(Modifier.size(32.dp).background(colors.gradient, CircleShape), contentAlignment = Alignment.Center) {
                Text("$number", style = MaterialTheme.typography.labelLarge, color = colors.onAccent)
            }
            if (!last) {
                Box(
                    Modifier
                        .padding(vertical = 4.dp)
                        .size(width = 2.dp, height = 24.dp)
                        .background(colors.start.copy(alpha = 0.35f), CircleShape),
                )
            }
        }
        Text(text, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(top = 4.dp, bottom = 8.dp))
    }
}

@Preview
@Composable
private fun GameDetailPreview() {
    GatherBoxTheme {
        GameDetailContent(
            state =
                GameDetailUiState(
                    loading = false,
                    category = Category("family", "🎄", "Family Games", "Family", "", 129),
                    game =
                        InPersonGame(
                            id = "sweater",
                            number = 1,
                            categoryId = "family",
                            title = "Sweater Without Dropping the Balloon",
                            originalTitle = "Ponerse el suéter sin dejar caer el globo (ES)",
                            group = "2 to 4 players at a time",
                            age = "8+",
                            duration = "1 to 2 min per round",
                            where = "Indoors",
                            goal = null,
                            materials = listOf("1 loose sweater per player", "1 inflated balloon per player"),
                            setup = listOf("Clear space in the middle of the room."),
                            rules = listOf("Throw the balloon into the air.", "Put the sweater on while keeping it up."),
                            variations = listOf("Harder: also put on a beanie."),
                            extraSections = emptyList(),
                            videos = listOf(VideoLink("https://www.instagram.com/reel/DSHf1UqiKY8/", "@bzonehair_wholesale")),
                            imageUrl = "",
                            facets = GameFacets(true, false, 8, 4, false, true),
                        ),
                    gatheredMaterials = setOf(0),
                ),
            onBack = {},
            onToggleMaterial = {},
            onOpenVideo = {},
            onAnotherGame = {},
        )
    }
}
