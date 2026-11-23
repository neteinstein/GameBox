package org.neteinstein.gamebox.feature.home.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.viewmodel.koinViewModel
import org.neteinstein.gamebox.core.designsystem.components.ThemeToggle
import org.neteinstein.gamebox.core.designsystem.components.staggeredEntrance
import org.neteinstein.gamebox.core.designsystem.motion.sharedBoundsIfAvailable
import org.neteinstein.gamebox.core.designsystem.theme.GameBoxTheme
import org.neteinstein.gamebox.core.designsystem.theme.World
import org.neteinstein.gamebox.core.model.ThemeMode
import org.neteinstein.gamebox.feature.home.domain.PlayCounts
import org.neteinstein.gamebox.feature.home.resources.Res
import org.neteinstein.gamebox.feature.home.resources.app_name
import org.neteinstein.gamebox.feature.home.resources.digital_body
import org.neteinstein.gamebox.feature.home.resources.digital_eyebrow
import org.neteinstein.gamebox.feature.home.resources.digital_title
import org.neteinstein.gamebox.feature.home.resources.greeting
import org.neteinstein.gamebox.feature.home.resources.inperson_body
import org.neteinstein.gamebox.feature.home.resources.inperson_eyebrow
import org.neteinstein.gamebox.feature.home.resources.inperson_title
import org.neteinstein.gamebox.feature.home.resources.tagline
import org.neteinstein.gamebox.feature.home.resources.theme_dark
import org.neteinstein.gamebox.feature.home.resources.theme_light
import org.neteinstein.gamebox.feature.home.resources.theme_system
import org.neteinstein.gamebox.feature.home.ui.components.WorldChoiceCard

/** Same keys as the section headers (feature:inperson / feature:digital) — the card grows into them. */
const val IN_PERSON_WORLD_KEY = "world-IN_PERSON"
const val DIGITAL_WORLD_KEY = "world-DIGITAL"

@Composable
fun HomeScreen(
    themeMode: ThemeMode,
    onToggleTheme: () -> Unit,
    onOpenInPerson: () -> Unit,
    onOpenDigital: () -> Unit,
    modifier: Modifier = Modifier,
    viewModel: HomeViewModel = koinViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    HomeContent(state, themeMode, onToggleTheme, onOpenInPerson, onOpenDigital, modifier)
}

@Composable
fun HomeContent(
    state: HomeUiState,
    themeMode: ThemeMode,
    onToggleTheme: () -> Unit,
    onOpenInPerson: () -> Unit,
    onOpenDigital: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Surface(modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        BoxWithConstraints(Modifier.fillMaxSize().safeDrawingPadding(), contentAlignment = Alignment.TopCenter) {
            val sideBySide = maxWidth > maxHeight || maxWidth >= 720.dp
            Column(
                Modifier.widthIn(max = 1100.dp).fillMaxSize().padding(horizontal = 20.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                    Text("📦", style = MaterialTheme.typography.headlineMedium, modifier = Modifier.padding(end = 8.dp))
                    Text(stringResource(Res.string.app_name), style = MaterialTheme.typography.headlineMedium)
                    Spacer(Modifier.weight(1f))
                    val label =
                        stringResource(
                            when (themeMode) {
                                ThemeMode.SYSTEM -> Res.string.theme_system
                                ThemeMode.LIGHT -> Res.string.theme_light
                                ThemeMode.DARK -> Res.string.theme_dark
                            },
                        )
                    ThemeToggle(themeMode, label, onToggleTheme)
                }
                Column(Modifier.staggeredEntrance(0)) {
                    Text(stringResource(Res.string.greeting), style = MaterialTheme.typography.displaySmall)
                    Text(
                        stringResource(Res.string.tagline),
                        style = MaterialTheme.typography.bodyLarge,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                val inPerson: @Composable (Modifier) -> Unit = { m ->
                    WorldChoiceCard(
                        world = World.IN_PERSON,
                        emoji = "🎈",
                        eyebrow = stringResource(Res.string.inperson_eyebrow),
                        title = stringResource(Res.string.inperson_title),
                        body = state.counts?.let { stringResource(Res.string.inperson_body, it.inPerson) },
                        onClick = onOpenInPerson,
                        modifier = m.sharedBoundsIfAvailable(IN_PERSON_WORLD_KEY).staggeredEntrance(1),
                    )
                }
                val digital: @Composable (Modifier) -> Unit = { m ->
                    WorldChoiceCard(
                        world = World.DIGITAL,
                        emoji = "🎮",
                        eyebrow = stringResource(Res.string.digital_eyebrow),
                        title = stringResource(Res.string.digital_title),
                        body = state.counts?.let { stringResource(Res.string.digital_body, it.digital) },
                        onClick = onOpenDigital,
                        modifier = m.sharedBoundsIfAvailable(DIGITAL_WORLD_KEY).staggeredEntrance(2),
                    )
                }
                if (sideBySide) {
                    Row(Modifier.weight(1f).fillMaxWidth().padding(bottom = 8.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                        inPerson(Modifier.weight(1f).fillMaxSize())
                        digital(Modifier.weight(1f).fillMaxSize())
                    }
                } else {
                    Column(Modifier.weight(1f).fillMaxWidth().padding(bottom = 8.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                        inPerson(Modifier.weight(1f).fillMaxWidth())
                        digital(Modifier.weight(1f).fillMaxWidth())
                    }
                }
            }
        }
    }
}

@Preview
@Composable
private fun HomePreview() {
    GameBoxTheme {
        HomeContent(HomeUiState(PlayCounts(365, 4)), ThemeMode.SYSTEM, {}, {}, {})
    }
}
