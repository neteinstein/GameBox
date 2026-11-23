package org.neteinstein.gamebox.feature.inperson.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import org.jetbrains.compose.resources.stringResource
import org.neteinstein.gamebox.core.designsystem.components.PressableCard
import org.neteinstein.gamebox.core.designsystem.motion.sharedElementIfAvailable
import org.neteinstein.gamebox.core.model.Category
import org.neteinstein.gamebox.feature.inperson.resources.Res
import org.neteinstein.gamebox.feature.inperson.resources.category_count

internal fun categoryEmojiKey(id: String) = "category-emoji-$id"

@Composable
fun CategoryTile(
    category: Category,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    PressableCard(onClick = onClick, modifier = modifier.fillMaxWidth().heightIn(min = 150.dp)) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Box(
                Modifier.size(56.dp).background(gamePlaceholderBrush(), RoundedCornerShape(18.dp)),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    category.emoji,
                    style = MaterialTheme.typography.headlineMedium,
                    modifier = Modifier.sharedElementIfAvailable(categoryEmojiKey(category.id)),
                )
            }
            Text(category.shortTitle, style = MaterialTheme.typography.titleMedium, maxLines = 2)
            Text(
                stringResource(Res.string.category_count, category.gameCount),
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}
