package com.neteinstein.gatherbox.core.designsystem.components

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.size
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.neteinstein.gatherbox.core.model.ThemeMode

/** Cycles System → Light → Dark with a little pop. */
@Composable
fun ThemeToggle(
    mode: ThemeMode,
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    container: Color = MaterialTheme.colorScheme.surfaceContainerHigh,
) {
    IconButton(
        onClick = onClick,
        colors = IconButtonDefaults.iconButtonColors(containerColor = container),
        modifier = modifier.size(44.dp).semantics { contentDescription = label },
    ) {
        AnimatedContent(
            targetState = mode,
            transitionSpec = { (scaleIn(tween(220)) + fadeIn()) togetherWith (scaleOut(tween(160)) + fadeOut()) },
            label = "theme",
        ) { m ->
            Text(
                when (m) {
                    ThemeMode.SYSTEM -> "🌗"
                    ThemeMode.LIGHT -> "☀️"
                    ThemeMode.DARK -> "🌙"
                },
                style = MaterialTheme.typography.titleMedium,
            )
        }
    }
}
