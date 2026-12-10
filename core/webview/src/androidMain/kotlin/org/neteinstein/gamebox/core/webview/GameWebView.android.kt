package org.neteinstein.gamebox.core.webview

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.view.ViewGroup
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

private class ReloadState(
    var key: Int,
)

/** Who waits for the answer to the microphone permission prompt. */
private class MicrophoneRequest(
    var onResult: ((Boolean) -> Unit)? = null,
)

@SuppressLint("SetJavaScriptEnabled")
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
    val reload = remember { ReloadState(reloadKey) }
    val context = LocalContext.current
    val microphone = remember { MicrophoneRequest() }
    val permission =
        rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            microphone.onResult?.invoke(granted)
            microphone.onResult = null
        }
    val askForMicrophone by rememberUpdatedState { onResult: (Boolean) -> Unit ->
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            onResult(true)
        } else {
            // A second ask while the prompt is up only takes over the answer: the latest listen is the one that counts.
            val asking = microphone.onResult != null
            microphone.onResult = onResult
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
                webViewClient =
                    object : WebViewClient() {
                        override fun onPageStarted(
                            view: WebView,
                            url: String?,
                            favicon: Bitmap?,
                        ) = loading(true)

                        override fun onPageFinished(
                            view: WebView,
                            url: String?,
                        ) = loading(false)

                        override fun onReceivedError(
                            view: WebView,
                            request: WebResourceRequest,
                            err: WebResourceError,
                        ) {
                            if (request.isForMainFrame) {
                                loading(false)
                                error()
                            }
                        }

                        override fun onReceivedHttpError(
                            view: WebView,
                            request: WebResourceRequest,
                            errorResponse: WebResourceResponse,
                        ) {
                            if (request.isForMainFrame && errorResponse.statusCode >= 400) {
                                loading(false)
                                error()
                            }
                        }
                    }
                speech.install(this, url)
                loadUrl(url)
            }
        },
        update = { view ->
            if (reload.key != reloadKey) {
                reload.key = reloadKey
                view.loadUrl(url)
            }
        },
        onRelease = { view ->
            speech.release()
            view.stopLoading()
            view.destroy()
        },
    )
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
