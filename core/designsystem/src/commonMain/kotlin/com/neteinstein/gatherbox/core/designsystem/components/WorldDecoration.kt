package com.neteinstein.gatherbox.core.designsystem.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import com.neteinstein.gatherbox.core.designsystem.theme.World
import kotlin.math.PI
import kotlin.math.sin

/** Slow, looping background motifs: floating balloons and confetti (in person), drifting pixels (digital). */
@Composable
fun WorldDecoration(
    world: World,
    modifier: Modifier = Modifier,
    intensity: Float = 1f,
) {
    val transition = rememberInfiniteTransition(label = "decoration")
    val t by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(9000, easing = LinearEasing), RepeatMode.Restart),
        label = "phase",
    )
    Canvas(modifier.fillMaxSize()) {
        when (world) {
            World.IN_PERSON -> drawBalloons(t, intensity)
            World.DIGITAL -> drawPixels(t, intensity)
        }
    }
}

private fun wave(
    t: Float,
    offset: Float,
): Float = sin((t + offset) * 2f * PI.toFloat())

private fun DrawScope.drawBalloons(
    t: Float,
    intensity: Float,
) {
    val white = Color.White
    val balloons =
        listOf(
            Triple(0.82f, 0.30f, 0.11f),
            Triple(0.93f, 0.62f, 0.07f),
            Triple(0.70f, 0.78f, 0.05f),
        )
    balloons.forEachIndexed { i, (x, y, r) ->
        val radius = size.minDimension * r * 1.6f
        val cx = size.width * x + wave(t, i * 0.3f) * radius * 0.15f
        val cy = size.height * y + wave(t, i * 0.21f + 0.5f) * radius * 0.35f
        drawCircle(white.copy(alpha = 0.16f * intensity), radius, Offset(cx, cy))
        drawLine(
            white.copy(alpha = 0.18f * intensity),
            Offset(cx, cy + radius),
            Offset(cx + wave(t, i * 0.4f) * radius * 0.2f, cy + radius * 2.2f),
            strokeWidth = 3f,
        )
    }
    // Confetti
    for (i in 0 until 14) {
        val fx = ((i * 37) % 100) / 100f
        val fy = ((i * 53 + (t * 100).toInt()) % 100) / 100f
        val w = 10f + (i % 3) * 4f
        drawRoundRect(
            color = (if (i % 2 == 0) Color(0xFFFFE08A) else white).copy(alpha = 0.35f * intensity),
            topLeft = Offset(size.width * (0.45f + fx * 0.55f), size.height * fy),
            size = Size(w, w * 0.45f),
            cornerRadius = CornerRadius(3f, 3f),
        )
    }
}

private fun DrawScope.drawPixels(
    t: Float,
    intensity: Float,
) {
    val cell = size.minDimension * 0.07f
    for (i in 0 until 12) {
        val col = (i * 7) % 10
        val row = (i * 3) % 6
        val bob = wave(t, i * 0.13f) * cell * 0.5f
        val x = size.width * 0.5f + col * cell * 0.55f
        val y = size.height * 0.1f + row * cell * 1.2f + bob
        val alpha = (0.12f + 0.12f * ((wave(t, i * 0.17f) + 1f) / 2f)) * intensity
        drawRoundRect(Color.White.copy(alpha = alpha), Offset(x, y), Size(cell, cell), CornerRadius(cell * 0.2f))
    }
    drawCircle(
        Color.White.copy(alpha = 0.12f * intensity),
        radius = size.minDimension * 0.28f,
        center = Offset(size.width * 0.9f, size.height * 0.15f),
        style = Stroke(width = 6f),
    )
}
