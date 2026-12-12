package org.neteinstein.gamebox.feature.digital.ui.components

import androidx.compose.foundation.Image
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import org.jetbrains.compose.resources.DrawableResource
import org.jetbrains.compose.resources.painterResource
import org.neteinstein.gamebox.feature.digital.resources.Res
import org.neteinstein.gamebox.feature.digital.resources.icon_abecedario
import org.neteinstein.gamebox.feature.digital.resources.icon_desvio_fatal
import org.neteinstein.gamebox.feature.digital.resources.icon_halloween_minder
import org.neteinstein.gamebox.feature.digital.resources.icon_math_clash
import org.neteinstein.gamebox.feature.digital.resources.icon_memory_clash
import org.neteinstein.gamebox.feature.digital.resources.icon_pensatempo

private fun iconFor(key: String): DrawableResource =
    when (key) {
        "abecedario" -> Res.drawable.icon_abecedario
        "desvio_fatal" -> Res.drawable.icon_desvio_fatal
        "math_clash" -> Res.drawable.icon_math_clash
        "memory_clash" -> Res.drawable.icon_memory_clash
        "pensatempo" -> Res.drawable.icon_pensatempo
        else -> Res.drawable.icon_halloween_minder
    }

/** The game's own app icon, bundled so the list renders offline. */
@Composable
fun GameIcon(
    iconKey: String,
    modifier: Modifier = Modifier,
) {
    Image(
        painter = painterResource(iconFor(iconKey)),
        contentDescription = null,
        contentScale = ContentScale.Crop,
        modifier = modifier.clip(MaterialTheme.shapes.medium),
    )
}
