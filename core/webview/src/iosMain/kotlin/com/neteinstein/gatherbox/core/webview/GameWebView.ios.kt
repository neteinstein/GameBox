package com.neteinstein.gatherbox.core.webview

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.UIKitView
import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.ObjCSignatureOverride
import kotlinx.cinterop.readValue
import platform.CoreGraphics.CGRectZero
import platform.Foundation.NSError
import platform.Foundation.NSURL
import platform.Foundation.NSURLRequest
import platform.WebKit.WKAudiovisualMediaTypeNone
import platform.WebKit.WKNavigation
import platform.WebKit.WKNavigationDelegateProtocol
import platform.WebKit.WKWebView
import platform.WebKit.WKWebViewConfiguration
import platform.darwin.NSObject

actual val drawsOwnChrome: Boolean = false

private class NavigationDelegate :
    NSObject(),
    WKNavigationDelegateProtocol {
    var onLoadingChange: (Boolean) -> Unit = {}
    var onError: () -> Unit = {}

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
        onLoadingChange(false)
        onError()
    }

    @ObjCSignatureOverride
    override fun webView(
        webView: WKWebView,
        didFailNavigation: WKNavigation?,
        withError: NSError,
    ) {
        onLoadingChange(false)
        onError()
    }
}

private class ReloadState(
    var key: Int,
)

@OptIn(ExperimentalForeignApi::class)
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
    // WKWebView holds its navigation delegate weakly: keep a strong reference for the view's life.
    val delegate =
        remember {
            NavigationDelegate().apply {
                this.onLoadingChange = { loading(it) }
                this.onError = { error() }
            }
        }
    val reload = remember { ReloadState(reloadKey) }
    UIKitView(
        factory = {
            val configuration =
                WKWebViewConfiguration().apply {
                    allowsInlineMediaPlayback = true
                    mediaTypesRequiringUserActionForPlayback = WKAudiovisualMediaTypeNone
                }
            WKWebView(frame = CGRectZero.readValue(), configuration = configuration).apply {
                navigationDelegate = delegate
                scrollView.bounces = false
                NSURL.URLWithString(url)?.let { loadRequest(NSURLRequest.requestWithURL(it)) }
            }
        },
        modifier = modifier,
        update = { view ->
            if (reload.key != reloadKey) {
                reload.key = reloadKey
                NSURL.URLWithString(url)?.let { view.loadRequest(NSURLRequest.requestWithURL(it)) }
            }
        },
        onRelease = { view ->
            view.stopLoading()
            view.navigationDelegate = null
        },
    )
}

@Composable
actual fun ImmersiveSystemBars() = Unit
