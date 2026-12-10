package org.neteinstein.gamebox.core.webview

import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import androidx.webkit.ServiceWorkerClientCompat
import androidx.webkit.ServiceWorkerControllerCompat
import androidx.webkit.WebViewFeature
import kotlinx.coroutines.runBlocking
import java.io.ByteArrayInputStream

/**
 * Answers requests for the game's own address ([gameUrl]) from its [copy], so an offline game
 * runs from the device under its usual origin and keeps the progress it saved online. Requests
 * for other sites return null and go to the network as usual.
 */
internal class LocalCopyServer(
    private val gameUrl: String,
    private val copy: LocalGameCopy,
) {
    /** Called on WebView's own background threads, where blocking on a file read is fine. */
    fun respond(request: WebResourceRequest): WebResourceResponse? {
        if (request.method != "GET" && request.method != "HEAD") return null
        val path = localCopyPath(gameUrl, request.url.toString()) ?: return null
        val bytes = runBlocking { copy.read(path) }
        if (bytes == null) return response("text/plain", "utf-8", 404, "Not Found", ByteArray(0))
        val type = contentTypeOf(path)
        return response(type.mimeType, type.charset, 200, "OK", bytes)
    }

    private fun response(
        mimeType: String,
        charset: String?,
        status: Int,
        reason: String,
        body: ByteArray,
    ) = WebResourceResponse(mimeType, charset, status, reason, mapOf("Cache-Control" to "no-store"), ByteArrayInputStream(body))

    companion object {
        /** The copy being played, if any: the service worker client below answers from it. */
        @Volatile
        var active: LocalCopyServer? = null

        @Volatile
        private var serviceWorkerClientSet = false

        /**
         * A game opened online before may have installed its own service worker, which then
         * fetches the game's files itself, past [android.webkit.WebViewClient.shouldInterceptRequest].
         * This answers those fetches from the active copy too. Set once per process.
         */
        fun installServiceWorkerClient() {
            if (serviceWorkerClientSet) return
            serviceWorkerClientSet = true
            if (!WebViewFeature.isFeatureSupported(WebViewFeature.SERVICE_WORKER_BASIC_USAGE) ||
                !WebViewFeature.isFeatureSupported(WebViewFeature.SERVICE_WORKER_SHOULD_INTERCEPT_REQUEST)
            ) {
                return
            }
            ServiceWorkerControllerCompat.getInstance().setServiceWorkerClient(
                object : ServiceWorkerClientCompat() {
                    override fun shouldInterceptRequest(request: WebResourceRequest): WebResourceResponse? = active?.respond(request)
                },
            )
        }
    }
}
