/* Pensatempo — UI and turn flow. */
(function () {
  'use strict';

  var R = window.PensaRules;
  var I = window.PensaI18n;
  var A = window.PensaAvatars;
  var Q = window.PensaQuestions;
  // Music and sound effects (js/sound.js); silent stand-in if it did not load.
  var S = window.PensaSound || { play: function () {}, duck: function () {}, setMusic: function () {}, setSfx: function () {}, onChange: function () {}, music: false, sfx: false };

  var TOPIC_ICON = { math: '🧮', history: '🏰', science: '🔬', portuguese: '📖', english: '💬', french: '🥐', music: '🎵', tech: '💻' };
  // Genius-level Science questions can be physics or chemistry; History ones
  // can be about Portuguese politics.
  var SUB_ICON = { physics: '⚛️', chemistry: '🧪', politics: '🏛️', geo: '🗺️' };
  function topicLabel(q) {
    return q.sub ? SUB_ICON[q.sub] + ' ' + t('topic_' + q.sub) : TOPIC_ICON[q.topic] + ' ' + t('topic_' + q.topic);
  }
  var SPECIAL_ICON = { advance: '⏩', again: '🎲', skip: '⏸️', teleport: '🌀' };

  var $ = function (id) { return document.getElementById(id); };
  // Automated tests may set window.PENSA_TEST_SPEED (e.g. 0.1) to shorten the pauses between moves.
  // A pause in the middle of a move. If the game ends or a new one starts
  // meanwhile (New game, a rematch, leaving an online room), the old move just
  // stops here instead of carrying on against a game that is gone.
  var sleep = function (ms) {
    var game = state;
    return new Promise(function (r) { setTimeout(function () { if (state === game) r(); }, ms * (window.PENSA_TEST_SPEED || 1)); });
  };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ------------------------------------------------------------------ i18n
  var lang = (function () {
    try { var l = localStorage.getItem('pensa-lang'); if (l === 'pt' || l === 'en') return l; } catch (e) { /* ignore */ }
    return (navigator.language || 'pt').toLowerCase().indexOf('en') === 0 ? 'en' : 'pt';
  })();

  function t(key, vars) {
    var s = I.STRINGS[lang][key];
    if (s == null) s = I.STRINGS.pt[key];
    if (s == null) return key;
    if (vars) {
      s = s.replace(/\{(\w+)\}/g, function (m, k) {
        var v = vars[k];
        if (v == null) return m;
        return typeof v === 'object' ? v[lang] : String(v);
      });
    }
    return s;
  }

  function nameOf(p) {
    if (p.name) return { pt: p.name, en: p.name };
    return { pt: I.STRINGS.pt.playerN.replace('{n}', p.idx + 1), en: I.STRINGS.en.playerN.replace('{n}', p.idx + 1) };
  }
  function nm(p) { return nameOf(p)[lang]; }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function avatarHtml(avatar, color, extraClass) {
    return '<div class="avatar ' + (extraClass || '') + '" data-avatar="' + avatar + '" style="--pc:' + color + '">' + A.SVG[avatar] + '</div>';
  }

  // ----------------------------------------------------------------- setup
  // Up to 10 players: one per colour (online, more can join and watch).
  var MAX_PLAYERS = Math.min(10, A.COLORS.length);
  var setup = {
    count: 2,
    players: A.COLORS.slice(0, MAX_PLAYERS).map(function (c, i) {
      return { name: '', avatar: A.ORDER[i % A.ORDER.length], color: c.hex, level: Q.defaultLevel(Q.DEFAULT_AGE), age: Q.DEFAULT_AGE };
    })
  };

  function ageLabel(age) { return age >= Q.AGE_MAX ? t('ageAdult', { n: Q.AGE_MAX }) : t('ageN', { n: age }); }

  // Age picker (5 … 17, then 18+): questions are matched to what a child of that age is expected to know.
  function ageField(i, age) {
    var html = '<label class="age-field"><span class="label">' + esc(t('age')) + '</span><select data-age-for="' + i + '" aria-label="' + esc(t('ageHint')) + '" title="' + esc(t('ageHint')) + '">';
    for (var a = Q.AGE_MIN; a <= Q.AGE_MAX; a++) {
      html += '<option value="' + a + '"' + (a === age ? ' selected' : '') + '>' + esc(a >= Q.AGE_MAX ? a + '+' : String(a)) + '</option>';
    }
    return html + '</select></label>';
  }

  /** The difficulty buttons (Easy … Savant) for setup row `i` ('me' for the online card). */
  function diffButtons(level, i) {
    var html = '';
    for (var lv = 1; lv <= R.MAX_LEVEL; lv++) {
      html += '<button type="button" class="diff-btn lvl-' + lv + (lv === level ? ' active' : '') + '"' + (i != null ? ' data-player="' + i + '"' : '') + ' data-diff="' + lv + '" aria-pressed="' + (lv === level) + '" title="' + esc(t('diffHint_' + lv)) + '">' +
        '<span class="stars" aria-hidden="true">' + '★★★★★'.slice(0, lv) + '</span>' + esc(t('diff_' + lv)) + '</button>';
    }
    return html;
  }

  /** Changing a player's age moves them to that age's usual difficulty (they can still pick another). */
  function showLevel(box, level) {
    box.querySelectorAll('.diff-btn').forEach(function (b) {
      var on = +b.dataset.diff === level;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on);
    });
  }

  function takenColors(exceptIndex) {
    var used = [];
    for (var i = 0; i < setup.count; i++) if (i !== exceptIndex) used.push(setup.players[i].color);
    return used;
  }

  function ensureUniqueColors() {
    for (var i = 0; i < setup.count; i++) {
      var used = [];
      for (var j = 0; j < i; j++) used.push(setup.players[j].color);
      if (used.indexOf(setup.players[i].color) >= 0) {
        var free = A.COLORS.filter(function (c) { return used.indexOf(c.hex) < 0; })[0];
        setup.players[i].color = free.hex;
      }
    }
  }

  function renderSetup() {
    var cp = $('countPicker');
    cp.innerHTML = '';
    for (var n = 2; n <= MAX_PLAYERS; n++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'count-btn' + (n === setup.count ? ' active' : '');
      b.textContent = n;
      b.setAttribute('aria-pressed', n === setup.count);
      b.dataset.count = n;
      cp.appendChild(b);
    }

    var rows = $('playerRows');
    var focusedName = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.nameFor;
    var keepScroll = rows.scrollLeft;
    rows.innerHTML = '';
    for (var i = 0; i < setup.count; i++) {
      var p = setup.players[i];
      var used = takenColors(i);
      var html = '<div class="player-row" data-slide="' + i + '" style="--pc:' + p.color + '" role="group" aria-label="' + esc(t('playerN', { n: i + 1 })) + '">' +
        '<div class="row-head">' +
        avatarHtml(p.avatar, p.color, 'preview') +
        '<label class="name-field"><span class="label">' + esc(t('playerN', { n: i + 1 })) + '</span>' +
        '<input type="text" maxlength="16" data-name-for="' + i + '" value="' + esc(p.name) + '" placeholder="' + esc(t('playerN', { n: i + 1 })) + '" aria-label="' + esc(t('name')) + '"></label>' +
        ageField(i, p.age) +
        '<span class="row-sub">' + esc(t('avatar_' + p.avatar)) + ' · ' + esc(t('motion_' + p.avatar)) + '</span>' +
        '</div>' +
        '<div class="label">' + esc(t('avatar')) + '</div>' +
        '<div class="avatar-picker">';
      A.ORDER.forEach(function (av) {
        html += '<button type="button" class="avatar-opt' + (av === p.avatar ? ' active' : '') + '" data-player="' + i + '" data-avatar="' + av + '" aria-pressed="' + (av === p.avatar) + '" title="' + esc(t('avatar_' + av)) + ' — ' + esc(t('motion_' + av)) + '">' +
          avatarHtml(av, p.color) + '<span>' + esc(t('avatar_' + av)) + '</span></button>';
      });
      html += '</div><div class="label">' + esc(t('difficulty')) + '</div><div class="diff-picker" role="group" aria-label="' + esc(t('difficulty')) + '">';
      html += diffButtons(p.level, i);
      html += '</div><div class="label">' + esc(t('color')) + '</div><div class="color-picker">';
      A.COLORS.forEach(function (c) {
        var taken = used.indexOf(c.hex) >= 0;
        html += '<button type="button" class="swatch' + (c.hex === p.color ? ' active' : '') + '" style="--sw:' + c.hex + '" data-player="' + i + '" data-color="' + c.hex + '"' +
          (taken ? ' disabled title="' + esc(t('colorTaken')) + '"' : ' title="' + esc(c[lang]) + '"') +
          ' aria-label="' + esc(c[lang]) + '" aria-pressed="' + (c.hex === p.color) + '"></button>';
      });
      html += '</div></div>';
      rows.insertAdjacentHTML('beforeend', html);
    }
    rows.scrollLeft = keepScroll;
    if (focusedName != null) {
      var inp = rows.querySelector('[data-name-for="' + focusedName + '"]');
      if (inp) { inp.focus({ preventScroll: true }); inp.setSelectionRange(inp.value.length, inp.value.length); }
    }
    slide = Math.min(slide, maxSlide());
    renderNav();
  }

  // ------------------------------------------------------- player carousel
  // Players are set up one card at a time (two or three side by side on wider
  // screens): swipe, use the arrows or the dots to move between them.
  var slide = 0;
  var pendingSlide = null, pendingTimer = null;

  // How many cards fit side by side: set in CSS (--per) by screen width.
  function perView() {
    var first = $('playerRows').children[0];
    return first ? (parseInt(getComputedStyle(first).getPropertyValue('--per'), 10) || 1) : 1;
  }
  function maxSlide() { return Math.max(0, setup.count - perView()); }
  function slideStep() {
    var rows = $('playerRows');
    var a = rows.children[0], b = rows.children[1];
    if (!a) return 1;
    return b ? b.offsetLeft - a.offsetLeft : a.offsetWidth;
  }

  function goToSlide(i, instant) {
    slide = Math.max(0, Math.min(i, maxSlide()));
    // Ignore the scroll events of our own smooth scroll until it arrives.
    pendingSlide = instant || reduceMotion ? null : slide;
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(function () { pendingSlide = null; onRowsScroll(); }, 800);
    $('playerRows').scrollTo({ left: slide * slideStep(), behavior: instant || reduceMotion ? 'auto' : 'smooth' });
    renderNav();
  }

  function onRowsScroll() {
    var i = Math.max(0, Math.min(Math.round($('playerRows').scrollLeft / slideStep()), maxSlide()));
    if (pendingSlide != null) {
      if (i !== pendingSlide) return;
      pendingSlide = null;
    }
    if (i !== slide) { slide = i; renderNav(); }
  }

  function renderNav() {
    var pv = perView();
    var dots = $('playerDots');
    var html = '';
    for (var i = 0; i < setup.count; i++) {
      var on = i >= slide && i < slide + pv;
      html += '<button type="button" class="dot' + (on ? ' active' : '') + '" data-slide="' + i + '" style="--pc:' + setup.players[i].color + '"' +
        ' aria-label="' + esc(t('goToPlayer', { n: i + 1 })) + '"' + (on ? ' aria-current="true"' : '') + '>' +
        avatarHtml(setup.players[i].avatar, setup.players[i].color) + '</button>';
    }
    dots.innerHTML = html;
    $('prevPlayer').disabled = slide <= 0;
    $('nextPlayer').disabled = slide >= maxSlide();
    $('carouselNav').classList.toggle('all-visible', maxSlide() === 0);
    var rows = $('playerRows').children;
    for (var j = 0; j < rows.length; j++) rows[j].classList.toggle('in-view', j >= slide && j < slide + pv);
    // The background follows the player you are looking at.
    if (pv === 1 && setup.players[slide] && !state) setTheme(setup.players[slide].avatar);
  }

  // ------------------------------------------------------------ sparkles
  function burst(x, y, colors, n, spread) {
    if (reduceMotion) return;
    var fx = $('fx');
    var made = [];
    for (var i = 0; i < n; i++) {
      var s = document.createElement('i');
      var a = Math.random() * Math.PI * 2;
      var d = spread * (0.45 + Math.random() * 0.75);
      s.className = Math.random() < 0.45 ? 'star' : '';
      s.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--dx:' + (Math.cos(a) * d).toFixed(1) + 'px;--dy:' + (Math.sin(a) * d).toFixed(1) +
        'px;--c:' + colors[i % colors.length] + ';animation-duration:' + (550 + Math.random() * 550).toFixed(0) + 'ms';
      fx.appendChild(s);
      made.push(s);
    }
    setTimeout(function () { made.forEach(function (s) { s.remove(); }); }, 1300);
  }

  function burstAt(el, colors, n, spread) {
    if (!el) return;
    var r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, colors, n, spread);
  }

  function onSetupClick(e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (!b.disabled) S.play('pop');
    if (b.dataset.count) {
      var grew = +b.dataset.count > setup.count;
      setup.count = +b.dataset.count;
      ensureUniqueColors();
      renderSetup();
      if (grew) goToSlide(setup.count - 1);
    } else if (b.classList.contains('avatar-opt')) {
      setup.players[+b.dataset.player].avatar = b.dataset.avatar;
      renderSetup();
      setTheme(b.dataset.avatar);
    } else if (b.classList.contains('diff-btn')) {
      setup.players[+b.dataset.player].level = +b.dataset.diff;
      renderSetup();
    } else if (b.classList.contains('swatch') && !b.disabled) {
      setup.players[+b.dataset.player].color = b.dataset.color;
      renderSetup();
    }
  }

  function onSetupInput(e) {
    if (e.target.dataset.nameFor != null) setup.players[+e.target.dataset.nameFor].name = e.target.value;
    if (e.target.dataset.ageFor != null) {
      var sp = setup.players[+e.target.dataset.ageFor];
      var age = Q.clampAge(e.target.value);
      if (age !== sp.age) {
        sp.age = age;
        sp.level = Q.defaultLevel(age);
        showLevel(e.target.closest('.player-row'), sp.level);
      }
    }
  }

  // ------------------------------------------------------------------ theme
  var currentTheme = null;
  function setTheme(theme) {
    if (theme === currentTheme) return;
    currentTheme = theme;
    document.body.dataset.theme = theme;
    var decor = $('decor');
    var icons = A.DECOR[theme] || A.DECOR.default;
    var html = '';
    for (var i = 0; i < 18; i++) {
      var x = (i * 37 + 11) % 100;
      var y = (i * 53 + 7) % 100;
      var size = 18 + ((i * 7) % 22);
      var delay = (i % 6) * -2.5;
      html += '<span style="left:' + x + '%;top:' + y + '%;font-size:' + size + 'px;animation-delay:' + delay + 's">' + icons[i % icons.length] + '</span>';
    }
    decor.innerHTML = html;
  }

  // ------------------------------------------------------------------ game
  var state = null;

  // Online play (js/online.js) plugs in here. Every device runs the same game
  // from the same seed; only the players' choices travel over the network, as
  // actions. See act() below.
  var net = null;

  /** True when this device controls player p (always, in a local game). */
  function mine(p) {
    return !state || !state.online || !net || p.owner === net.me;
  }

  /**
   * @param players setup rows ({ name, avatar, color, level, age, owner? })
   * @param opts    { seed, online } — online games pass the shared seed.
   */
  function newGame(players, opts) {
    opts = opts || {};
    // Keep the phone's screen on while the game lasts.
    if (window.PensaWake) PensaWake.want('game', true);
    var seed = opts.seed != null ? opts.seed : PensaRng.newSeed();
    var rand = PensaRng.create(seed);
    // A copy: portals can close during the game, and that must not change the template layouts.
    var base = R.makeLayout(rand);
    var layout = { special: Object.assign({}, base.special), teleport: base.teleport, refuge: base.refuge };
    stopAutoClose();
    stopTimer();
    ['questionOverlay', 'powerOverlay', 'stealOverlay', 'duelOverlay', 'surpriseOverlay'].forEach(function (id) { if ($(id)) $(id).classList.add('hidden'); });
    $('trapBanner').classList.add('hidden');
    // Tech squares only when someone is 16 or over.
    var topicList = R.topicsFor(players.map(function (p) { return Q.clampAge(p.age == null ? Q.DEFAULT_AGE : p.age); }));
    state = {
      players: players.map(function (p, i) {
        return { idx: i, name: (p.name || '').trim(), avatar: p.avatar, color: p.color, level: p.level || 2, age: Q.clampAge(p.age == null ? Q.DEFAULT_AGE : p.age), owner: p.owner || null, pos: 0, skip: 0, bonus: 0, energy: 0, shield: false, hardNext: false,
          // Left behind by a 🎁 surprise:
          extraTurn: false, easyNext: false, doubleDice: false, smallDice: false,
          // For the score: turns started and wrong answers.
          turns: 0, wrong: 0 };
      }),
      current: 0,
      seed: seed,
      rand: rand,
      online: !!opts.online,
      // Counts the moments the game waits for a player; actions carry the
      // number they were made for, so a late or doubled click is ignored.
      inputId: 0,
      turnNo: 0,
      // A new board every game: special houses, portal destination and refuge move around.
      layout: layout,
      topics: R.assignTopics(rand, layout, topicList),
      topicList: topicList,
      dealer: new Q.Dealer(rand),
      newTurn: true,
      // How many times players have landed on each portal (it closes at players + 1).
      portalUses: {},
      log: [],
      phase: 'idle',
      question: null,
      winner: null,
      traps: {},
      lastFrozen: null,
      powerUsed: false,
      powerView: null,
      duel: null,
      stealOffer: null
    };
    $('setup').classList.add('hidden');
    $('game').classList.remove('hidden');
    document.body.classList.add('in-game');
    $('newGameBtn').classList.remove('hidden');
    $('winOverlay').classList.add('hidden');
    renderBoard();
    renderTokens();
    renderLegend();
    renderLog();
    renderDie(1);
    var started = state;
    requestAnimationFrame(function () { if (state === started) { layoutTokens(true); startTurn(); } });
  }

  function cur() { return state.players[state.current]; }

  // --------------------------------------------------------------- actions
  // Every choice a player makes is an action. In a local game it is applied at
  // once; online it goes to the host, which numbers it and sends it to every
  // device, and each device applies it to its copy of the game.
  var sentAt = -1;

  function awaitInput() { state.inputId++; }

  /** Was an action for the current moment already sent from this device? */
  function sent() { return !!(state && state.online && sentAt === state.inputId); }

  function act(a) {
    if (!state || paused) return;
    a.at = state.inputId;
    if (!state.online) { applyAction(a); return; }
    if (!net || net.replaying) return;
    if (a.type !== 'duelAnswer') {
      if (sent()) return;
      sentAt = state.inputId;
      updateRollBtn();
    }
    net.request(a);
  }

  /** 'ready' to apply now, 'wait' until the game gets there, or 'stale'. */
  function actionStatus(a) {
    if (!state) return 'wait';
    // The host took a player out: only a mark on the list (the host plays on
    // for them), so it lands whenever it arrives and is never stale.
    if (a.type === 'kick') return state.players[a.p] ? 'ready' : 'stale';
    if (a.at < state.inputId) return 'stale';
    if (a.at > state.inputId) return 'wait';
    var q = state.question, d = state.duel;
    switch (a.type) {
      case 'roll': return (state.phase === 'roll' || state.phase === 'trap') && a.p === state.current ? 'ready' : 'wait';
      case 'power': return (state.phase === 'roll' || state.phase === 'trap') && a.p === state.current && !state.powerUsed ? 'ready' : 'wait';
      // The host passes the turn of a player who is taking too long to roll.
      case 'pass': return (state.phase === 'roll' || state.phase === 'trap') && a.p === state.current ? 'ready' : 'wait';
      case 'answer': return q && q.answered == null && q.p.idx === a.p ? 'ready' : 'wait';
      case 'continue': return q && q.answered != null ? 'ready' : 'wait';
      case 'steal': return state.stealOffer && state.stealOffer.thief.idx === a.p ? 'ready' : 'wait';
      case 'duelAnswer':
        if (!d || d.step !== 'answer') return 'wait';
        var k = d.order.indexOf(state.players[a.p]);
        if (k < 0 || d.answers[k]) return 'stale';
        return state.online || k === d.turn ? 'ready' : 'wait';
      case 'duelDone': return d && d.step === 'result' ? 'ready' : 'wait';
      // The box opens on a local timer, so a fast device may send this before a slow one shows it.
      case 'surpriseDone': return state.surprise && state.surprise.p.idx === a.p ? 'ready' : 'wait';
      default: return 'stale';
    }
  }

  function applyAction(a) {
    if (actionStatus(a) !== 'ready') return false;
    switch (a.type) {
      case 'roll':
        if (state.phase === 'trap') { closePowers(); endTrapPick(); }
        doRoll();
        break;
      case 'power':
        if (state.phase === 'trap') { closePowers(); endTrapPick(); }
        usePower(a.name, a.target, a.house != null ? { house: a.house, topic: a.topic } : null);
        break;
      case 'answer': applyAnswer(a.i, a.v); break;
      case 'continue': applyClose(); break;
      case 'steal': applySteal(!!a.yes); break;
      case 'duelAnswer': applyDuelAnswer(a); break;
      case 'duelDone': finishDuel(); break;
      case 'surpriseDone': applySurpriseDone(); break;
      case 'pass':
        if (state.phase === 'trap') { closePowers(); endTrapPick(); }
        passTurn();
        break;
      case 'kick': kickPlayer(state.players[a.p]); break;
    }
    return true;
  }

  /** A short fingerprint of the game, to check that devices agree. */
  function hash() {
    if (!state) return '';
    var s = state.current + '|' + state.turnNo + '|' + state.players.map(function (p) {
      return [p.pos, p.energy, p.skip, p.shield ? 1 : 0, p.hardNext ? 1 : 0].join(',');
    }).join(';') + '|' + Object.keys(state.traps).sort().join(',');
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }

  // ----------------------------------------------------------------- board
  var cols = 0;

  // Pick the number of columns that gives the biggest square houses while the
  // whole board fits the free space (no scrolling in any direction).
  function fitBoard() {
    var area = $('boardArea');
    var W = area.clientWidth, H = area.clientHeight;
    if (!W || !H) return false;
    var small = Math.min(W, H) < 520;
    // The board lies on the table, tilted away from the player: less tilt on
    // tall (phone) screens. Leave room for the wooden frame and for the near
    // edge, which perspective makes a little wider.
    var tilt = W > H ? 22 : 12;
    var frame = small ? 7 : 12;
    W = W * (W > H ? 0.9 : 0.95) - 2 * frame;
    H = H / Math.cos(tilt * Math.PI / 180) * 0.94 - 2 * frame - 12;
    var gap = small ? 4 : 7, pad = small ? 6 : 12;
    var n = R.BOARD_SIZE + 1;
    var best = null;
    for (var c = 4; c <= 20; c++) {
      var r = Math.ceil(n / c);
      var cell = Math.floor(Math.min((W - 2 * pad - (c - 1) * gap) / c, (H - 2 * pad - (r - 1) * gap) / r));
      if (!best || cell > best.cell || (cell === best.cell && c * r - n < best.waste)) best = { c: c, cell: cell, waste: c * r - n };
    }
    var board = $('board');
    board.style.setProperty('--cs', Math.max(best.cell, 12) + 'px');
    board.style.setProperty('--gap', gap + 'px');
    board.style.setProperty('--pad', pad + 'px');
    board.style.setProperty('--frame', frame + 'px');
    $('boardWrap').style.setProperty('--tilt', tilt + 'deg');
    // Keep the camera as far away relative to the board on every screen, so a
    // huge board (4K) doesn't flare out past the edges more than a small one.
    var boardH = best.cell * Math.ceil(n / best.c) + gap * (Math.ceil(n / best.c) - 1) + 2 * (pad + frame);
    $('boardWrap').style.setProperty('--persp', Math.max(1500, Math.round(boardH * 2.7)) + 'px');
    var changed = best.c !== cols;
    cols = best.c;
    board.style.setProperty('--cols', cols);
    return changed;
  }

  function renderBoard() {
    var board = $('board');
    fitBoard();
    var html = '';
    for (var h = 0; h <= R.BOARD_SIZE; h++) {
      var row = Math.floor(h / cols);
      var c = h % cols;
      var col = row % 2 === 0 ? c : cols - 1 - c;
      var sp = R.specialAt(h, state.layout);
      var topic = state.topics[h];
      var cls = 'cell';
      var inner = '<span class="num">' + h + '</span>';
      var title;
      if (h === 0) {
        cls += ' start';
        inner = '<span class="num">0</span><span class="tag">' + esc(t('start0')) + '</span>';
        title = t('start0');
      } else if (sp) {
        cls += ' special special-' + sp.type;
        var label = sp.type === 'advance' ? t('special_advance', { n: sp.by }) : t('special_' + sp.type, { to: sp.to });
        inner += '<span class="icon">' + SPECIAL_ICON[sp.type] + '</span><span class="tag">' + esc(label) + '</span>';
        title = t('house', { n: h }) + ' — ' + label;
        if (sp.type === 'teleport') {
          var left = R.portalLimit(state.players.length) - (state.portalUses[h] || 0);
          inner += '<span class="uses" aria-hidden="true">' + left + '</span>';
          title += ' — ' + t('portalLeft', { n: left });
        }
      } else {
        cls += ' topic-' + topic;
        inner += '<span class="icon">' + (h === R.BOARD_SIZE ? '🏆' : TOPIC_ICON[topic]) + '</span>';
        title = t('house', { n: h }) + ' — ' + t('topic_' + topic);
      }
      if (h === R.BOARD_SIZE) cls += ' finish';
      if (h === state.layout.refuge) cls += ' refuge';
      if (h === state.layout.teleport) cls += ' portal';
      var trap = state.traps[h];
      if (trap) {
        cls += ' trapped';
        inner += '<span class="trap-mark" style="--pc:' + state.players[trap.owner].color + '" title="' + esc(t('power_trap')) + '">🪤</span>';
      }
      if (state.phase === 'trap' && R.canPlaceTrap(h, state.traps, state.layout)) cls += ' trappable';
      html += '<div class="' + cls + '" data-house="' + h + '" title="' + esc(title) + '" style="grid-row:' + (row + 1) + ';grid-column:' + (col + 1) + '">' + inner + '</div>';
    }
    board.innerHTML = html;
    drawRoad();
  }

  // A road painted on the board, joining the squares in order from 0 to 75.
  function drawRoad() {
    var board = $('board');
    var old = board.querySelector('.road');
    if (old) old.remove();
    var pts = [];
    for (var h = 0; h <= R.BOARD_SIZE; h++) {
      var c = cellEl(h);
      if (c) pts.push((c.offsetLeft + c.offsetWidth / 2).toFixed(1) + ',' + (c.offsetTop + c.offsetHeight / 2).toFixed(1));
    }
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'road');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<polyline class="road-bed" points="' + pts.join(' ') + '"/><polyline class="road-line" points="' + pts.join(' ') + '"/>';
    board.insertBefore(svg, board.firstChild);
  }

  function cellEl(h) { return $('board').querySelector('[data-house="' + h + '"]'); }

  function renderLegend() {
    var html = '';
    state.topicList.forEach(function (tp) {
      html += '<li><span class="chip topic-' + tp + '">' + TOPIC_ICON[tp] + '</span>' + esc(t('topic_' + tp)) + '</li>';
    });
    // The special houses of this game's board.
    var L = state.layout, by = { advance: [], again: [], skip: [], teleport: [] };
    Object.keys(L.special).map(Number).sort(function (a, b) { return a - b; }).forEach(function (h) { by[L.special[h].type].push(h); });
    html += '<li><span class="chip special">' + SPECIAL_ICON.advance + '</span>' + by.advance.map(function (h) { return h + ' → +' + L.special[h].by; }).join(' · ') + '</li>';
    html += '<li><span class="chip special">' + SPECIAL_ICON.again + '</span>' + by.again.join(' · ') + ' — ' + esc(t('special_again')) + '</li>';
    html += '<li><span class="chip special">' + SPECIAL_ICON.skip + '</span>' + by.skip.join(' · ') + ' — ' + esc(t('special_skip')) + '</li>';
    if (by.teleport.length) html += '<li><span class="chip special">' + SPECIAL_ICON.teleport + '</span>' + by.teleport.join(' · ') + ' → ' + L.teleport +
      ' — ' + esc(t('portalRule', { n: R.portalLimit(state.players.length) })) + '</li>';
    html += '<li><span class="chip">🛟</span>' + L.refuge + ' — ' + esc(t('refuge')) + '</li>';
    $('legend').innerHTML = html;
  }

  // ---------------------------------------------------------------- tokens
  function renderTokens() {
    var html = '';
    state.players.forEach(function (p) {
      html += '<div class="token" id="token-' + p.idx + '" data-avatar="' + p.avatar + '" style="--pc:' + p.color + '">' +
        '<div class="base"></div>' + avatarHtml(p.avatar, p.color) + '</div>';
    });
    $('tokens').innerHTML = html;
  }

  function tokenEl(p) { return $('token-' + p.idx); }

  /** Paint each square a player stands on in their colour (shared squares in slices), so pawns are easy to find. */
  function markOccupied(groups) {
    $('board').querySelectorAll('.cell.occupied').forEach(function (c) {
      if (groups[c.dataset.house]) return;
      c.classList.remove('occupied');
      var o = c.querySelector('.occ');
      if (o) o.remove();
    });
    Object.keys(groups).forEach(function (h) {
      var cell = cellEl(+h);
      if (!cell) return;
      var cols = groups[h].map(function (p) { return p.color; });
      var bg = cols.length === 1 ? cols[0] : 'conic-gradient(' + cols.map(function (c, i) {
        return c + ' ' + (i * 360 / cols.length) + 'deg ' + ((i + 1) * 360 / cols.length) + 'deg';
      }).join(', ') + ')';
      var o = cell.querySelector('.occ');
      if (!o) { o = document.createElement('span'); o.className = 'occ'; o.setAttribute('aria-hidden', 'true'); cell.insertBefore(o, cell.firstChild); }
      o.style.background = bg;
      o.style.setProperty('--ring', cols[0]);
      cell.classList.add('occupied');
    });
  }

  function layoutTokens(instant) {
    if (!state) return;
    var groups = {};
    state.players.forEach(function (p) { (groups[p.pos] = groups[p.pos] || []).push(p); });
    markOccupied(groups);
    Object.keys(groups).forEach(function (h) {
      var cell = cellEl(+h);
      if (!cell) return;
      var size = cell.offsetWidth;
      var list = groups[h];
      var n = list.length;
      // Crowded squares (up to 10 pawns) get smaller pawns on a wider ring.
      var tokenSize = n === 1 ? size * 0.78 : size * (n <= 2 ? 0.6 : n <= 4 ? 0.52 : n <= 6 ? 0.46 : n <= 8 ? 0.4 : 0.36);
      var radius = n === 1 ? 0 : size * (n <= 6 ? 0.22 : 0.27);
      list.forEach(function (p, i) {
        var ang = (i / n) * Math.PI * 2 - Math.PI / 2;
        var cx = cell.offsetLeft + size / 2 + Math.cos(ang) * radius;
        var cy = cell.offsetTop + cell.offsetHeight / 2 + Math.sin(ang) * radius;
        var el = tokenEl(p);
        if (instant) el.classList.add('no-anim');
        el.style.width = el.style.height = tokenSize + 'px';
        el.style.transform = 'translate(' + (cx - tokenSize / 2) + 'px,' + (cy - tokenSize / 2) + 'px)';
        if (instant) { void el.offsetWidth; el.classList.remove('no-anim'); }
      });
    });
    state.players.forEach(function (p) {
      tokenEl(p).classList.toggle('active', p.idx === state.current && !state.winner);
    });
  }

  function retrigger(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function flashCell(h, cls) {
    var c = cellEl(h);
    if (!c) return;
    retrigger(c, cls || 'flash');
  }

  async function walk(p, steps) {
    var av = A.AVATARS[p.avatar];
    var ms = reduceMotion ? 120 : av.stepMs;
    var tok = tokenEl(p);
    tok.style.setProperty('--step-ms', ms + 'ms');
    tok.style.setProperty('--ease', av.ease);
    tok.classList.add('walking');
    var avatar = tok.querySelector('.avatar');
    for (var i = 0; i < steps.length; i++) {
      p.pos = steps[i];
      S.play('step', i);
      retrigger(avatar, 'step');
      layoutTokens();
      flashCell(p.pos, 'trail');
      renderTurnPos();
      await sleep(ms);
    }
    avatar.classList.remove('step');
    tok.classList.remove('walking');
    burstAt(tok, [p.color, '#ffffff'], 10, 40);
    tok.style.removeProperty('--step-ms');
    tok.style.removeProperty('--ease');
  }

  async function teleport(p, to) {
    var tok = tokenEl(p);
    S.play('teleport');
    tok.classList.add('vanish');
    await sleep(reduceMotion ? 50 : 500);
    p.pos = to;
    tok.classList.add('no-anim');
    layoutTokens();
    void tok.offsetWidth;
    tok.classList.remove('no-anim', 'vanish');
    retrigger(tok, 'appear');
    flashCell(to);
    burstAt(tok, ['#d59cff', '#ffffff', '#8e44ad'], 18, 70);
    renderTurnPos();
    await sleep(reduceMotion ? 50 : 550);
    tok.classList.remove('appear');
  }

  async function slideTo(p, to, cls, ms) {
    var tok = tokenEl(p);
    tok.classList.add(cls);
    p.pos = to;
    layoutTokens();
    renderTurnPos();
    await sleep(reduceMotion ? 100 : ms);
    tok.classList.remove(cls);
  }

  // ------------------------------------------------------------------ dice
  // A 3D cube with six faces. Rolling spins it a few whole turns and settles
  // on the face that was rolled.
  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  // Cube rotation (x, y degrees) that brings each face to the front.
  var FACE_TURN = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
  var dieSpins = 0;

  function buildDie() {
    var html = '<div class="cube" id="cube">';
    for (var n = 1; n <= 6; n++) {
      html += '<div class="face f' + n + '">';
      for (var i = 0; i < 9; i++) html += '<span class="pip' + (PIPS[n].indexOf(i) >= 0 ? ' on' : '') + '"></span>';
      html += '</div>';
    }
    $('die').innerHTML = html + '</div><div class="die-shadow"></div>';
  }

  function cubeTransform(n, spins) {
    var f = FACE_TURN[n];
    return 'rotateX(' + (f[0] + 360 * spins) + 'deg) rotateY(' + (f[1] + 360 * (spins + (spins ? 1 : 0))) + 'deg) rotateZ(' + 360 * spins + 'deg)';
  }

  function renderDie(n) {
    if (!$('cube')) buildDie();
    var cube = $('cube');
    cube.style.transition = 'none';
    dieSpins = 0;
    cube.style.transform = cubeTransform(n, 0);
    $('die').setAttribute('aria-label', String(n));
  }

  // `faces`: 6 for a normal die, 3 for the tiny die from a surprise.
  async function animateDie(faces) {
    var die = $('die');
    var cube = $('cube');
    // Online every device rolls the same: the dice come from the shared seed.
    var result = !faces || faces === 6 ? R.rollDie(state.rand) : 1 + Math.floor(state.rand() * faces);
    var ms = reduceMotion ? 0 : 1100;
    dieSpins += 2;
    S.play('dice');
    die.classList.remove('landed');
    retrigger(die, 'rolling');
    cube.style.transition = ms ? 'transform ' + ms + 'ms cubic-bezier(.15,.75,.25,1)' : 'none';
    cube.style.transform = cubeTransform(result, dieSpins);
    die.setAttribute('aria-label', String(result));
    await sleep(ms);
    die.classList.remove('rolling');
    retrigger(die, 'landed');
    S.play('land');
    burstAt(die, ['#ffffff', '#ffd54f'], 8, 34);
    await sleep(reduceMotion ? 100 : 300);
    return result;
  }

  // ------------------------------------------------------------- messages
  function log(key, vars, opts) {
    state.log.unshift({ key: key, vars: vars || {}, kind: (opts && opts.kind) || '' });
    if (state.log.length > 80) state.log.length = 80;
    renderLog();
    if (opts && opts.toast) toast(t(key, vars), opts.kind);
  }

  function renderLog() {
    if (!state) return;
    var html = '';
    state.log.forEach(function (e) {
      html += '<li class="' + e.kind + '">' + esc(t(e.key, e.vars)) + '</li>';
    });
    $('log').innerHTML = html;
    var last = state.log[0];
    $('message').textContent = last ? t(last.key, last.vars) : '';
    $('message').className = 'message ' + (last ? last.kind : '');
  }

  function toast(text, kind) {
    if (net && net.replaying) return; // catching up after rejoining: no flood of old news
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = text;
    $('toasts').appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 2600);
    setTimeout(function () { el.remove(); }, 3100);
  }

  // ----------------------------------------------------------------- panel
  function renderTurnPos() {
    if (!state) return;
    var p = cur();
    $('turnPos').textContent = p.pos === 0 ? t('start0') : t('house', { n: p.pos });
    renderPlayers();
  }

  function renderPanel() {
    var p = cur();
    $('turnAvatar').innerHTML = avatarHtml(p.avatar, p.color, 'idle');
    $('turnName').textContent = nm(p);
    var td = $('turnDiff');
    td.className = 'diff-badge lvl-' + p.level;
    td.textContent = t('diff_' + p.level);
    $('turnCard').style.setProperty('--pc', p.color);
    renderEnergy();
    renderTurnPos();
    updateRollBtn();
  }

  function renderPlayers() {
    var html = '';
    state.players.forEach(function (p) {
      var active = p.idx === state.current;
      html += '<li class="' + (active ? 'active' : '') + (p.out ? ' out' : '') + '" style="--pc:' + p.color + '">' +
        avatarHtml(p.avatar, p.color, 'mini') +
        '<span class="pl-name">' + esc(nm(p)) + ' <span class="pl-status">' + statusIcons(p) + '</span></span>' +
        '<span class="diff-badge lvl-' + p.level + '">' + esc(t('diff_' + p.level)) + '</span>' +
        '<span class="age-badge" title="' + esc(t('age')) + '">' + esc(ageLabel(p.age)) + '</span>' +
        (p.skip > 0 ? '<span class="badge">' + esc(t('skipBadge')) + '</span>' : '') +
        (p.out ? '<span class="badge">' + esc(t('outBadge')) + '</span>' : '') +
        '<span class="pl-pos">' + p.pos + '</span>' +
        '<span class="bar"><span style="width:' + (p.pos / R.BOARD_SIZE * 100) + '%"></span></span>' +
        '</li>';
    });
    $('playerList').innerHTML = html;
    renderStatus();
  }

  function statusIcons(p) {
    return (p.shield ? '<span title="' + esc(t('shielded')) + '">🛡️</span>' : '') +
      (p.hardNext ? '<span title="' + esc(t('cursed')) + '">🔥</span>' : '') +
      (p.easyNext ? '<span title="' + esc(t('sur_easyNext')) + '">🍀</span>' : '') +
      (p.doubleDice ? '<span title="' + esc(t('sur_doubleDice')) + '">🎲×2</span>' : '') +
      (p.smallDice ? '<span title="' + esc(t('sur_smallDice')) + '">🐌</span>' : '') +
      (p.extraTurn ? '<span title="' + esc(t('sur_extraTurn')) + '">⏩</span>' : '') +
      (p.energy ? '<span class="pl-energy" title="⚡">⚡' + p.energy + '</span>' : '');
  }

  // Shield, frost and curse show on the tokens too.
  function renderStatus() {
    state.players.forEach(function (p) {
      var tok = tokenEl(p);
      if (!tok) return;
      tok.classList.toggle('shielded', !!p.shield);
      tok.classList.toggle('frozen', p.skip > 0);
      tok.classList.toggle('cursed', !!p.hardNext);
    });
  }

  function renderEnergy() {
    var p = cur();
    // Up to 10 ⚡: a number and a small bar (ten bolts would not fit on a phone).
    var html = '<b class="en-num' + (p.energy ? ' on' : '') + '">⚡' + p.energy + '</b><span class="en-bar"><span style="width:' + (p.energy / R.MAX_ENERGY * 100) + '%"></span></span>';
    $('turnEnergy').innerHTML = html;
    $('turnEnergy').setAttribute('aria-label', '⚡ ' + p.energy + '/' + R.MAX_ENERGY);
  }

  function updateRollBtn() {
    if (!state) return;
    var p = cur();
    var mineNow = mine(p);
    var can = state.phase === 'roll' && mineNow && !sent();
    // Online, someone else's turn: their device rolls.
    $('turnCard').classList.toggle('remote', !mineNow);
    $('turnWaiting').textContent = !mineNow && state.phase === 'roll' ? t('waitingFor', { name: nameOf(p) }) : '';
    $('rollBtn').disabled = !can;
    $('rollBtn').classList.toggle('pulse', !!can);
    var pw = $('powerBtn');
    // Always open in your turn, so players can see what the powers do; it glows
    // when one of them can actually be used.
    pw.disabled = !can;
    pw.classList.toggle('ready', !!(can && !state.powerUsed && R.POWER_ORDER.some(function (n) { return !powerInfo(n, p).why; })));
    $('powerCount').textContent = p.energy;
    pw.setAttribute('aria-label', t('powers') + ' (⚡ ' + p.energy + ')');
  }

  // ------------------------------------------------------------- turn flow
  async function startTurn() {
    if (!state || state.winner) return;
    var p = cur();
    if (state.newTurn) { state.newTurn = false; p.turns++; }
    setTheme(A.AVATARS[p.avatar].theme);
    layoutTokens();
    renderPanel();
    if (p.skip > 0) {
      p.skip--;
      state.phase = 'skipping';
      updateRollBtn();
      S.play('snore');
      log('msg_skipped', { name: nameOf(p) }, { toast: true, kind: 'warn' });
      renderPlayers();
      await sleep(1600);
      return endTurn(false);
    }
    state.phase = 'roll';
    awaitInput();
    updateRollBtn();
  }

  function onRoll() {
    if (!state || state.phase !== 'roll' || !mine(cur())) return;
    act({ type: 'roll', p: state.current });
  }

  /** The host passed this turn on: no roll, the next player goes. */
  async function passTurn() {
    state.phase = 'moving';
    updateRollBtn();
    log('msg_passed', { name: nameOf(cur()) }, { toast: true, kind: 'warn' });
    await sleep(600);
    return endTurn(false);
  }

  function kickPlayer(p) {
    if (p.out) return;
    p.out = true;
    log('msg_kicked', { name: nameOf(p) }, { toast: true, kind: 'bad' });
    renderPlayers();
  }

  async function doRoll() {
    state.phase = 'moving';
    updateRollBtn();
    var p = cur();
    var n = await animateDie(p.smallDice ? 3 : 6);
    var from = p.pos;
    log('msg_rolled', { name: nameOf(p), n: n });
    if (p.smallDice) {
      p.smallDice = false;
      log('msg_smallDiceUsed', { name: nameOf(p), n: n }, { toast: true, kind: 'bad' });
    }
    if (p.doubleDice) {
      p.doubleDice = false;
      moveTag(p, '×2 = ' + (2 * n), 'up');
      S.play('bonus');
      log('msg_doubleDiceUsed', { name: nameOf(p), n: n, total: 2 * n }, { toast: true, kind: 'good' });
      n *= 2;
    }
    renderPlayers();
    if (R.bounced(from, n)) log('msg_bounce', { n: from + n - R.BOARD_SIZE }, { toast: true, kind: 'warn' });
    await walk(p, R.buildPath(from, n));
    await resolveLanding(p, from);
  }

  async function resolveLanding(p, from) {
    var sp = R.specialAt(p.pos, state.layout);
    if (!sp) return ask(p, from);

    flashCell(p.pos, 'boom');
    var extra = false;
    if (sp.type === 'advance') {
      S.play('whoosh');
      log('msg_advance', { house: p.pos, n: sp.by }, { toast: true, kind: 'good' });
      await sleep(450);
      await walk(p, R.buildPath(p.pos, sp.by));
      return ask(p, from);
    }
    if (sp.type === 'teleport') {
      var portal = p.pos;
      state.portalUses[portal] = (state.portalUses[portal] || 0) + 1;
      log('msg_teleport', { house: p.pos, to: sp.to }, { toast: true, kind: 'magic' });
      await sleep(350);
      await teleport(p, sp.to);
      if (state.portalUses[portal] >= R.portalLimit(state.players.length)) {
        // Worn out: the portal closes and becomes an ordinary square.
        var tp = R.closePortal(state.layout, state.topics, portal, state.rand);
        S.play('portalClose');
        log('msg_portalClosed', { house: portal, topic: { pt: I.STRINGS.pt['topic_' + tp], en: I.STRINGS.en['topic_' + tp] } }, { toast: true, kind: 'magic' });
        renderBoard();
        layoutTokens(true);
        renderLegend();
        flashCell(portal, 'boom');
        await sleep(reduceMotion ? 100 : 700);
      } else {
        renderBoard();
        layoutTokens(true);
      }
    } else if (sp.type === 'again') {
      S.play('yay');
      log('msg_again', { name: nameOf(p), house: p.pos }, { toast: true, kind: 'good' });
      extra = true;
    } else if (sp.type === 'skip') {
      p.skip += sp.turns;
      S.play('snore');
      log('msg_skip', { name: nameOf(p), house: p.pos }, { toast: true, kind: 'warn' });
    }
    await settle(p);
    return endTurn(extra);
  }

  async function ask(p, from) {
    state.phase = 'question';
    var topic = state.topics[p.pos];
    var level = R.streakLevel(p.level, p.bonus);
    var seconds = R.questionSeconds(p.bonus, p.age);
    var trap = state.traps[p.pos];
    if (trap && trap.owner !== p.idx) {
      delete state.traps[p.pos];
      renderBoard();
      if (!blocked(p)) {
        S.play('trap');
        log('msg_trapSprung', { name: nameOf(p), owner: nameOf(state.players[trap.owner]) }, { toast: true, kind: 'bad' });
        flashCell(p.pos, 'boom');
        burstAt(tokenEl(p), ['#8d6e63', '#ffcc80', state.players[trap.owner].color], 16, 60);
        topic = trap.topic;
        level++;
        await sleep(reduceMotion ? 100 : 700);
      }
    }
    if (p.easyNext) {
      // 🍀 from a surprise: this one is Easy, whatever the streak.
      p.easyNext = false;
      level = 1;
      log('msg_easyNow', { name: nameOf(p) }, { toast: true, kind: 'good' });
      renderPlayers();
    }
    if (p.hardNext) {
      p.hardNext = false;
      level++;
      S.play('hard');
      log('msg_hardNow', { name: nameOf(p) }, { toast: true, kind: 'warn' });
      renderPlayers();
    }
    level = Math.min(R.levelCap(p.level), level);
    var q = state.dealer.next(topic, level, p.age);
    var ok = await showQuestion(q, p, level, seconds, p.bonus);
    state.phase = 'moving';
    if (ok) {
      p.energy = R.gainEnergy(p.energy);
      renderEnergy();
      if (!state.powerHinted) {
        state.powerHinted = true;
        log('msg_powerHint', { name: nameOf(p) }, { toast: true, kind: 'magic' });
      }
      burstAt($('turnEnergy'), ['#ffd54f', '#fff59d', '#ffffff'], 12, 50);
      log('msg_correct', { name: nameOf(p), n: p.pos }, { kind: 'good' });
      if (p.pos === R.BOARD_SIZE) return win(p);
      await settle(p);
      if (R.earnsBonusRoll(p.bonus)) {
        p.bonus++;
        S.play('bonus');
        log('msg_bonus', { name: nameOf(p), k: p.bonus, max: R.MAX_BONUS_ROLLS }, { toast: true, kind: 'good' });
        return endTurn(true);
      }
      log('msg_bonusMax', { name: nameOf(p), max: R.MAX_BONUS_ROLLS }, { kind: 'warn' });
    } else {
      var landed = p.pos;
      p.wrong++;
      log('msg_wrong', { name: nameOf(p), n: from }, { kind: 'bad' });
      if (from !== p.pos) S.play('slide');
      await slideTo(p, from, 'retreat', 750);
      await settle(p);
      await trySteal(p, q, R.stealGain(landed, from));
      if (state.winner) return;
    }
    return endTurn(false);
  }

  // Whoever was on the house first is sent to house 25.
  async function settle(p) {
    var victims = R.collisionVictims(state.players, p.idx, state.layout);
    for (var i = 0; i < victims.length; i++) {
      var v = state.players[victims[i]];
      if (v.shield) {
        v.shield = false;
        S.play('shield');
        log('msg_shieldSave', { name: nameOf(v) }, { toast: true, kind: 'magic' });
        burstAt(tokenEl(v), ['#80d8ff', '#ffffff'], 14, 50);
        continue;
      }
      S.play('boing');
      log('msg_collision', { victim: nameOf(v), n: v.pos, refuge: state.layout.refuge }, { toast: true, kind: 'bad' });
      flashCell(v.pos, 'boom');
      await slideTo(v, state.layout.refuge, 'knocked', 950);
      flashCell(state.layout.refuge);
    }
    renderPlayers();
  }

  async function endTurn(extra) {
    if (!state || state.winner) return;
    state.turnNo++;
    if (state.online && net && net.onTurnEnd) net.onTurnEnd(state.turnNo, hash());
    if (!extra && cur().extraTurn) {
      // ⏩ from a surprise: a whole new turn for the same player.
      var c = cur();
      c.extraTurn = false;
      c.bonus = 0;
      state.powerUsed = false;
      state.newTurn = true;
      S.play('yay');
      log('msg_extraTurnUsed', { name: nameOf(c) }, { toast: true, kind: 'good' });
      renderPlayers();
      await sleep(600);
      return startTurn();
    }
    if (!extra) {
      cur().bonus = 0;
      state.powerUsed = false;
      state.current = (state.current + 1) % state.players.length;
      state.newTurn = true;
      S.play('turn', state.current);
    }
    await sleep(250);
    startTurn();
  }

  function win(p) {
    state.winner = p;
    state.phase = 'over';
    awaitInput();
    // Online, only the winner's own device keeps the win on its leaderboard.
    state.result = mine(p) ? saveScore(p) : null;
    updateRollBtn();
    layoutTokens();
    S.play('win');
    log('msg_win', { name: nameOf(p) }, { kind: 'good' });
    flashCell(R.BOARD_SIZE, 'boom');
    tokenEl(p).classList.add('champion');
    burstAt(cellEl(R.BOARD_SIZE), ['#ffd54f', '#ffffff', p.color, '#ff8a65'], 40, 180);
    renderWin();
    var conf = $('confetti');
    var colors = state.players.map(function (x) { return x.color; });
    var html = '';
    for (var i = 0; i < 60; i++) {
      html += '<i style="left:' + (Math.random() * 100) + '%;background:' + colors[i % colors.length] +
        ';animation-delay:' + (Math.random() * 1.2) + 's;animation-duration:' + (2 + Math.random() * 2) + 's"></i>';
    }
    conf.innerHTML = html;
    setTimeout(function () { $('winOverlay').classList.remove('hidden'); $('rematchBtn').focus(); }, 700);
  }

  function renderWin() {
    if (!state || !state.winner) return;
    var p = state.winner;
    // Online, the host starts the rematch; everyone can leave.
    $('rematchBtn').classList.toggle('hidden', !!(state.online && net && !net.isHost));
    $('playAgainBtn').textContent = state.online ? t('leaveRoom') : t('playAgain');
    $('winAvatar').innerHTML = avatarHtml(p.avatar, p.color, 'idle');
    $('winText').textContent = t('winner', { name: nameOf(p) });
    var r = state.result;
    $('winScore').innerHTML = r ? '<b class="win-points">' + esc(t('winPoints', { n: r.entry.points })) + '</b>' +
      '<span class="win-detail">' + esc(t('winDetail', { turns: r.entry.turns, wrong: r.entry.wrong, level: t('diff_' + r.entry.level), mult: String(R.LEVEL_MULT[r.entry.level]).replace('.', lang === 'pt' ? ',' : '.') })) + '</span>' +
      (r.rank ? '<span class="win-rank">' + esc(t(r.rank === 1 ? 'winBest' : 'winRank', { n: r.rank })) + '</span>' : '') : '';
    renderWinWorld();
  }

  // ------------------------------------------------------------ world rank
  // After a win, the winner's device may send the score to the world ranking
  // (js/world.js). Only when the player taps the button: nothing is sent otherwise.
  function worldOn() { return !!(window.PensaWorld && PensaWorld.available()); }

  function renderWinWorld() {
    var box = $('winWorld');
    if (!box) return;
    var r = state && state.result;
    if (!r || !worldOn()) { box.innerHTML = ''; return; }
    var w = state.world || { status: 'idle' };
    var html;
    if (w.status === 'idle') {
      html = '<button type="button" class="ghost world-send" id="worldSendBtn">🌍 ' + esc(t('worldSend')) + '</button>' +
        '<span class="hint">' + esc(t('worldSendHint')) + '</span>';
    } else if (w.status === 'sending') {
      html = '<span class="world-msg">' + esc(t('worldSending')) + '</span>';
    } else if (w.status === 'done') {
      html = '<span class="world-msg good">' + esc(w.sent ? (w.rank ? t('worldRank', { n: w.rank }) : t('worldSent')) : t('worldBest', { n: w.best })) + '</span>';
    } else {
      html = '<span class="world-msg bad">' + esc(t(w.code === 'notSetUp' ? 'worldNotSetUp' : w.code === 'notEnabled' ? 'worldNotEnabled' : 'worldError')) + '</span>' +
        (w.code === 'notSetUp' || w.code === 'notEnabled' ? '' : '<button type="button" class="ghost world-send" id="worldSendBtn">' + esc(t('tryAgain')) + '</button>');
    }
    box.innerHTML = html;
  }

  async function sendToWorld() {
    var r = state && state.result;
    if (!r || !worldOn() || (state.world && state.world.status === 'sending')) return;
    var game = state;
    state.world = { status: 'sending' };
    renderWinWorld();
    try {
      var res = await PensaWorld.submit(r.entry);
      if (state !== game) return;
      state.world = { status: 'done', sent: res.sent, rank: res.rank, best: res.best };
      PensaWorld.forget();
      if (res.sent) burstAt($('winWorld'), ['#80d8ff', '#ffd54f', '#ffffff'], 18, 70);
    } catch (e) {
      if (state !== game) return;
      state.world = { status: 'error', code: e.code };
    }
    renderWinWorld();
  }

  // ---------------------------------------------------------------- scores
  // The leaderboard lives on this device only (localStorage). It survives
  // without storage too: the table is then just empty.
  var SCORES_KEY = 'pensa-scores';
  function loadScores() {
    try { var l = JSON.parse(localStorage.getItem(SCORES_KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
  }
  function saveScore(p) {
    var s = R.winScore(p.level, p.turns, p.wrong);
    var entry = { name: (p.name || '').trim(), idx: p.idx, avatar: p.avatar, color: p.color, level: p.level, age: p.age,
      points: s.points, turns: p.turns, wrong: p.wrong, players: state.players.length, date: new Date().toISOString() };
    var r = R.addScore(loadScores(), entry);
    try { localStorage.setItem(SCORES_KEY, JSON.stringify(r.list)); } catch (e) { /* no storage: shown but not kept */ }
    return { entry: entry, rank: r.rank };
  }

  // Which table the 🏆 screen shows: 'device' (this device) or 'world'.
  var scoresTab = 'device';
  var worldView = { status: 'idle', list: [] };

  function scoresTabs() {
    if (!worldOn()) return '';
    return '<div class="scores-tabs" role="tablist">' + ['device', 'world'].map(function (tab) {
      return '<button type="button" role="tab" class="scores-tab' + (tab === scoresTab ? ' active' : '') + '" data-tab="' + tab + '" aria-selected="' + (tab === scoresTab) + '">' +
        (tab === 'device' ? '📱 ' + esc(t('tabDevice')) : '🌍 ' + esc(t('tabWorld'))) + '</button>';
    }).join('') + '</div>';
  }

  function renderWorldScores() {
    var html = '<h2>🏆 ' + esc(t('scoresTitle')) + '</h2>' + scoresTabs() + '<p class="hint">' + esc(t('worldHint')) + '</p>';
    var v = worldView;
    if (v.status === 'loading') html += '<p class="scores-empty">' + esc(t('worldLoading')) + '</p>';
    else if (v.status === 'error') html += '<p class="scores-empty bad">' + esc(t(v.code === 'notSetUp' ? 'worldNotSetUp' : v.code === 'notEnabled' ? 'worldNotEnabled' : 'worldError')) + '</p>';
    else if (!v.list.length) html += '<p class="scores-empty">' + esc(t('worldEmpty')) + '</p>';
    else {
      var th = function (long, short) { return '<th><span class="long">' + esc(t(long)) + '</span><span class="short" aria-hidden="true">' + esc(t(short)) + '</span></th>'; };
      html += '<div class="scores-wrap"><table class="scores world"><thead><tr><th>#</th><th>' + esc(t('colPlayer')) + '</th>' + th('colPoints', 'colPointsShort') +
        th('difficulty', 'colLevelShort') + th('colTurns', 'colTurnsShort') + th('colWrong', 'colWrongShort') + '</tr></thead><tbody>';
      v.list.forEach(function (e) {
        // Names come from other players: always escaped; avatar and colour were checked by PensaWorld.
        var name = e.name || (e.avatar ? t('avatar_' + e.avatar) : t('aPlayer'));
        html += '<tr style="--pc:' + e.color + '"><td class="rank">' + (e.rank <= 3 ? ['🥇', '🥈', '🥉'][e.rank - 1] : e.rank) + '</td>' +
          '<td class="who">' + (e.avatar ? avatarHtml(e.avatar, e.color, 'mini') : '') + '<span>' + esc(name) + (e.age ? ' <small>(' + esc(ageLabel(e.age)) + ')</small>' : '') + '</span></td>' +
          '<td class="pts">' + e.points + '</td><td>' + (e.level ? '<span class="diff-badge lvl-' + e.level + '">' + esc(t('diff_' + e.level)) + '</span>' : '') + '</td>' +
          '<td>' + (e.turns == null ? '' : e.turns) + '</td><td>' + (e.wrong == null ? '' : e.wrong) + '</td></tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '<div class="win-actions"><button type="button" class="primary" id="scoresClose">' + esc(t('close')) + '</button></div>';
    $('scoresBody').innerHTML = html;
  }

  async function loadWorld() {
    worldView = { status: 'loading', list: [] };
    renderScores();
    try {
      worldView = { status: 'done', list: await PensaWorld.top(50, A.ORDER) };
    } catch (e) {
      worldView = { status: 'error', list: [], code: e.code };
    }
    if (scoresTab === 'world' && !$('scoresOverlay').classList.contains('hidden')) renderScores();
  }

  function renderScores(highlight) {
    if (scoresTab === 'world' && worldOn()) return renderWorldScores();
    var list = loadScores();
    var html = '<h2>🏆 ' + esc(t('scoresTitle')) + '</h2>' + scoresTabs() + '<p class="hint">' + esc(t('scoresHint')) + '</p>';
    if (!list.length) {
      html += '<p class="scores-empty">' + esc(t('scoresEmpty')) + '</p>';
    } else {
      var th = function (long, short) { return '<th><span class="long">' + esc(t(long)) + '</span><span class="short" aria-hidden="true">' + esc(t(short)) + '</span></th>'; };
      html += '<div class="scores-wrap"><table class="scores"><thead><tr><th>#</th><th>' + esc(t('colPlayer')) + '</th>' + th('colPoints', 'colPointsShort') +
        th('difficulty', 'colLevelShort') + th('colTurns', 'colTurnsShort') + th('colWrong', 'colWrongShort') + '<th>' + esc(t('colDate')) + '</th></tr></thead><tbody>';
      list.forEach(function (e, i) {
        var name = e.name || t('playerN', { n: (e.idx || 0) + 1 });
        var d = new Date(e.date);
        var date = isNaN(d) ? '' : d.toLocaleDateString(lang === 'pt' ? 'pt-PT' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        var mark = highlight && e.date === highlight.date && e.points === highlight.points;
        html += '<tr class="' + (mark ? 'mine' : '') + '" style="--pc:' + esc(e.color || '#888') + '"><td class="rank">' + (i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1) + '</td>' +
          '<td class="who">' + (A.SVG[e.avatar] ? avatarHtml(e.avatar, e.color, 'mini') : '') + '<span>' + esc(name) + (e.age ? ' <small>(' + esc(ageLabel(e.age)) + ')</small>' : '') + '</span></td>' +
          '<td class="pts">' + e.points + '</td><td><span class="diff-badge lvl-' + e.level + '">' + esc(t('diff_' + e.level)) + '</span></td>' +
          '<td>' + e.turns + '</td><td>' + e.wrong + '</td><td class="date">' + esc(date) + '</td></tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '<div class="win-actions">' + (list.length ? '<button type="button" class="ghost" id="scoresClear">' + esc(t('scoresClear')) + '</button>' : '') +
      '<button type="button" class="primary" id="scoresClose">' + esc(t('close')) + '</button></div>';
    $('scoresBody').innerHTML = html;
  }
  function openScores() {
    renderScores(state && state.result && state.result.entry);
    $('scoresOverlay').classList.remove('hidden');
    $('scoresClose').focus();
  }
  function closeScores() { $('scoresOverlay').classList.add('hidden'); }

  // ------------------------------------------------------------- fullscreen
  // Shown only where the browser can go full screen and it isn't already.
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function fsEnabled() { return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); }
  /**
   * Whether the game already fills the screen: full-screen mode, an installed
   * app (PWA, standalone or full screen), or the browser's own full screen
   * (F11), where the window covers the whole screen.
   */
  function isFullscreen() {
    if (fsElement()) return true;
    var mm = window.matchMedia;
    if (mm && (mm('(display-mode: fullscreen)').matches || mm('(display-mode: standalone)').matches)) return true;
    if (window.navigator.standalone) return true;
    return browserFullscreen();
  }
  /**
   * The browser's own full screen (F11 on a computer): the window, with no
   * toolbars, covers the whole screen. Phones and tablets never count (their
   * windows are always as wide as the screen), and neither does a zoomed page,
   * whose inner size no longer matches the window.
   */
  function browserFullscreen() {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return false;
    var w = window.outerWidth, h = window.outerHeight;
    return Math.abs(window.innerWidth - w) <= 1 && Math.abs(window.innerHeight - h) <= 1 &&
      w >= window.screen.width - 1 && h >= window.screen.height - 1;
  }
  function renderFullscreenBtn() {
    var b = $('fsBtn');
    b.classList.toggle('hidden', !fsEnabled() || isFullscreen());
    b.title = t('fullscreen');
    b.setAttribute('aria-label', t('fullscreen'));
  }
  // Starting a game when it isn't full screen (and isn't the installed app): suggest it first.
  var pendingPlayers = null;
  var afterFs = null;
  function onStart() { startGame(setup.players.slice(0, setup.count)); }
  function startGame(players) {
    pendingPlayers = players;
    suggestFullscreen(function () { newGame(pendingPlayers || setup.players.slice(0, setup.count)); });
  }
  /** Suggest full screen (unless it already is), then carry on with `then`. Online rooms use it too. */
  function suggestFullscreen(then) {
    if (isFullscreen()) { then(); return; }
    afterFs = then;
    var can = fsEnabled();
    $('fsBody').innerHTML = '<div class="fs-icon" aria-hidden="true">⛶</div><h2>' + esc(t('fsTitle')) + '</h2>' +
      '<p>' + esc(t(can ? 'fsText' : 'fsTextInstall')) + '</p><div class="win-actions">' +
      (can ? '<button type="button" class="primary big" id="fsGo">⛶ ' + esc(t('fullscreen')) + '</button>' : '') +
      '<button type="button" class="' + (can ? 'ghost' : 'primary big') + '" id="fsSkip">' + esc(t('fsSkip')) + '</button></div>';
    $('fsOverlay').classList.remove('hidden');
    ($('fsGo') || $('fsSkip')).focus();
  }
  function closeFsPrompt(full) {
    $('fsOverlay').classList.add('hidden');
    if (full) goFullscreen();
    var then = afterFs;
    afterFs = null;
    if (then) then();
  }

  function goFullscreen() {
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return;
    try {
      var r = req.call(el);
      if (r && r.catch) r.catch(function () { /* refused: the button stays */ });
    } catch (e) { /* ignore */ }
  }

  // -------------------------------------------------------------- question
  // `stolen`: another player's question, answered after they missed it (so it was pitched at their age).
  function showQuestion(q, p, level, seconds, streak, stolen) {
    return new Promise(function (resolve) {
      var s = state.question = { q: q, p: p, level: level || q.level, seconds: seconds || R.QUESTION_SECONDS, streak: streak || 0, stolen: !!stolen, answered: null, resolve: resolve };
      // Savant maths: the answer is typed on the number pad, with extra time for it.
      s.typed = s.level >= R.MAX_LEVEL ? Q.typedAnswer(q) : null;
      if (s.typed != null) { s.seconds += R.TYPED_EXTRA_SECONDS; s.entry = ''; }
      awaitInput();
      renderQuestion();
      $('questionOverlay').classList.remove('hidden');
      S.duck(true);
      startTimer($('qTimer'), $('qTimerNum'), function () { answer(-1); }, state.question.seconds);
      var first = $('qOptions').querySelector(s.typed != null ? '.q-entry' : 'button:not(:disabled)');
      if (first) first.focus();
    });
  }

  // ---- Savant: typed maths answers
  var PAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0', 'ok'];
  var ENTRY_MAX = 7;

  /** The answer box and number pad (in place of the four options). */
  function typedHtml(s, watching) {
    var done = s.answered != null;
    var shown = done ? (s.answered === -1 ? '—' : String(s.value != null ? s.value : '')) : (watching ? '…' : s.entry);
    var cls = 'q-entry' + (done ? (s.answered === s.q.correct ? ' correct' : ' wrong') : '') + (!done && !shown ? ' empty' : '');
    var html = '<div class="q-typed"><div class="' + cls + '" tabindex="-1" role="textbox" aria-readonly="true" aria-label="' + esc(t('typeAnswer')) + '">' +
      '<span class="q-entry-text">' + esc(shown || t('typeAnswer')) + '</span></div>';
    if (done && s.answered !== s.q.correct) html += '<div class="q-entry correct small">' + esc(s.q.options[s.q.correct][lang]) + '</div>';
    if (!done && !watching) {
      html += '<div class="q-pad">';
      PAD_KEYS.forEach(function (k) {
        var label = k === 'back' ? '⌫' : k === 'ok' ? '✓ ' + t('confirm') : k;
        var aria = k === 'back' ? ' aria-label="' + esc(t('deleteDigit')) + '"' : '';
        var off = (k === 'ok' && !s.entry) || (k === 'back' && !s.entry) ? ' disabled' : '';
        html += '<button type="button" class="pad-key' + (k === 'ok' ? ' ok' : k === 'back' ? ' back' : '') + '" data-pad="' + k + '"' + aria + off + '>' + esc(label) + '</button>';
      });
      html += '</div>';
    }
    return html + '</div>';
  }

  /** Update the answer box and pad after a key, without rebuilding them (keeps focus). */
  function showEntry() {
    var s = state && state.question;
    var box = $('qOptions').querySelector('.q-entry');
    if (!s || !box) return;
    box.querySelector('.q-entry-text').textContent = s.entry || t('typeAnswer');
    box.classList.toggle('empty', !s.entry);
    $('qOptions').querySelectorAll('.pad-key.ok, .pad-key.back').forEach(function (b) { b.disabled = !s.entry || sent(); });
  }

  function padKey(k) {
    var s = state && state.question;
    if (!s || s.typed == null || s.answered != null || !mine(s.p) || sent() || paused) return;
    if (k === 'ok') {
      if (!s.entry) return;
      var v = +s.entry;
      answer(v === s.typed ? s.q.correct : -2, v);
      return;
    }
    if (k === 'back') s.entry = s.entry.slice(0, -1);
    else if (/^[0-9]$/.test(k) && s.entry.length < ENTRY_MAX) s.entry = s.entry === '0' ? k : s.entry + k;
    showEntry();
  }

  function renderQuestion() {
    var s = state && state.question;
    if (!s) return;
    var q = s.q;
    var badge = $('qTopic');
    badge.className = 'topic-badge topic-' + q.topic;
    document.querySelector('.question-modal').dataset.topic = q.topic;
    badge.textContent = topicLabel(q);
    $('qHouse').textContent = t('house', { n: s.p.pos });
    $('qDiff').className = 'diff-badge lvl-' + s.level;
    $('qDiff').textContent = t('diff_' + s.level);
    $('qStreak').textContent = s.streak ? t('streakBadge', { n: s.streak, s: s.seconds }) : '';
    $('qPlayer').innerHTML = avatarHtml(s.p.avatar, s.p.color, 'mini idle') + '<span>' + esc(nm(s.p)) + '</span>';
    $('qText').textContent = q.q[lang];
    // Online, only the player answering can pick; everyone else watches.
    var watching = !mine(s.p);
    $('questionOverlay').classList.toggle('watching', watching);
    $('qWatch').textContent = watching && s.answered == null ? t('watching', { name: nameOf(s.p) }) : '';
    var html = '';
    $('qOptions').classList.toggle('typed', s.typed != null);
    $('qHint').textContent = s.typed != null && s.answered != null ? '' : t(s.typed != null ? 'typedHint' : 'answerHint');
    if (s.typed != null) {
      $('qOptions').innerHTML = typedHtml(s, watching);
    } else q.options.forEach(function (o, i) {
      var cls = 'q-opt';
      if (s.answered != null) {
        if (i === q.correct) cls += ' correct';
        else if (i === s.answered) cls += ' wrong';
        else cls += ' dim';
      }
      html += '<button type="button" class="' + cls + '" data-opt="' + i + '"' + (s.answered != null || watching ? ' disabled' : '') + '>' +
        '<span class="key">' + (i + 1) + '</span><span>' + esc(o[lang]) + '</span></button>';
    });
    if (s.typed == null) $('qOptions').innerHTML = html;
    var fb = $('qFeedback');
    if (s.answered == null) {
      fb.textContent = '';
      fb.className = 'q-feedback';
      $('qContinue').classList.add('hidden');
    } else {
      var ok = s.answered === q.correct;
      fb.className = 'q-feedback ' + (ok ? 'good' : 'bad');
      fb.textContent = ok
        ? t('msg_correct', { name: nameOf(s.p), n: s.p.pos })
        : (s.answered === -1 ? t('msg_timeout') : t('msg_wrongShort')) + ' ' + t('msg_rightWas', { a: q.options[q.correct] });
      $('qContinue').classList.toggle('hidden', watching);
    }
    renderContinue();
  }

  // After a correct answer the question closes by itself after a short countdown.
  var AUTO_CLOSE_SECONDS = 3;
  var autoTimer = null;

  function renderContinue() {
    var s = state && state.question;
    var btn = $('qContinue');
    var counting = !!(s && s.countdown != null);
    btn.textContent = counting ? t('continue') + ' (' + s.countdown + ')' : t('continue');
    btn.classList.toggle('counting', counting);
  }

  function startAutoClose() {
    if (paused) { paused.autoClose = true; return; }
    var s = state.question;
    s.countdown = AUTO_CLOSE_SECONDS;
    var btn = $('qContinue');
    btn.style.setProperty('--auto-ms', AUTO_CLOSE_SECONDS * 1000 + 'ms');
    retrigger(btn, 'counting');
    renderContinue();
    autoTimer = setInterval(function () {
      if (!state || state.question !== s) return stopAutoClose();
      s.countdown--;
      if (s.countdown <= 0) { stopAutoClose(); closeQuestion(); }
      else renderContinue();
    }, 1000);
  }

  function stopAutoClose() {
    if (autoTimer) clearInterval(autoTimer);
    autoTimer = null;
  }

  /** `i`: the option picked (-1 out of time, -2 a wrong typed answer); `v`: the number typed (Savant maths). */
  function answer(i, v) {
    var s = state && state.question;
    if (!s || s.answered != null || !mine(s.p)) return;
    var a = { type: 'answer', p: s.p.idx, i: i };
    if (v != null) a.v = v;
    act(a);
    if (s.typed != null && sent()) {
      $('qOptions').querySelectorAll('button').forEach(function (x) { x.disabled = true; });
      return;
    }
    // Online the answer shows once the host confirms it: mark the pick meanwhile.
    if (sent() && i >= 0) {
      var b = $('qOptions').querySelector('[data-opt="' + i + '"]');
      if (b) b.classList.add('picked');
      $('qOptions').querySelectorAll('button').forEach(function (x) { x.disabled = true; });
    }
  }

  function applyAnswer(i, v) {
    var s = state.question;
    // A typed answer is right only if it is the number itself.
    if (s.typed != null && i !== -1) {
      s.value = typeof v === 'number' && isFinite(v) ? v : null;
      i = s.value === s.typed ? s.q.correct : -2;
    }
    s.answered = i;
    awaitInput();
    stopTimer();
    renderQuestion();
    var modal = document.querySelector('.question-modal');
    retrigger(modal, i === s.q.correct ? 'cheer' : 'shake');
    if (i === -1) S.play('timeout');
    S.play(i === s.q.correct ? 'correct' : 'wrong');
    if (i === s.q.correct) {
      burstAt($('qOptions').querySelector('.correct'), ['#ffd54f', '#ffffff', s.p.color, '#7cf5c4'], 28, 140);
      startAutoClose();
    }
    if (mine(s.p)) $('qContinue').focus();
  }

  function closeQuestion() {
    var s = state && state.question;
    if (!s || s.answered == null || !mine(s.p)) return;
    act({ type: 'continue' });
  }

  function applyClose() {
    var s = state.question;
    stopAutoClose();
    stopTimer();
    state.question = null;
    $('qContinue').classList.remove('counting');
    $('questionOverlay').classList.add('hidden');
    S.duck(false);
    s.resolve(s.answered === s.q.correct);
  }

  // ----------------------------------------------------------------- timer
  // Every question has QUESTION_SECONDS; the bar empties and the number counts down.
  var qTimer = null;
  // `end` (a Date.now() time) continues a countdown that already started.
  function startTimer(box, num, onExpire, seconds, end) {
    stopTimer();
    var total = seconds || R.QUESTION_SECONDS;
    end = end || Date.now() + total * 1000;
    box.style.setProperty('--t-ms', total * 1000 + 'ms');
    box.style.setProperty('--t-delay', -(total * 1000 - (end - Date.now())) + 'ms');
    box.classList.remove('urgent', 'stopped');
    retrigger(box, 'running');
    box.setAttribute('title', t('timeLeft'));
    num.textContent = total;
    var lastLeft = total;
    qTimer = { box: box, num: num, onExpire: onExpire, total: total, end: end, id: setInterval(function () {
      var left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      num.textContent = left;
      if (left !== lastLeft && left > 0 && left <= 5) S.play('tick', left);
      lastLeft = left;
      box.classList.toggle('urgent', left <= 5);
      if (left <= 0) { stopTimer(); onExpire(); }
    }, 200) };
    // A question that opens while the game is paused waits with its clock stopped.
    if (paused) holdTimers();
  }
  function stopTimer() {
    if (!qTimer) return;
    clearInterval(qTimer.id);
    qTimer.box.classList.add('stopped');
    qTimer = null;
  }

  // ---------------------------------------------------------------- powers
  var POWER_ICON = { duel: '⚔️', freeze: '❄️', swap: '🔄', hard: '🔥', shield: '🛡️', trap: '🪤', steal: '🕵️', quake: '🌋', surprise: '🎁', mama: '👩' };

  /** Who a power can hit right now, and why not when it can't. */
  function powerInfo(name, p) {
    var def = R.POWERS[name];
    var targets;
    if (name === 'duel') targets = R.duelTargets(state.players, p.idx);
    else if (name === 'freeze') targets = R.freezeTargets(state.players, p.idx, state.lastFrozen);
    else if (name === 'hard') targets = R.hardTargets(state.players, p.idx);
    else if (name === 'swap') { var s = R.swapTarget(state.players, p.idx); targets = s === null ? [] : [s]; }
    else if (name === 'shield') targets = p.shield ? [] : [p.idx];
    else if (name === 'quake') targets = state.players.filter(function (o) { return o !== p; }).map(function (o) { return o.idx; });
    else if (name === 'mama') targets = R.mamaTargets(state.players, p.idx);
    else targets = [p.idx];
    var why = '';
    if (state.powerUsed) why = t('why_used');
    else if (!targets.length) why = t(name === 'swap' || name === 'mama' ? 'why_noneAhead' : name === 'shield' ? 'why_hasShield' : 'why_noTarget');
    else if (p.energy < def.cost) why = t('why_energy', { n: def.cost });
    return { cost: def.cost, targets: targets, why: why };
  }

  function costHtml(n) { return '<span class="pc-cost">' + new Array(n + 1).join('⚡') + '</span>'; }

  function renderPowers() {
    var p = cur();
    var view = state.powerView;
    var html;
    if (view && view.pick === 'trapTopic') {
      html = '<h2>🪤 ' + esc(t('pickTrapTopic')) + '</h2><p class="hint">' + esc(t('house', { n: view.house })) + '</p><div class="topic-list">';
      state.topicList.forEach(function (tp) {
        html += '<button type="button" class="topic-pick topic-' + tp + '" data-topic="' + tp + '">' + TOPIC_ICON[tp] + ' ' + esc(t('topic_' + tp)) + '</button>';
      });
      html += '</div><div class="power-foot"><button type="button" class="ghost" data-act="cancelTrap">' + esc(t('cancel')) + '</button></div>';
    } else if (view && view.pick === 'target') {
      var info = powerInfo(view.power, p);
      html = '<h2>' + POWER_ICON[view.power] + ' ' + esc(t('power_' + view.power)) + '</h2><p class="hint">' + esc(t('pickTarget')) + '</p><div class="target-list">';
      info.targets.forEach(function (i) {
        var o = state.players[i];
        html += '<button type="button" class="target-btn" data-target="' + i + '" style="--pc:' + o.color + '">' + avatarHtml(o.avatar, o.color) +
          '<span class="tb-name">' + esc(nm(o)) + '</span><span class="tb-meta">' + esc(o.pos === 0 ? t('start0') : t('house', { n: o.pos })) + ' ' + statusIcons(o) + '</span></button>';
      });
      html += '</div><div class="power-foot"><button type="button" class="ghost" data-act="back">‹ ' + esc(t('back')) + '</button></div>';
    } else {
      html = '<h2>⚡ ' + esc(t('powersTitle', { name: nameOf(p) })) + '</h2>' +
        '<p class="hint">' + esc(t('powersHint')) + '</p><div class="power-grid">';
      R.POWER_ORDER.forEach(function (name) {
        var info = powerInfo(name, p);
        html += '<button type="button" class="power-card" data-power="' + name + '"' + (info.why ? ' disabled' : '') + '>' +
          '<span class="pc-icon" aria-hidden="true">' + POWER_ICON[name] + '</span>' +
          '<span class="pc-name">' + esc(t('power_' + name)) + '</span>' + costHtml(info.cost) +
          '<span class="pc-desc">' + esc(t('desc_' + name)) + '</span>' +
          (info.why ? '<span class="pc-why">' + esc(info.why) + '</span>' : '') + '</button>';
      });
      html += '</div><div class="power-foot"><button type="button" class="ghost" data-act="close">' + esc(t('close')) + '</button></div>';
    }
    $('powerBody').innerHTML = html;
  }

  function openPowers() {
    if (!state || state.phase !== 'roll' || !mine(cur()) || sent()) return;
    state.powerView = null;
    renderPowers();
    $('powerOverlay').classList.remove('hidden');
    var first = $('powerBody').querySelector('.power-card:not(:disabled)');
    if (first) first.focus();
  }
  function closePowers() {
    if (state) state.powerView = null;
    $('powerOverlay').classList.add('hidden');
  }

  function onPowerClick(e) {
    if (e.target === $('powerOverlay')) {
      if (state && state.phase === 'trap') endTrapPick();
      return closePowers();
    }
    var b = e.target.closest('button');
    if (!b || b.disabled) return;
    var p = cur();
    if (b.dataset.act === 'close') return closePowers();
    if (b.dataset.act === 'back') { state.powerView = null; return renderPowers(); }
    if (b.dataset.act === 'cancelTrap') { closePowers(); return endTrapPick(); }
    if (b.dataset.topic) {
      var house = state.powerView.house;
      closePowers();
      endTrapPick();
      return requestPower('trap', null, { house: house, topic: b.dataset.topic });
    }
    if (b.dataset.target != null) return requestPower(state.powerView.power, +b.dataset.target);
    var name = b.dataset.power;
    if (!name) return;
    var def = R.POWERS[name];
    if (def.target === 'player') { state.powerView = { pick: 'target', power: name }; renderPowers(); }
    else if (def.target === 'ahead') requestPower(name, powerInfo(name, p).targets[0]);
    else if (def.target === 'self') requestPower(name, p.idx);
    else if (def.target === 'square') startTrapPick();
    else if (def.target === 'all') requestPower(name, null);
    else if (def.target === 'surprise' || def.target === 'mama') requestPower(name, p.idx);
  }

  function requestPower(name, target, extra) {
    closePowers();
    var a = { type: 'power', p: state.current, name: name, target: target == null ? null : target };
    if (extra) { a.house = extra.house; a.topic = extra.topic; }
    act(a);
  }

  /** A shield soaks up an attack (and is used up). */
  function blocked(target) {
    if (!target.shield) return false;
    target.shield = false;
    S.play('shield');
    log('msg_shieldBlock', { name: nameOf(target) }, { toast: true, kind: 'magic' });
    burstAt(tokenEl(target), ['#80d8ff', '#ffffff', '#b3e5fc'], 18, 70);
    renderPlayers();
    return true;
  }

  async function usePower(name, ti, extra) {
    closePowers();
    var p = cur();
    p.energy -= R.POWERS[name].cost;
    state.powerUsed = true;
    state.phase = 'power';
    renderPanel();
    var tg = ti != null ? state.players[ti] : null;
    if (tg && tg !== p && blocked(tg)) {
      // The attack bounced off a shield.
    } else if (name === 'shield') {
      p.shield = true;
      S.play('shield');
      log('msg_shieldUp', { name: nameOf(p) }, { toast: true, kind: 'magic' });
      burstAt(tokenEl(p), ['#80d8ff', '#ffffff'], 16, 60);
    } else if (name === 'freeze') {
      tg.skip += 1;
      state.lastFrozen = tg.idx;
      S.play('freeze');
      log('msg_freeze', { name: nameOf(p), target: nameOf(tg) }, { toast: true, kind: 'magic' });
      burstAt(tokenEl(tg), ['#e1f5fe', '#81d4fa', '#ffffff'], 20, 70);
    } else if (name === 'hard') {
      tg.hardNext = true;
      S.play('hard');
      log('msg_hard', { name: nameOf(p), target: nameOf(tg) }, { toast: true, kind: 'warn' });
      burstAt(tokenEl(tg), ['#ff7043', '#ffca28'], 16, 60);
    } else if (name === 'swap') {
      var a = p.pos, b = tg.pos;
      S.play('swap');
      log('msg_swap', { name: nameOf(p), target: nameOf(tg) }, { toast: true, kind: 'magic' });
      await Promise.all([slideTo(p, b, 'knocked', 950), slideTo(tg, a, 'knocked', 950)]);
    } else if (name === 'trap') {
      state.traps[extra.house] = { owner: p.idx, topic: extra.topic };
      renderBoard();
      S.play('trap');
      log('msg_trapSet', { name: nameOf(p), n: extra.house }, { toast: true, kind: 'warn' });
      flashCell(extra.house, 'boom');
    } else if (name === 'duel') {
      await runDuel(p, tg);
    } else if (name === 'quake') {
      await earthquake(p);
    } else if (name === 'surprise') {
      await runSurprise(p);
    } else if (name === 'mama') {
      await runMama(p);
    }
    renderPlayers();
    if (!state || state.winner) return;
    state.phase = 'roll';
    awaitInput();
    renderPanel();
  }

  // ------------------------------------------------------------------ mama
  // 👩 Mama comes down onto the board, hugs the player and pushes everyone who
  // is level with them or ahead back behind them, one at a time.
  async function runMama(p) {
    S.play('hug');
    log('msg_mama', { name: nameOf(p) }, { toast: true, kind: 'magic' });
    var area = $('boardWrap'), tok = tokenEl(p);
    var mama = document.createElement('div');
    mama.className = 'mama-scene';
    mama.innerHTML = '<span class="mama" aria-hidden="true">👩</span><span class="hearts" aria-hidden="true">💖💞💗</span>';
    var ar = area.getBoundingClientRect(), tr = tok.getBoundingClientRect();
    mama.style.left = (tr.left - ar.left + tr.width / 2) + 'px';
    mama.style.top = (tr.top - ar.top + tr.height / 2) + 'px';
    area.appendChild(mama);
    tok.classList.add('hugged');
    burstAt(tok, ['#ff80ab', '#ff4081', '#ffffff', '#f8bbd0'], 26, 90);
    await sleep(reduceMotion ? 100 : 1400);
    var moves = R.mamaMoves(state.players, p.idx, state.rand);
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i], o = state.players[m.idx];
      if (m.to === o.pos) continue;
      moveTag(o, '−' + (o.pos - m.to), 'down');
      log('msg_mamaPush', { name: nameOf(o), from: m.from, to: m.to }, { kind: 'bad' });
      S.play('whoosh');
      await slideTo(o, m.to, 'quaked', 1100);
      flashCell(m.to);
      await sleep(reduceMotion ? 50 : 250);
    }
    await sleep(reduceMotion ? 50 : 600);
    tok.classList.remove('hugged');
    mama.classList.add('leaving');
    await sleep(reduceMotion ? 50 : 500);
    mama.remove();
    renderPlayers();
  }

  // -------------------------------------------------------------- surprise
  // 🎁 One of 20 secret outcomes (see R.SURPRISES). A box shakes, opens, and
  // shows what it is; the effect happens after "Continue".
  var SURPRISE_ICON = {
    rocket: '🚀', extraTurn: '⏩', refund: '💰', shield: '🛡️', freezeOthers: '🧊', swapLeader: '👑', easyNext: '🍀', doubleDice: '🎲',
    banana: '🍌', sleep: '😴', refuge: '🛟', hardNext: '🔥', giftOthers: '🎀', lastBoost: '🐢', smallDice: '🐌', swapLast: '🔃',
    shuffle: '🌀', quake: '🌋', energyRain: '⚡', allForward: '🏃'
  };

  async function runSurprise(p) {
    // Automated tests may set window.PENSA_FORCE_SURPRISE to open a given surprise.
    var forced = window.PENSA_FORCE_SURPRISE;
    var id = forced && R.surpriseOptions(state.players, p.idx, state.layout).indexOf(forced) >= 0 ? forced : R.pickSurprise(state.players, p.idx, state.layout, state.rand);
    var e = R.surpriseEffect(id, state.players, p.idx, state.layout, state.rand);
    await revealSurprise(p, e);
    var title = { pt: I.STRINGS.pt['sur_' + id], en: I.STRINGS.en['sur_' + id] };
    log('msg_surprise', { name: nameOf(p), icon: SURPRISE_ICON[id], title: title },
      { toast: true, kind: e.kind === 'good' ? 'good' : e.kind === 'bad' ? 'bad' : 'magic' });

    Object.keys(e.flags).forEach(function (f) { p[f] = true; });
    if (e.flags.shield) burstAt(tokenEl(p), ['#80d8ff', '#ffffff'], 16, 60);
    e.skip.forEach(function (i) {
      var o = state.players[i];
      if (o !== p && blocked(o)) return;
      o.skip += 1;
      burstAt(tokenEl(o), ['#e1f5fe', '#81d4fa', '#ffffff'], 16, 60);
    });
    Object.keys(e.energy).forEach(function (i) {
      var o = state.players[i];
      o.energy = Math.min(R.MAX_ENERGY, o.energy + e.energy[i]);
      burstAt(tokenEl(o), ['#ffd54f', '#fff59d', '#ffffff'], 12, 50);
    });
    // Swapping with the leader is an attack: their shield blocks it.
    var moves = e.moves;
    if (id === 'swapLeader' && blocked(state.players[e.hits[0]])) moves = [];
    renderPlayers();
    renderEnergy();

    if (moves.length) {
      var movers = moves.map(function (m) { return state.players[m.idx]; });
      if (id === 'rocket' || id === 'lastBoost' || id === 'allForward') {
        await Promise.all(moves.map(function (m) {
          var o = state.players[m.idx];
          moveTag(o, '+' + (m.to - o.pos), 'up');
          return walk(o, R.buildPath(o.pos, m.to - o.pos));
        }));
      } else if (id === 'banana' || id === 'refuge') {
        var m0 = moves[0], o0 = state.players[m0.idx];
        if (m0.to !== o0.pos) moveTag(o0, (m0.to > o0.pos ? '+' : '−') + Math.abs(m0.to - o0.pos), m0.to > o0.pos ? 'up' : 'down');
        S.play('slide');
        await slideTo(o0, m0.to, 'retreat', 900);
      } else {
        S.play('swap');
        await Promise.all(moves.map(function (m) { return slideTo(state.players[m.idx], m.to, 'quaked', 1300); }));
      }
      for (var k = 0; k < movers.length; k++) { flashCell(movers[k].pos); await settle(movers[k]); }
    }
    if (e.quake) await earthquake(p);
    renderPlayers();
    renderEnergy();
  }

  function revealSurprise(p, e) {
    return new Promise(function (resolve) {
      state.surprise = { p: p, e: e, step: 'box', resolve: resolve };
      awaitInput();
      renderSurprise();
      $('surpriseOverlay').classList.remove('hidden');
      S.play('mystery');
      setTimeout(function () {
        if (!state || !state.surprise) return;
        state.surprise.step = 'open';
        renderSurprise();
        S.play(e.kind === 'good' ? 'correct' : e.kind === 'bad' ? 'wrong' : 'teleport');
        var b = $('surpriseDone');
        if (b) b.focus();
      }, reduceMotion ? 300 : 1700 * (window.PENSA_TEST_SPEED || 1));
    });
  }

  function renderSurprise() {
    var s = state && state.surprise;
    if (!s) return;
    var html;
    if (s.step === 'box') {
      html = '<div class="sur-box" aria-hidden="true">🎁</div><h2>' + esc(t('surpriseOpening', { name: nameOf(s.p) })) + '</h2>';
    } else {
      var id = s.e.id;
      html = '<div class="sur-icon" aria-hidden="true">' + SURPRISE_ICON[id] + '</div>' +
        '<span class="sur-kind ' + s.e.kind + '">' + esc(t('surKind_' + s.e.kind)) + '</span>' +
        '<h2>' + esc(t('sur_' + id)) + '</h2><p>' + esc(t('surDesc_' + id)) + '</p>' +
        (mine(s.p)
          ? '<div class="win-actions"><button type="button" class="primary big" id="surpriseDone">' + esc(t('continue')) + '</button></div>'
          : '<p class="q-watch">' + esc(t('waitingFor', { name: nameOf(s.p) })) + '</p>');
    }
    var body = $('surpriseBody');
    body.className = 'modal surprise-modal ' + (s.step === 'box' ? 'boxing' : 'open ' + s.e.kind);
    body.innerHTML = html;
  }

  function closeSurprise() {
    var s = state && state.surprise;
    if (!s || s.step !== 'open' || !mine(s.p)) return;
    act({ type: 'surpriseDone', p: s.p.idx });
  }

  function applySurpriseDone() {
    var s = state.surprise;
    state.surprise = null;
    $('surpriseOverlay').classList.add('hidden');
    s.resolve();
  }


  // ------------------------------------------------------------ earthquake
  // The board shakes for a while, then every other pawn is thrown 1–3 houses
  // either way, one at a time and slowly, with a "+2" / "−3" tag over it, so
  // everyone can follow who went where.
  async function earthquake(p) {
    S.play('quake');
    log('msg_quake', { name: nameOf(p) }, { toast: true, kind: 'bad' });
    var area = $('boardArea');
    retrigger(area, 'quaking');
    var moves = R.quakeMoves(state.players, p.idx, state.rand);
    state.players.forEach(function (o) { if (o !== p && o.shield) blocked(o); });
    await sleep(reduceMotion ? 50 : 1600);
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i], o = state.players[m.idx];
      var d = m.to - m.from;
      flashCell(m.from, 'boom');
      moveTag(o, (d > 0 ? '+' : '−') + Math.abs(d), d > 0 ? 'up' : 'down');
      log('msg_quakeMove', { name: nameOf(o), n: Math.abs(d), from: m.from, to: m.to, dir: d > 0 ? { pt: 'a frente', en: 'forward' } : { pt: 'trás', en: 'back' } }, { kind: d > 0 ? 'good' : 'bad' });
      S.play(d > 0 ? 'whoosh' : 'slide');
      await slideTo(o, m.to, 'quaked', 1500);
      flashCell(m.to);
      await sleep(reduceMotion ? 50 : 450);
    }
    await sleep(reduceMotion ? 50 : 900);
    area.classList.remove('quaking');
    renderPlayers();
  }

  /** A short "+2" / "−3" label that floats up from a pawn. */
  function moveTag(p, text, kind) {
    var tok = tokenEl(p);
    if (!tok) return;
    var tag = document.createElement('span');
    tag.className = 'move-tag ' + kind;
    tag.textContent = text;
    tok.appendChild(tag);
    setTimeout(function () { tag.remove(); }, 2200);
  }

  // ------------------------------------------------------------ trap pick
  function startTrapPick() {
    closePowers();
    state.phase = 'trap';
    $('trapBanner').classList.remove('hidden');
    renderBoard();
    updateRollBtn();
  }
  function endTrapPick() {
    if (!state || state.phase !== 'trap') return;
    state.phase = 'roll';
    $('trapBanner').classList.add('hidden');
    renderBoard();
    updateRollBtn();
  }
  function onBoardClick(e) {
    if (!state || state.phase !== 'trap') return;
    var cell = e.target.closest('.cell');
    if (!cell) return;
    var h = +cell.dataset.house;
    if (!R.canPlaceTrap(h, state.traps, state.layout)) return;
    state.powerView = { pick: 'trapTopic', house: h };
    renderPowers();
    $('powerOverlay').classList.remove('hidden');
    $('powerBody').querySelector('.topic-pick').focus();
  }

  // ------------------------------------------------------------------ duel
  // One device: the challenged player answers first while the challenger looks
  // away, then the challenger. The fastest right answer wins.
  function runDuel(me, tg) {
    S.play('duel');
    log('msg_duel', { name: nameOf(me), target: nameOf(tg) }, { toast: true, kind: 'warn' });
    var duelTopics = Math.min(me.age, tg.age) >= R.TECH_MIN_AGE ? state.topicList : R.TOPICS;
    var topic = duelTopics[Math.floor(state.rand() * duelTopics.length)];
    // Both answer the same question: it is pitched at the easier difficulty and
    // the younger player's age, with the younger player's time.
    // Duels are always picked from four answers, so Savant duels at Genius.
    var level = Math.min(4, me.level, tg.level);
    var age = Math.min(me.age, tg.age);
    var q = state.dealer.next(topic, level, age);
    return new Promise(function (resolve) {
      // Online both answer at once, each on their own device.
      state.duel = { q: q, level: level, seconds: R.questionSeconds(0, age), me: me, tg: tg, order: [tg, me], turn: 0, step: state.online ? 'answer' : 'pass', answers: [], resolve: resolve };
      awaitInput();
      duelClock = null;
      renderDuel();
      $('duelOverlay').classList.remove('hidden');
      var f = $('duelReady') || $('duelBody').querySelector('[data-dopt]:not(:disabled)');
      if (f) f.focus();
    });
  }

  // This device's duel clock: when the question appeared here, and when its time runs out.
  var duelClock = null;
  function duelAnswerer() {
    var d = state.duel;
    if (!state.online) return d.order[d.turn];
    // Online: the duelist on this device who still has to answer.
    for (var k = 0; k < 2; k++) if (!d.answers[k] && mine(d.order[k])) return d.order[k];
    return null;
  }

  function renderDuel() {
    var d = state && state.duel;
    if (!d) return;
    var q = d.q;
    var html = '<div class="duel-head"><span class="duel-title">⚔️ ' + esc(t('duelTitle')) + '</span>' +
      '<span class="duel-vs">' + avatarHtml(d.me.avatar, d.me.color, 'mini') + '<b>VS</b>' + avatarHtml(d.tg.avatar, d.tg.color, 'mini') + '</span></div>';
    if (d.step === 'pass') {
      var who = d.order[d.turn], other = d.order[1 - d.turn];
      html += '<div class="duel-pass" style="--pc:' + who.color + '">' + avatarHtml(who.avatar, who.color, 'idle') +
        '<p class="duel-sub">' + esc(t('duelVs', { name: nameOf(d.me), target: nameOf(d.tg) })) + '</p>' +
        '<p class="duel-hide">' + esc(t('duelPass', { name: nameOf(who), other: nameOf(other) })) + '</p>' +
        '<button type="button" class="primary big" id="duelReady">' + esc(t('duelReady', { name: nameOf(who) })) + '</button></div>';
    } else if (d.step === 'answer') {
      var p = duelAnswerer();
      var waitingFor = d.order.filter(function (o, k) { return !d.answers[k]; });
      html += '<div class="q-head"><span class="topic-badge topic-' + q.topic + '">' + esc(topicLabel(q)) + '</span>' +
        '<span class="diff-badge lvl-' + d.level + '">' + esc(t('diff_' + d.level)) + '</span></div>' +
        '<div class="q-timer" id="dTimer"><span class="q-timer-bar"></span><b class="q-timer-num" id="dTimerNum"></b></div>' +
        (p ? '<div class="q-player">' + avatarHtml(p.avatar, p.color, 'mini idle') + '<span>' + esc(nm(p)) + '</span></div>'
          : '<p class="q-watch">' + esc(t('duelWaiting', { names: waitingFor.map(nm).join(' · ') })) + '</p>') +
        '<p class="q-text">' + esc(q.q[lang]) + '</p><div class="q-options">';
      q.options.forEach(function (o, i) {
        html += '<button type="button" class="q-opt" data-dopt="' + i + '"' + (p ? '' : ' disabled') + '><span class="key">' + (i + 1) + '</span><span>' + esc(o[lang]) + '</span></button>';
      });
      html += '</div>';
    } else {
      html += '<p class="q-text">' + esc(q.q[lang]) + '</p><p class="duel-answer">✓ ' + esc(q.options[q.correct][lang]) + '</p><ul class="duel-results">';
      d.order.forEach(function (p, k) {
        var a = d.answers[k];
        html += '<li class="' + (a.correct ? 'good' : 'bad') + (d.winner === p ? ' winner' : '') + '" style="--pc:' + p.color + '">' + avatarHtml(p.avatar, p.color, 'mini') +
          '<span class="dr-name">' + esc(nm(p)) + '</span><span class="dr-ans">' + (a.correct ? '✓ ' : '✗ ') +
          esc(a.choice < 0 ? t('duelNoAnswer') : q.options[a.choice][lang]) + '</span><span class="dr-time">' + (a.ms / 1000).toFixed(1) + ' s</span></li>';
      });
      html += '</ul><p class="duel-verdict">' + esc(d.winner
        ? t('msg_duelWin', { winner: nameOf(d.winner), loser: nameOf(d.loser) })
        : t('msg_duelDraw')) + '</p><div class="power-foot">' + (mine(d.me)
          ? '<button type="button" class="primary big" id="duelDone">' + esc(t('continue')) + '</button>'
          : '<p class="q-watch">' + esc(t('waitingFor', { name: nameOf(d.me) })) + '</p>') + '</div>';
    }
    $('duelBody').innerHTML = html;
    if (d.step === 'answer') {
      var who = duelAnswerer();
      if (!duelClock || duelClock.who !== who) {
        duelClock = { who: who, start: performance.now(), end: Date.now() + d.seconds * 1000 };
      }
      // Re-rendering (another answer came in, the language changed) keeps the clock going.
      startTimer($('dTimer'), $('dTimerNum'), function () { duelAnswer(-1); }, d.seconds, duelClock.end);
    }
  }

  function duelAnswer(i) {
    var d = state && state.duel;
    if (!d || d.step !== 'answer') return;
    var p = duelAnswerer();
    if (!p || !duelClock || duelClock.sent) return;
    duelClock.sent = true;
    act({ type: 'duelAnswer', p: p.idx, i: i, ms: i < 0 ? d.seconds * 1000 : Math.round(performance.now() - duelClock.start) });
  }

  function applyDuelAnswer(a) {
    var d = state.duel;
    var k = d.order.indexOf(state.players[a.p]);
    var i = a.i;
    d.answers[k] = { choice: i, correct: i === d.q.correct, ms: i < 0 ? d.seconds * 1000 : Math.max(0, Math.min(d.seconds * 1000, +a.ms || 0)) };
    if (!state.online && d.turn === 0) {
      d.turn = 1;
      d.step = 'pass';
      stopTimer();
    } else if (d.answers[0] && d.answers[1]) {
      stopTimer();
      d.step = 'result';
      awaitInput();
      var w = R.duelWinner(d.answers[0], d.answers[1]);
      d.winner = w === 'a' ? d.order[0] : w === 'b' ? d.order[1] : null;
      d.loser = w === 'a' ? d.order[1] : w === 'b' ? d.order[0] : null;
    }
    if (d.step === 'answer' && duelClock && duelClock.who && mine(duelClock.who) && d.answers[d.order.indexOf(duelClock.who)]) {
      // This device's duelist has answered; the other one is still thinking.
      duelClock = { who: null, start: 0, end: duelClock.end };
    }
    renderDuel();
    var focus = $('duelReady') || $('duelDone');
    if (focus) focus.focus();
    if (d.winner) burstAt(document.querySelector('.duel-results .winner'), ['#ffd54f', '#ffffff', d.winner.color], 24, 110);
    // No sound for each answer (the other player would hear if it was right); only the result.
    if (d.step === 'result') S.play(d.winner ? 'yay' : 'boing');
  }

  async function finishDuel() {
    var d = state.duel;
    state.duel = null;
    duelClock = null;
    $('duelOverlay').classList.add('hidden');
    if (d.loser) {
      log('msg_duelWin', { winner: nameOf(d.winner), loser: nameOf(d.loser) }, { toast: true, kind: 'bad' });
      await slideTo(d.loser, Math.max(0, d.loser.pos - R.DUEL_PENALTY), 'retreat', 750);
      await settle(d.loser);
    } else {
      log('msg_duelDraw', {}, { toast: true, kind: 'warn' });
    }
    d.resolve();
  }

  function onDuelClick(e) {
    var d = state && state.duel;
    if (!d) return;
    var b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'duelReady') {
      d.step = 'answer';
      duelClock = null;
      renderDuel();
      var first = $('duelBody').querySelector('[data-dopt]');
      if (first) first.focus();
    } else if (b.dataset.dopt != null) {
      duelAnswer(+b.dataset.dopt);
    } else if (b.id === 'duelDone') {
      if (mine(d.me)) act({ type: 'duelDone' });
    }
  }

  // ----------------------------------------------------------------- steal
  // After a wrong answer the next player may spend ⚡ to answer the same question.
  async function trySteal(loser, q, gain) {
    var thief = state.players[(loser.idx + 1) % state.players.length];
    if (thief === loser || gain <= 0 || thief.energy < R.POWERS.steal.cost) return;
    S.play('sneaky');
    var yes = await new Promise(function (resolve) {
      state.stealOffer = { loser: loser, thief: thief, gain: gain, resolve: resolve };
      awaitInput();
      renderSteal();
      $('stealOverlay').classList.remove('hidden');
      if ($('stealYes')) $('stealYes').focus();
    });
    if (!yes) return;
    thief.energy -= R.POWERS.steal.cost;
    renderPlayers();
    // Same question, but the answers move around: the thief can't just remember where the right one was.
    // A Savant's question is typed only if the thief is a Savant too.
    var ok = await showQuestion(Q.reshuffle(q, state.rand), thief, Math.min(q.level, R.levelCap(thief.level)), R.questionSeconds(0, thief.age), 0, true);
    if (!ok) {
      thief.wrong++;
      log('msg_stealMiss', { name: nameOf(thief) }, { toast: true, kind: 'bad' });
      return;
    }
    log('msg_steal', { name: nameOf(thief), n: gain }, { toast: true, kind: 'good' });
    await walk(thief, R.buildPath(thief.pos, gain));
    if (thief.pos === R.BOARD_SIZE) return win(thief);
    await settle(thief);
  }

  function renderSteal() {
    var o = state && state.stealOffer;
    if (!o) return;
    $('stealBody').innerHTML = '<div class="steal-avatar">' + avatarHtml(o.thief.avatar, o.thief.color, 'idle') + '</div>' +
      '<h2>🕵️ ' + esc(t('stealTitle')) + '</h2>' +
      '<p>' + esc(t('stealText', { loser: nameOf(o.loser), name: nameOf(o.thief), n: o.gain })) + '</p>' +
      (mine(o.thief)
        ? '<div class="win-actions"><button type="button" class="primary big" id="stealYes">' + esc(t('stealYes')) + '</button>' +
          '<button type="button" class="ghost" id="stealNo">' + esc(t('stealNo')) + '</button></div>'
        : '<p class="q-watch">' + esc(t('waitingFor', { name: nameOf(o.thief) })) + '</p>');
  }

  function answerSteal(yes) {
    var o = state && state.stealOffer;
    if (!o || !mine(o.thief)) return;
    act({ type: 'steal', p: o.thief.idx, yes: !!yes });
  }

  function applySteal(yes) {
    var o = state.stealOffer;
    state.stealOffer = null;
    $('stealOverlay').classList.add('hidden');
    o.resolve(yes);
  }

  // ---------------------------------------------------------------- drawer
  function openDrawer() {
    if (!state) return;
    renderPlayers();
    $('drawer').classList.remove('hidden');
    $('drawerClose').focus();
  }
  function closeDrawer() {
    if ($('drawer').classList.contains('hidden')) return;
    $('drawer').classList.add('hidden');
    $('moreBtn').focus();
  }

  // --------------------------------------------------------------- about
  var SITE = 'https://www.pedrovicente.pt';
  var COUNTS = null;
  /** The About tab: who made the game, links, and how many questions each topic can ask. */
  function renderAbout() {
    if (!COUNTS && Q.questionCounts) COUNTS = Q.questionCounts();
    var base = SITE + (lang === 'pt' ? '/pt' : '');
    var fmt = function (n) { return Number(n).toLocaleString(lang === 'pt' ? 'pt-PT' : 'en-GB'); };
    var rows = '';
    var total = 0;
    ['math', 'history', 'science', 'portuguese', 'english', 'french', 'music', 'tech'].forEach(function (tp) {
      var c = COUNTS && COUNTS[tp];
      if (!c) return;
      total += c.total;
      var subs = Object.keys(c.subs).map(function (k) { return SUB_ICON[k] + ' ' + esc(t('topic_' + k)) + ': ' + fmt(c.subs[k]); }).join(' · ');
      rows += '<li><span class="chip topic-' + tp + '">' + TOPIC_ICON[tp] + '</span><span class="count-name">' + esc(t('topic_' + tp)) +
        (subs ? '<small>' + subs + '</small>' : '') + '</span><b class="count-num">' + fmt(c.total) + '</b></li>';
    });
    $('aboutPanel').innerHTML =
      '<h2>Pensatempo</h2>' +
      '<p>' + esc(t('aboutIntro')) + '</p>' +
      '<p class="about-by">' + esc(t('aboutMadeBy')) + ' <b>Guilherme Vicente</b> &amp; <b>Pedro Vicente</b></p>' +
      '<div class="about-links">' +
        '<a class="btn ghost" href="' + base + '/my-games" target="_blank" rel="noopener">🎮 ' + esc(t('aboutMyGames')) + '</a>' +
        '<a class="btn primary donate" href="' + base + '/donate" target="_blank" rel="noopener">❤️ ' + esc(t('aboutDonate')) + '</a>' +
      '</div>' +
      '<p class="about-site"><a href="' + base + '" target="_blank" rel="noopener">pedrovicente.pt</a></p>' +
      '<h3>' + esc(t('aboutQuestions')) + '</h3>' +
      '<ul class="count-list">' + rows + '</ul>' +
      '<p class="count-total">' + esc(t('aboutTotal')) + ' <b>' + fmt(total) + '</b></p>' +
      '<p class="count-note">' + esc(t('aboutCountNote')) + '</p>';
  }
  function showAboutTab(tab) {
    document.querySelectorAll('#aboutOverlay .tab').forEach(function (b) {
      var on = b.dataset.tab === tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on);
      b.tabIndex = on ? 0 : -1;
    });
    $('aboutPanel').classList.toggle('hidden', tab !== 'about');
    $('rulesBody').classList.toggle('hidden', tab !== 'rules');
  }

  // ------------------------------------------------------------ language
  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) { el.title = t(el.dataset.i18nTitle); });
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.lang === lang);
      b.setAttribute('aria-pressed', b.dataset.lang === lang);
    });
    $('rulesBody').innerHTML = t('rulesHtml');
    renderAbout();
    renderSoundButtons();
    renderFullscreenBtn();
    renderSetup();
    if (!$('scoresOverlay').classList.contains('hidden')) renderScores(state && state.result && state.result.entry);
    if (state) {
      renderBoard();
      layoutTokens(true);
      renderLegend();
      renderLog();
      renderPanel();
      renderQuestion();
      renderWin();
      if (!$('powerOverlay').classList.contains('hidden')) renderPowers();
      renderDuel();
      renderSteal();
    }
  }

  // ---------------------------------------------------------------- sound
  function renderSoundButtons() {
    [['musicBtn', S.music, 'music'], ['sfxBtn', S.sfx, 'sfx']].forEach(function (b) {
      var el = $(b[0]);
      if (!el) return;
      el.classList.toggle('off', !b[1]);
      el.setAttribute('aria-pressed', String(b[1]));
      var label = t(b[2] + (b[1] ? 'On' : 'Off'));
      el.title = label;
      el.setAttribute('aria-label', label);
    });
    $('sfxBtn').textContent = S.sfx ? '🔊' : '🔇';
  }

  function setLang(l) {
    lang = l;
    try { localStorage.setItem('pensa-lang', l); } catch (e) { /* ignore */ }
    applyLang();
  }

  // ----------------------------------------------------------------- wiring
  // ------------------------------------------------------------ quit/pause
  // The top-right button: pause the game (online, for everyone) or quit it.
  var paused = null; // { by: name, timer: saved question clock, autoClose, at }

  function myName() {
    if (!state || !state.online || !net) return null;
    var me = state.players.filter(function (p) { return mine(p); })[0];
    return me ? nm(me) : null;
  }

  function openQuit() {
    if (!state || state.winner) { goToSetup(); return; }
    var online = state.online && net;
    var note = online ? (net.isHost ? t('quitHostText') : t('quitGuestText')) : t('quitText');
    $('quitBody').innerHTML = '<div class="fs-icon" aria-hidden="true">⏸</div><h2>' + esc(t('quitTitle')) + '</h2>' +
      '<p>' + esc(note) + '</p><div class="win-actions">' +
      '<button type="button" class="primary big" id="quitPause">⏸ ' + esc(t('pauseGame')) + '</button>' +
      '<button type="button" class="ghost" id="quitQuit">🚪 ' + esc(t('quitGame')) + '</button>' +
      '<button type="button" class="ghost" id="quitCancel">' + esc(t('cancel')) + '</button></div>';
    $('quitOverlay').classList.remove('hidden');
    $('quitPause').focus();
  }
  function closeQuit() { $('quitOverlay').classList.add('hidden'); }

  /** Stop the question (or duel) clock, keeping the time left. */
  function holdTimers() {
    if (!paused) return;
    if (qTimer) {
      paused.timer = { box: qTimer.box, num: qTimer.num, onExpire: qTimer.onExpire, total: qTimer.total, left: Math.max(0, qTimer.end - Date.now()) };
      stopTimer();
    }
    if (autoTimer) { paused.autoClose = true; stopAutoClose(); }
  }

  /**
   * Pause or resume. `by`: who paused (a name). `fromNet`: this came from
   * another device, so don't send it back out.
   */
  function setPaused(on, by, fromNet) {
    if (!state || state.winner) on = false;
    if (on && !paused) {
      paused = { by: by || null, at: Date.now(), timer: null, autoClose: false };
      holdTimers();
      renderPause();
      $('pauseOverlay').classList.remove('hidden');
      $('pauseResume').focus();
      if (window.PensaWake) PensaWake.want('game', false); // let the screen sleep while paused
    } else if (!on && paused) {
      var p = paused;
      paused = null;
      $('pauseOverlay').classList.add('hidden');
      var shift = Date.now() - p.at;
      // Duel times are measured on this device: the pause doesn't count.
      if (duelClock) { duelClock.start += shift; duelClock.end += shift; }
      if (p.timer) startTimer(p.timer.box, p.timer.num, p.timer.onExpire, p.timer.total, Date.now() + p.timer.left);
      if (p.autoClose && state && state.question && state.question.answered != null) startAutoClose();
      if (window.PensaWake && state) PensaWake.want('game', true);
    } else if (on && paused) {
      return;
    }
    if (!fromNet && state && state.online && net && net.pause) net.pause(on);
  }

  function renderPause() {
    if (!paused) return;
    $('pauseBody').innerHTML = '<div class="fs-icon" aria-hidden="true">⏸</div><h2>' + esc(t('pausedTitle')) + '</h2>' +
      (paused.by ? '<p>' + esc(t('pausedBy', { name: paused.by })) + '</p>' : '') +
      '<div class="win-actions"><button type="button" class="primary big" id="pauseResume">▶ ' + esc(t('resumeGame')) + '</button></div>';
  }

  function goToSetup() {
    if (paused) { paused = null; $('pauseOverlay').classList.add('hidden'); }
    closeQuit();
    stopAutoClose();
    if (window.PensaWake) PensaWake.want('game', false);
    if (state && state.online && net && net.leave) net.leave();
    state = null;
    duelClock = null;
    $('game').classList.add('hidden');
    $('setup').classList.remove('hidden');
    document.body.classList.remove('in-game');
    closeDrawer();
    $('newGameBtn').classList.add('hidden');
    $('winOverlay').classList.add('hidden');
    $('questionOverlay').classList.add('hidden');
    ['powerOverlay', 'stealOverlay', 'duelOverlay'].forEach(function (id) { $(id).classList.add('hidden'); });
    $('trapBanner').classList.add('hidden');
    stopTimer();
    currentTheme = null;
    setTheme('default');
    renderSetup();
  }

  function init() {
    $('countPicker').addEventListener('click', onSetupClick);
    $('playerRows').addEventListener('click', onSetupClick);
    $('playerRows').addEventListener('input', onSetupInput);
    $('playerRows').addEventListener('change', onSetupInput);
    $('playerRows').addEventListener('scroll', onRowsScroll, { passive: true });
    $('playerRows').addEventListener('keydown', function (e) {
      // Enter in a name moves on to the next player.
      if (e.key !== 'Enter' || e.target.dataset.nameFor == null) return;
      e.preventDefault();
      var i = +e.target.dataset.nameFor;
      if (i < setup.count - 1) {
        goToSlide(Math.max(slide, i + 2 - perView()));
        var next = $('playerRows').querySelector('[data-name-for="' + (i + 1) + '"]');
        if (next) next.focus({ preventScroll: true });
      } else {
        $('startBtn').focus();
      }
    });
    $('prevPlayer').addEventListener('click', function () { goToSlide(slide - 1); });
    $('nextPlayer').addEventListener('click', function () { goToSlide(slide + 1); });
    $('playerDots').addEventListener('click', function (e) {
      var b = e.target.closest('[data-slide]');
      if (b) goToSlide(+b.dataset.slide);
    });
    $('startBtn').addEventListener('click', onStart);
    $('fsOverlay').addEventListener('click', function (e) {
      if (e.target.id === 'fsGo') closeFsPrompt(true);
      else if (e.target.id === 'fsSkip' || e.target === this) closeFsPrompt(false);
    });
    $('rollBtn').addEventListener('click', onRoll);
    $('qOptions').addEventListener('click', function (e) {
      var k = e.target.closest('[data-pad]');
      if (k) { padKey(k.dataset.pad); return; }
      var b = e.target.closest('[data-opt]');
      if (b) answer(+b.dataset.opt);
    });
    $('qContinue').addEventListener('click', closeQuestion);
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.dataset.lang); });
    });
    $('moreBtn').addEventListener('click', openDrawer);
    $('powerBtn').addEventListener('click', openPowers);
    $('powerOverlay').addEventListener('click', onPowerClick);
    $('board').addEventListener('click', onBoardClick);
    $('trapCancel').addEventListener('click', endTrapPick);
    $('duelOverlay').addEventListener('click', onDuelClick);
    $('surpriseOverlay').addEventListener('click', function (e) {
      if (e.target.id === 'surpriseDone') closeSurprise();
    });
    $('stealOverlay').addEventListener('click', function (e) {
      if (e.target.id === 'stealYes') answerSteal(true);
      else if (e.target.id === 'stealNo') answerSteal(false);
    });
    $('drawerClose').addEventListener('click', closeDrawer);
    $('drawer').addEventListener('click', function (e) { if (e.target === this) closeDrawer(); });
    $('fsBtn').addEventListener('click', goFullscreen);
    document.addEventListener('fullscreenchange', renderFullscreenBtn);
    document.addEventListener('webkitfullscreenchange', renderFullscreenBtn);
    window.addEventListener('resize', renderFullscreenBtn);
    $('scoresBtn').addEventListener('click', openScores);
    $('winScoresBtn').addEventListener('click', openScores);
    $('winOverlay').addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('#worldSendBtn')) sendToWorld();
    });
    $('scoresOverlay').addEventListener('click', function (e) {
      var tab = e.target.closest && e.target.closest('[data-tab]');
      if (tab) {
        scoresTab = tab.dataset.tab;
        if (scoresTab === 'world') loadWorld();
        else renderScores(state && state.result && state.result.entry);
        return;
      }
      if (e.target === this || e.target.id === 'scoresClose') closeScores();
      else if (e.target.id === 'scoresClear' && window.confirm(t('confirmClearScores'))) {
        try { localStorage.removeItem(SCORES_KEY); } catch (err) { /* ignore */ }
        renderScores();
      }
    });
    $('musicBtn').addEventListener('click', function () { S.setMusic(!S.music); });
    $('sfxBtn').addEventListener('click', function () { S.setSfx(!S.sfx); });
    S.onChange(renderSoundButtons);
    $('aboutBtn').addEventListener('click', function () { showAboutTab('about'); $('aboutOverlay').classList.remove('hidden'); $('aboutClose').focus(); });
    $('aboutClose').addEventListener('click', function () { $('aboutOverlay').classList.add('hidden'); });
    $('aboutOverlay').addEventListener('click', function (e) { if (e.target === this) this.classList.add('hidden'); });
    document.querySelectorAll('#aboutOverlay .tab').forEach(function (b) {
      b.addEventListener('click', function () { showAboutTab(b.dataset.tab); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { var to = b.dataset.tab === 'about' ? 'rules' : 'about'; showAboutTab(to); $(to === 'about' ? 'aboutTabAbout' : 'aboutTabRules').focus(); }
      });
    });
    $('newGameBtn').addEventListener('click', openQuit);
    $('quitOverlay').addEventListener('click', function (e) {
      var id = e.target.closest && (e.target.closest('button') || {}).id;
      if (id === 'quitPause') { closeQuit(); setPaused(true, myName()); }
      else if (id === 'quitQuit') goToSetup();
      else if (id === 'quitCancel' || e.target === this) closeQuit();
    });
    $('pauseOverlay').addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('#pauseResume')) setPaused(false);
    });
    $('playAgainBtn').addEventListener('click', goToSetup);
    $('rematchBtn').addEventListener('click', function () {
      // Players the host took out stay out of the rematch.
      var players = state.players.filter(function (p) { return !p.out; }).map(function (p) { return { name: p.name, avatar: p.avatar, color: p.color, level: p.level, age: p.age, owner: p.owner }; });
      if (state.online) { if (net && net.isHost) net.rematch(players); }
      else newGame(players);
    });

    document.addEventListener('keydown', function (e) {
      if (e.target.tagName === 'INPUT') return;
      if (paused) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPaused(false); }
        return;
      }
      if (!$('quitOverlay').classList.contains('hidden')) {
        if (e.key === 'Escape') closeQuit();
        return;
      }
      if (!$('drawer').classList.contains('hidden')) {
        if (e.key === 'Escape') closeDrawer();
        return;
      }
      if (!$('fsOverlay').classList.contains('hidden')) {
        if (e.key === 'Escape') closeFsPrompt(false);
        return;
      }
      if (!$('scoresOverlay').classList.contains('hidden')) {
        if (e.key === 'Escape') closeScores();
        return;
      }
      if (!$('aboutOverlay').classList.contains('hidden')) {
        if (e.key === 'Escape') $('aboutOverlay').classList.add('hidden');
        return;
      }
      if (!$('powerOverlay').classList.contains('hidden')) {
        if (e.key === 'Escape') { if (state.phase === 'trap') endTrapPick(); closePowers(); }
        return;
      }
      if (state && state.phase === 'trap') {
        if (e.key === 'Escape') endTrapPick();
        return;
      }
      if (state && state.duel) {
        if (state.duel.step === 'answer' && /^[1-4]$/.test(e.key)) { e.preventDefault(); duelAnswer(+e.key - 1); }
        return;
      }
      if (state && state.stealOffer) return;
      if (state && state.surprise) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); closeSurprise(); }
        return;
      }
      if (state && state.question) {
        if (state.question.answered != null) return;
        if (state.question.typed != null) {
          // A keyboard works too: digits, Backspace, Enter.
          var key = /^[0-9]$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'back' : e.key === 'Enter' ? 'ok' : null;
          if (key && !(key === 'ok' && e.target.tagName === 'BUTTON' && e.target.dataset.pad == null)) { e.preventDefault(); padKey(key); }
          return;
        }
        if (/^[1-4]$/.test(e.key)) { e.preventDefault(); answer(+e.key - 1); }
        return;
      }
      if (state && state.phase === 'roll' && mine(cur()) && (e.key === ' ' || e.key === 'Enter') && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        onRoll();
      }
    });

    var resizeTimer;
    function onResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (!state) { goToSlide(slide, true); return; }
        if (fitBoard()) renderBoard();
        else drawRoad();
        layoutTokens(true);
      }, 80);
    }
    window.addEventListener('resize', onResize);
    if (window.ResizeObserver) new ResizeObserver(onResize).observe($('boardArea'));

    setTheme('default');
    applyLang();
  }

  // Exposed for online play (js/online.js) and automated tests.
  window.PensaGame = {
    get state() { return state; },
    setLang: setLang,
    t: t,
    lang: function () { return lang; },
    esc: esc,
    avatarHtml: avatarHtml,
    ageLabel: ageLabel,
    ageField: ageField,
    diffButtons: diffButtons,
    showLevel: showLevel,
    suggestFullscreen: suggestFullscreen,
    /** Pause/resume from another device (online). */
    setPaused: function (on, by) { setPaused(on, by, true); },
    get paused() { return !!paused; },
    /** Online glue: { me, isHost, replaying, request(a), onTurnEnd(n, h), rematch(players), leave() }. */
    attachNet: function (n) { net = n; },
    /** Start an online game: same seed and players on every device. */
    startOnline: function (players, seed) { newGame(players, { seed: seed, online: true }); },
    actionStatus: actionStatus,
    applyAction: applyAction,
    hash: hash,
    goToSetup: goToSetup,
    /** The setup card of player i (used by the online lobby for this device's player). */
    setupPlayer: function (i) { return setup.players[i]; },
    // Redraw everything (after a test changed the state directly, or after catching up online).
    refresh: function () { if (state) { layoutTokens(true); renderPlayers(); renderPanel(); renderQuestion(); renderDuel(); renderSteal(); renderWin(); } }
  };

  init();
})();
