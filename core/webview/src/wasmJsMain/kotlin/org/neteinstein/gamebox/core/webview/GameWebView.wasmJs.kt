package org.neteinstein.gamebox.core.webview

import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import kotlinx.browser.document
import kotlinx.browser.window
import kotlinx.coroutines.await
import kotlinx.coroutines.delay
import org.w3c.dom.HTMLButtonElement
import org.w3c.dom.HTMLDivElement
import org.w3c.dom.HTMLIFrameElement
import org.w3c.dom.events.Event
import kotlin.js.ExperimentalWasmJsInterop
import kotlin.js.Promise

actual val drawsOwnChrome: Boolean = true

private const val OVERLAY_STYLE = "position:fixed;inset:0;z-index:2147483000;background:#0b0a12;"
private const val FRAME_STYLE = "border:0;width:100%;height:100%;display:block;background:#0b0a12;"
private const val BAR_STYLE =
    "position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;gap:12px;" +
        "padding:calc(10px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) 10px " +
        "calc(12px + env(safe-area-inset-left));background:linear-gradient(rgba(11,10,18,.85),rgba(11,10,18,.6));" +
        "backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 4px 18px rgba(0,0,0,.3);" +
        "transition:transform .25s ease;"
private const val BAR_SHOWN = "transform:translateY(0);"
private const val BAR_HIDDEN = "transform:translateY(-100%);"
private const val HANDLE_STYLE =
    "position:absolute;top:0;left:50%;width:56px;height:18px;margin-left:-28px;padding:0;border:0;" +
        "border-radius:0 0 12px 12px;background:rgba(20,18,28,.55);color:#fff;font:700 12px/18px system-ui,sans-serif;" +
        "cursor:pointer;transition:opacity .2s ease;"
private const val PILL_STYLE =
    "height:40px;min-width:40px;padding:0 16px;border:0;border-radius:999px;background:rgba(255,255,255,.14);" +
        "color:#fff;font:700 15px/40px system-ui,sans-serif;cursor:pointer;"

/** How long the top bar stays out after it is revealed (and after the game opens). */
private const val BAR_VISIBLE_MS = 2500L

/** How long the live site may take to answer before the game opens from the app's copy. */
private const val PROBE_TIMEOUT_MS = 4000

/**
 * Resolves to whether [url] answers within [ms] milliseconds. An opaque (no-cors) HEAD is enough: a cross-origin
 * frame's own load can't be inspected, and offline or unreachable it would show the browser's
 * error page. Never rejects.
 */
@OptIn(ExperimentalWasmJsInterop::class)
@Suppress("UNUSED_PARAMETER")
private fun probe(
    url: String,
    ms: Int,
): Promise<JsBoolean> =
    js("fetch(url, {method: 'HEAD', mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(ms)}).then(() => true, () => false)")

@OptIn(ExperimentalWasmJsInterop::class)
private suspend fun isReachable(url: String): Boolean =
    window.navigator.onLine && probe(url, PROBE_TIMEOUT_MS).await<JsBoolean>().toBoolean()

/**
 * The web build draws the game as an HTML overlay: a full-viewport <iframe> above the Compose
 * canvas. Its close and "open in new tab" buttons live in a top bar that slides away so it never
 * covers the game: it shows briefly when the game opens, then collapses to a small handle at the
 * top edge, which brings it back on hover, tap or keyboard focus. Esc already means Back in
 * Compose for web, so it closes the game without a listener here (adding one would pop twice).
 *
 * When the live site can't be reached, the frame shows the game's copy published with this site
 * ([LocalGameCopy.webIndexUrl]), which the service worker keeps for offline use.
 */
@Composable
actual fun GameWebView(
    url: String,
    localCopy: LocalGameCopy?,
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
    val copyUrl = localCopy?.webIndexUrl
    // What the frame shows: the live site, or the copy when the site can't be reached.
    var source by remember { mutableStateOf<String?>(null) }
    // Bumped to (re)show the bar; the bar hides BAR_VISIBLE_MS after the last bump unless hovered.
    var revealTick by remember { mutableIntStateOf(0) }
    var barHovered by remember { mutableStateOf(false) }
    var barVisible by remember { mutableStateOf(true) }
    var bar by remember { mutableStateOf<HTMLDivElement?>(null) }
    var handle by remember { mutableStateOf<HTMLButtonElement?>(null) }

    LaunchedEffect(url, copyUrl, reloadKey) {
        source = null
        when {
            isReachable(url) -> source = url

            copyUrl != null -> source = copyUrl

            // No copy: leave the Compose error state (with Retry) visible instead of covering it.
            else -> error()
        }
    }

    DisposableEffect(source, labels) {
        val shown = source ?: return@DisposableEffect onDispose {}
        val overlay = document.createElement("div") as HTMLDivElement
        overlay.setAttribute("style", OVERLAY_STYLE)
        overlay.setAttribute("role", "dialog")

        val frame = document.createElement("iframe") as HTMLIFrameElement
        frame.setAttribute("style", FRAME_STYLE)
        // screen-wake-lock keeps the screen on during a game; web-share and clipboard-write let Pensatempo share a room link;
        // microphone lets Abecedário hear the letter (speech recognition in a cross-origin frame needs it).
        frame.setAttribute("allow", "fullscreen; autoplay; gamepad; screen-wake-lock; web-share; clipboard-write; microphone")
        frame.setAttribute("title", shown)
        frame.addEventListener("load", { _: Event -> loading(false) })
        frame.src = shown

        val reveal: (Event) -> Unit = { revealTick++ }
        val topHandle = document.createElement("button") as HTMLButtonElement
        topHandle.setAttribute("type", "button")
        topHandle.setAttribute("style", HANDLE_STYLE)
        // Pointer-only affordance: keyboard and screen-reader users Tab into the bar, which reveals it.
        topHandle.setAttribute("aria-hidden", "true")
        topHandle.setAttribute("tabindex", "-1")
        topHandle.textContent = "⌄"
        topHandle.addEventListener("click", reveal)
        topHandle.addEventListener("mouseenter", reveal)
        topHandle.addEventListener("focus", reveal)

        val topBar = document.createElement("div") as HTMLDivElement
        topBar.setAttribute("style", BAR_STYLE + BAR_SHOWN)
        topBar.addEventListener("mouseenter", { _: Event -> barHovered = true })
        topBar.addEventListener("mouseleave", { _: Event ->
            barHovered = false
            revealTick++
        })
        topBar.addEventListener("focusin", reveal)

        val closeButton = pill("✕  ${labels.close}")
        closeButton.setAttribute("aria-label", labels.close)
        closeButton.addEventListener("click", { _: Event -> close() })

        val openButton = pill("↗  ${labels.openInNewTab}")
        openButton.addEventListener("click", { _: Event -> window.open(shown, "_blank", "noopener") })

        topBar.appendChild(closeButton)
        topBar.appendChild(openButton)
        overlay.appendChild(frame)
        overlay.appendChild(topHandle)
        overlay.appendChild(topBar)
        document.body?.appendChild(overlay)
        bar = topBar
        handle = topHandle
        revealTick++
        loading(true)
        onDispose {
            bar = null
            handle = null
            overlay.remove()
        }
    }
    LaunchedEffect(revealTick, barHovered) {
        barVisible = true
        if (!barHovered) {
            delay(BAR_VISIBLE_MS)
            barVisible = false
        }
    }
    LaunchedEffect(barVisible, bar, handle) {
        bar?.setAttribute("style", BAR_STYLE + if (barVisible) BAR_SHOWN else BAR_HIDDEN)
        handle?.setAttribute("style", HANDLE_STYLE + if (barVisible) "opacity:0;" else "opacity:1;")
    }
    Box(modifier)
}

private fun pill(text: String): HTMLButtonElement {
    val button = document.createElement("button") as HTMLButtonElement
    button.setAttribute("type", "button")
    button.setAttribute("style", PILL_STYLE)
    button.textContent = text
    return button
}

@Composable
actual fun ImmersiveSystemBars() = Unit
