package org.neteinstein.gamebox.core.webview

import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.UIKitView
import kotlinx.cinterop.BetaInteropApi
import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.ObjCSignatureOverride
import kotlinx.cinterop.addressOf
import kotlinx.cinterop.readValue
import kotlinx.cinterop.usePinned
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import platform.CoreGraphics.CGRectZero
import platform.Foundation.NSData
import platform.Foundation.NSError
import platform.Foundation.NSHTTPURLResponse
import platform.Foundation.NSURL
import platform.Foundation.NSURLErrorCancelled
import platform.Foundation.NSURLErrorDomain
import platform.Foundation.NSURLRequest
import platform.Foundation.create
import platform.WebKit.WKAudiovisualMediaTypeNone
import platform.WebKit.WKNavigation
import platform.WebKit.WKNavigationDelegateProtocol
import platform.WebKit.WKURLSchemeHandlerProtocol
import platform.WebKit.WKURLSchemeTaskProtocol
import platform.WebKit.WKWebView
import platform.WebKit.WKWebViewConfiguration
import platform.darwin.NSObject

actual val drawsOwnChrome: Boolean = false

/** The address iOS serves a game's copy from: gamebox-game://<id>/ (WKWebView can't answer https itself). */
private const val COPY_SCHEME = "gamebox-game"

private fun copyAddress(copy: LocalGameCopy) = "$COPY_SCHEME://${copy.id}/"

private class NavigationDelegate :
    NSObject(),
    WKNavigationDelegateProtocol {
    var onLoadingChange: (Boolean) -> Unit = {}

    /** The page couldn't load; [beforeCommit] while it hadn't started showing yet (offline, DNS). */
    var onFailure: (beforeCommit: Boolean) -> Unit = {}

    @ObjCSignatureOverride
    override fun webView(
        webView: WKWebView,
        didStartProvisionalNavigation: WKNavigation?,
    ) = onLoadingChange(true)

    @ObjCSignatureOverride
    override fun webView(
        webView: WKWebView,
        didFinishNavigation: WKNavigation?,
    ) = onLoadingChange(false)

    @ObjCSignatureOverride
    override fun webView(
        webView: WKWebView,
        didFailProvisionalNavigation: WKNavigation?,
        withError: NSError,
    ) {
        if (!withError.isCancellation()) onFailure(true)
    }

    @ObjCSignatureOverride
    override fun webView(
        webView: WKWebView,
        didFailNavigation: WKNavigation?,
        withError: NSError,
    ) {
        if (!withError.isCancellation()) onFailure(false)
    }
}

/** A load stopped by the next one (Retry, or the switch to the copy) isn't a failure. */
private fun NSError.isCancellation() = domain == NSURLErrorDomain && code == NSURLErrorCancelled

/** Serves gamebox-game://<id>/<path> from the game's copy on the device. */
@OptIn(ExperimentalForeignApi::class, BetaInteropApi::class)
private class LocalCopySchemeHandler :
    NSObject(),
    WKURLSchemeHandlerProtocol {
    var copy: LocalGameCopy? = null
    private val scope = MainScope()

    /** Tasks WebKit hasn't stopped: answering a stopped one raises an exception. */
    private val running = mutableSetOf<WKURLSchemeTaskProtocol>()

    @ObjCSignatureOverride
    override fun webView(
        webView: WKWebView,
        startURLSchemeTask: WKURLSchemeTaskProtocol,
    ) {
        val task = startURLSchemeTask
        running += task
        scope.launch {
            val url = task.request.URL
            val game = copy
            val path = if (url != null && game != null) url.absoluteString?.let { localCopyPath(copyAddress(game), it) } else null
            val bytes = if (game != null && path != null) game.read(path) else null
            // Main thread throughout (MainScope), as WebKit requires; the read may have outlived the task.
            if (!running.remove(task) || url == null) return@launch
            val type = if (bytes != null && path != null) contentTypeOf(path).toString() else "text/plain; charset=utf-8"
            val body = bytes ?: ByteArray(0)
            val headers = mapOf<Any?, Any?>("Content-Type" to type, "Content-Length" to body.size.toString(), "Cache-Control" to "no-store")
            val response =
                NSHTTPURLResponse(
                    uRL = url,
                    statusCode = if (bytes != null) 200L else 404L,
                    HTTPVersion = "HTTP/1.1",
                    headerFields = headers,
                )
            task.didReceiveResponse(response)
            task.didReceiveData(body.toNSData())
            task.didFinish()
        }
    }

    @ObjCSignatureOverride
    override fun webView(
        webView: WKWebView,
        stopURLSchemeTask: WKURLSchemeTaskProtocol,
    ) {
        running -= stopURLSchemeTask
    }

    fun dispose() {
        running.clear()
        scope.cancel()
    }
}

@OptIn(ExperimentalForeignApi::class, BetaInteropApi::class)
private fun ByteArray.toNSData(): NSData =
    if (isEmpty()) {
        NSData()
    } else {
        usePinned { NSData.create(bytes = it.addressOf(0), length = size.toULong()) }
    }

private class PageState(
    var reloadKey: Int,
) {
    /** True once the live site failed to load and the copy was opened instead. */
    var fromCopy = false
}

@OptIn(ExperimentalForeignApi::class)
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
    val copy by rememberUpdatedState(localCopy)
    val page = remember { PageState(reloadKey) }
    // WKWebView holds its navigation delegate weakly: keep a strong reference for the view's life.
    val delegate = remember { NavigationDelegate() }
    val schemeHandler = remember { LocalCopySchemeHandler() }
    SideEffect { schemeHandler.copy = localCopy }
    DisposableEffect(schemeHandler) { onDispose { schemeHandler.dispose() } }
    UIKitView(
        factory = {
            val configuration =
                WKWebViewConfiguration().apply {
                    allowsInlineMediaPlayback = true
                    mediaTypesRequiringUserActionForPlayback = WKAudiovisualMediaTypeNone
                    setURLSchemeHandler(schemeHandler, forURLScheme = COPY_SCHEME)
                }
            WKWebView(frame = CGRectZero.readValue(), configuration = configuration).apply {
                val view = this
                delegate.onLoadingChange = { loading(it) }
                delegate.onFailure = { beforeCommit ->
                    val game = copy
                    if (beforeCommit && !page.fromCopy && game != null) {
                        // Offline or the site is down: play the copy on the device.
                        page.fromCopy = true
                        view.load(copyAddress(game) + "index.html")
                    } else {
                        loading(false)
                        error()
                    }
                }
                navigationDelegate = delegate
                scrollView.bounces = false
                load(url)
            }
        },
        modifier = modifier,
        update = { view ->
            if (page.reloadKey != reloadKey) {
                // "Try again" tries the live site first again.
                page.reloadKey = reloadKey
                page.fromCopy = false
                view.load(url)
            }
        },
        onRelease = { view ->
            view.stopLoading()
            view.navigationDelegate = null
        },
    )
}

private fun WKWebView.load(address: String) {
    NSURL.URLWithString(address)?.let { loadRequest(NSURLRequest.requestWithURL(it)) }
}

@Composable
actual fun ImmersiveSystemBars() = Unit
