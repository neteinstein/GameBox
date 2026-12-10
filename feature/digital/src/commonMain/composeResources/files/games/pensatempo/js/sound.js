/* Pensatempo — music and sound effects.
 *
 * Everything is synthesised with the Web Audio API: no audio files to
 * download, and it works offline. Music and effects can be switched off
 * separately; the choice is remembered on this device.
 *
 *   PensaSound.play('correct')        a sound effect (see SFX below)
 *   PensaSound.setMusic(true|false)   background music on/off
 *   PensaSound.setSfx(true|false)     sound effects on/off
 *   PensaSound.duck(true|false)       music quieter while a question is open
 *
 * Browsers only allow sound after the player has touched the page, so the
 * audio starts on the first tap, click or key press.
 */
(function (root) {
  'use strict';

  var KEY = 'pensa-sound';
  var prefs = { music: true, sfx: true };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) { prefs.music = saved.music !== false; prefs.sfx = saved.sfx !== false; }
  } catch (e) { /* no storage: keep the defaults */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* ignore */ } }

  var AC = root.AudioContext || root.webkitAudioContext;
  var ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
  var MUSIC_VOL = 0.32, DUCKED_VOL = 0.12, SFX_VOL = 0.9;
  var ducked = false;
  // How many times each effect was asked for while effects were on (used by the tests).
  var stats = {};
  var listeners = [];

  function setup() {
    if (ctx || !AC) return ctx;
    try { ctx = new AC(); } catch (e) { return null; }
    master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = SFX_VOL; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  // First touch, click or key: start the audio (browsers block it before that).
  function unlock() {
    if (!setup()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (prefs.music) startMusic();
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
    if (root.addEventListener) root.addEventListener(ev, unlock, { capture: true, passive: true });
  });
  if (root.document && root.document.addEventListener) {
    // Pause the music while the app is in the background.
    root.document.addEventListener('visibilitychange', function () {
      if (!ctx) return;
      if (root.document.hidden) ctx.suspend(); else if (prefs.music || prefs.sfx) ctx.resume();
    });
  }

  // ------------------------------------------------------------ building blocks
  function now() { return ctx.currentTime; }

  /** An oscillator note: frequency f0 (sliding to f1), with a quick attack and a decay. */
  function tone(o) {
    var t = o.t != null ? o.t : now();
    var dur = o.dur || 0.15;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f0, t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + (o.slide || dur));
    if (o.vibrato) {
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = o.vibrato[0]; lg.gain.value = o.vibrato[1];
      lfo.connect(lg); lg.connect(osc.frequency);
      lfo.start(t); lfo.stop(t + dur + 0.05);
    }
    var vol = o.vol || 0.15;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (o.attack || 0.008));
    if (o.hold) g.gain.setValueAtTime(vol, t + o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var out = g;
    if (o.lowpass) {
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lowpass;
      g.connect(f); out = f;
    }
    osc.connect(g);
    out.connect(o.dest || sfxBus);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  /** Filtered white noise: clicks, whooshes, rumbles. */
  function noise(o) {
    var t = o.t != null ? o.t : now();
    var dur = o.dur || 0.1;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    var f = ctx.createBiquadFilter();
    f.type = o.filter || 'bandpass';
    f.frequency.setValueAtTime(o.f0 || 1000, t);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
    f.Q.value = o.q || 1;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.2, t + (o.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.dest || sfxBus);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }

  function hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  // ------------------------------------------------------------------- effects
  var SFX = {
    // UI tap.
    pop: function (t) { tone({ t: t, type: 'sine', f0: 520, f1: 900, dur: 0.07, vol: 0.12 }); },
    // Dice rattling in a cup, then landing.
    dice: function (t) {
      for (var i = 0; i < 7; i++) {
        var at = t + i * 0.09 + Math.random() * 0.03;
        noise({ t: at, f0: 1800 + Math.random() * 1600, q: 6, dur: 0.04, vol: 0.35 });
        tone({ t: at, type: 'triangle', f0: 700 + Math.random() * 500, dur: 0.035, vol: 0.05 });
      }
    },
    land: function (t) {
      tone({ t: t, type: 'sine', f0: 190, f1: 60, dur: 0.18, vol: 0.4 });
      noise({ t: t, f0: 600, q: 1, dur: 0.06, vol: 0.2 });
    },
    // One hop on the board: a springy "boing", a little higher on every step.
    step: function (t, i) {
      var f = 330 * Math.pow(1.07, Math.min(i || 0, 12));
      tone({ t: t, type: 'square', f0: f, f1: f * 1.6, dur: 0.09, vol: 0.07, lowpass: 2500 });
    },
    // Right answer: a happy arpeggio and a sparkle.
    correct: function (t) {
      [72, 76, 79, 84].forEach(function (n, k) { tone({ t: t + k * 0.075, type: 'square', f0: hz(n), dur: 0.12, vol: 0.09, lowpass: 3500 }); });
      tone({ t: t + 0.3, type: 'triangle', f0: hz(91), dur: 0.35, vol: 0.08, vibrato: [9, 12] });
    },
    // Wrong answer: the sad trombone, "wah wah wah waaah".
    wrong: function (t) {
      [58, 57, 56].forEach(function (n, k) {
        tone({ t: t + k * 0.32, type: 'sawtooth', f0: hz(n), f1: hz(n) * 0.97, dur: 0.3, hold: 0.18, vol: 0.12, lowpass: 1100, attack: 0.03 });
      });
      tone({ t: t + 0.96, type: 'sawtooth', f0: hz(55), f1: hz(54), slide: 1.1, dur: 1.1, hold: 0.7, vol: 0.12, lowpass: 1000, attack: 0.03, vibrato: [6, 5] });
    },
    // Clock tick in the last seconds.
    tick: function (t, left) {
      tone({ t: t, type: 'sine', f0: left <= 2 ? 1500 : 1100, dur: 0.05, vol: 0.12 });
    },
    // Time is up: a cuckoo.
    timeout: function (t) {
      tone({ t: t, type: 'sine', f0: hz(79), dur: 0.22, vol: 0.18 });
      tone({ t: t + 0.25, type: 'sine', f0: hz(75), dur: 0.35, vol: 0.18 });
    },
    // Portal: a wobbly sci-fi sweep.
    teleport: function (t) {
      tone({ t: t, type: 'sine', f0: 250, f1: 1600, slide: 0.55, dur: 0.6, vol: 0.14, vibrato: [22, 60] });
      tone({ t: t + 0.05, type: 'triangle', f0: 500, f1: 2400, slide: 0.5, dur: 0.55, vol: 0.05 });
    },
    // Knocked to the refuge house: a cartoon spring.
    boing: function (t) {
      tone({ t: t, type: 'triangle', f0: 520, f1: 110, slide: 0.5, dur: 0.55, vol: 0.25, vibrato: [28, 40] });
    },
    // Moving back after a wrong answer: a slide whistle going down.
    slide: function (t) {
      tone({ t: t, type: 'sine', f0: 1300, f1: 280, slide: 0.55, dur: 0.6, vol: 0.12, vibrato: [7, 15] });
    },
    // +1 / +2 houses: a whoosh.
    whoosh: function (t) {
      noise({ t: t, f0: 300, f1: 3500, q: 2, dur: 0.4, vol: 0.3, attack: 0.1 });
    },
    // Roll again: "ta-daa!".
    yay: function (t) {
      tone({ t: t, type: 'square', f0: hz(79), dur: 0.1, vol: 0.09, lowpass: 3000 });
      tone({ t: t + 0.12, type: 'square', f0: hz(84), dur: 0.35, vol: 0.1, lowpass: 3000, vibrato: [7, 10] });
    },
    // Miss a turn: a snore, twice.
    snore: function (t) {
      for (var k = 0; k < 2; k++) {
        tone({ t: t + k * 0.7, type: 'sawtooth', f0: 85, f1: 65, slide: 0.5, dur: 0.5, vol: 0.12, lowpass: 400, attack: 0.15, vibrato: [30, 8] });
        tone({ t: t + k * 0.7 + 0.5, type: 'sine', f0: 900, f1: 1800, dur: 0.12, vol: 0.05 });
      }
    },
    // Coin for an extra roll.
    bonus: function (t) {
      tone({ t: t, type: 'square', f0: hz(83), dur: 0.08, vol: 0.08, lowpass: 4000 });
      tone({ t: t + 0.08, type: 'square', f0: hz(88), dur: 0.35, vol: 0.08, lowpass: 4000 });
    },
    // Trap snapping shut.
    trap: function (t) {
      noise({ t: t, filter: 'highpass', f0: 2500, dur: 0.06, vol: 0.45 });
      tone({ t: t, type: 'square', f0: 140, f1: 60, dur: 0.2, vol: 0.18, lowpass: 800 });
    },
    // Hard question: a flame.
    hard: function (t) {
      noise({ t: t, filter: 'lowpass', f0: 400, f1: 2500, dur: 0.5, vol: 0.3, attack: 0.15 });
      tone({ t: t, type: 'sawtooth', f0: 110, f1: 330, slide: 0.45, dur: 0.5, vol: 0.06, lowpass: 1200 });
    },
    // Freeze: icy tinkles.
    freeze: function (t) {
      for (var k = 0; k < 8; k++) tone({ t: t + k * 0.05, type: 'sine', f0: 1800 + Math.random() * 1800, dur: 0.25, vol: 0.06 });
      noise({ t: t, filter: 'highpass', f0: 5000, dur: 0.5, vol: 0.08, attack: 0.1 });
    },
    // Earthquake: a low rumble.
    quake: function (t) {
      noise({ t: t, filter: 'lowpass', f0: 160, q: 0.7, dur: 1.4, vol: 0.9, attack: 0.15 });
      tone({ t: t, type: 'sine', f0: 48, f1: 38, dur: 1.4, vol: 0.35, vibrato: [8, 6], attack: 0.1 });
    },
    // Swap places: zip up and down.
    swap: function (t) {
      tone({ t: t, type: 'square', f0: 300, f1: 1000, dur: 0.16, vol: 0.07, lowpass: 3000 });
      tone({ t: t + 0.17, type: 'square', f0: 1000, f1: 300, dur: 0.16, vol: 0.07, lowpass: 3000 });
    },
    // Shield up or blocking an attack: a shimmer.
    shield: function (t) {
      [76, 83, 88].forEach(function (n, k) { tone({ t: t + k * 0.06, type: 'triangle', f0: hz(n), dur: 0.5, vol: 0.07, vibrato: [12, 8] }); });
    },
    // Duel: swords clashing.
    duel: function (t) {
      for (var k = 0; k < 2; k++) {
        var at = t + k * 0.22;
        noise({ t: at, filter: 'highpass', f0: 3000, dur: 0.2, vol: 0.3 });
        tone({ t: at, type: 'square', f0: 1900 + k * 300, dur: 0.25, vol: 0.04 });
        tone({ t: at, type: 'square', f0: 2650 + k * 200, dur: 0.2, vol: 0.03 });
      }
    },
    // Someone gets the chance to steal: sneaky pizzicato.
    sneaky: function (t) {
      [52, 51, 50, 49].forEach(function (n, k) { tone({ t: t + k * 0.16, type: 'triangle', f0: hz(n), dur: 0.12, vol: 0.2 }); });
    },
    // A new player's turn: a cheerful "ding-dong", a little different for each seat.
    turn: function (t, seat) {
      var base = [72, 74, 76, 77, 79, 81][(seat || 0) % 6];
      tone({ t: t, type: 'triangle', f0: hz(base + 7), dur: 0.22, vol: 0.14 });
      tone({ t: t + 0.16, type: 'triangle', f0: hz(base), dur: 0.35, vol: 0.14 });
      tone({ t: t + 0.16, type: 'sine', f0: hz(base + 12), dur: 0.3, vol: 0.04 });
    },
    // Mama arrives: a warm chord and a kiss ("mwah").
    hug: function (t) {
      [60, 64, 67, 72].forEach(function (n, k) { tone({ t: t + k * 0.05, type: 'triangle', f0: hz(n), dur: 1.1, hold: 0.5, vol: 0.07, attack: 0.08 }); });
      tone({ t: t + 0.7, type: 'sine', f0: 900, f1: 1500, dur: 0.12, vol: 0.12 });
      noise({ t: t + 0.7, filter: 'bandpass', f0: 2500, q: 2, dur: 0.06, vol: 0.15 });
      [84, 88, 91].forEach(function (n, k) { tone({ t: t + 0.9 + k * 0.08, type: 'sine', f0: hz(n), dur: 0.3, vol: 0.05 }); });
    },
    // A portal wears out and closes: a falling whirl and a thud.
    portalClose: function (t) {
      tone({ t: t, type: 'sine', f0: 1600, f1: 120, slide: 0.7, dur: 0.75, vol: 0.14, vibrato: [24, 50] });
      tone({ t: t + 0.7, type: 'sine', f0: 140, f1: 50, dur: 0.25, vol: 0.35 });
      noise({ t: t + 0.7, filter: 'lowpass', f0: 500, dur: 0.15, vol: 0.3 });
    },
    // Surprise box: a drumroll that builds up.
    mystery: function (t) {
      for (var k = 0; k < 22; k++) {
        var at = t + k * 0.07;
        noise({ t: at, f0: 220 + k * 6, q: 3, dur: 0.06, vol: 0.12 + k * 0.012 });
      }
      noise({ t: t + 1.55, filter: 'highpass', f0: 4000, dur: 0.35, vol: 0.25 });
      tone({ t: t + 1.55, type: 'triangle', f0: 90, f1: 60, dur: 0.3, vol: 0.3 });
    },
    // Victory fanfare.
    win: function (t) {
      var notes = [[72, 0, 0.12], [72, 0.13, 0.12], [72, 0.26, 0.12], [76, 0.4, 0.3], [74, 0.72, 0.15], [76, 0.88, 0.15], [79, 1.04, 0.7]];
      notes.forEach(function (n) {
        tone({ t: t + n[1], type: 'square', f0: hz(n[0]), dur: n[2] + 0.05, hold: n[2] * 0.7, vol: 0.09, lowpass: 3500 });
        tone({ t: t + n[1], type: 'triangle', f0: hz(n[0] - 12), dur: n[2] + 0.05, hold: n[2] * 0.7, vol: 0.08 });
      });
      [60, 64, 67, 72].forEach(function (n) { tone({ t: t + 1.04, type: 'triangle', f0: hz(n), dur: 1.2, hold: 0.6, vol: 0.05 }); });
      for (var k = 0; k < 10; k++) tone({ t: t + 1.1 + k * 0.07, type: 'sine', f0: 2000 + Math.random() * 2000, dur: 0.15, vol: 0.03 });
    }
  };

  function play(name, arg) {
    if (!prefs.sfx || !SFX[name]) return;
    stats[name] = (stats[name] || 0) + 1;
    if (!ctx || ctx.state !== 'running') return;
    try { SFX[name](now() + 0.01, arg); } catch (e) { /* never let a sound break the game */ }
  }

  // --------------------------------------------------------------------- music
  // A bouncy "oom-pah" tune in C major: bass on the beat, chord stabs on the
  // off-beat and a staccato melody on top. 8 bars, then it starts over; every
  // other time round the melody drops an octave and changes instrument.
  var BPM = 132;
  var R_ = null; // rest
  var MELODY = [
    72, 76, 79, 76, 84, R_, 79, R_,
    76, 77, 79, 81, 79, R_, 76, R_,
    77, 81, 84, 81, 77, R_, 72, R_,
    79, 83, 86, 83, 79, 77, 76, 74,
    72, 76, 79, 84, 83, 84, 79, R_,
    81, 79, 76, 72, 76, R_, 81, R_,
    77, 76, 77, 81, 79, 77, 76, 74,
    72, R_, 79, R_, 72, R_, R_, R_
  ];
  // Chord for each half bar: [bass root, bass fifth, chord notes].
  var C = [48, 55, [60, 64, 67]], F = [53, 48, [60, 65, 69]], G = [55, 50, [59, 62, 67]], Am = [57, 52, [60, 64, 69]];
  var CHORDS = [C, C, C, C, F, F, G, G, C, C, Am, Am, F, G, C, C];
  var music = { on: false, timer: null, next: 0, step: 0, loop: 0 };

  function scheduleStep(s, t) {
    var eighth = 60 / BPM / 2;
    var chord = CHORDS[Math.floor(s / 4)];
    var m = MELODY[s];
    var alt = music.loop % 2 === 1;
    if (m != null) {
      tone({ t: t, type: alt ? 'triangle' : 'square', f0: hz(alt ? m - 12 : m), dur: eighth * 0.9, vol: alt ? 0.16 : 0.07, lowpass: 2800, dest: musicBus });
    }
    if (s % 2 === 0) {
      // Oom: bass on every beat, root then fifth.
      var beat = (s / 2) % 2;
      tone({ t: t, type: 'triangle', f0: hz(beat === 0 ? chord[0] : chord[1]), dur: eighth * 1.6, vol: 0.28, dest: musicBus });
    } else {
      // Pah: a short chord on the off-beat, and a hi-hat.
      chord[2].forEach(function (n) { tone({ t: t, type: 'square', f0: hz(n), dur: eighth * 0.55, vol: 0.022, lowpass: 2000, dest: musicBus }); });
      noise({ t: t, filter: 'highpass', f0: 7000, dur: 0.04, vol: 0.05, dest: musicBus });
    }
  }

  function startMusic() {
    if (!ctx || music.on) return;
    music.on = true;
    var g = musicBus.gain;
    g.cancelScheduledValues(now());
    g.setValueAtTime(g.value, now());
    g.linearRampToValueAtTime(ducked ? DUCKED_VOL : MUSIC_VOL, now() + 0.6);
    music.next = Math.max(music.next, now() + 0.1);
    music.timer = setInterval(function () {
      var eighth = 60 / BPM / 2;
      while (music.next < now() + 0.15) {
        scheduleStep(music.step, music.next);
        music.next += eighth;
        music.step++;
        if (music.step >= MELODY.length) { music.step = 0; music.loop++; }
      }
    }, 30);
  }

  function stopMusic() {
    if (!music.on) return;
    music.on = false;
    clearInterval(music.timer);
    music.timer = null;
    if (ctx) {
      var g = musicBus.gain;
      g.cancelScheduledValues(now());
      g.setValueAtTime(g.value, now());
      g.linearRampToValueAtTime(0, now() + 0.25);
    }
  }

  function duck(on) {
    ducked = !!on;
    if (!ctx || !music.on) return;
    var g = musicBus.gain;
    g.cancelScheduledValues(now());
    g.setValueAtTime(g.value, now());
    g.linearRampToValueAtTime(ducked ? DUCKED_VOL : MUSIC_VOL, now() + 0.3);
  }

  // ---------------------------------------------------------------- switches
  function notify() { listeners.forEach(function (fn) { fn(prefs); }); }

  function setMusic(on) {
    prefs.music = !!on;
    save();
    if (prefs.music) unlock(); else stopMusic();
    notify();
  }

  function setSfx(on) {
    prefs.sfx = !!on;
    save();
    if (prefs.sfx) { unlock(); play('pop'); }
    notify();
  }

  root.PensaSound = {
    play: play,
    duck: duck,
    setMusic: setMusic,
    setSfx: setSfx,
    get music() { return prefs.music; },
    get sfx() { return prefs.sfx; },
    get playing() { return music.on; },
    get audioState() { return ctx ? ctx.state : 'none'; },
    onChange: function (fn) { listeners.push(fn); },
    stats: stats
  };
})(this);
