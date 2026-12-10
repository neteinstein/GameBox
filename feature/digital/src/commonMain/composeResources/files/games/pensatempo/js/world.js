/* Pensatempo — the world ranking: wins sent to a shared PlayFab leaderboard.
 *
 * Sending is opt-in: after a win, the winner's device shows a button, and
 * nothing leaves the device unless it is pressed. Each player name on each
 * device is its own (anonymous) PlayFab account, so the ranking keeps every
 * player's best score once. An entry shows the name as typed, the avatar,
 * colour, difficulty, age group, turns and wrong answers, stored as the entry's metadata.
 *
 * Needs, once, in PlayFab Game Manager: a leaderboard named "wins" with one
 * column (points, descending), for title_player_account entities. Until then
 * every call answers 'notSetUp' and the game says so.
 */
(function (root) {
  'use strict';

  var LEADERBOARD = 'wins';
  var NAME_MAX = 16;
  var store = (function () {
    try { return root.localStorage; } catch (e) { return null; }
  })();

  function titleId() { return String(root.PENSA_PLAYFAB_TITLE_ID || '').trim(); }
  function available() { return !!titleId() && typeof root.fetch === 'function'; }

  function randomId() {
    var s = '';
    for (var i = 0; i < 16; i++) s += Math.floor(Math.random() * 16).toString(16);
    return s;
  }

  /** This device, as far as the ranking is concerned (kept across visits). */
  function deviceId() {
    var id = store && store.getItem('pensa-device');
    if (!id) {
      id = randomId();
      try { if (store) store.setItem('pensa-device', id); } catch (e) { /* not kept */ }
    }
    return id;
  }

  /** A short, stable fingerprint of a name (FNV-1a), so names don't go in account ids. */
  function nameKey(name) {
    var s = String(name || '').trim().toLowerCase();
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16);
  }

  // PlayFab account IDs keep the 'mq-w-' prefix from the game's first name, so
  // players who are already on the world ranking keep their account and score.
  function accountId(device, name) { return 'mq-w-' + device + '-' + nameKey(name); }

  /** What an entry carries besides the score (kept short). */
  function encodeMeta(e) {
    var count = function (v) { v = Math.round(+v); return v >= 0 && v <= 9999 ? v : undefined; };
    return JSON.stringify({ n: String(e.name || '').trim().slice(0, NAME_MAX), a: e.avatar, c: e.color, l: e.level, g: e.age, t: count(e.turns), w: count(e.wrong) });
  }

  /**
   * Back from metadata to something safe to show: anything odd is dropped.
   * `avatars`: the known avatar names. The name is still plain text, and the
   * page escapes it when showing it.
   */
  function decodeMeta(s, avatars) {
    var m = {};
    try { m = JSON.parse(s || '{}') || {}; } catch (e) { m = {}; }
    var level = +m.l;
    var age = +m.g;
    var count = function (v) { return typeof v === 'number' && v >= 0 && v <= 9999 ? Math.round(v) : null; };
    return {
      name: typeof m.n === 'string' ? m.n.slice(0, NAME_MAX) : '',
      avatar: avatars && avatars.indexOf(m.a) >= 0 ? m.a : null,
      color: /^#[0-9a-f]{6}$/i.test(m.c) ? m.c : '#888888',
      level: level >= 1 && level <= 4 ? Math.round(level) : null,
      age: age >= 1 && age <= 99 ? Math.round(age) : null,
      turns: count(m.t),
      wrong: count(m.w)
    };
  }

  // Best score already sent from this device, per name: only better ones are sent.
  function bests() {
    try { return JSON.parse((store && store.getItem('pensa-world-best')) || '{}') || {}; } catch (e) { return {}; }
  }
  function bestFor(name) { return +bests()[nameKey(name)] || 0; }
  function setBest(name, points) {
    var b = bests();
    b[nameKey(name)] = points;
    try { if (store) store.setItem('pensa-world-best', JSON.stringify(b)); } catch (e) { /* not kept */ }
  }

  function notSetUp(err) {
    return err && (err.code === 1567 || /leaderboard.*not.*found/i.test(err.message || ''));
  }
  // PlayFab refuses client calls to an API that isn't enabled for clients (errorCode 1082).
  function notEnabled(err) {
    return err && (err.code === 1082 || /APINotEnabledForGameClientAccess/i.test(err.message || ''));
  }
  function wrap(err) {
    var e = new Error(err && err.message || 'world');
    e.code = notSetUp(err) ? 'notSetUp' : notEnabled(err) ? 'notEnabled' : 'failed';
    return e;
  }

  async function login(customId) {
    var pf = new root.PensaPlayFab.PlayFab(titleId());
    // PlayFab.login keeps its id in sessionStorage for online rooms; the
    // ranking wants its own, stable ids, so it signs in directly.
    var data = await pf.call('/Client/LoginWithCustomID', { TitleId: titleId(), CustomId: customId, CreateAccount: true });
    pf.token = data.EntityToken.EntityToken;
    pf.entity = data.EntityToken.Entity;
    return pf;
  }

  /**
   * Send a win. `entry`: { name, avatar, color, level, age, points }.
   * Resolves { sent: true, rank } or { sent: false, best } when this name
   * already has a better score here. Rejects with code 'notSetUp' or 'failed'.
   */
  async function submit(entry) {
    var best = bestFor(entry.name);
    if (entry.points <= best) return { sent: false, best: best };
    var pf;
    try {
      pf = await login(accountId(deviceId(), entry.name));
      await pf.call('/Leaderboard/UpdateLeaderboardEntries', {
        LeaderboardName: LEADERBOARD,
        Entries: [{ EntityId: pf.entity.Id, Scores: [String(entry.points)], Metadata: encodeMeta(entry) }]
      });
    } catch (err) { throw wrap(err); }
    setBest(entry.name, entry.points);
    var rank = null;
    try {
      var r = await pf.call('/Leaderboard/GetLeaderboardAroundEntity', {
        LeaderboardName: LEADERBOARD, Entity: { Id: pf.entity.Id, Type: pf.entity.Type }, MaxSurroundingEntries: 0
      });
      var mine = (r.Rankings || []).filter(function (x) { return x.Entity && x.Entity.Id === pf.entity.Id; })[0];
      rank = mine ? mine.Rank : null;
    } catch (e) { /* sent; the rank just isn't shown */ }
    return { sent: true, rank: rank };
  }

  var cache = null;
  /** The best `n` entries: [{ rank, points, name, avatar, color, level, age, turns, wrong }]. Cached for a minute. */
  async function top(n, avatars) {
    if (cache && Date.now() - cache.at < 60000 && cache.n >= n) return cache.list.slice(0, n);
    var r;
    try {
      var pf = await login('mq-w-' + deviceId());
      r = await pf.call('/Leaderboard/GetLeaderboard', { LeaderboardName: LEADERBOARD, StartingPosition: 1, PageSize: n });
    } catch (err) { throw wrap(err); }
    var list = (r.Rankings || []).map(function (x) {
      var m = decodeMeta(x.Metadata, avatars);
      return { rank: x.Rank, points: +((x.Scores || [])[0]) || 0, name: m.name, avatar: m.avatar, color: m.color, level: m.level, age: m.age, turns: m.turns, wrong: m.wrong };
    });
    cache = { at: Date.now(), n: n, list: list };
    return list;
  }

  function forget() { cache = null; }

  var api = {
    LEADERBOARD: LEADERBOARD,
    available: available,
    submit: submit,
    top: top,
    forget: forget,
    // For tests:
    nameKey: nameKey,
    accountId: accountId,
    encodeMeta: encodeMeta,
    decodeMeta: decodeMeta,
    bestFor: bestFor,
    setBest: setBest
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PensaWorld = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
