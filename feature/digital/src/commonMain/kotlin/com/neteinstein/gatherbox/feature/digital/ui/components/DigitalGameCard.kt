package com.neteinstein.gatherbox.feature.digital.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.unit.dp
import com.neteinstein.gatherbox.core.designsystem.components.PressableCard
import com.neteinstein.gatherbox.core.designsystem.components.StatPill
import com.neteinstein.gatherbox.core.designsystem.motion.sharedElementIfAvailable
import com.neteinstein.gatherbox.core.designsystem.theme.GatherBoxTheme
import com.neteinstein.gatherbox.core.designsystem.theme.World
import com.neteinstein.gatherbox.core.model.DigitalGame
import com.neteinstein.gatherbox.feature.digital.resources.Res
import com.neteinstein.gatherbox.feature.digital.resources.play
import com.neteinstein.gatherbox.feature.digital.resources.players_range
import com.neteinstein.gatherbox.feature.digital.resources.source_code
import org.jetbrains.compose.resources.stringResource

fun digitalIconKey(id: String) = "digital-icon-$id"

@Composable
fun DigitalGameCard(
    game: DigitalGame,
    onPlay: () -> Unit,
    onOpenSource: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = GatherBoxTheme.world(World.DIGITAL)
    PressableCard(onClick = onPlay, modifier = modifier.fillMaxWidth()) {
        Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(16.dp), verticalAlignment = Alignment.CenterVertically) {
                GameIcon(
                    game.iconKey,
                    Modifier
                        .size(76.dp)
                        .shadow(14.dp, MaterialTheme.shapes.medium, ambientColor = colors.glow, spotColor = colors.glow)
                        .sharedElementIfAvailable(digitalIconKey(game.id)),
                )
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(game.title, style = MaterialTheme.typography.headlineSmall)
                    val min = game.minPlayers
                    val max = game.maxPlayers
                    if (min != null && max != null) {
                        StatPill("👥", stringResource(Res.string.players_range, min, max))
                    }
                }
            }
            Text(game.description, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Row(verticalAlignment = Alignment.CenterVertically) {
                game.sourceUrl?.let { url ->
                    TextButton(onClick = { onOpenSource(url) }) { Text("</>  " + stringResource(Res.string.source_code)) }
                }
                Spacer(Modifier.weight(1f))
                Box(
                    Modifier.background(colors.gradient, CircleShape).padding(start = 16.dp, end = 22.dp, top = 10.dp, bottom = 10.dp),
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Icon(Icons.Filled.PlayArrow, contentDescription = null, tint = colors.onAccent)
                        Text(stringResource(Res.string.play), style = MaterialTheme.typography.labelLarge, color = colors.onAccent)
                    }
                }
            }
        }
    }
}
