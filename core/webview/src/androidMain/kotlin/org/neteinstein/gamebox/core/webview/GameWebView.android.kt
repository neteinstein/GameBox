package org.neteinstein.gamebox.core.webview

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.view.ViewGroup
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

actual val drawsOwnChrome: Boolean = false

private class PageState(
    var reloadKey: Int,
) {
    /** True once the live site failed to load: the game's address is then answered from the copy. */
    @Volatile
    var fromCopy = false

    /** True between a failed live load and the start of the copy's load, so the loader stays up. */
    var switching = false
}

/** Everyone waiting for the answer to the microphone permission prompt. */
private class MicrophoneRequest {
    val waiting = mutableListOf<(Boolean) -> Unit>()
}

@SuppressLint("SetJavaScriptEnabled")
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
    val page = remember { PageState(reloadKey) }
    val copyServer = remember(url, localCopy) { localCopy?.let { LocalCopyServer(url, it) } }
    val context = LocalContext.current
    val microphone = remember { MicrophoneRequest() }
    val permission =
        rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            val answer = microphone.waiting.toList()
            microphone.waiting.clear()
            answer.forEach { it(granted) }
        }
    val askForMicrophone by rememberUpdatedState { onResult: (Boolean) -> Unit ->
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            onResult(true)
        } else {
            // One system prompt at a time: a second ask while it is up waits for the same answer.
            val asking = microphone.waiting.isNotEmpty()
            microphone.waiting += onResult
            if (!asking) permission.launch(Manifest.permission.RECORD_AUDIO)
        }
    }
    // The WebView has no Web Speech API of its own; this lends it Android's (see SpeechPolyfill.kt).
    val speech = remember { WebSpeechBridge(context.applicationContext) { askForMicrophone(it) } }
    AndroidView(
        modifier = modifier,
        factory = { context ->
            WebView(context).apply {
                layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
                settings.javaScriptEnabled = true
                // The games keep scores and settings in localStorage.
                settings.domStorageEnabled = true
                settings.mediaPlaybackRequiresUserGesture = false
                settings.loadWithOverviewMode = true
                settings.useWideViewPort = true
                overScrollMode = WebView.OVER_SCROLL_NEVER
                webChromeClient = MicrophoneChromeClient(url) { askForMicrophone(it) }
                webViewClient =
                    object : WebViewClient() {
                        override fun onPageStarted(
                            view: WebView,
                            url: String?,
                            favicon: Bitmap?,
                        ) {
                            page.switching = false
                            loading(true)
                        }

                        override fun onPageFinished(
                            view: WebView,
                            url: String?,
                        ) {
                            // The failed live page finishing must not reveal it: the copy loads next.
                            if (!page.switching) loading(false)
                        }

                        override fun shouldInterceptRequest(
                            view: WebView,
                            request: WebResourceRequest,
                        ): WebResourceResponse? = if (page.fromCopy) copyServer?.respond(request) else null

                        override fun onReceivedError(
                            view: WebView,
                            request: WebResourceRequest,
                            err: WebResourceError,
                        ) {
                            if (request.isForMainFrame) mainFrameFailed(view)
                        }

                        override fun onReceivedHttpError(
                            view: WebView,
                            request: WebResourceRequest,
                            errorResponse: WebResourceResponse,
                        ) {
                            if (request.isForMainFrame && errorResponse.statusCode >= 400) mainFrameFailed(view)
                        }

                        /** Offline or the site is down: play the copy on the device, else show the error. */
                        private fun mainFrameFailed(view: WebView) {
                            if (!page.fromCopy && copyServer != null) {
                                page.fromCopy = true
                                page.switching = true
                                LocalCopyServer.active = copyServer
                                view.post { view.loadUrl(url) }
                            } else {
                                page.switching = false
                                loading(false)
                                error()
                            }
                        }
                    }
                if (copyServer != null) LocalCopyServer.installServiceWorkerClient()
                speech.install(this, url)
                loadUrl(url)
            }
        },
        update = { view ->
            if (page.reloadKey != reloadKey) {
                // "Try again" tries the live site first again.
                page.reloadKey = reloadKey
                page.fromCopy = false
                if (LocalCopyServer.active === copyServer) LocalCopyServer.active = null
                view.loadUrl(url)
            }
        },
        onRelease = { view ->
            if (LocalCopyServer.active === copyServer) LocalCopyServer.active = null
            speech.release()
            view.stopLoading()
            view.destroy()
        },
    )
}

/**
 * Answers the game's own microphone request (getUserMedia: Abecedário asks before a game that
 * listens and won't start without it) with Android's permission prompt. WebView denies every such
 * request unless the app grants it. Only the game's origin and only the microphone are granted.
 */
private class MicrophoneChromeClient(
    url: String,
    private val askForMicrophone: (onResult: (Boolean) -> Unit) -> Unit,
) : WebChromeClient() {
    private val gameOrigin = originOf(url)
    private val pending = mutableSetOf<PermissionRequest>()

    override fun onPermissionRequest(request: PermissionRequest) {
        val microphoneOnly = request.resources.all { it == PermissionRequest.RESOURCE_AUDIO_CAPTURE }
        if (!microphoneOnly || gameOrigin == null || originOf(request.origin.toString()) != gameOrigin) {
            request.deny()
            return
        }
        pending += request
        askForMicrophone { granted ->
            // The page may have gone (or cancelled) while the system prompt was up.
            if (pending.remove(request)) {
                if (granted) request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) else request.deny()
            }
        }
    }

    override fun onPermissionRequestCanceled(request: PermissionRequest) {
        pending.remove(request)
    }
}

@Composable
actual fun ImmersiveSystemBars() {
    val view = LocalView.current
    DisposableEffect(view) {
        val window = view.context.findActivity()?.window
        val controller = window?.let { WindowCompat.getInsetsController(it, view) }
        controller?.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller?.hide(WindowInsetsCompat.Type.systemBars())
        onDispose { controller?.show(WindowInsetsCompat.Type.systemBars()) }
    }
}

private tailrec fun Context.findActivity(): Activity? =
    when (this) {
        is Activity -> this
        is ContextWrapper -> baseContext.findActivity()
        else -> null
    }
