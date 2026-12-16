package org.neteinstein.gamebox.feature.digital.ui.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.layout.ContentScale
import coil3.compose.AsyncImage
import org.jetbrains.compose.resources.DrawableResource
import org.jetbrains.compose.resources.painterResource
import org.neteinstein.gamebox.core.designsystem.theme.GameBoxTheme
import org.neteinstein.gamebox.core.designsystem.theme.World
import org.neteinstein.gamebox.feature.digital.resources.Res
import org.neteinstein.gamebox.feature.digital.resources.icon_abecedario
import org.neteinstein.gamebox.feature.digital.resources.icon_desvio_fatal
import org.neteinstein.gamebox.feature.digital.resources.icon_halloween_minder
import org.neteinstein.gamebox.feature.digital.resources.icon_math_clash
import org.neteinstein.gamebox.feature.digital.resources.icon_memory_clash
import org.neteinstein.gamebox.feature.digital.resources.icon_pensatempo

private fun iconFor(key: String): DrawableResource? =
    when (key) {
        "abecedario" -> Res.drawable.icon_abecedario
        "desvio_fatal" -> Res.drawable.icon_desvio_fatal
        "math_clash" -> Res.drawable.icon_math_clash
        "memory_clash" -> Res.drawable.icon_memory_clash
        "pensatempo" -> Res.drawable.icon_pensatempo
        "halloween_minder" -> Res.drawable.icon_halloween_minder
        else -> null
    }

/**
 * The game's own app icon. The site's copy ([iconUrl]) is drawn over the bundled one, so the
 * games the app shipped with still show theirs offline. A game added on the site later has no
 * bundled icon: until its icon loads it shows a gamepad on the digital world's gradient.
 */
@Composable
fun GameIcon(
    iconKey: String,
    iconUrl: String?,
    modifier: Modifier = Modifier,
) {
    val bundled = iconFor(iconKey)
    Box(modifier.clip(MaterialTheme.shapes.medium), contentAlignment = Alignment.Center) {
        if (bundled != null) {
            Image(
                painter = painterResource(bundled),
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
            )
        } else {
            val colors = GameBoxTheme.world(World.DIGITAL)
            Box(
                Modifier.fillMaxSize().background(Brush.linearGradient(listOf(colors.start, colors.end))),
                contentAlignment = Alignment.Center,
            ) { Text("🎮", style = MaterialTheme.typography.headlineMedium) }
        }
        if (iconUrl != null) {
            AsyncImage(
                model = iconUrl,
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
            )
        }
    }
}
