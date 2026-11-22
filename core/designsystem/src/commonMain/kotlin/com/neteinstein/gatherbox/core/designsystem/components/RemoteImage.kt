package com.neteinstein.gatherbox.core.designsystem.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.TextStyle
import coil3.compose.AsyncImage

/**
 * A remote illustration over an emoji-on-gradient placeholder. The placeholder stays visible while
 * loading and when offline (Coil draws nothing on error), so a card never shows a broken image.
 */
@Composable
fun RemoteImage(
    url: String,
    placeholderEmoji: String,
    contentDescription: String?,
    placeholder: Brush,
    modifier: Modifier = Modifier,
    emojiStyle: TextStyle = MaterialTheme.typography.displayMedium,
    contentScale: ContentScale = ContentScale.Crop,
) {
    Box(modifier.background(placeholder), contentAlignment = Alignment.Center) {
        Text(placeholderEmoji, style = emojiStyle)
        AsyncImage(
            model = url,
            contentDescription = contentDescription,
            contentScale = contentScale,
            modifier = Modifier.fillMaxSize(),
        )
    }
}
