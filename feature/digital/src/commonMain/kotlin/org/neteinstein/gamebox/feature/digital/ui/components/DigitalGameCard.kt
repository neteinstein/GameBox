package org.neteinstein.gamebox.feature.digital.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.unit.dp
import org.jetbrains.compose.resources.stringResource
import org.neteinstein.gamebox.core.designsystem.components.PressableCard
import org.neteinstein.gamebox.core.designsystem.components.StatPill
import org.neteinstein.gamebox.core.designsystem.motion.sharedElementIfAvailable
import org.neteinstein.gamebox.core.designsystem.theme.GameBoxTheme
import org.neteinstein.gamebox.core.designsystem.theme.World
import org.neteinstein.gamebox.core.model.DigitalGame
import org.neteinstein.gamebox.feature.digital.resources.Res
import org.neteinstein.gamebox.feature.digital.resources.age_from
import org.neteinstein.gamebox.feature.digital.resources.age_range
import org.neteinstein.gamebox.feature.digital.resources.play
import org.neteinstein.gamebox.feature.digital.resources.players_range

fun digitalIconKey(id: String) = "digital-icon-$id"

@Composable
fun DigitalGameCard(
    game: DigitalGame,
    onPlay: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = GameBoxTheme.world(World.DIGITAL)
    PressableCard(onClick = onPlay, modifier = modifier.fillMaxWidth()) {
        Column(Modifier.fillMaxHeight().padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(16.dp), verticalAlignment = Alignment.CenterVertically) {
                GameIcon(
                    game.iconKey,
                    game.iconUrl,
                    Modifier
                        .size(76.dp)
                        .shadow(14.dp, MaterialTheme.shapes.medium, ambientColor = colors.glow, spotColor = colors.glow)
                        .sharedElementIfAvailable(digitalIconKey(game.id)),
                )
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(game.title, style = MaterialTheme.typography.headlineSmall)
                    StatPill(
                        "🎂",
                        if (game.maxAge >= DigitalGame.NO_MAX_AGE) {
                            stringResource(Res.string.age_from, game.minAge)
                        } else {
                            stringResource(Res.string.age_range, game.minAge, game.maxAge)
                        },
                    )
                    val min = game.minPlayers
                    val max = game.maxPlayers
                    if (min != null && max != null) {
                        StatPill("👥", stringResource(Res.string.players_range, min, max))
                    }
                }
            }
            // Takes the spare height so Play sits at the bottom of every equally sized card.
            Text(
                game.description,
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.weight(1f),
            )
            Row(verticalAlignment = Alignment.CenterVertically) {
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
