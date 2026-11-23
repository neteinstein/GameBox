package com.neteinstein.gatherbox.feature.home.ui.components

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import com.neteinstein.gatherbox.core.designsystem.components.PressableCard
import com.neteinstein.gatherbox.core.designsystem.components.WorldDecoration
import com.neteinstein.gatherbox.core.designsystem.theme.GatherBoxTheme
import com.neteinstein.gatherbox.core.designsystem.theme.World

/** One of the two big choices on the landing screen. */
@Composable
fun WorldChoiceCard(
    world: World,
    emoji: String,
    eyebrow: String,
    title: String,
    body: String?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = GatherBoxTheme.world(world)
    val bob by rememberInfiniteTransition(label = "bob").animateFloat(
        initialValue = -6f,
        targetValue = 6f,
        animationSpec = infiniteRepeatable(tween(if (world == World.IN_PERSON) 1800 else 1400), RepeatMode.Reverse),
        label = "y",
    )
    PressableCard(onClick = onClick, modifier = modifier, shape = MaterialTheme.shapes.extraLarge, shadowElevation = 6.dp) {
        Box(Modifier.fillMaxSize().background(colors.gradient)) {
            WorldDecoration(world)
            Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    emoji,
                    style = MaterialTheme.typography.displayLarge,
                    modifier = Modifier.graphicsLayer { translationY = bob * density },
                )
                Spacer(Modifier.weight(1f))
                Text(
                    eyebrow.uppercase(),
                    style = MaterialTheme.typography.labelLarge,
                    color = colors.onAccent.copy(alpha = 0.9f),
                    modifier =
                        Modifier
                            .background(
                                Color.White.copy(alpha = 0.2f),
                                CircleShape,
                            ).padding(horizontal = 10.dp, vertical = 4.dp),
                )
                Row(verticalAlignment = Alignment.Bottom) {
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(title, style = MaterialTheme.typography.headlineLarge, color = colors.onAccent)
                        if (body != null) {
                            Text(body, style = MaterialTheme.typography.bodyLarge, color = colors.onAccent.copy(alpha = 0.92f))
                        }
                    }
                    Box(
                        Modifier.padding(start = 12.dp).size(52.dp).background(Color.White.copy(alpha = 0.25f), CircleShape),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null, tint = colors.onAccent)
                    }
                }
            }
        }
    }
}
