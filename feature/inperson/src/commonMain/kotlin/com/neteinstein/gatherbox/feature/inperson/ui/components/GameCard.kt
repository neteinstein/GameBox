package com.neteinstein.gatherbox.feature.inperson.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.neteinstein.gatherbox.core.designsystem.components.PressableCard
import com.neteinstein.gatherbox.core.designsystem.components.RemoteImage
import com.neteinstein.gatherbox.core.designsystem.components.StatPill
import com.neteinstein.gatherbox.core.designsystem.motion.sharedElementIfAvailable
import com.neteinstein.gatherbox.core.designsystem.theme.GatherBoxTheme
import com.neteinstein.gatherbox.core.designsystem.theme.World
import com.neteinstein.gatherbox.core.model.InPersonGame

/** Placeholder behind a game illustration: the world gradient, softened. */
@Composable
internal fun gamePlaceholderBrush(): Brush {
    val w = GatherBoxTheme.world(World.IN_PERSON)
    return Brush.linearGradient(listOf(w.start.copy(alpha = 0.28f), w.end.copy(alpha = 0.4f)))
}

internal fun gameImageKey(id: String) = "game-image-$id"

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun GameCard(
    game: InPersonGame,
    emoji: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    PressableCard(onClick = onClick, modifier = modifier.fillMaxWidth()) {
        Column {
            Box {
                RemoteImage(
                    url = game.imageUrl,
                    placeholderEmoji = emoji,
                    contentDescription = null,
                    placeholder = gamePlaceholderBrush(),
                    modifier =
                        Modifier
                            .fillMaxWidth()
                            .aspectRatio(1024f / 740f)
                            .sharedElementIfAvailable(gameImageKey(game.id))
                            .clip(MaterialTheme.shapes.large),
                )
                Text(
                    game.number.toString().padStart(2, '0'),
                    style = MaterialTheme.typography.labelLarge,
                    color = Color.White,
                    modifier =
                        Modifier
                            .align(Alignment.TopStart)
                            .padding(12.dp)
                            .background(Color.Black.copy(alpha = 0.45f), CircleShape)
                            .padding(horizontal = 10.dp, vertical = 4.dp),
                )
            }
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(game.title, style = MaterialTheme.typography.titleLarge, maxLines = 2, overflow = TextOverflow.Ellipsis)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    StatPill("👥", game.group)
                    StatPill("🎂", game.age)
                    StatPill("⏱", game.duration)
                }
            }
        }
    }
}
