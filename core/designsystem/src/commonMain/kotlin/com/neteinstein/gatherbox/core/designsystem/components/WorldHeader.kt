package com.neteinstein.gatherbox.core.designsystem.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.neteinstein.gatherbox.core.designsystem.theme.GatherBoxTheme
import com.neteinstein.gatherbox.core.designsystem.theme.World

/**
 * The gradient header every section screen opens with. Draws behind the status bar (edge to edge)
 * and pads its content below it.
 */
@Composable
fun WorldHeader(
    world: World,
    title: String,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    eyebrow: String? = null,
    onBack: (() -> Unit)? = null,
    backLabel: String? = null,
    actions: @Composable RowScope.() -> Unit = {},
    decoration: @Composable () -> Unit = { WorldDecoration(world) },
    bottom: @Composable ColumnScope.() -> Unit = {},
) {
    val colors = GatherBoxTheme.world(world)
    Box(
        modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(bottomStart = 36.dp, bottomEnd = 36.dp))
            .background(colors.gradient),
    ) {
        decoration()
        Column(
            Modifier
                .windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Top + WindowInsetsSides.Horizontal))
                .padding(start = 20.dp, end = 12.dp, top = 8.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                if (onBack != null) {
                    IconButton(
                        onClick = onBack,
                        colors = IconButtonDefaults.iconButtonColors(containerColor = Color.White.copy(alpha = 0.22f)),
                        modifier = Modifier.padding(end = 8.dp).size(44.dp),
                    ) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = backLabel, tint = colors.onAccent)
                    }
                }
                Spacer(Modifier.weight(1f))
                actions()
            }
            if (eyebrow != null) {
                Text(
                    eyebrow.uppercase(),
                    style = MaterialTheme.typography.labelLarge,
                    color = colors.onAccent.copy(alpha = 0.85f),
                    modifier =
                        Modifier
                            .background(
                                Color.White.copy(alpha = 0.18f),
                                CircleShape,
                            ).padding(horizontal = 10.dp, vertical = 4.dp),
                )
            }
            Text(title, style = MaterialTheme.typography.displaySmall, color = colors.onAccent, modifier = Modifier.padding(end = 8.dp))
            if (subtitle != null) {
                Text(subtitle, style = MaterialTheme.typography.bodyLarge, color = colors.onAccent.copy(alpha = 0.9f))
            }
            bottom()
        }
    }
}
