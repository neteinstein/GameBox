/* Pensatempo — pure game rules (no DOM). Usable in the browser and in Node tests. */
(function (root) {
  'use strict';

  var BOARD_SIZE = 75;
  var COLLISION_HOUSE = 25;
  var TELEPORT_HOUSE = 21;
  // A right answer earns another roll, at most this many times in a row.
  var MAX_BONUS_ROLLS = 3;
  // Seconds to answer a question; running out counts as a wrong answer.
  var QUESTION_SECONDS = 30;
  // Each extra roll in a streak of right answers gets a harder question with less time.
  var STREAK_SECONDS_STEP = 5;
  var MIN_SECONDS = 15;

  // Special houses. These replace the question for that house.
  var SPECIAL = {
    7: { type: 'teleport', to: TELEPORT_HOUSE },
    10: { type: 'skip', turns: 1 },
    12: { type: 'teleport', to: TELEPORT_HOUSE },
    13: { type: 'advance', by: 2 },
    27: { type: 'again' },
    55: { type: 'advance', by: 1 },
    73: { type: 'teleport', to: TELEPORT_HOUSE }
  };

  var TOPICS = ['math', 'history', 'science', 'portuguese', 'english', 'french', 'music'];
  // Tech squares only appear when at least one player is this old or older.
  var TECH_MIN_AGE = 16;
  /** The topics on the board for these player ages: Tech joins when someone is 16 or over. */
  function topicsFor(ages) {
    return (ages || []).some(function (a) { return a >= TECH_MIN_AGE; }) ? TOPICS.concat('tech') : TOPICS.slice();
  }

  // A board layout: where the special houses are, where the portals lead and
  // which house is the refuge players are sent to after a collision.
  // CLASSIC is the original board; every game gets a new one from makeLayout().
  var CLASSIC = { special: SPECIAL, teleport: TELEPORT_HOUSE, refuge: COLLISION_HOUSE };

  /**
   * A new random layout: 3 portals, a +2, a +1, a "play again" and a "miss a
   * turn" house, a portal destination and a refuge. Portals never sit on or next
   * to the destination; at least one portal sends players back and one forward;
   * an advance never lands on another special house.
   */
  function makeLayout(rand) {
    rand = rand || Math.random;
    function between(a, b) { return a + Math.floor(rand() * (b - a + 1)); }
    for (var attempt = 0; attempt < 500; attempt++) {
      var teleport = between(15, 40);
      var refuge = between(18, 36);
      if (Math.abs(refuge - teleport) < 3) continue;
      var taken = {};
      taken[teleport] = taken[refuge] = true;
      var special = {};
      var ok = true;
      function place(sp, min, max) {
        for (var t = 0; t < 200; t++) {
          var h = between(min, max);
          if (taken[h] || taken[h - 1] || taken[h + 1]) continue;
          if (sp.type === 'advance' && (taken[h + sp.by] || h + sp.by >= BOARD_SIZE)) continue;
          special[h] = sp;
          taken[h] = true;
          if (sp.type === 'advance') taken[h + sp.by] = true;
          return;
        }
        ok = false;
      }
      place({ type: 'teleport', to: teleport }, 3, teleport - 4);
      place({ type: 'teleport', to: teleport }, teleport + 15, BOARD_SIZE - 2);
      place({ type: 'teleport', to: teleport }, 3, BOARD_SIZE - 2);
      place({ type: 'advance', by: 2 }, 5, 40);
      place({ type: 'advance', by: 1 }, 35, 70);
      place({ type: 'again' }, 10, 60);
      place({ type: 'skip', turns: 1 }, 4, 60);
      if (ok) return { special: special, teleport: teleport, refuge: refuge };
    }
    return CLASSIC;
  }

  /**
   * Houses visited, one per step, when moving `roll` steps from `pos`.
   * Going beyond 75 bounces back by the excess.
   */
  function buildPath(pos, roll) {
    var steps = [];
    var cur = pos;
    var dir = 1;
    for (var i = 0; i < roll; i++) {
      if (cur === BOARD_SIZE) dir = -1;
      cur += dir;
      steps.push(cur);
    }
    return steps;
  }

  function targetFor(pos, roll) {
    var raw = pos + roll;
    return raw > BOARD_SIZE ? BOARD_SIZE - (raw - BOARD_SIZE) : raw;
  }

  function bounced(pos, roll) {
    return pos + roll > BOARD_SIZE;
  }

  function specialAt(house, layout) {
    return (layout || CLASSIC).special[house] || null;
  }

  /**
   * When `moverIndex` settles on a house already taken by other players,
   * the players who were there first are sent to house 25.
   * House 0 (start) and house 25 itself are shared and never trigger this.
   */
  function collisionVictims(players, moverIndex, layout) {
    var pos = players[moverIndex].pos;
    if (pos === 0 || pos === (layout || CLASSIC).refuge) return [];
    var out = [];
    for (var i = 0; i < players.length; i++) {
      if (i !== moverIndex && players[i].pos === pos) out.push(i);
    }
    return out;
  }

  /** Random but balanced topic for every non-special house (1..75). */
  function assignTopics(rand, layout, list) {
    rand = rand || Math.random;
    list = list || TOPICS;
    var special = (layout || CLASSIC).special;
    var houses = [];
    for (var h = 1; h <= BOARD_SIZE; h++) if (!special[h]) houses.push(h);
    var pool = [];
    while (pool.length < houses.length) pool = pool.concat(list);
    pool = shuffle(pool.slice(0, houses.length), rand);
    var topics = {};
    houses.forEach(function (h, i) { topics[h] = pool[i]; });
    return topics;
  }

  function shuffle(arr, rand) {
    rand = rand || Math.random;
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /**
   * Difficulties: 1 Easy, 2 Medium, 3 Hard, 4 Genius, 5 Savant. Savant asks
   * Genius questions (a tier higher for younger players) and has maths answers
   * typed in instead of picked. Nothing else makes a question Savant: streaks,
   * traps and curses stop at Genius, and a Savant player stays Savant.
   */
  var MAX_LEVEL = 5;
  function levelCap(level) { return Math.max(4, Math.min(MAX_LEVEL, level || 1)); }

  /** Level of the next question in a streak: one harder per extra roll, at most Genius (Savant stays Savant). */
  function streakLevel(level, streak) {
    return Math.min(levelCap(level), level + streak);
  }

  /** Extra seconds for typing a maths answer on the number pad (Savant). */
  var TYPED_EXTRA_SECONDS = 15;

  /**
   * Extra seconds per question for young players, who read more slowly (or
   * have the question read to them): +15 up to 6 years, +10 up to 8, +5 up to 10.
   */
  function ageExtraSeconds(age) {
    if (age == null) return 0;
    return age <= 6 ? 15 : age <= 8 ? 10 : age <= 10 ? 5 : 0;
  }

  /** Seconds for the next question in a streak: 30, 25, 20, 15 (plus the age bonus). */
  function questionSeconds(streak, age) {
    return Math.max(MIN_SECONDS, QUESTION_SECONDS - STREAK_SECONDS_STEP * (streak || 0)) + ageExtraSeconds(age);
  }

  /** Whether a right answer earns another roll, given the bonus rolls already taken this turn. */
  function earnsBonusRoll(bonusSoFar) {
    return bonusSoFar < MAX_BONUS_ROLLS;
  }

  // ---------------------------------------------------------------- powers
  // Every right answer earns ⚡ energy (banked up to MAX_ENERGY). On their turn,
  // before rolling, a player can spend it on one power.
  var MAX_ENERGY = 10;
  var DUEL_RANGE = 6;
  var DUEL_PENALTY = 3;
  var POWERS = {
    duel: { cost: 1, target: 'player' },
    freeze: { cost: 1, target: 'player' },
    swap: { cost: 2, target: 'ahead' },
    hard: { cost: 1, target: 'player' },
    shield: { cost: 1, target: 'self' },
    trap: { cost: 1, target: 'square' },
    steal: { cost: 1, target: 'question' },
    quake: { cost: 2, target: 'all' },
    surprise: { cost: 3, target: 'surprise' },
    mama: { cost: 10, target: 'mama' }
  };
  /** The powers offered before rolling (Steal is offered after someone else's wrong answer). */
  var POWER_ORDER = ['duel', 'freeze', 'swap', 'hard', 'shield', 'trap', 'quake', 'surprise', 'mama'];

  function gainEnergy(energy) {
    return Math.min(MAX_ENERGY, energy + 1);
  }

  /** Players within DUEL_RANGE squares of `me` (either way). */
  function duelTargets(players, me) {
    var out = [];
    for (var i = 0; i < players.length; i++) {
      if (i !== me && Math.abs(players[i].pos - players[me].pos) <= DUEL_RANGE) out.push(i);
    }
    return out;
  }

  /** Anyone but me, and never the last player who was frozen. */
  function freezeTargets(players, me, lastFrozen) {
    var out = [];
    for (var i = 0; i < players.length; i++) if (i !== me && i !== lastFrozen) out.push(i);
    return out;
  }

  /** Anyone but me whose next question can still get harder. */
  function hardTargets(players, me) {
    var out = [];
    for (var i = 0; i < players.length; i++) if (i !== me && players[i].level < 4 && !players[i].hardNext) out.push(i);
    return out;
  }

  /** The player one place ahead of `me` in the race (the closest one in front), or null. */
  function swapTarget(players, me) {
    var best = null;
    for (var i = 0; i < players.length; i++) {
      if (i === me || players[i].pos <= players[me].pos) continue;
      if (best === null || players[i].pos < players[best].pos) best = i;
    }
    return best;
  }

  /** Traps go on ordinary question houses that have no trap yet. */
  function canPlaceTrap(house, traps, layout) {
    return house > 0 && house < BOARD_SIZE && !(layout || CLASSIC).special[house] && !(traps && traps[house]);
  }

  /**
   * Earthquake: every other player is thrown 1–3 houses forward or back,
   * staying between 0 and 74 (nobody is shaken onto the winning house).
   * Shielded players are skipped (their shield takes the hit). Returns
   * [{ idx, from, to }] for the players who moved.
   */
  var QUAKE_MAX = 3;
  function quakeMoves(players, me, rand) {
    rand = rand || Math.random;
    var out = [];
    players.forEach(function (p, i) {
      if (i === me || p.shield) return;
      var d = (1 + Math.floor(rand() * QUAKE_MAX)) * (rand() < 0.5 ? -1 : 1);
      var to = Math.max(0, Math.min(BOARD_SIZE - 1, p.pos + d));
      if (to === p.pos) to = Math.max(0, Math.min(BOARD_SIZE - 1, p.pos - d));
      if (to !== p.pos) out.push({ idx: i, from: p.pos, to: to });
    });
    return out;
  }

  // -------------------------------------------------------------- surprise
  /*
   * 🎁 Surprise (3 ⚡): nobody knows what it does until it is opened. One of
   * 20 secret outcomes, good, bad or just chaotic, picked at random among the
   * ones that make sense right now (no "swap with the leader" for the leader).
   * Squares never go past 74: a surprise can't win the game by itself.
   */
  var SURPRISES = {
    // Good for whoever opened it.
    rocket: 'good', extraTurn: 'good', refund: 'good', shield: 'good',
    freezeOthers: 'good', swapLeader: 'good', easyNext: 'good', doubleDice: 'good',
    // Bad for whoever opened it.
    banana: 'bad', sleep: 'bad', refuge: 'bad', hardNext: 'bad',
    giftOthers: 'bad', lastBoost: 'bad', smallDice: 'bad', swapLast: 'bad',
    // Chaos: shakes everything up.
    shuffle: 'chaos', quake: 'chaos', energyRain: 'chaos', allForward: 'chaos'
  };
  var SURPRISE_IDS = Object.keys(SURPRISES);
  var ROCKET = 6, BANANA = 4, LAST_BOOST = 5, ALL_FORWARD = 3;

  function clampPos(n) { return Math.max(0, Math.min(BOARD_SIZE - 1, n)); }
  function others(players, me) { return players.filter(function (p, i) { return i !== me; }); }
  function leaderOf(list) { return list.reduce(function (a, b) { return !a || b.pos > a.pos ? b : a; }, null); }
  function lastOf(list) { return list.reduce(function (a, b) { return !a || b.pos < a.pos ? b : a; }, null); }

  /** Surprises that would actually do something for player `me` right now. */
  function surpriseOptions(players, me, layout) {
    var p = players[me], rest = others(players, me);
    var refuge = (layout || CLASSIC).refuge;
    var lead = leaderOf(rest), last = lastOf(rest);
    var ok = {
      rocket: p.pos < BOARD_SIZE - 1,
      extraTurn: !p.extraTurn,
      refund: true,
      shield: !p.shield,
      freezeOthers: rest.length > 0,
      swapLeader: !!lead && lead.pos > p.pos,
      easyNext: p.level > 1 && !p.easyNext,
      doubleDice: !p.doubleDice && !p.smallDice,
      banana: p.pos > 0,
      sleep: true,
      refuge: p.pos > refuge,
      hardNext: !p.hardNext && p.level < 4,
      giftOthers: rest.some(function (o) { return o.energy < MAX_ENERGY; }),
      lastBoost: !!last && last.pos < BOARD_SIZE - 1,
      smallDice: !p.smallDice && !p.doubleDice,
      swapLast: !!last && last.pos < p.pos,
      shuffle: players.some(function (o) { return o.pos !== p.pos; }),
      quake: rest.length > 0,
      energyRain: true,
      allForward: players.some(function (o) { return o.pos < BOARD_SIZE - 1; })
    };
    return SURPRISE_IDS.filter(function (id) { return ok[id]; });
  }

  function pickSurprise(players, me, layout, rand) {
    rand = rand || Math.random;
    var opts = surpriseOptions(players, me, layout);
    return opts[Math.floor(rand() * opts.length)];
  }

  /**
   * What a surprise does, without touching the players:
   *   moves:  [{ idx, to }]   squares to move to, in order
   *   skip:   [idx]           players who miss their next turn
   *   energy: { idx: delta }  ⚡ won (capped at MAX_ENERGY by the caller)
   *   flags:  { name: true }  set on the player who opened it
   *   quake:  true            an earthquake (the game runs it as usual)
   * Attacks on other players (freezeOthers, the swaps) list them in `hits`
   * so the game can let a shield block them.
   */
  function surpriseEffect(id, players, me, layout, rand) {
    rand = rand || Math.random;
    var p = players[me], rest = others(players, me);
    var e = { id: id, kind: SURPRISES[id], moves: [], skip: [], energy: {}, flags: {}, hits: [] };
    function idx(o) { return players.indexOf(o); }
    switch (id) {
      case 'rocket': e.moves.push({ idx: me, to: clampPos(p.pos + ROCKET) }); break;
      case 'extraTurn': e.flags.extraTurn = true; break;
      case 'refund': e.energy[me] = POWERS.surprise.cost; break;
      case 'shield': e.flags.shield = true; break;
      case 'freezeOthers': rest.forEach(function (o) { e.skip.push(idx(o)); e.hits.push(idx(o)); }); break;
      case 'swapLeader': {
        var lead = leaderOf(rest);
        e.hits.push(idx(lead));
        e.moves.push({ idx: me, to: lead.pos }, { idx: idx(lead), to: p.pos });
        break;
      }
      case 'easyNext': e.flags.easyNext = true; break;
      case 'doubleDice': e.flags.doubleDice = true; break;
      case 'banana': e.moves.push({ idx: me, to: clampPos(p.pos - BANANA) }); break;
      case 'sleep': e.skip.push(me); break;
      case 'refuge': e.moves.push({ idx: me, to: (layout || CLASSIC).refuge }); break;
      case 'hardNext': e.flags.hardNext = true; break;
      case 'giftOthers': rest.forEach(function (o) { e.energy[idx(o)] = 1; }); break;
      case 'lastBoost': { var l = lastOf(rest); e.moves.push({ idx: idx(l), to: clampPos(l.pos + LAST_BOOST) }); break; }
      case 'smallDice': e.flags.smallDice = true; break;
      case 'swapLast': {
        var last = lastOf(rest);
        e.moves.push({ idx: me, to: last.pos }, { idx: idx(last), to: p.pos });
        break;
      }
      case 'shuffle': {
        var pos = players.map(function (o) { return o.pos; });
        var order;
        for (var t = 0; t < 20; t++) {
          order = shuffle(pos, rand);
          if (order.some(function (v, i) { return v !== pos[i]; })) break;
        }
        players.forEach(function (o, i) { if (order[i] !== o.pos) e.moves.push({ idx: i, to: order[i] }); });
        break;
      }
      case 'quake': e.quake = true; break;
      case 'energyRain': players.forEach(function (o, i) { e.energy[i] = 2; }); break;
      case 'allForward':
        players.forEach(function (o, i) { var to = clampPos(o.pos + ALL_FORWARD); if (to !== o.pos) e.moves.push({ idx: i, to: to }); });
        break;
    }
    return e;
  }

  // ------------------------------------------------------------------ mama
  /*
   * 👩 Mama (10 ⚡): she comes, gives you a hug and pushes every other player
   * who is level with you or ahead of you back to a square behind you, a
   * random 1 to 6 squares behind (never below the start). Players already
   * behind you stay where they are. Her hug can't be stopped by a shield.
   */
  var MAMA_MAX = 6;
  function mamaTargets(players, me) {
    var out = [];
    players.forEach(function (p, i) { if (i !== me && p.pos >= players[me].pos) out.push(i); });
    return out;
  }
  function mamaMoves(players, me, rand) {
    rand = rand || Math.random;
    var mine = players[me].pos;
    return mamaTargets(players, me).map(function (i) {
      var d = 1 + Math.floor(rand() * MAMA_MAX);
      return { idx: i, from: players[i].pos, to: Math.max(0, mine - d) };
    });
  }

  // --------------------------------------------------------------- portals
  /*
   * A portal closes for good once players have landed on it, all together,
   * as many times as there are players plus one. The square then becomes an
   * ordinary question square, with the topic the board has fewest of.
   */
  function portalLimit(numPlayers) { return numPlayers + 1; }
  /** Closes the portal on `house` (changes layout.special and topics) and returns the new topic. */
  function closePortal(layout, topics, house, rand) {
    rand = rand || Math.random;
    delete layout.special[house];
    var count = {};
    TOPICS.forEach(function (t) { count[t] = 0; });
    Object.keys(topics).forEach(function (h) { if (count[topics[h]] != null) count[topics[h]]++; });
    var min = Math.min.apply(null, TOPICS.map(function (t) { return count[t]; }));
    var fewest = TOPICS.filter(function (t) { return count[t] === min; });
    topics[house] = fewest[Math.floor(rand() * fewest.length)];
    return topics[house];
  }

  // ---------------------------------------------------------------- scores
  /*
   * Points for a win: the fewer turns it took and the fewer wrong answers,
   * the more points; harder difficulty multiplies them.
   *   points = multiplier × max(50, 1500 − 30 × turns − 60 × wrong answers)
   *   multiplier: Easy ×1, Medium ×1.5, Hard ×2, Genius ×3, Savant ×4
   */
  var SCORE_BASE = 1500, SCORE_PER_TURN = 30, SCORE_PER_WRONG = 60, SCORE_MIN = 50;
  var LEVEL_MULT = { 1: 1, 2: 1.5, 3: 2, 4: 3, 5: 4 };
  function winScore(level, turns, wrong) {
    var mult = LEVEL_MULT[level] || 1;
    var base = Math.max(SCORE_MIN, SCORE_BASE - SCORE_PER_TURN * turns - SCORE_PER_WRONG * wrong);
    return { points: Math.round(base * mult), base: base, mult: mult };
  }

  /** Adds an entry to a leaderboard (best first) and returns { list, rank } (rank from 1; 0 if it didn't make the cut). */
  var SCORE_KEEP = 20;
  function addScore(list, entry) {
    var all = (list || []).concat([entry]).sort(function (a, b) { return b.points - a.points || (a.date < b.date ? -1 : 1); });
    var kept = all.slice(0, SCORE_KEEP);
    return { list: kept, rank: kept.indexOf(entry) + 1 };
  }

  /**
   * Who wins a duel: 'a', 'b' or null for a draw. Each side is { correct, ms }.
   * A right answer beats a wrong one; when both are right the faster one wins.
   */
  function duelWinner(a, b) {
    if (a.correct && !b.correct) return 'a';
    if (b.correct && !a.correct) return 'b';
    if (!a.correct) return null;
    if (a.ms === b.ms) return null;
    return a.ms < b.ms ? 'a' : 'b';
  }

  /** Squares a stealer moves forward: what the player who answered wrong lost. */
  function stealGain(landed, from) {
    return Math.max(0, landed - from);
  }

  function rollDie(rand) {
    rand = rand || Math.random;
    return 1 + Math.floor(rand() * 6);
  }

  var api = {
    BOARD_SIZE: BOARD_SIZE,
    COLLISION_HOUSE: COLLISION_HOUSE,
    TELEPORT_HOUSE: TELEPORT_HOUSE,
    MAX_BONUS_ROLLS: MAX_BONUS_ROLLS,
    QUESTION_SECONDS: QUESTION_SECONDS,
    streakLevel: streakLevel,
    questionSeconds: questionSeconds,
    MAX_LEVEL: MAX_LEVEL,
    levelCap: levelCap,
    TYPED_EXTRA_SECONDS: TYPED_EXTRA_SECONDS,
    ageExtraSeconds: ageExtraSeconds,
    earnsBonusRoll: earnsBonusRoll,
    MAX_ENERGY: MAX_ENERGY,
    DUEL_RANGE: DUEL_RANGE,
    DUEL_PENALTY: DUEL_PENALTY,
    POWERS: POWERS,
    POWER_ORDER: POWER_ORDER,
    MAMA_MAX: MAMA_MAX,
    mamaTargets: mamaTargets,
    mamaMoves: mamaMoves,
    portalLimit: portalLimit,
    closePortal: closePortal,
    LEVEL_MULT: LEVEL_MULT,
    winScore: winScore,
    addScore: addScore,
    SCORE_KEEP: SCORE_KEEP,
    SURPRISES: SURPRISES,
    SURPRISE_IDS: SURPRISE_IDS,
    surpriseOptions: surpriseOptions,
    pickSurprise: pickSurprise,
    surpriseEffect: surpriseEffect,
    gainEnergy: gainEnergy,
    duelTargets: duelTargets,
    freezeTargets: freezeTargets,
    hardTargets: hardTargets,
    swapTarget: swapTarget,
    canPlaceTrap: canPlaceTrap,
    duelWinner: duelWinner,
    stealGain: stealGain,
    SPECIAL: SPECIAL,
    CLASSIC: CLASSIC,
    makeLayout: makeLayout,
    quakeMoves: quakeMoves,
    QUAKE_MAX: QUAKE_MAX,
    TOPICS: TOPICS,
    buildPath: buildPath,
    targetFor: targetFor,
    bounced: bounced,
    specialAt: specialAt,
    collisionVictims: collisionVictims,
    assignTopics: assignTopics,
    topicsFor: topicsFor,
    TECH_MIN_AGE: TECH_MIN_AGE,
    shuffle: shuffle,
    rollDie: rollDie
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PensaRules = api;
})(this);
