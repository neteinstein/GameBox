package com.neteinstein.gatherbox.feature.inperson.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import kotlinx.coroutines.launch

/** "🎲 Surprise me": the die does a quick roll before [onClick] fires. */
@Composable
fun SurpriseButton(
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val spin = remember { Animatable(0f) }
    val scope = rememberCoroutineScope()
    ExtendedFloatingActionButton(
        onClick = {
            scope.launch {
                spin.snapTo(0f)
                spin.animateTo(720f, tween(520, easing = FastOutSlowInEasing))
                onClick()
            }
        },
        icon = { Text("🎲", style = MaterialTheme.typography.titleLarge, modifier = Modifier.rotate(spin.value)) },
        text = { Text(label) },
        containerColor = MaterialTheme.colorScheme.primary,
        contentColor = MaterialTheme.colorScheme.onPrimary,
        modifier = modifier.navigationBarsPadding(),
    )
}
