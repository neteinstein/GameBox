package org.neteinstein.gamebox.core.webview

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import android.webkit.WebView
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject
import java.util.Locale

/**
 * The app side of [speechPolyfill]: speaks with Android's TextToSpeech and listens with its
 * SpeechRecognizer on behalf of the game's page. Both start only when the page first uses them.
 *
 * @param requestMicrophone asks for RECORD_AUDIO if it isn't granted yet, then reports the answer.
 */
internal class WebSpeechBridge(
    private val context: Context,
    private val requestMicrophone: (onResult: (granted: Boolean) -> Unit) -> Unit,
) : WebViewCompat.WebMessageListener {
    private val main = Handler(Looper.getMainLooper())
    private var page: JavaScriptReplyProxy? = null
    private var released = false

    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var ttsFailed = false
    private val waitingForTts = mutableListOf<JSONObject>()

    private var recognizer: SpeechRecognizer? = null

    /** The recognition the page is waiting for, 0 when none. */
    private var listeningId = 0
    private val canListen = SpeechRecognizer.isRecognitionAvailable(context)

    /**
     * Injects the speech API into pages from [url]'s origin. Returns false, changing nothing, on a
     * WebView too old for document-start scripts: the game then behaves as it did before.
     */
    fun install(
        webView: WebView,
        url: String,
    ): Boolean {
        val origin = originOf(url) ?: return false
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) ||
            !WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)
        ) {
            return false
        }
        val origins = setOf(origin)
        WebViewCompat.addWebMessageListener(webView, SPEECH_BRIDGE_NAME, origins, this)
        WebViewCompat.addDocumentStartJavaScript(webView, speechPolyfill(canListen), origins)
        return true
    }

    fun release() {
        released = true
        main.removeCallbacksAndMessages(null)
        tts?.run {
            stop()
            shutdown()
        }
        tts = null
        recognizer?.destroy()
        recognizer = null
        listeningId = 0
        page = null
    }

    override fun onPostMessage(
        view: WebView,
        message: WebMessageCompat,
        sourceOrigin: Uri,
        isMainFrame: Boolean,
        replyProxy: JavaScriptReplyProxy,
    ) {
        if (released) return
        val data = message.data?.let { runCatching { JSONObject(it) }.getOrNull() } ?: return
        page = replyProxy
        when (data.optString("t")) {
            "voices", "speak" -> withTts(data)
            "cancel" -> tts?.stop()
            "listen" -> listen(data)
            "stop" -> stopListening(data.optInt("id"))
            "abort" -> abortListening(data.optInt("id"))
        }
    }

    private fun post(message: JSONObject) {
        if (!released) page?.postMessage(message.toString())
    }

    private fun event(
        type: String,
        id: Int,
    ) = JSONObject().put("t", type).put("id", id)

    // Speech synthesis.

    private fun withTts(message: JSONObject) {
        if (ttsReady || ttsFailed) {
            handleTts(message)
            return
        }
        waitingForTts += message
        if (tts == null) {
            // The listener may run before the constructor returns: hop to the main thread.
            tts = TextToSpeech(context) { status -> main.post { onTtsReady(status == TextToSpeech.SUCCESS) } }
            tts?.setOnUtteranceProgressListener(progress)
        }
    }

    private fun onTtsReady(success: Boolean) {
        if (released) return
        ttsReady = success
        ttsFailed = !success
        waitingForTts.toList().forEach(::handleTts)
        waitingForTts.clear()
    }

    private fun handleTts(message: JSONObject) {
        val engine = tts.takeIf { ttsReady }
        when (message.optString("t")) {
            "voices" -> {
                post(JSONObject().put("t", "voices").put("voices", voicesJson(engine)))
            }

            "speak" -> {
                val id = message.optInt("id")
                if (engine == null || !speak(engine, message)) post(event("error", id).put("error", "synthesis-unavailable"))
            }
        }
    }

    private fun voicesJson(engine: TextToSpeech?): JSONArray {
        val voices = JSONArray()
        val all = engine?.let { runCatching { it.voices }.getOrNull() }.orEmpty()
        val default = engine?.let { runCatching { it.defaultVoice }.getOrNull() }
        all
            .filterNot { TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED in it.features.orEmpty() }
            .sortedBy { it.name }
            .forEach { voice ->
                voices.put(
                    JSONObject()
                        .put("name", voice.name)
                        .put("lang", voice.locale.toLanguageTag())
                        .put("local", !voice.isNetworkConnectionRequired)
                        .put("default", voice == default),
                )
            }
        return voices
    }

    private fun speak(
        engine: TextToSpeech,
        message: JSONObject,
    ): Boolean {
        val voiceName = message.optString("voice")
        val voice: Voice? = voiceName.takeIf { it.isNotEmpty() }?.let { name -> engine.voices?.firstOrNull { it.name == name } }
        val lang = message.optString("lang")
        if (voice != null) {
            engine.voice = voice
        } else if (lang.isNotEmpty()) {
            engine.language = Locale.forLanguageTag(lang)
        }
        engine.setSpeechRate(message.optDouble("rate", 1.0).toFloat().coerceIn(0.1f, 10f))
        engine.setPitch(message.optDouble("pitch", 1.0).toFloat().coerceIn(0.1f, 2f))
        val params =
            Bundle().apply {
                putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, message.optDouble("volume", 1.0).toFloat().coerceIn(0f, 1f))
            }
        val text = message.optString("text")
        return engine.speak(text, TextToSpeech.QUEUE_ADD, params, message.optInt("id").toString()) == TextToSpeech.SUCCESS
    }

    // TextToSpeech calls these on a background thread.
    private val progress =
        object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String) = fromTts(utteranceId, "start")

            override fun onDone(utteranceId: String) = fromTts(utteranceId, "end")

            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String) = fromTts(utteranceId, "error")

            override fun onError(
                utteranceId: String,
                errorCode: Int,
            ) = fromTts(utteranceId, "error")

            // A cancel() from the page: it has already ended these utterances itself.
            override fun onStop(
                utteranceId: String,
                interrupted: Boolean,
            ) = Unit
        }

    private fun fromTts(
        utteranceId: String,
        type: String,
    ) {
        val id = utteranceId.toIntOrNull() ?: return
        main.post {
            val message = event(type, id)
            if (type == "error") message.put("error", "synthesis-failed")
            post(message)
        }
    }

    // Speech recognition.

    private fun listen(message: JSONObject) {
        val id = message.optInt("id")
        if (!canListen) {
            post(event("rend", id).put("error", "service-not-allowed"))
            return
        }
        abortListening(listeningId)
        listeningId = id
        requestMicrophone { granted ->
            when {
                released || listeningId != id -> Unit
                granted -> startRecognizer(id, message)
                else -> endListening(id, "not-allowed")
            }
        }
    }

    private fun startRecognizer(
        id: Int,
        message: JSONObject,
    ) {
        val engine = recognizer ?: SpeechRecognizer.createSpeechRecognizer(context).also { recognizer = it }
        engine.setRecognitionListener(RecognitionCallbacks(id))
        val intent =
            Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                message.optString("lang").takeIf { it.isNotEmpty() }?.let { putExtra(RecognizerIntent.EXTRA_LANGUAGE, it) }
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, message.optBoolean("interim"))
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, message.optInt("max", 1))
                putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, context.packageName)
            }
        engine.startListening(intent)
    }

    private fun stopListening(id: Int) {
        if (id == 0 || id != listeningId) return
        if (recognizer != null) {
            // Ends with the results so far (onResults) or onError.
            recognizer?.stopListening()
        } else {
            // Still waiting for the permission answer: end with nothing heard.
            endListening(id, null)
        }
    }

    private fun abortListening(id: Int) {
        if (id == 0 || id != listeningId) return
        listeningId = 0
        recognizer?.cancel()
    }

    private fun endListening(
        id: Int,
        error: String?,
    ) {
        if (id != listeningId) return
        listeningId = 0
        post(event("rend", id).apply { if (error != null) put("error", error) })
    }

    private inner class RecognitionCallbacks(
        private val id: Int,
    ) : RecognitionListener {
        private val current get() = !released && id == listeningId

        override fun onReadyForSpeech(params: Bundle?) {
            if (current) post(event("rstart", id))
        }

        override fun onPartialResults(partialResults: Bundle?) = result(partialResults, final = false)

        override fun onResults(results: Bundle?) {
            result(results, final = true)
            endListening(id, null)
        }

        override fun onError(error: Int) = endListening(id, webSpeechError(error))

        private fun result(
            bundle: Bundle?,
            final: Boolean,
        ) {
            if (!current) return
            val alternatives =
                bundle
                    ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    .orEmpty()
                    .filter { it.isNotBlank() }
            if (alternatives.isEmpty()) return
            post(event("result", id).put("final", final).put("alternatives", JSONArray(alternatives)))
        }

        override fun onBeginningOfSpeech() = Unit

        override fun onRmsChanged(rmsdB: Float) = Unit

        override fun onBufferReceived(buffer: ByteArray?) = Unit

        override fun onEndOfSpeech() = Unit

        override fun onEvent(
            eventType: Int,
            params: Bundle?,
        ) = Unit
    }
}

/** The Web Speech API error name for a [SpeechRecognizer] error code. */
internal fun webSpeechError(code: Int): String =
    when (code) {
        SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "not-allowed"

        SpeechRecognizer.ERROR_AUDIO -> "audio-capture"

        SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT, SpeechRecognizer.ERROR_SERVER,
        ERROR_SERVER_DISCONNECTED,
        -> "network"

        ERROR_LANGUAGE_NOT_SUPPORTED, ERROR_LANGUAGE_UNAVAILABLE -> "language-not-supported"

        // No match, silence, and the rest (busy, ERROR_CLIENT when stopped before hearing anything…):
        // the game asks the child to tap the microphone and try again.
        else -> "no-speech"
    }

// SpeechRecognizer constants added in API 31; minSdk is 29, and the values never change.
private const val ERROR_SERVER_DISCONNECTED = 11
private const val ERROR_LANGUAGE_NOT_SUPPORTED = 12
private const val ERROR_LANGUAGE_UNAVAILABLE = 13

/** "https://host[:port]" of [url], the form WebView's origin rules take. */
internal fun originOf(url: String): String? {
    val uri = Uri.parse(url)
    val scheme = uri.scheme ?: return null
    val host = uri.host ?: return null
    return if (uri.port == -1) "$scheme://$host" else "$scheme://$host:${uri.port}"
}
