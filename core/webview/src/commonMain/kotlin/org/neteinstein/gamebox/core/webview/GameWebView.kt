package org.neteinstein.gamebox.core.webview

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

/**
 * Plays a browser game full screen. This is the one place the app genuinely needs platform code:
 * Android uses android.webkit.WebView, iOS uses WKWebView, and the web build lays an <iframe>
 * over the Compose canvas (the games send no X-Frame-Options, so framing is allowed).
 *
 * When the live site can't load (offline, DNS, HTTP error), the game opens from [localCopy]
 * instead, a copy kept on the device (see [LocalGameCopy]).
 *
 * @param localCopy the copy to play when [url] can't load, or null to show the error instead.
 * @param reloadKey change it to reload the page (e.g. after a "Retry"); it tries the live site again.
 * @param onLoadingChange true while the main document loads.
 * @param onError neither the live site nor the copy could be loaded.
 * @param onClose only used where the web view draws its own chrome ([drawsOwnChrome]).
 */
@Composable
expect fun GameWebView(
    url: String,
    localCopy: LocalGameCopy?,
    reloadKey: Int,
    labels: GameWebViewLabels,
    onLoadingChange: (Boolean) -> Unit,
    onError: () -> Unit,
    onClose: () -> Unit,
    modifier: Modifier = Modifier,
)

/** User-visible strings for chrome the platform view may draw itself (web overlay). */
data class GameWebViewLabels(
    val close: String,
    val openInNewTab: String,
)

/**
 * True where the game covers the Compose UI completely (web: an HTML overlay above the canvas),
 * so the caller's own close button would be unreachable and the platform draws one instead.
 */
expect val drawsOwnChrome: Boolean

/** Hides the system bars while in composition (Android); a no-op elsewhere. */
@Composable
expect fun ImmersiveSystemBars()
