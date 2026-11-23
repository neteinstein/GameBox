package com.neteinstein.gatherbox.feature.digital.ui.components

import androidx.compose.foundation.Image
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import com.neteinstein.gatherbox.feature.digital.resources.Res
import com.neteinstein.gatherbox.feature.digital.resources.icon_halloween_minder
import com.neteinstein.gatherbox.feature.digital.resources.icon_math_clash
import com.neteinstein.gatherbox.feature.digital.resources.icon_memory_clash
import com.neteinstein.gatherbox.feature.digital.resources.icon_multiquest
import org.jetbrains.compose.resources.DrawableResource
import org.jetbrains.compose.resources.painterResource

private fun iconFor(key: String): DrawableResource =
    when (key) {
        "math_clash" -> Res.drawable.icon_math_clash
        "memory_clash" -> Res.drawable.icon_memory_clash
        "multiquest" -> Res.drawable.icon_multiquest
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
