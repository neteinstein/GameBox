package com.neteinstein.gatherbox.core.webview

import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import kotlinx.browser.document
import kotlinx.browser.window
import org.w3c.dom.HTMLButtonElement
import org.w3c.dom.HTMLDivElement
import org.w3c.dom.HTMLIFrameElement
import org.w3c.dom.events.Event

actual val drawsOwnChrome: Boolean = true

private const val OVERLAY_STYLE = "position:fixed;inset:0;z-index:2147483000;background:#0b0a12;"
private const val FRAME_STYLE = "border:0;width:100%;height:100%;display:block;background:#0b0a12;"
private const val PILL_STYLE =
    "position:absolute;top:calc(12px + env(safe-area-inset-top));height:44px;min-width:44px;padding:0 16px;" +
        "border:0;border-radius:999px;background:rgba(20,18,28,.62);color:#fff;font:700 15px/44px system-ui,sans-serif;" +
        "cursor:pointer;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 4px 18px rgba(0,0,0,.3);"

/**
 * The web build draws the game as an HTML overlay: a full-viewport <iframe> plus its own close and
 * "open in new tab" pills, above the Compose canvas. Esc already means Back in Compose for web, so
 * it closes the game without a listener here (adding one would pop twice).
 */
@Composable
actual fun GameWebView(
    url: String,
    reloadKey: Int,
    labels: GameWebViewLabels,
    onLoadingChange: (Boolean) -> Unit,
    onError: () -> Unit,
    onClose: () -> Unit,
    modifier: Modifier,
) {
    val loading by rememberUpdatedState(onLoadingChange)
    val error by rememberUpdatedState(onError)
    val close by rememberUpdatedState(onClose)
    DisposableEffect(url, reloadKey, labels) {
        // Offline: leave the Compose error state (with Retry) visible instead of covering it.
        if (!window.navigator.onLine) {
            error()
            return@DisposableEffect onDispose {}
        }
        val overlay = document.createElement("div") as HTMLDivElement
        overlay.setAttribute("style", OVERLAY_STYLE)
        overlay.setAttribute("role", "dialog")

        val frame = document.createElement("iframe") as HTMLIFrameElement
        frame.setAttribute("style", FRAME_STYLE)
        frame.setAttribute("allow", "fullscreen; autoplay; gamepad")
        frame.setAttribute("title", url)
        frame.addEventListener("load", { _: Event -> loading(false) })
        frame.src = url

        val closeButton = pill("✕  ${labels.close}", "left:calc(12px + env(safe-area-inset-left));")
        closeButton.setAttribute("aria-label", labels.close)
        closeButton.addEventListener("click", { _: Event -> close() })

        val openButton = pill("↗  ${labels.openInNewTab}", "right:calc(12px + env(safe-area-inset-right));")
        openButton.addEventListener("click", { _: Event -> window.open(url, "_blank", "noopener") })

        overlay.appendChild(frame)
        overlay.appendChild(closeButton)
        overlay.appendChild(openButton)
        document.body?.appendChild(overlay)
        loading(true)
        onDispose {
            overlay.remove()
        }
    }
    Box(modifier)
}

private fun pill(
    text: String,
    position: String,
): HTMLButtonElement {
    val button = document.createElement("button") as HTMLButtonElement
    button.setAttribute("type", "button")
    button.setAttribute("style", PILL_STYLE + position)
    button.textContent = text
    return button
}

@Composable
actual fun ImmersiveSystemBars() = Unit
