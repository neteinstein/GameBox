package org.neteinstein.gamebox.core.webview

/** Name of the object [WebSpeechBridge] injects into the game's pages. */
internal const val SPEECH_BRIDGE_NAME = "GameBoxSpeech"

/**
 * Android's WebView implements neither half of the Web Speech API: `speechSynthesis` never speaks
 * and `SpeechRecognition` never hears, although both work in Chrome. Games such as Abecedário
 * read letters aloud and listen for them, so this script, run before the page's own scripts,
 * replaces both with versions that forward to [WebSpeechBridge] (Android's TextToSpeech and
 * SpeechRecognizer) through the [SPEECH_BRIDGE_NAME] message channel.
 *
 * Messages are JSON. Page → app: voices, speak, cancel, listen, stop, abort. App → page: voices,
 * start/end/error (an utterance), rstart/result/rend (a recognition).
 *
 * @param canListen false when the device has no speech recognition service. The recognition
 *   constructors are then removed, so the game offers its no-microphone mode.
 */
internal fun speechPolyfill(canListen: Boolean): String = SPEECH_POLYFILL.replace("__CAN_LISTEN__", canListen.toString())

// No "$" in the script: it would be a Kotlin string template.
private val SPEECH_POLYFILL =
    """
    (function () {
      var bridge = window.$SPEECH_BRIDGE_NAME;
      if (!bridge || window.__gameboxSpeech) return;
      window.__gameboxSpeech = true;
      var CAN_LISTEN = __CAN_LISTEN__;
      var nextId = 1;

      function send(message) { bridge.postMessage(JSON.stringify(message)); }
      function pageLang() { return (document.documentElement && document.documentElement.lang) || navigator.language || ''; }
      function fire(target, type, props) {
        var event = new Event(type);
        if (props) for (var key in props) Object.defineProperty(event, key, { value: props[key] });
        target.dispatchEvent(event);
        var handler = target['on' + type];
        if (typeof handler === 'function') {
          try { handler.call(target, event); } catch (e) { setTimeout(function () { throw e; }); }
        }
      }
      function define(name, value) {
        try { Object.defineProperty(window, name, { value: value, configurable: true, writable: true }); }
        catch (e) { try { window[name] = value; } catch (ignored) {} }
      }

      // Speech synthesis.
      var voices = [];
      var voicesAsked = false;
      var utterances = {};
      var queue = [];
      function askVoices() { if (!voicesAsked) { voicesAsked = true; send({ t: 'voices' }); } }
      function finishUtterance(id, type, props) {
        var utterance = utterances[id];
        if (!utterance) return;
        delete utterances[id];
        var index = queue.indexOf(id);
        if (index >= 0) queue.splice(index, 1);
        props = props || {};
        props.utterance = utterance;
        props.charIndex = 0;
        props.elapsedTime = 0;
        fire(utterance, type, props);
      }

      class SpeechSynthesisUtterance extends EventTarget {
        constructor(text) {
          super();
          this.text = text == null ? '' : String(text);
          this.lang = '';
          this.voice = null;
          this.volume = 1;
          this.rate = 1;
          this.pitch = 1;
          this.onstart = this.onend = this.onerror = this.onpause = this.onresume = this.onmark = this.onboundary = null;
        }
      }

      class SpeechSynthesis extends EventTarget {
        constructor() { super(); this.onvoiceschanged = null; }
        get speaking() { return queue.length > 0; }
        get pending() { return queue.length > 1; }
        get paused() { return false; }
        getVoices() { askVoices(); return voices.slice(); }
        speak(utterance) {
          askVoices();
          var id = nextId++;
          utterances[id] = utterance;
          queue.push(id);
          var voice = utterance.voice;
          send({
            t: 'speak', id: id, text: String(utterance.text),
            lang: utterance.lang || (voice && voice.lang) || pageLang(),
            voice: voice ? voice.name : '',
            rate: Number(utterance.rate) || 1, pitch: Number(utterance.pitch) || 1,
            volume: utterance.volume == null ? 1 : Number(utterance.volume)
          });
        }
        cancel() {
          var ids = queue.slice();
          send({ t: 'cancel' });
          ids.forEach(function (id, i) { finishUtterance(id, 'error', { error: i === 0 ? 'interrupted' : 'canceled' }); });
        }
        pause() {}
        resume() {}
      }
      var synthesis = new SpeechSynthesis();

      // Speech recognition.
      var recognitions = {};
      function endRecognition(recognition, error) {
        var id = recognition._id;
        if (!id) return;
        delete recognitions[id];
        recognition._id = 0;
        if (error) fire(recognition, 'error', { error: error, message: '' });
        fire(recognition, 'end');
      }

      class SpeechRecognition extends EventTarget {
        constructor() {
          super();
          this.lang = '';
          this.continuous = false;
          this.interimResults = false;
          this.maxAlternatives = 1;
          this.grammars = null;
          this._id = 0;
          this.onstart = this.onend = this.onerror = this.onresult = this.onnomatch = null;
          this.onaudiostart = this.onaudioend = this.onsoundstart = this.onsoundend = this.onspeechstart = this.onspeechend = null;
        }
        start() {
          if (this._id) throw new DOMException('Recognition has already started.', 'InvalidStateError');
          var id = nextId++;
          this._id = id;
          recognitions[id] = this;
          send({
            t: 'listen', id: id, lang: this.lang || pageLang(),
            interim: !!this.interimResults, max: Math.max(1, this.maxAlternatives | 0)
          });
        }
        stop() { if (this._id) send({ t: 'stop', id: this._id }); }
        abort() {
          if (!this._id) return;
          send({ t: 'abort', id: this._id });
          endRecognition(this, 'aborted');
        }
      }

      function resultList(alternatives, isFinal) {
        var result = alternatives.map(function (text, i) { return { transcript: text, confidence: i === 0 ? 0.9 : 0 }; });
        result.isFinal = isFinal;
        result.item = function (i) { return result[i]; };
        var results = [result];
        results.item = function (i) { return results[i]; };
        return results;
      }

      bridge.addEventListener('message', function (event) {
        var m = JSON.parse(event.data);
        var recognition = recognitions[m.id];
        switch (m.t) {
          case 'voices':
            voices = m.voices.map(function (v) {
              return { voiceURI: v.name, name: v.name, lang: v.lang, localService: v.local, default: v.default };
            });
            fire(synthesis, 'voiceschanged');
            break;
          case 'start':
            if (utterances[m.id]) fire(utterances[m.id], 'start', { utterance: utterances[m.id], charIndex: 0, elapsedTime: 0 });
            break;
          case 'end':
            finishUtterance(m.id, 'end');
            break;
          case 'error':
            finishUtterance(m.id, 'error', { error: m.error });
            break;
          case 'rstart':
            if (recognition) { fire(recognition, 'start'); fire(recognition, 'audiostart'); }
            break;
          case 'result':
            if (recognition) fire(recognition, 'result', { resultIndex: 0, results: resultList(m.alternatives, m.final) });
            break;
          case 'rend':
            if (recognition) endRecognition(recognition, m.error);
            break;
        }
      });
      window.addEventListener('pagehide', function () {
        if (queue.length) synthesis.cancel();
        Object.keys(recognitions).forEach(function (id) { recognitions[id].abort(); });
      });

      define('speechSynthesis', synthesis);
      define('SpeechSynthesisUtterance', SpeechSynthesisUtterance);
      define('SpeechRecognition', CAN_LISTEN ? SpeechRecognition : undefined);
      define('webkitSpeechRecognition', CAN_LISTEN ? SpeechRecognition : undefined);
    })();
    """.trimIndent()
