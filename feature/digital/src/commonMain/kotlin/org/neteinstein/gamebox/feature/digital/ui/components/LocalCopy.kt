package org.neteinstein.gamebox.feature.digital.ui.components

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import org.jetbrains.compose.resources.ExperimentalResourceApi
import org.neteinstein.gamebox.core.webview.LocalGameCopy
import org.neteinstein.gamebox.feature.digital.domain.GameFiles
import org.neteinstein.gamebox.feature.digital.resources.Res

/**
 * The web view's handle on the game's copy on the device. The web build frames the copy bundled
 * in the app's resources, which its site serves and its service worker keeps offline.
 */
@OptIn(ExperimentalResourceApi::class)
@Composable
internal fun rememberLocalGameCopy(
    gameId: String,
    files: GameFiles?,
): LocalGameCopy? =
    remember(gameId, files) {
        files?.let { LocalGameCopy(id = gameId, webIndexUrl = Res.getUri("files/games/$gameId/index.html"), read = it::read) }
    }
