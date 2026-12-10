/* Pensatempo — online rooms: create/join a room, the lobby, and the glue
 * between the network session (js/net.js) and the game (js/game.js). */
(function () {
  'use strict';

  var G = window.PensaGame;
  var A = window.PensaAvatars;
  var N = window.PensaNet;
  var PF = window.PensaPlayFab;
  var $ = function (id) { return document.getElementById(id); };
  var t = G.t;
  var esc = G.esc;

  var params = new URLSearchParams(location.search);
  // ?net=loopback plays across tabs of one browser (no PlayFab); ?net=relay skips WebRTC.
  var mode = params.get('net');
  var titleId = (window.PENSA_PLAYFAB_TITLE_ID || '').trim();
  function available() { return mode === 'loopback' || !!titleId; }

  var session = null;
  var code = null;
  var roster = [];
  var started = false;
  var busy = false;
  var offlineSince = {};
  var myLink = '';

  // ---------------------------------------------------------------- profile
  var profile = (function () {
    try {
      var p = JSON.parse(localStorage.getItem('pensa-profile'));
      if (p && A.AVATARS[p.avatar]) return p;
    } catch (e) { /* ignore */ }
    var s = G.setupPlayer(0);
    return { name: s.name || '', avatar: s.avatar, color: s.color, level: s.level || 2, age: s.age };
  })();
  function saveProfile() {
    try { localStorage.setItem('pensa-profile', JSON.stringify(profile)); } catch (e) { /* ignore */ }
  }

  function store(key, value) {
    try {
      if (value == null) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify(value));
    } catch (e) { /* ignore */ }
  }
  function load(key) {
    try { return JSON.parse(sessionStorage.getItem(key)); } catch (e) { return null; }
  }

  // ----------------------------------------------------------------- views
  function showOnline(view) {
    $('setup').classList.add('hidden');
    $('online').classList.remove('hidden');
    $('onlineMenu').classList.toggle('hidden', view !== 'menu');
    // In a room the screen stays on: a sleeping phone drops out of it.
    if (window.PensaWake) PensaWake.want('room', view === 'lobby');
    $('lobby').classList.toggle('hidden', view !== 'lobby');
    if (view === 'lobby') renderLobby();
  }

  function hideOnline() {
    $('online').classList.add('hidden');
  }

  function backToSetup() {
    hideOnline();
    $('setup').classList.remove('hidden');
  }

  function status(text, kind) {
    var el = $('onlineStatus');
    el.textContent = text || '';
    el.className = 'online-status ' + (kind || '');
  }

  function setBusy(on) {
    busy = on;
    $('createRoomBtn').disabled = on || !available();
    $('joinRoomBtn').disabled = on || !available();
  }

  function toast(text, kind) {
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = text;
    $('toasts').appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 2600);
    setTimeout(function () { el.remove(); }, 3100);
  }

  // ------------------------------------------------------------- connect
  function loopbackId() {
    var id = load('pensa-lb-id');
    if (!id) { id = N.newId(); store('pensa-lb-id', id); }
    return id;
  }

  // `saved`: this tab's earlier stay in the same room ({ code, lobbyId, cs }), to go straight back in.
  async function connect(create, joinCode, saved) {
    if (busy) return;
    setBusy(true);
    status(t('connecting'));
    try {
      var transport;
      code = create ? N.newCode() : joinCode;
      if (mode === 'loopback') {
        transport = new N.LoopbackTransport(code, create, loopbackId());
      } else {
        var pf = new PF.PlayFab(titleId);
        await pf.login();
        var opts = { relayOnly: mode === 'relay' };
        transport = create ? await PF.HybridTransport.create(pf, code, opts) : await PF.HybridTransport.join(pf, code, opts, saved);
      }
      startSession(transport);
      if (!create) {
        status(t('waitingHostAnswer'));
        // In the loopback test mode nobody answering means there is no such room.
        if (mode === 'loopback') await waitForRoster(3000, true);
        else await waitForRoster(45000, false);
      }
      store('pensa-room', { code: code, host: create, net: mode, lobbyId: transport.lobbyId || null, cs: transport.connectionString || null });
      status('');
      if (!started) showOnline('lobby');
    } catch (e) {
      if (e && e.code === 'cancelled') { status(''); return; }
      if (window.console) console.warn('online', e);
      if (session) { session.close(); session = null; }
      store('pensa-room', null);
      // 22000 PlayerCreationDisabled: the PlayFab title doesn't let new players sign in yet.
      status(e && e.code === 'notFound' ? t('roomNotFound') : e && e.code === 'noAnswer' ? t('hostNotAnswering')
        : e && e.code === 22000 ? t('onlineClosed') : t('onlineError'), 'bad');
    } finally {
      setBusy(false);
    }
  }

  // Waiting to hear from the host after joining. Back cancels it.
  var cancelWait = null;
  function waitForRoster(ms, giveUp) {
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () {
        if (giveUp) { var e = new Error('notFound'); e.code = 'notFound'; reject(e); return; }
        // We're in the room, but the host hasn't answered (their page may be
        // asleep): say so, and keep waiting for them to come back.
        status(t('hostNotAnswering'), 'warn');
      }, ms);
      cancelWait = function () {
        clearTimeout(timer);
        cancelWait = null;
        var e = new Error('cancelled'); e.code = 'cancelled'; reject(e);
      };
      session.on('roster', function () { clearTimeout(timer); cancelWait = null; resolve(); });
    });
  }

  function startSession(transport) {
    started = false;
    roster = [];
    offlineSince = {};
    myLink = transport.isHost ? 'host' : '';
    var s = session = new N.Session({
      transport: transport,
      profile: profile,
      newSeed: PensaRng.newSeed,
      game: {
        status: G.actionStatus,
        apply: G.applyAction,
        start: function (players, seed) {
          started = true;
          hideOnline();
          $('setup').classList.add('hidden');
          G.startOnline(players, seed);
        }
      }
    });
    G.attachNet({
      get me() { return s.me; },
      get isHost() { return s.isHost; },
      get replaying() { return s.replaying; },
      request: function (a) { s.request(a); },
      onTurnEnd: function (n, h) { s.sendHash(n, h); },
      rematch: function (players) { s.startGame(players); },
      pause: function (on) { s.pause(on); },
      leave: function () { leave(true); }
    });
    s.on('roster', function (list, isStarted) {
      notifyChanges(roster, list);
      roster = list;
      if (!$('lobby').classList.contains('hidden')) renderLobby();
      if (isStarted === false && started && !s.isHost) { /* host went back to the lobby */ }
    });
    s.on('link', function (id, info) {
      myLink = info.link;
      if (!$('lobby').classList.contains('hidden')) renderLobby();
    });
    var speed = null;
    s.on('replaying', function (on) {
      // Catching up after joining late: play the moves so far without waiting.
      if (on) { speed = window.PENSA_TEST_SPEED; window.PENSA_TEST_SPEED = 0; }
      else { window.PENSA_TEST_SPEED = speed; G.refresh(); }
      document.body.classList.toggle('replaying', on);
    });
    s.on('desync', function () { toast(t('desync'), 'bad'); });
    s.on('latency', function (info) { if (session === s) showLatency(info); });
    showLatency(s.latency());
    s.on('pause', function (on, by) {
      var m = roster.filter(function (x) { return x.id === by; })[0];
      G.setPaused(on, (m && m.profile && m.profile.name) || t('aPlayer'));
    });
    if (transport.on) transport.on('pubsub', function () { if (!$('lobby').classList.contains('hidden')) renderLobby(); });
    s.on('closed', function (reason) {
      if (session !== s) return;
      session = null;
      showLatency(null);
      store('pensa-room', null);
      var inGame = G.state && G.state.online;
      if (inGame) G.goToSetup();
      showOnline('menu');
      status(reason === 'kicked' ? t('kickedOut') : reason === 'hostLeft' || reason === 'roomGone' ? t('hostLeft') : t('connectionLost'), 'bad');
    });
  }

  /** The connection badge at the top left: round-trip time and how the link goes. */
  var lastLatency = null;
  function showLatency(info) {
    lastLatency = info;
    var el = $('netBadge');
    if (!info) { el.classList.add('hidden'); return; }
    var host = session && session.isHost;
    // A host alone in the room has nothing to measure.
    if (info.link === 'host') { el.classList.add('hidden'); return; }
    var ms = info.rtt;
    var text, kind;
    if (info.stalled) { text = t('netNoAnswer'); kind = 'bad'; }
    else if (ms == null) { text = info.link === 'relay' ? t('linkRelay') : t('linkConnecting'); kind = info.link === 'relay' ? 'ok' : ''; }
    else {
      text = ms < 1000 ? ms + ' ms' : (ms / 1000).toFixed(1) + ' s';
      if (info.link === 'relay') text += ' · ' + t('linkRelay');
      kind = ms < 150 ? 'good' : ms < 400 ? 'ok' : 'bad';
    }
    $('netBadgeText').textContent = text;
    el.className = 'net-badge ' + kind;
    el.title = t(host ? 'netTitleHost' : 'netTitle');
  }

  /** Toasts when players join or drop out during a game. */
  function notifyChanges(before, after) {
    if (!started) return;
    var was = {};
    before.forEach(function (m) { was[m.id] = m; });
    after.forEach(function (m) {
      var o = was[m.id];
      var name = (m.profile && m.profile.name) || t('aPlayer');
      if (o && o.online && !m.online) toast(t('playerLeft', { name: name }), 'warn');
      else if (o && !o.online && m.online) toast(t('playerBack', { name: name }), 'good');
    });
  }

  function leave(fromGame) {
    if (window.PensaWake) PensaWake.want('room', false);
    hideSlow();
    showLatency(null);
    var s = session;
    session = null;
    started = false;
    store('pensa-room', null);
    if (s) {
      if (!s.isHost) s.transport.send('host', { t: 'leave' });
      s.close();
    }
    if (!fromGame) backToSetup();
  }

  // ------------------------------------------------------------------ lobby
  function takenByOthers() {
    var me = session && session.me;
    return roster.filter(function (m) { return m.id !== me && m.online && m.profile; }).map(function (m) { return m.profile.color; });
  }

  function linkLabel(link) {
    if (link === 'p2p') return t('linkP2P');
    if (link === 'relay') return t('linkRelay');
    if (link === 'local' || link === 'host') return '';
    return t('linkConnecting');
  }

  function renderLobby() {
    if (!session) return;
    $('roomCode').textContent = code;
    var me = session.me;
    // This device's player. Two players can't share a colour: whoever came
    // in later picks another one.
    var myIndex = roster.map(function (m) { return m.id; }).indexOf(me);
    var clash = roster.some(function (m, j) { return j < myIndex && m.online && m.profile && m.profile.color === profile.color; });
    if (clash) {
      var free = A.COLORS.filter(function (c) { return takenByOthers().indexOf(c.hex) < 0; })[0];
      if (free) { profile.color = free.hex; saveProfile(); session.setProfile(profile); }
    }
    renderMyCard();
    // Everyone in the room.
    var html = '';
    roster.forEach(function (m, i) {
      var p = m.profile || { avatar: 'warrior', color: '#999', name: '' };
      var isMe = m.id === me;
      var link = isMe ? (session.isHost ? '' : linkLabel(myLink)) : (session.isHost ? linkLabel(m.link) : '');
      html += '<li class="' + (m.online ? '' : 'offline') + (isMe ? ' me' : '') + '" style="--pc:' + p.color + '">' +
        G.avatarHtml(p.avatar, p.color, 'mini idle') +
        '<span class="ro-name">' + esc(p.name || t('playerN', { n: i + 1 })) + (isMe ? ' <em>(' + esc(t('you')) + ')</em>' : '') + '</span>' +
        (i === 0 ? '<span class="badge">' + esc(t('hostBadge')) + '</span>' : '') +
        (i >= N.MAX_PLAYERS ? '<span class="badge">' + esc(t('spectator')) + '</span>' : '') +
        (link ? '<span class="ro-link">' + esc(link) + '</span>' : '') +
        (m.online ? '' : '<span class="ro-link">' + esc(t('offline')) + '</span>') +
        '</li>';
    });
    $('roster').innerHTML = html;
    var count = roster.filter(function (m) { return m.online; }).length;
    $('lobbyStartBtn').classList.toggle('hidden', !session.isHost);
    $('lobbyStartBtn').disabled = count < 2;
    // Host without PubSub: PlayFab doesn't list the room, so the code alone won't find it.
    var hidden = session.isHost && session.transport.pubsubOk === false;
    $('lobbyStatus').textContent = hidden ? t('roomHidden')
      : session.isHost ? (count < 2 ? t('shareHint', { code: code }) : '')
      : t('waitingHost');
    $('lobbyStatus').classList.toggle('warn', hidden);
  }

  function renderMyCard() {
    var box = $('myCard');
    var prev = $('myName');
    var focused = prev && document.activeElement === prev;
    var sel = focused ? [prev.value, prev.selectionStart, prev.selectionEnd] : null;
    var taken = takenByOthers();
    var html = '<div class="player-row in-view" style="--pc:' + profile.color + '">' +
      '<div class="row-head">' + G.avatarHtml(profile.avatar, profile.color, 'preview') +
      '<label class="name-field"><span class="label">' + esc(t('yourName')) + '</span>' +
      '<input type="text" id="myName" maxlength="16" value="' + esc(profile.name || '') + '" placeholder="' + esc(t('name')) + '"></label>' +
      // Age picks the questions, so it travels with the player.
      G.ageField('me', profile.age) +
      '<span class="row-sub">' + esc(t('avatar_' + profile.avatar)) + ' · ' + esc(t('motion_' + profile.avatar)) + '</span></div>' +
      '<div class="label">' + esc(t('avatar')) + '</div><div class="avatar-picker">';
    A.ORDER.forEach(function (av) {
      html += '<button type="button" class="avatar-opt' + (av === profile.avatar ? ' active' : '') + '" data-avatar="' + av + '" aria-pressed="' + (av === profile.avatar) + '" title="' + esc(t('avatar_' + av)) + '">' +
        G.avatarHtml(av, profile.color) + '<span>' + esc(t('avatar_' + av)) + '</span></button>';
    });
    html += '</div><div class="label">' + esc(t('difficulty')) + '</div><div class="diff-picker">';
    html += G.diffButtons(profile.level);
    html += '</div><div class="label">' + esc(t('color')) + '</div><div class="color-picker">';
    A.COLORS.forEach(function (c) {
      var off = taken.indexOf(c.hex) >= 0;
      html += '<button type="button" class="swatch' + (c.hex === profile.color ? ' active' : '') + '" style="--sw:' + c.hex + '" data-color="' + c.hex + '"' +
        (off ? ' disabled title="' + esc(t('colorTaken')) + '"' : ' title="' + esc(c[G.lang()]) + '"') +
        ' aria-label="' + esc(c[G.lang()]) + '" aria-pressed="' + (c.hex === profile.color) + '"></button>';
    });
    html += '</div></div>';
    box.innerHTML = html;
    if (sel) {
      // Someone else changed something while this player was typing: keep their text and cursor.
      var inp = $('myName');
      inp.value = sel[0];
      inp.focus();
      inp.setSelectionRange(sel[1], sel[2]);
    }
  }

  var nameTimer = null;
  function onMyCardInput(e) {
    if (e.target.dataset.ageFor === 'me') {
      var age = +e.target.value;
      if (age === profile.age) return;
      profile.age = age;
      // A new age starts on that age's usual difficulty (still free to change).
      profile.level = window.PensaQuestions.defaultLevel(age);
      G.showLevel($('myCard'), profile.level);
      saveProfile();
      if (session) session.setProfile(profile);
      return;
    }
    if (e.target.id !== 'myName') return;
    profile.name = e.target.value.trim();
    saveProfile();
    clearTimeout(nameTimer);
    nameTimer = setTimeout(function () { if (session) session.setProfile(profile); }, 400);
  }

  function onMyCardClick(e) {
    var b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.avatar) profile.avatar = b.dataset.avatar;
    else if (b.dataset.diff) profile.level = +b.dataset.diff;
    else if (b.dataset.color) profile.color = b.dataset.color;
    else return;
    saveProfile();
    if (session) session.setProfile(profile);
    renderLobby();
  }

  function shareLink() {
    // The link also carries the room's connection string, so joining from it
    // works even when the room can't be found by its code (see roomHidden).
    var cs = session && session.transport && session.transport.connectionString;
    var url = location.origin + location.pathname + '?join=' + code + (cs ? '&cs=' + encodeURIComponent(cs) : '') + (mode ? '&net=' + mode : '');
    var text = t('shareText', { code: code });
    if (navigator.share) {
      navigator.share({ title: 'Pensatempo', text: text, url: url }).catch(function () { /* cancelled */ });
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () { toast(t('linkCopied'), 'good'); }, function () { toast(url); });
    } else {
      toast(url);
    }
  }

  // ------------------------------------------------- stand-in for dropouts
  /**
   * The players the game is waiting for right now, each with the action that
   * plays on for them: [{ p, a, clock }] (`clock`: seconds the game gives them itself).
   */
  function waitingOn(st) {
    var q = st.question, d = st.duel, o = st.stealOffer, sur = st.surprise, out = [];
    if (sur) out.push({ p: sur.p, a: { type: 'surpriseDone', p: sur.p.idx } });
    else if (d) {
      if (d.step === 'answer') {
        d.order.forEach(function (p, k) { if (!d.answers[k]) out.push({ p: p, a: { type: 'duelAnswer', p: p.idx, i: -1, ms: 30000 }, clock: d.seconds }); });
      } else if (d.step === 'result') out.push({ p: d.me, a: { type: 'duelDone' } });
    } else if (o) out.push({ p: o.thief, a: { type: 'steal', p: o.thief.idx, yes: false } });
    else if (q) {
      out.push(q.answered == null ? { p: q.p, a: { type: 'answer', p: q.p.idx, i: -1 }, clock: q.seconds } : { p: q.p, a: { type: 'continue' } });
    } else if (st.phase === 'roll' || st.phase === 'trap') {
      var p = st.players[st.current];
      out.push({ p: p, a: { type: 'roll', p: p.idx }, pass: { type: 'pass', p: p.idx } });
    }
    return out;
  }

  function kickedIds() {
    var k = {};
    roster.forEach(function (m) { if (m.kicked) k[m.id] = true; });
    return k;
  }

  // Host: when a player's device has gone, play their part (roll, a timed-out
  // answer, carry on) after a short wait, so the game doesn't get stuck. For a
  // player the host took out, straight away, and their turns are passed.
  function standIn() {
    var st = G.state;
    if (!session || !session.isHost || !started || G.paused || !st || !st.online || st.winner) {
      // Paused or over: the wait starts again from nothing.
      if (slow.key) hideSlow();
      return;
    }
    var now = Date.now();
    var online = {};
    roster.forEach(function (m) { online[m.id] = m.online; });
    online[session.me] = true;
    var kicked = kickedIds();
    function gone(p) {
      if (kicked[p.owner]) return true;
      if (online[p.owner]) { delete offlineSince[p.owner]; return false; }
      offlineSince[p.owner] = offlineSince[p.owner] || now;
      return now - offlineSince[p.owner] > 5000;
    }
    waitingOn(st).forEach(function (w) {
      if (!gone(w.p)) return;
      var a = kicked[w.p.owner] && w.pass ? w.pass : w.a;
      a.at = st.inputId;
      session.request(a);
    });
    watchSlow(st, gone);
  }

  // ------------------------------------------- host: a player taking too long
  // After this long waiting for one player (on top of any clock the game gives
  // them), the host gets a bar to pass their turn on or take them out.
  var SLOW_AFTER = 30000;
  var slow = { key: null, since: 0, list: null, sure: false };

  function watchSlow(st, gone) {
    var now = Date.now();
    var list = waitingOn(st).filter(function (w) { return w.p.owner !== session.me && !gone(w.p); });
    var key = list.length ? st.inputId + '|' + list.map(function (w) { return w.p.idx; }).join(',') : null;
    if (key !== slow.key) { slow.key = key; slow.since = now; slow.sure = false; }
    var clock = list.reduce(function (m, w) { return Math.max(m, w.clock || 0); }, 0);
    var after = window.PENSA_SLOW_AFTER != null ? window.PENSA_SLOW_AFTER : SLOW_AFTER; // tests shorten it
    var show = !!key && now - slow.since > after + clock * 1000;
    slow.list = show ? list : null;
    renderSlow();
  }

  function hideSlow() {
    slow.key = null;
    slow.list = null;
    renderSlow();
  }

  function renderSlow() {
    var bar = $('slowBar');
    var list = slow.list;
    bar.classList.toggle('hidden', !list);
    if (!list) { bar.dataset.key = ''; return; }
    // Redraw only when something changed, so a button isn't swapped under the host's finger.
    var key = slow.key + '|' + slow.sure + '|' + G.lang();
    if (bar.dataset.key === key) return;
    bar.dataset.key = key;
    var names = list.map(function (w) { return w.p.name || t('playerN', { n: w.p.idx + 1 }); }).join(', ');
    $('slowText').textContent = t('slowPlayer', { name: names });
    $('slowPass').textContent = '⏭ ' + t('slowPass');
    $('slowKick').textContent = '🚫 ' + t(slow.sure ? 'slowKickSure' : 'slowKick');
    $('slowKick').classList.toggle('sure', slow.sure);
  }

  /** Host: play on for the slow player(s): pass the turn, or a timed-out answer. */
  function passSlow() {
    var st = G.state;
    if (!slow.list || !session || !st) return;
    slow.list.forEach(function (w) {
      var a = w.pass || w.a;
      a.at = st.inputId;
      session.request(a);
    });
    hideSlow();
  }

  /** Host: take the slow player out of the game (asks once more first). */
  function kickSlow() {
    var st = G.state;
    if (!slow.list || !session || !st) return;
    if (!slow.sure) { slow.sure = true; renderSlow(); return; }
    var owner = slow.list[0].p.owner;
    // Every player that device had, marked out on every device.
    st.players.forEach(function (p) { if (p.owner === owner) session.request({ type: 'kick', p: p.idx, at: st.inputId }); });
    session.kick(owner);
    hideSlow();
    // The stand-in plays their part from here on.
    standIn();
  }

  // ------------------------------------------------------------------ wiring
  function init() {
    var btn = $('onlineBtn');
    if (!available()) {
      btn.disabled = true;
      btn.title = t('onlineOff');
      btn.classList.add('off');
    }
    btn.addEventListener('click', function () {
      if (session) { showOnline(started ? null : 'lobby'); return; }
      status(available() ? '' : t('onlineOff'));
      setBusy(false);
      showOnline('menu');
      $('joinCode').focus();
    });
    $('onlineBack').addEventListener('click', function () {
      // Still waiting to get into a room: stop, and leave it.
      if (cancelWait) { cancelWait(); leave(false); return; }
      backToSetup();
    });
    // Going into a room is the moment to suggest full screen, as Start does for a local game.
    $('createRoomBtn').addEventListener('click', function () { G.suggestFullscreen(function () { connect(true); }); });
    $('joinRoomBtn').addEventListener('click', function () {
      var c = N.cleanCode($('joinCode').value);
      if (c.length !== 5) { status(t('codeHint'), 'bad'); $('joinCode').focus(); return; }
      G.suggestFullscreen(function () { connect(false, c); });
    });
    $('joinCode').addEventListener('input', function () { this.value = N.cleanCode(this.value); });
    $('joinCode').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('joinRoomBtn').click(); });
    $('myCard').addEventListener('input', onMyCardInput);
    $('myCard').addEventListener('change', onMyCardInput);
    $('myCard').addEventListener('click', onMyCardClick);
    $('shareRoomBtn').addEventListener('click', shareLink);
    $('lobbyStartBtn').addEventListener('click', function () { if (session && session.isHost) session.startGame(); });
    $('leaveRoomBtn').addEventListener('click', function () { leave(false); });
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        if (session) showLatency(lastLatency);
        if (session && !$('lobby').classList.contains('hidden')) renderLobby();
      });
    });
    // Leaving the page: tell the room. A player who is only reloading keeps
    // the room in sessionStorage and comes straight back; a host can't.
    window.addEventListener('pagehide', function () {
      if (!session) return;
      if (session.isHost) store('pensa-room', null);
      else session.transport.send('host', { t: 'leave' });
      session.close();
    });
    setInterval(standIn, 1000);
    $('slowPass').addEventListener('click', passSlow);
    $('slowKick').addEventListener('click', kickSlow);

    // A share link (?join=CODE), or a reload in the middle of a game.
    var join = N.cleanCode(params.get('join'));
    var again = load('pensa-room');
    if (again && again.host) { store('pensa-room', null); again = null; }
    if (available() && (join.length === 5 || (again && again.code))) {
      showOnline('menu');
      var target = join.length === 5 ? join : again.code;
      $('joinCode').value = target;
      // Coming back to the same room (a reload), or a link that carries the
      // room's connection string: go straight in, without searching for it.
      var cs = params.get('cs');
      var saved = again && again.code === target ? again : cs && join === target ? { code: target, cs: cs } : null;
      G.suggestFullscreen(function () { connect(false, target, saved); });
    }
  }

  // Exposed for automated tests.
  window.PensaOnline = {
    get session() { return session; },
    get code() { return code; },
    get roster() { return roster; }
  };

  init();
})();
