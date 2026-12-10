/* Pensatempo — seeded random numbers.
 * Online games run the same simulation on every device: they share a seed and
 * every game decision (board, topics, questions, dice, earthquakes, duels)
 * draws from this generator, so all devices see the same game. */
(function (root) {
  'use strict';

  // One-time move of saved data from the game's first name ("mq-" keys) to
  // "pensa-" keys, so scores, language, sound and profile survive the rename.
  [['localStorage'], ['sessionStorage']].forEach(function (n) {
    try {
      var st = root[n[0]];
      if (!st) return;
      for (var i = st.length - 1; i >= 0; i--) {
        var k = st.key(i);
        if (k && k.indexOf('mq-') === 0) {
          var nk = 'pensa-' + k.slice(3);
          if (st.getItem(nk) === null) st.setItem(nk, st.getItem(k));
          st.removeItem(k);
        }
      }
    } catch (e) { /* no storage: nothing to move */ }
  });

  /** mulberry32: a small, fast 32-bit generator. Returns rand() in [0, 1). */
  function create(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** A fresh random 32-bit seed. */
  function newSeed() {
    if (root.crypto && root.crypto.getRandomValues) {
      var a = new Uint32Array(1);
      root.crypto.getRandomValues(a);
      return a[0];
    }
    return Math.floor(Math.random() * 4294967296) >>> 0;
  }

  var api = { create: create, newSeed: newSeed };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PensaRng = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
