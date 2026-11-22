package com.neteinstein.gatherbox.core.designsystem.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.spring
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import com.neteinstein.gatherbox.core.designsystem.motion.Motion
import kotlinx.coroutines.delay

/** Fades and lifts an item in, staggered by [index], once per composition. */
@Composable
fun Modifier.staggeredEntrance(
    index: Int,
    maxStaggered: Int = 10,
): Modifier {
    val progress = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        delay((index.coerceAtMost(maxStaggered) * Motion.STAGGER_MS).toLong())
        progress.animateTo(1f, spring(dampingRatio = 0.8f, stiffness = 300f))
    }
    return graphicsLayer {
        val p = progress.value
        alpha = p.coerceIn(0f, 1f)
        translationY = (1f - p) * 48f
        val s = 0.94f + 0.06f * p
        scaleX = s
        scaleY = s
    }
}
