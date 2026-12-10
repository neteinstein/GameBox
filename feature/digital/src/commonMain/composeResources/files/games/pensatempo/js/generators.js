/* Pensatempo — question generators.
 *
 * Each generator turns the fact tables in js/facts.js into questions:
 *   { id, topic, count, make(rand, level) -> question | null }
 * `count` is how many different questions it can produce. `make` returns a
 * question at exactly the requested level (1 easy … 4 genius), or null when it
 * has none at that level. Wrong answers always come from the same table, so
 * every option is a real word, name or date.
 */
(function (root) {
  'use strict';

  var F = (typeof module !== 'undefined' && module.exports) ? require('./facts.js') : root.PensaFacts;

  // ---------------------------------------------------------------- helpers
  function rnd(rand, min, max) { return min + Math.floor(rand() * (max - min + 1)); }
  function pick(rand, arr) { return arr[Math.floor(rand() * arr.length)]; }
  function shuffle(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function both(s) { return { pt: String(s), en: String(s) }; }
  function T(pt, en) { return { pt: pt, en: en }; }
  function choose(n, k) {
    if (k > n) return 0;
    var r = 1;
    for (var i = 1; i <= k; i++) r = r * (n - k + i) / i;
    return Math.round(r);
  }
  function plain(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

  /** Build a question; answers[0] is correct. */
  function build(key, topic, q, answers, rand) {
    var order = shuffle([0, 1, 2, 3], rand);
    return { key: key, topic: topic, q: q, options: order.map(function (i) { return answers[i]; }), correct: order.indexOf(0) };
  }

  /** Three wrong answers from `pool` (values, or {pt,en}), none equal to `right` in either language. */
  function wrongs(rand, pool, right, n) {
    n = n || 3;
    var r = typeof right === 'object' ? right : both(right);
    var out = [];
    var seenPt = [r.pt], seenEn = [r.en];
    var p = shuffle(pool, rand);
    for (var i = 0; i < p.length && out.length < n; i++) {
      var o = typeof p[i] === 'object' ? p[i] : both(p[i]);
      if (seenPt.indexOf(o.pt) >= 0 || seenEn.indexOf(o.en) >= 0) continue;
      seenPt.push(o.pt); seenEn.push(o.en);
      out.push(o);
    }
    return out.length === n ? out : null;
  }

  function ask(key, topic, q, right, pool, rand) {
    var w = wrongs(rand, pool, right);
    if (!w) return null;
    return build(key, topic, q, [typeof right === 'object' ? right : both(right)].concat(w), rand);
  }

  /** Numbers near `n` (distinct, within [min, max]). */
  function nearNumbers(rand, n, spread, min, max) {
    var out = [];
    var guard = 0;
    while (out.length < 3 && guard++ < 300) {
      var v = n + rnd(rand, 1, spread) * (rand() < 0.5 ? -1 : 1);
      if (v >= min && v <= max && v !== n && out.indexOf(v) < 0) out.push(v);
    }
    return out;
  }

  // A generator over a fixed list of items, each with its own level.
  // items: [{ id, level, make(rand) }]
  function listGen(id, topic, items) {
    var byLevel = { 1: [], 2: [], 3: [], 4: [] };
    items.forEach(function (it) { byLevel[it.level].push(it); });
    return {
      id: id, topic: topic, count: items.length,
      make: function (rand, level) {
        var list = byLevel[level];
        if (!list.length) return null;
        for (var t = 0; t < 6; t++) {
          var it = pick(rand, list);
          var q = it.make(rand);
          if (q) { q.key = 'g:' + id + ':' + it.id; return q; }
        }
        return null;
      }
    };
  }

  // Fixed questions: rows of level | question pt | question en | "pt~en" answers (right one first).
  function fixedItems(table) {
    return table.map(function (r, i) {
      var answers = r.slice(3).map(function (a) { var x = a.split('~'); return T(x[0], x[1]); });
      return { id: 'f-' + i, level: +r[0], make: function (rand) {
        return build('', 'history', T(r[1], r[2]), answers, rand);
      } };
    });
  }

  // A generator over combinations ("which of these…"): sample() returns a
  // question with its level, and is retried until the level matches.
  function comboGen(id, topic, count, sample) {
    return {
      id: id, topic: topic, count: count,
      make: function (rand, level) {
        for (var t = 0; t < 40; t++) {
          var r = sample(rand);
          if (r && r.level === level) { r.q.key = 'g:' + id + ':' + r.key; return r.q; }
        }
        return null;
      }
    };
  }

  function clampLevel(l) { return Math.max(1, Math.min(4, l)); }
  // How hard "which came first" is: the closer the dates, the harder.
  function gapLevel(gap) { return gap > 120 ? 1 : gap > 50 ? 2 : gap > 15 ? 3 : 4; }

  var GENS = [];
  var TEST_HOOKS = {};

  // ================================================================ history
  (function () {
    var M = F.MONARCHS.map(function (r, i) { return { i: i, name: r[0], dyn: +r[1], year: r[2] ? +r[2] : null, epithet: r[3], level: +r[4] }; });
    var withEpithet = M.filter(function (m) { return m.epithet; });
    var withYear = M.filter(function (m) { return m.year; });
    var items = [];
    withEpithet.forEach(function (m) {
      items.push({ id: 'ep-' + m.i, level: m.level, make: function (rand) {
        return ask('', 'history', T('Que monarca ficou conhecido como "' + m.epithet + '"?', 'Which Portuguese monarch was nicknamed "' + m.epithet + '"?'),
          m.name, withEpithet.map(function (o) { return o.name; }), rand);
      } });
      items.push({ id: 'epr-' + m.i, level: clampLevel(m.level + 1), make: function (rand) {
        return ask('', 'history', T('Qual era o cognome de ' + m.name + '?', 'What was the nickname (cognome) of ' + m.name + '?'),
          m.epithet, withEpithet.map(function (o) { return o.epithet; }), rand);
      } });
    });
    M.forEach(function (m) {
      items.push({ id: 'dyn-' + m.i, level: clampLevel(m.level), make: function (rand) {
        return build('', 'history', T('A que dinastia pertenceu ' + m.name + '?', 'Which dynasty did ' + m.name + ' belong to?'),
          [F.DYNASTIES[m.dyn]].concat([1, 2, 3, 4].filter(function (d) { return d !== m.dyn; }).map(function (d) { return F.DYNASTIES[d]; })), rand);
      } });
    });
    withYear.forEach(function (m) {
      items.push({ id: 'yr-' + m.i, level: clampLevel(m.level + 1), make: function (rand) {
        return ask('', 'history', T('Em que ano começou o reinado de ' + m.name + '?', 'In which year did the reign of ' + m.name + ' begin?'),
          String(m.year), withYear.map(function (o) { return String(o.year); }).filter(function (y) { return Math.abs(+y - m.year) < 120; }), rand);
      } });
      items.push({ id: 'yrr-' + m.i, level: clampLevel(m.level + 1), make: function (rand) {
        return ask('', 'history', T('Que monarca começou a reinar em ' + m.year + '?', 'Which monarch began to reign in ' + m.year + '?'),
          m.name, withYear.map(function (o) { return o.name; }), rand);
      } });
    });
    M.forEach(function (m, i) {
      var next = M[i + 1];
      if (!next || F.MONARCH_NO_SEQUENCE.indexOf(m.name) >= 0 || F.MONARCH_NO_SEQUENCE.indexOf(next.name) >= 0) return;
      var near = M.filter(function (o) { return Math.abs(o.i - i) <= 6; }).map(function (o) { return o.name; });
      items.push({ id: 'next-' + m.i, level: clampLevel(Math.max(m.level, next.level) + 1), make: function (rand) {
        return ask('', 'history', T('Quem reinou a seguir a ' + m.name + '?', 'Who reigned after ' + m.name + '?'),
          next.name, near.filter(function (n) { return n !== m.name; }), rand);
      } });
      items.push({ id: 'prev-' + next.i, level: clampLevel(Math.max(m.level, next.level) + 1), make: function (rand) {
        return ask('', 'history', T('Quem reinou antes de ' + next.name + '?', 'Who reigned before ' + next.name + '?'),
          m.name, near.filter(function (n) { return n !== next.name; }), rand);
      } });
    });
    GENS.push(listGen('mon', 'history', items));

    // Which of these monarchs reigned first?
    GENS.push(comboGen('mon-order', 'history', choose(withYear.length, 4) * 2, function (rand) {
      var four = shuffle(withYear, rand).slice(0, 4).sort(function (a, b) { return a.year - b.year; });
      var first = rand() < 0.5;
      var right = first ? four[0] : four[3];
      var gap = first ? four[1].year - four[0].year : four[3].year - four[2].year;
      return {
        key: (first ? 'f' : 'l') + four.map(function (m) { return m.i; }).join('.'),
        level: gapLevel(gap * 2),
        q: build('', 'history', first
          ? T('Qual destes monarcas reinou primeiro?', 'Which of these monarchs reigned first?')
          : T('Qual destes monarcas reinou mais tarde?', 'Which of these monarchs reigned last?'),
          [both(right.name)].concat(four.filter(function (m) { return m !== right; }).map(function (m) { return both(m.name); })), rand)
      };
    }));

    // Presidents
    var P = F.PRESIDENTS.map(function (r, i) { return { i: i, name: r[0], year: r[1] ? +r[1] : null, level: +r[2] }; });
    var yearCount = {};
    P.forEach(function (p) { if (p.year) yearCount[p.year] = (yearCount[p.year] || 0) + 1; });
    var pItems = [];
    P.forEach(function (p, i) {
      if (p.year && yearCount[p.year] === 1) {
        pItems.push({ id: 'py-' + i, level: clampLevel(p.level + 1), make: function (rand) {
          return ask('', 'history', T('Quem se tornou Presidente da República em ' + p.year + '?', 'Who became President of the Republic in ' + p.year + '?'),
            p.name, P.map(function (o) { return o.name; }), rand);
        } });
        pItems.push({ id: 'pyr-' + i, level: clampLevel(p.level + 1), make: function (rand) {
          return ask('', 'history', T('Em que ano ' + p.name + ' se tornou Presidente da República?', 'In which year did ' + p.name + ' become President of the Republic?'),
            String(p.year), P.filter(function (o) { return o.year; }).map(function (o) { return String(o.year); }), rand);
        } });
      }
      var next = P[i + 1];
      if (next && F.PRESIDENT_NO_SEQUENCE.indexOf(p.name) < 0) {
        pItems.push({ id: 'pn-' + i, level: clampLevel(Math.max(p.level, next.level) + 1), make: function (rand) {
          return ask('', 'history', T('Quem foi Presidente da República a seguir a ' + p.name + '?', 'Who was President of the Republic after ' + p.name + '?'),
            next.name, P.map(function (o) { return o.name; }).filter(function (n) { return n !== p.name; }), rand);
        } });
      }
    });
    pItems.push({ id: 'p-first', level: 2, make: function (rand) {
      return ask('', 'history', T('Quem foi o primeiro Presidente da República eleito?', 'Who was the first elected President of the Republic?'),
        P[0].name, P.slice(1).map(function (o) { return o.name; }), rand);
    } });
    GENS.push(listGen('pres', 'history', pItems));
    // Teófilo Braga also led the provisional government (1910–11), before Arriaga.
    var PO = P.filter(function (p) { return p.name !== 'Bernardino Machado' && p.name !== 'Teófilo Braga'; });
    GENS.push(comboGen('pres-order', 'history', choose(PO.length, 4) * 2, function (rand) {
      var four = shuffle(PO, rand).slice(0, 4).sort(function (a, b) { return a.i - b.i; });
      var first = rand() < 0.5;
      var right = first ? four[0] : four[3];
      return {
        key: (first ? 'f' : 'l') + four.map(function (p) { return p.i; }).join('.'),
        level: clampLevel(Math.max.apply(null, four.map(function (p) { return p.level; }))),
        q: build('', 'history', first
          ? T('Qual destes foi Presidente da República primeiro?', 'Which of these was President of the Republic first?')
          : T('Qual destes foi Presidente da República mais recentemente?', 'Which of these was President of the Republic most recently?'),
          [both(right.name)].concat(four.filter(function (p) { return p !== right; }).map(function (p) { return both(p.name); })), rand)
      };
    }));

    // Events
    function century(y) { return Math.floor((y - 1) / 100) + 1; }
    function roman(n) { return ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII'][n]; }
    function centuryText(c) {
      var sfx = c % 10 === 1 && c !== 11 ? 'st' : c % 10 === 2 && c !== 12 ? 'nd' : c % 10 === 3 && c !== 13 ? 'rd' : 'th';
      return T('século ' + roman(c), c + sfx + ' century');
    }
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    function foi(pt) { return /^(os|as) /.test(pt) ? 'foram' : 'foi'; }
    function events(table) { return table.map(function (r, i) { return { i: i, year: +r[0], pt: r[1], en: r[2], level: +r[3] }; }); }
    // Year, century and "what happened in" questions for a table of events.
    // minYear / minCentury bound the wrong answers.
    function eventItems(E, minYear, minCentury) {
      var eYears = {};
      E.forEach(function (e) { eYears[e.year] = (eYears[e.year] || 0) + 1; });
      var out = [];
      E.forEach(function (e) {
        out.push({ id: 'y-' + e.i, level: e.level, make: function (rand) {
          var near = nearNumbers(rand, e.year, e.level >= 3 ? 12 : 40, minYear, 2025);
          return build('', 'history', T('Em que ano ' + foi(e.pt) + ' ' + e.pt + '?', 'In which year did this happen: ' + e.en + '?'), [e.year].concat(near).map(both), rand);
        } });
        var c = century(e.year);
        // 1500 is strictly the 15th century, which reads like a trick: skip round years.
        if (e.year % 100 !== 0) out.push({ id: 'c-' + e.i, level: clampLevel(e.level), make: function (rand) {
          var cs = [c - 2, c - 1, c + 1, c + 2].filter(function (x) { return x >= minCentury && x <= 21; });
          return ask('', 'history', T('Em que século ' + foi(e.pt) + ' ' + e.pt + '?', 'In which century did this happen: ' + e.en + '?'), centuryText(c), cs.map(centuryText), rand);
        } });
        if (eYears[e.year] === 1) {
          out.push({ id: 'ry-' + e.i, level: clampLevel(e.level + 1), make: function (rand) {
            var others = E.filter(function (o) { return o !== e && Math.abs(o.year - e.year) < 150; });
            return ask('', 'history', T('O que aconteceu em ' + e.year + '?', 'What happened in ' + e.year + '?'),
              T(cap(e.pt), cap(e.en)), others.map(function (o) { return T(cap(o.pt), cap(o.en)); }), rand);
          } });
        }
      });
      return out;
    }
    // "Which of these happened first / most recently?"
    function orderGen(id, E) {
      return comboGen(id, 'history', choose(E.length, 4) * 2, function (rand) {
        var four = shuffle(E, rand).slice(0, 4).sort(function (a, b) { return a.year - b.year; });
        for (var k = 1; k < 4; k++) if (four[k].year === four[k - 1].year) return null;
        var first = rand() < 0.5;
        var right = first ? four[0] : four[3];
        var gap = first ? four[1].year - four[0].year : four[3].year - four[2].year;
        return {
          key: (first ? 'f' : 'l') + four.map(function (e) { return e.i; }).join('.'),
          level: gapLevel(gap),
          q: build('', 'history', first
            ? T('Qual destes acontecimentos foi o mais antigo?', 'Which of these events happened first?')
            : T('Qual destes acontecimentos foi o mais recente?', 'Which of these events happened most recently?'),
            [T(cap(right.pt), cap(right.en))].concat(four.filter(function (e) { return e !== right; }).map(function (e) { return T(cap(e.pt), cap(e.en)); })), rand)
        };
      });
    }
    var E = events(F.EVENTS);
    GENS.push(listGen('ev', 'history', eventItems(E, 800, 9)));
    GENS.push(orderGen('ev-order', E));

    // People: "who did…?" and "what is … known for?"
    function peopleItems(table) {
      var PE = table.map(function (r, i) { return { i: i, name: r[0], pt: r[1], en: r[2], level: +r[3] }; });
      var out = [];
      PE.forEach(function (p) {
        out.push({ id: 'who-' + p.i, level: p.level, make: function (rand) {
          return ask('', 'history', T('Quem ' + p.pt + '?', 'Who ' + p.en + '?'), p.name, PE.map(function (o) { return o.name; }), rand);
        } });
        out.push({ id: 'what-' + p.i, level: clampLevel(p.level + 1), make: function (rand) {
          return ask('', 'history', T('Pelo que é conhecido(a) ' + p.name + '?', 'What is ' + p.name + ' known for?'),
            T(cap(p.pt), cap(p.en)), PE.map(function (o) { return T(cap(o.pt), cap(o.en)); }), rand);
        } });
      });
      return out;
    }
    var peItems = peopleItems(F.PEOPLE);
    var C = F.COLONIES.map(function (r, i) { return { i: i, country: r[0], capital: r[1], year: r[2] ? +r[2] : null, level: +r[3], art: r[4], en: r[5], capEn: r[6] }; });
    function deC(c) { return c.art ? (c.art.charAt(0) === 'a' ? 'da ' : 'do ') + c.country : 'de ' + c.country; }
    C.forEach(function (c) {
      peItems.push({ id: 'cap-' + c.i, level: c.level, make: function (rand) {
        return ask('', 'history', T('Qual é a capital ' + deC(c) + ', antigo território português?', 'What is the capital of ' + c.en + ', a former Portuguese territory?'),
          T(c.capital, c.capEn), C.map(function (o) { return T(o.capital, o.capEn); }).concat([T('Lisboa', 'Lisbon'), both('Goa'), both('Macau')]), rand);
      } });
      if (c.year) {
        peItems.push({ id: 'ind-' + c.i, level: clampLevel(c.level + 1), make: function (rand) {
          return build('', 'history', T('Em que ano se tornou independente ' + (c.art || c.country) + '?', 'In which year did ' + c.en + ' become independent?'),
            [c.year].concat(nearNumbers(rand, c.year, c.year > 1900 ? 8 : 30, 1500, 2030)).map(both), rand);
        } });
      }
    });
    GENS.push(listGen('ppl', 'history', peItems));

    // Portuguese politics: History squares with their own label.
    function sub(g, name) { g.sub = name; return g; }
    GENS.push(sub(listGen('pol', 'history', fixedItems(F.POLITICS)), 'politics'));

    // Prime ministers: who led the government in a given year, and their party.
    var PMY = F.PM_YEARS.map(function (r) { return { year: +r[0], name: r[1] }; });
    var pmNames = PMY.map(function (r) { return r.name; }).filter(function (n, i, a) { return a.indexOf(n) === i; }).concat(['Sá Carneiro', 'Santana Lopes']);
    var pmItems = PMY.map(function (r) {
      return { id: 'pm-' + r.year, level: r.year >= 1996 ? 3 : 4, make: function (rand) {
        return ask('', 'history', T('Quem era primeiro-ministro de Portugal em ' + r.year + '?', 'Who was Prime Minister of Portugal in ' + r.year + '?'), r.name, pmNames, rand);
      } };
    });
    F.PM_PARTY.forEach(function (r, i) {
      pmItems.push({ id: 'pmp-' + i, level: 3, make: function (rand) {
        return build('', 'history', T('De que partido era o primeiro-ministro ' + r[0] + '?', 'Which party did Prime Minister ' + r[0] + ' belong to?'),
          [r[1]].concat(['PS', 'PSD', 'CDS', 'PCP'].filter(function (x) { return x !== r[1]; }).slice(0, 3)).map(both), rand);
      } });
    });
    GENS.push(sub(listGen('pm', 'history', pmItems), 'politics'));

    // Geography of Portugal: municipalities, landmarks, rivers and regional food.
    // Place names that take an article: "o concelho do Porto", "no Peso da Régua".
    var PLACE_ART = { Porto: 'o', Funchal: 'o', 'Peso da Régua': 'o', Cartaxo: 'o', Bombarral: 'o', Sardoal: 'o', Crato: 'o', Redondo: 'o', Seixal: 'o', Barreiro: 'o', Montijo: 'o', Entroncamento: 'o',
      Batalha: 'a', Guarda: 'a', Maia: 'a', Horta: 'a', 'Nazaré': 'a', Amadora: 'a', Trofa: 'a', 'Covilhã': 'a', 'Lousã': 'a', 'Sertã': 'a', 'Golegã': 'a', 'Lourinhã': 'a', Mealhada: 'a',
      Murtosa: 'a', Moita: 'a', Chamusca: 'a', Azambuja: 'a', Vidigueira: 'a', 'Marinha Grande': 'a', 'Figueira da Foz': 'a', 'Póvoa de Varzim': 'a', 'Póvoa de Lanhoso': 'a',
      'Ribeira Grande': 'a', 'Ribeira Brava': 'a', 'Ponta do Sol': 'a', 'Praia da Vitória': 'a', Madalena: 'a', 'Povoação': 'a', 'Pampilhosa da Serra': 'a', Calheta: 'a',
      'Porto Moniz': 'o', 'Porto Santo': 'o', 'Marco de Canaveses': 'o', 'Fundão': 'o', Cadaval: 'o', Sabugal: 'o', Alandroal: 'o', 'Gavião': 'o', Corvo: 'o', Nordeste: 'o',
      'Caldas da Rainha': 'as', 'Lajes do Pico': 'as', 'Lajes das Flores': 'as', Velas: 'as' };
    function deP(n) { var a = PLACE_ART[n.replace(/ \(.*\)$/, '')]; return a ? 'd' + a + ' ' + n : 'de ' + n; }
    function emP(n) { var a = PLACE_ART[n.replace(/ \(.*\)$/, '')]; return a ? 'n' + a + ' ' + n : 'em ' + n; }
    var MU = F.MUNICIPALITIES.map(function (r, i) { return { i: i, name: r[0], pt: r[1], en: r[2], island: r[3], level: +r[4] }; });
    var regions = MU.map(function (m) { return m.pt; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    var regionText = {};
    MU.forEach(function (m) { regionText[m.pt] = T(m.pt, m.en); });
    var islandRegion = function (rg) { return /Região/.test(rg); };
    var muItems = [];
    MU.forEach(function (m) {
      // Nearby wrong answers are more interesting: other districts, and both regions for the islands.
      var others = regions.filter(function (r) { return r !== m.pt; });
      // "Calheta (Açores)" would give the answer away.
      if (!/\(/.test(m.name)) muItems.push({ id: 'where-' + m.i, level: m.level === 1 ? 1 : m.level === 2 ? 2 : 3, make: function (rand) {
        return ask('', 'history', T('Em que distrito ou região autónoma fica o concelho ' + deP(m.name) + '?', 'Which district or autonomous region is the municipality of ' + m.name + ' in?'),
          regionText[m.pt], others.map(function (r) { return regionText[r]; }), rand);
      } });
      muItems.push({ id: 'which-' + m.i, level: m.level === 1 ? 2 : m.level === 2 ? 3 : 4, make: function (rand) {
        var pool = MU.filter(function (o) { return o.pt !== m.pt && !(islandRegion(o.pt) && islandRegion(m.pt)); }).map(function (o) { return o.name; });
        var where = m.pt.replace(/^Distrito d[aeo] /, '');
        return ask('', 'history', islandRegion(m.pt)
          ? T('Qual destes concelhos fica na ' + m.pt + '?', 'Which of these municipalities is in the ' + m.en.replace(' (autonomous region)', '') + ' (autonomous region)?')
          : T('Qual destes concelhos fica no ' + m.pt.replace('Distrito', 'distrito') + '?', 'Which of these municipalities is in ' + m.en + '?'), m.name, pool, rand);
      } });
      if (m.island && m.name.indexOf(m.island) < 0) muItems.push({ id: 'isl-' + m.i, level: 3, make: function (rand) {
        var isl = MU.filter(function (o) { return o.island && o.pt === m.pt; }).map(function (o) { return o.island; });
        return ask('', 'history', T('Em que ilha fica o concelho ' + deP(m.name) + '?', 'Which island is the municipality of ' + m.name + ' on?'), m.island,
          isl.concat(['Madeira', 'Porto Santo', 'São Miguel', 'Terceira', 'Pico', 'Faial', 'Flores']), rand);
      } });
    });
    GENS.push(sub(listGen('muni', 'history', muItems), 'geo'));

    var geoItems = [];
    // English names for the places and rivers that have one.
    var PLACE_EN = { Lisboa: 'Lisbon', 'Açores': 'Azores', Tejo: 'Tagus' };
    function place(p) { return T(p, PLACE_EN[p] || p); }
    var MO = F.MONUMENTS.map(function (r, i) { return { i: i, name: r[0], place: r[1], level: +r[2] }; });
    var moPlaces = MO.map(function (m) { return m.place; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    MO.forEach(function (m) {
      geoItems.push({ id: 'mo-' + m.i, level: m.level, make: function (rand) {
        return ask('', 'history', T('Em que concelho fica: ' + m.name + '?', 'Which municipality is this in: ' + m.name + '?'), place(m.place), moPlaces.filter(function (p) { return p !== m.place; }).map(place), rand);
      } });
      geoItems.push({ id: 'mop-' + m.i, level: clampLevel(m.level + 1), make: function (rand) {
        return ask('', 'history', T('Qual destes lugares fica no concelho ' + deP(m.place) + '?', 'Which of these is in the municipality of ' + place(m.place).en + '?'), m.name,
          MO.filter(function (o) { return o.place !== m.place; }).map(function (o) { return o.name; }), rand);
      } });
    });
    // Regional food: places that overlap (Bairrada is near Aveiro) are never offered together.
    var FOOD_CLASH = { Aveiro: ['Bairrada', 'Ovar'], Ovar: ['Aveiro', 'Bairrada'], Douro: ['Porto', 'Miranda do Douro'], Porto: ['Douro', 'Minho'], Minho: ['Porto'],
      Mirandela: ['Miranda do Douro'], 'Miranda do Douro': ['Mirandela', 'Douro'], Bairrada: ['Aveiro', 'Ovar', 'Coimbra'], Coimbra: ['Bairrada'],
      'Serra da Estrela': ['Fundão'], Fundão: ['Serra da Estrela'], Sintra: ['Lisboa'], Lisboa: ['Sintra'], Alcobaça: ['Caldas da Rainha'], 'Caldas da Rainha': ['Alcobaça'] };
    var FO = F.FOODS.map(function (r, i) { return { i: i, name: r[0], place: r[1], level: +r[2], en: r[3] }; });
    var foPlaces = FO.map(function (f) { return f.place; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    FO.forEach(function (f) {
      geoItems.push({ id: 'fo-' + f.i, level: f.level, make: function (rand) {
        var cl = FOOD_CLASH[f.place] || [];
        var pl = /^(os|as) /.test(f.name), fem = /^as? /.test(f.name);
        return ask('', 'history', T('De onde ' + (pl ? 'são' : 'é') + ' típic' + (fem ? 'a' : 'o') + (pl ? 's ' : ' ') + f.name + '?', 'Where is this typical food or drink from: ' + f.en + '?'),
          place(f.place), foPlaces.filter(function (p) { return p !== f.place && cl.indexOf(p) < 0; }).map(place), rand);
      } });
    });
    var RM = F.RIVER_MOUTHS.map(function (r) { return { river: r[0], city: r[1], level: +r[2] }; });
    RM.forEach(function (r, i) {
      geoItems.push({ id: 'rm-' + i, level: r.level, make: function (rand) {
        return ask('', 'history', T('Em que cidade desagua o rio ' + r.river + ' no mar?', 'At which city does the river ' + place(r.river).en + ' reach the sea?'), place(r.city), RM.map(function (o) { return place(o.city); }), rand);
      } });
    });
    var RC = F.RIVER_CITIES.map(function (r) { return { city: r[0], river: r[1], level: +r[2] }; });
    var rivers = RC.map(function (r) { return r.river; }).concat(RM.map(function (r) { return r.river; })).filter(function (x, i, a) { return a.indexOf(x) === i; });
    RC.forEach(function (r, i) {
      geoItems.push({ id: 'rc-' + i, level: r.level, make: function (rand) {
        return ask('', 'history', T('Que rio passa ' + emP(r.city) + '?', 'Which river flows through ' + place(r.city).en + '?'), place(r.river), rivers.map(place), rand);
      } });
    });
    GENS.push(sub(listGen('geo', 'history', geoItems), 'geo'));

    // "How many years passed between …?" for pairs of well-known events.
    var gapItems = [];
    var known = E;
    for (var a1 = 0; a1 < known.length; a1++) {
      for (var b1 = a1 + 1; b1 < known.length; b1++) {
        (function (x, y) {
          if (x.year === y.year) return;
          var first = x.year < y.year ? x : y, last = first === x ? y : x, gap = last.year - first.year;
          if (gap > 300) return;
          gapItems.push({ id: first.i + '-' + last.i, level: 4, make: function (rand) {
            // Not gap ± 1: counting full years, the true answer can be one less.
            var opts = [gap + 2, gap - 2, gap + 10, gap - 10, gap + 100, gap * 2].filter(function (g) { return g > 0 && g !== gap; });
            return ask('', 'history', T('Quantos anos passaram entre ' + first.pt + ' e ' + last.pt + '?',
              'How many years passed between ' + first.en + ' and ' + last.en + '?'), String(gap), opts.map(String), rand);
          } });
        })(known[a1], known[b1]);
      }
    }
    var gapGen = listGen('ev-gap', 'history', gapItems);
    gapGen.weight = 0.4;
    GENS.push(gapGen);
  })();

  // ================================================================ science
  (function () {
    var EL = F.ELEMENTS.map(function (r, i) { return { i: i, z: +r[0], sym: r[1], pt: r[2], en: r[3], group: r[4], level: +r[5] }; });
    function nameOf(e) { return T(e.pt, e.en); }
    var items = [];
    EL.forEach(function (e) {
      items.push({ id: 'sym-' + e.i, level: e.level, make: function (rand) {
        return ask('', 'science', T('Qual é o símbolo químico do elemento ' + e.pt + '?', 'What is the chemical symbol for ' + e.en + '?'),
          e.sym, EL.map(function (o) { return o.sym; }).filter(function (s) { return s[0] === e.sym[0] || rand() < 0.3; }), rand);
      } });
      items.push({ id: 'el-' + e.i, level: e.level, make: function (rand) {
        return ask('', 'science', T('Que elemento químico tem o símbolo ' + e.sym + '?', 'Which chemical element has the symbol ' + e.sym + '?'),
          nameOf(e), EL.map(nameOf), rand);
      } });
      items.push({ id: 'z-' + e.i, level: clampLevel(e.level + 1), make: function (rand) {
        return build('', 'science', T('Qual é o número atómico do elemento ' + e.pt + '?', 'What is the atomic number of ' + e.en + '?'),
          [e.z].concat(nearNumbers(rand, e.z, 4, 1, 118)).map(both), rand);
      } });
      items.push({ id: 'zr-' + e.i, level: clampLevel(e.level + 1), make: function (rand) {
        return ask('', 'science', T('Que elemento tem o número atómico ' + e.z + '?', 'Which element has atomic number ' + e.z + '?'),
          nameOf(e), EL.filter(function (o) { return Math.abs(o.z - e.z) <= 10; }).map(nameOf), rand);
      } });
    });
    GENS.push(listGen('el', 'science', items));

    // Atoms: protons and electrons (a neutral atom has as many electrons as protons).
    var atomItems = [];
    EL.forEach(function (e) {
      var lvl = e.z <= 20 ? 3 : 4;
      atomItems.push({ id: 'p-' + e.i, level: lvl, make: function (rand) {
        return build('', 'science', T('Quantos protões tem um átomo de ' + e.pt.toLowerCase() + '?', 'How many protons does an atom of ' + e.en.toLowerCase() + ' have?'),
          [e.z].concat(nearNumbers(rand, e.z, 3, 1, 118)).map(both), rand);
      } });
      atomItems.push({ id: 'e-' + e.i, level: 4, make: function (rand) {
        return build('', 'science', T('Quantos eletrões tem um átomo neutro de ' + e.pt.toLowerCase() + '?', 'How many electrons does a neutral atom of ' + e.en.toLowerCase() + ' have?'),
          [e.z].concat(nearNumbers(rand, e.z, 3, 1, 118)).map(both), rand);
      } });
    });
    GENS.push(listGen('atoms', 'science', atomItems));

    var groups = Object.keys(F.ELEMENT_GROUPS);
    var groupCount = 0;
    groups.forEach(function (g) {
      var n = EL.filter(function (e) { return e.group === g; }).length;
      groupCount += n * choose(EL.length - n, 3);
    });
    GENS.push(comboGen('el-group', 'science', groupCount, function (rand) {
      var g = pick(rand, groups);
      var right = pick(rand, EL.filter(function (e) { return e.group === g; }));
      var others = shuffle(EL.filter(function (e) { return e.group !== g; }), rand).slice(0, 3);
      return {
        key: g + right.i + '.' + others.map(function (e) { return e.i; }).sort().join('.'),
        level: clampLevel(Math.max(right.level, 2) + (rand() < 0.5 ? 0 : 1)),
        q: build('', 'science', T('Qual destes elementos é ' + F.ELEMENT_GROUPS[g].pt + '?', 'Which of these elements is ' + F.ELEMENT_GROUPS[g].en + '?'),
          [nameOf(right)].concat(others.map(nameOf)), rand)
      };
    }));
    GENS.push(comboGen('el-z', 'science', choose(EL.length, 4) * 2, function (rand) {
      var four = shuffle(EL, rand).slice(0, 4).sort(function (a, b) { return a.z - b.z; });
      var most = rand() < 0.5;
      var right = most ? four[3] : four[0];
      var gap = most ? four[3].z - four[2].z : four[1].z - four[0].z;
      return {
        key: (most ? 'm' : 'l') + four.map(function (e) { return e.i; }).join('.'),
        level: gap > 20 ? 2 : gap > 5 ? 3 : 4,
        q: build('', 'science', most
          ? T('Qual destes elementos tem mais protões (maior número atómico)?', 'Which of these elements has the most protons (highest atomic number)?')
          : T('Qual destes elementos tem menos protões (menor número atómico)?', 'Which of these elements has the fewest protons (lowest atomic number)?'),
          [nameOf(right)].concat(four.filter(function (e) { return e !== right; }).map(nameOf)), rand)
      };
    }));

    // Animals
    var A = F.ANIMALS.map(function (r, i) { return { i: i, pt: r[0], en: r[1], cls: r[2], level: +r[3] }; });
    var classes = Object.keys(F.ANIMAL_CLASSES);
    function clsName(c) { return T(F.ANIMAL_CLASSES[c].pt, F.ANIMAL_CLASSES[c].en); }
    var aItems = A.map(function (a) {
      return { id: 'cls-' + a.i, level: a.level, make: function (rand) {
        return ask('', 'science', T('Que tipo de animal é este: ' + a.pt + '?', 'What kind of animal is the ' + a.en + '?'),
          clsName(a.cls), classes.map(clsName), rand);
      } };
    });
    GENS.push(listGen('ani', 'science', aItems));
    var aCombo = 0;
    classes.forEach(function (c) {
      var n = A.filter(function (a) { return a.cls === c; }).length;
      aCombo += n * choose(A.length - n, 3);
    });
    GENS.push(comboGen('ani-which', 'science', aCombo, function (rand) {
      var c = pick(rand, classes);
      var right = pick(rand, A.filter(function (a) { return a.cls === c; }));
      var others = shuffle(A.filter(function (a) { return a.cls !== c; }), rand).slice(0, 3);
      var n = F.ANIMAL_CLASSES[c];
      return {
        key: c + right.i + '.' + others.map(function (a) { return a.i; }).sort().join('.'),
        level: right.level,
        q: build('', 'science', T('Qual destes animais é ' + n.apt + '?', 'Which of these animals is ' + n.aen + '?'),
          [T(right.pt, right.en)].concat(others.map(function (a) { return T(a.pt, a.en); })), rand)
      };
    }));

    // Body
    var B = F.BODY.map(function (r, i) { return { i: i, pt: r[0], en: r[1], fpt: r[2], fen: r[3], level: +r[4] }; });
    var bItems = [];
    B.forEach(function (b) {
      bItems.push({ id: 'part-' + b.i, level: b.level, make: function (rand) {
        return ask('', 'science', T('Que parte do corpo tem esta função: «' + b.fpt + '»?', 'Which part of the body has this job: "' + b.fen + '"?'),
          T(b.pt, b.en), B.map(function (o) { return T(o.pt, o.en); }), rand);
      } });
      bItems.push({ id: 'func-' + b.i, level: clampLevel(b.level + 1), make: function (rand) {
        function f(o) { return T(o.fpt.charAt(0).toUpperCase() + o.fpt.slice(1), o.fen.charAt(0).toUpperCase() + o.fen.slice(1)); }
        return ask('', 'science', T('Qual destas frases descreve: ' + b.pt + '?', 'Which of these describes the ' + b.en + '?'),
          f(b), B.map(f), rand);
      } });
    });
    GENS.push(listGen('body', 'science', bItems));

    // Planets
    var PL = F.PLANETS.map(function (r, i) { return { i: i, pt: r[0], en: r[1], size: +r[2], rocky: r[3] === '1', the: r[0] === 'Terra' ? 'a Terra' : r[0] }; });
    var ordPt = ['primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto', 'sétimo', 'oitavo'];
    var ordEn = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
    var plItems = [];
    PL.forEach(function (p) {
      plItems.push({ id: 'nth-' + p.i, level: p.i < 4 ? 2 : 3, make: function (rand) {
        return ask('', 'science', T('Qual é o ' + ordPt[p.i] + ' planeta a contar do Sol?', 'Which is the ' + ordEn[p.i] + ' planet from the Sun?'),
          T(p.pt, p.en), PL.map(function (o) { return T(o.pt, o.en); }), rand);
      } });
      plItems.push({ id: 'pos-' + p.i, level: p.i === 2 ? 1 : 3, make: function (rand) {
        var cs = [0, 1, 2, 3, 4, 5, 6, 7].filter(function (k) { return k !== p.i && Math.abs(k - p.i) <= 3; });
        return ask('', 'science', T('A contar do Sol, que lugar ocupa ' + p.the + '?', 'Counting from the Sun, what place is ' + (p.en === 'Earth' ? 'the Earth' : p.en) + ' in?'),
          T(ordPt[p.i] + ' planeta', ordEn[p.i] + ' planet'), cs.map(function (k) { return T(ordPt[k] + ' planeta', ordEn[k] + ' planet'); }), rand);
      } });
    });
    GENS.push(listGen('pl', 'science', plItems));
    GENS.push(comboGen('pl-cmp', 'science', choose(8, 4) * 4, function (rand) {
      var four = shuffle(PL, rand).slice(0, 4);
      var mode = rnd(rand, 0, 3);
      var key = function (p) { return mode < 2 ? p.i : p.size; };
      four.sort(function (a, b) { return key(a) - key(b); });
      var right = mode === 0 || mode === 3 ? four[0] : four[3];
      var q = [
        T('Qual destes planetas está mais perto do Sol?', 'Which of these planets is closest to the Sun?'),
        T('Qual destes planetas está mais longe do Sol?', 'Which of these planets is farthest from the Sun?'),
        T('Qual destes planetas tem o menor diâmetro?', 'Which of these planets has the smallest diameter?'),
        T('Qual destes planetas tem o maior diâmetro?', 'Which of these planets has the largest diameter?')
      ][mode];
      return {
        key: mode + ':' + four.map(function (p) { return p.i; }).sort().join('.'),
        level: mode < 2 ? 2 : 3,
        q: build('', 'science', q, [T(right.pt, right.en)].concat(four.filter(function (p) { return p !== right; }).map(function (p) { return T(p.pt, p.en); })), rand)
      };
    }));

    // Units
    var U = F.UNITS.map(function (r, i) { return { i: i, qpt: r[0], qen: r[1], unit: r[2], unitEn: r[3], sym: r[4], level: +r[5], fem: /^(mole|candela)$/.test(r[2]) }; });
    var uItems = [];
    U.forEach(function (u) {
      uItems.push({ id: 'u-' + u.i, level: u.level, make: function (rand) {
        return ask('', 'science', T('Qual é a unidade SI de ' + u.qpt + '?', 'What is the SI unit of ' + u.qen + '?'), T(u.unit, u.unitEn), U.map(function (o) { return T(o.unit, o.unitEn); }), rand);
      } });
      uItems.push({ id: 'ur-' + u.i, level: clampLevel(u.level + 1), make: function (rand) {
        return ask('', 'science', T((u.fem ? 'A ' : 'O ') + u.unit + ' é a unidade SI de…', 'The ' + u.unitEn + ' is the SI unit of…'),
          T(u.qpt, u.qen), U.map(function (o) { return T(o.qpt, o.qen); }), rand);
      } });
      uItems.push({ id: 'us-' + u.i, level: clampLevel(u.level + 1), make: function (rand) {
        return ask('', 'science', T('Qual é o símbolo ' + (u.fem ? 'da ' : 'do ') + u.unit + '?', 'What is the symbol of the ' + u.unitEn + '?'), u.sym, U.map(function (o) { return o.sym; }), rand);
      } });
    });
    GENS.push(listGen('units', 'science', uItems));

    // Unit conversions, both ways: [big unit pt, en, small unit pt, en, factor, how many, level]
    var CONV = [
      ['quilómetros', 'kilometres', 'metros', 'metres', 1000, 300, 1],
      ['metros', 'metres', 'centímetros', 'centimetres', 100, 300, 1],
      ['centímetros', 'centimetres', 'milímetros', 'millimetres', 10, 300, 2],
      ['metros', 'metres', 'milímetros', 'millimetres', 1000, 200, 2],
      ['quilómetros', 'kilometres', 'centímetros', 'centimetres', 100000, 20, 4],
      ['quilogramas', 'kilograms', 'gramas', 'grams', 1000, 300, 1],
      ['toneladas', 'tonnes', 'quilogramas', 'kilograms', 1000, 200, 3],
      ['gramas', 'grams', 'miligramas', 'milligrams', 1000, 200, 3],
      ['litros', 'litres', 'mililitros', 'millilitres', 1000, 200, 2],
      ['litros', 'litres', 'centilitros', 'centilitres', 100, 200, 3],
      ['litros', 'litres', 'decilitros', 'decilitres', 10, 200, 3],
      ['horas', 'hours', 'minutos', 'minutes', 60, 100, 2],
      ['minutos', 'minutes', 'segundos', 'seconds', 60, 100, 2],
      ['horas', 'hours', 'segundos', 'seconds', 3600, 24, 4],
      ['dias', 'days', 'horas', 'hours', 24, 100, 3],
      ['semanas', 'weeks', 'dias', 'days', 7, 104, 2],
      ['anos', 'years', 'meses', 'months', 12, 100, 2],
      ['décadas', 'decades', 'anos', 'years', 10, 100, 1],
      ['séculos', 'centuries', 'anos', 'years', 100, 21, 2],
      ['metros quadrados', 'square metres', 'centímetros quadrados', 'square centimetres', 10000, 20, 4],
      ['metros cúbicos', 'cubic metres', 'litros', 'litres', 1000, 100, 4]
    ];
    var cItems = [];
    function convOpts(rand, ans, f, v) {
      var opts = [ans * 10, ans / 10, ans + (f > 1 ? f : 1), ans * f, ans + 1, ans - 1, ans * 2]
        .filter(function (x) { return x > 0 && x !== ans && Math.round(x) === x; });
      return opts.concat(nearNumbers(rand, ans, Math.max(3, Math.round(ans / 4)), 1, ans * 3 + 10));
    }
    function quant(w) { return /^(horas|semanas|décadas|toneladas)$/.test(w) ? 'Quantas ' : 'Quantos '; }
    CONV.forEach(function (c, ci) {
      // From 2: "1 quilómetros" would read wrong in both languages.
      for (var v = 2; v <= c[5]; v++) {
        (function (v) {
          var small = v * c[4];
          // Big to small: "How many metres are there in 3 kilometres?"
          cItems.push({ id: 'cv-' + ci + '-' + v, level: c[6], make: function (rand) {
            return ask('', 'science', T(quant(c[2]) + c[2] + ' há em ' + v + ' ' + c[0] + '?', 'How many ' + c[3] + ' are there in ' + v + ' ' + c[1] + '?'),
              String(small), convOpts(rand, small, c[4], v).map(String), rand);
          } });
          // Small to big: "How many kilometres are 3000 metres?"
          cItems.push({ id: 'cr-' + ci + '-' + v, level: clampLevel(c[6] + 1), make: function (rand) {
            return ask('', 'science', T(quant(c[0]) + c[0] + ' são ' + small + ' ' + c[2] + '?', 'How many ' + c[1] + ' are ' + small + ' ' + c[3] + '?'),
              String(v), convOpts(rand, v, c[4], v).map(String), rand);
          } });
        })(v);
      }
    });
    for (var tc = -100; tc <= 500; tc += 5) {
      (function (tc) {
        var tf = tc * 9 / 5 + 32;
        cItems.push({ id: 'tf-' + tc, level: 4, make: function (rand) {
          return build('', 'science', T(tc + ' °C correspondem a quantos graus Fahrenheit?', 'How many degrees Fahrenheit is ' + tc + ' °C?'),
            [tf, tf + 9, tf - 9, tc + 32].filter(function (x, k, a) { return a.indexOf(x) === k; }).concat([tf + 18]).slice(0, 4).map(function (x) { return both(x + ' °F'); }), rand);
        } });
      })(tc);
    }
    // The state of water at normal pressure.
    var STATES = [T('Sólido', 'Solid'), T('Líquido', 'Liquid'), T('Gasoso', 'Gas'), T('Plasma', 'Plasma')];
    for (var tw = -60; tw <= 160; tw++) {
      if (tw === 0 || tw === 100) continue;
      (function (tw) {
        var st = tw < 0 ? 0 : tw < 100 ? 1 : 2;
        cItems.push({ id: 'h2o-' + tw, level: 2, make: function (rand) {
          return build('', 'science', T('À pressão normal, em que estado está a água pura a ' + tw + ' °C?', 'At normal pressure, what state is pure water in at ' + tw + ' °C?'),
            [STATES[st]].concat(STATES.filter(function (_, k) { return k !== st; })), rand);
        } });
      })(tw);
    }
    // Thunder: sound travels about 340 m every second.
    for (var ts = 1; ts <= 30; ts++) {
      (function (ts) {
        cItems.push({ id: 'thunder-' + ts, level: 3, make: function (rand) {
          return build('', 'science', T('Ouves o trovão ' + ts + ' s depois de veres o relâmpago. A que distância está a trovoada? (som: 340 m/s)',
            'You hear thunder ' + ts + ' s after seeing the lightning. How far away is the storm? (sound: 340 m/s)'),
            [340 * ts, 300000 * ts, 340 + ts, 34 * ts].map(function (x) { return both(x + ' m'); }), rand);
        } });
      })(ts);
    }
    // Celsius and kelvin: T(K) = T(°C) + 273.
    for (var k = -273; k <= 500; k++) {
      (function (c) {
        var K = c + 273;
        cItems.push({ id: 'ck-' + c, level: 3, make: function (rand) {
          return build('', 'science', T('A quantos kelvin correspondem ' + c + ' °C?', 'How many kelvin is ' + c + ' °C?'),
            [K, c - 273 > 0 ? c - 273 : K + 100, K + 10, K - 10].filter(function (x, i, a) { return a.indexOf(x) === i; }).concat([K + 1]).slice(0, 4).map(function (x) { return both(x + ' K'); }), rand);
        } });
        if (K > 0) cItems.push({ id: 'kc-' + c, level: 4, make: function (rand) {
          return build('', 'science', T('A quantos graus Celsius correspondem ' + K + ' K?', 'How many degrees Celsius is ' + K + ' K?'),
            [c, K + 273, c + 10, c - 10].filter(function (x, i, a) { return a.indexOf(x) === i; }).concat([c + 1]).slice(0, 4).map(function (x) { return both(x + ' °C'); }), rand);
        } });
      })(k);
    }
    GENS.push(listGen('conv', 'science', cItems));

    // Continents and oceans
    function bigGen(id, list, ptNoun, enNoun, ptNounPl, enNounPl) {
      var L = list.map(function (r, i) { return { i: i, pt: r[0], en: r[1] }; });
      return comboGen(id, 'science', choose(L.length, 4) * 2, function (rand) {
        var picked = shuffle(L, rand).slice(0, 4).sort(function (a, b) { return a.i - b.i; });
        var big = rand() < 0.5;
        var right = big ? picked[0] : picked[3];
        var answers = [T(right.pt, right.en)].concat(picked.filter(function (p) { return p !== right; }).map(function (p) { return T(p.pt, p.en); }));
        return {
          key: (big ? 'b' : 's') + picked.map(function (p) { return p.i; }).join('.'),
          level: big ? 2 : 3,
          q: build('', 'science', big
            ? T('Qual destes ' + ptNounPl + ' é o maior?', 'Which of these ' + enNounPl + ' is the biggest?')
            : T('Qual destes ' + ptNounPl + ' é o mais pequeno?', 'Which of these ' + enNounPl + ' is the smallest?'), answers, rand)
        };
      });
    }
    GENS.push(bigGen('cont', F.CONTINENTS, 'continente', 'continent', 'continentes', 'continents'));
    GENS.push(bigGen('ocean', F.OCEANS.map(function (r) { return ['Oceano ' + r[0], r[1] + ' Ocean']; }), 'oceano', 'ocean', 'oceanos', 'oceans'));

    // Discoveries
    var D = F.DISCOVERIES.map(function (r, i) { return { i: i, year: +r[0], who: r[1], whoEn: r[2], pt: r[3], en: r[4], level: +r[5] }; });
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    var dItems = [];
    D.forEach(function (d) {
      dItems.push({ id: 'who-' + d.i, level: d.level, make: function (rand) {
        return ask('', 'science', T('Quem ' + d.pt.replace(/^fizeram /, 'fez ').replace(/^descreveram /, 'descreveu ').replace(/^descobriram /, 'descobriu ') + '?', 'Who ' + d.en + '?'), T(cap(d.who), cap(d.whoEn)), D.map(function (o) { return T(cap(o.who), cap(o.whoEn)); }), rand);
      } });
      dItems.push({ id: 'yr-' + d.i, level: clampLevel(d.level + 1), make: function (rand) {
        return build('', 'science', T('Em que ano aconteceu isto: ' + d.who + ' ' + d.pt + '?', 'In which year did this happen: ' + d.whoEn + ' ' + d.en + '?'),
          [d.year].concat(nearNumbers(rand, d.year, 15, 1500, 2025)).map(both), rand);
      } });
    });
    GENS.push(listGen('disc', 'science', dItems));
    GENS.push(comboGen('disc-order', 'science', choose(D.length, 4) * 2, function (rand) {
      var four = shuffle(D, rand).slice(0, 4).sort(function (a, b) { return a.year - b.year; });
      var first = rand() < 0.5;
      var right = first ? four[0] : four[3];
      var gap = first ? four[1].year - four[0].year : four[3].year - four[2].year;
      function txt(d) { return T(cap(d.who) + ' ' + d.pt, cap(d.whoEn) + ' ' + d.en); }
      return {
        key: (first ? 'f' : 'l') + four.map(function (d) { return d.i; }).join('.'),
        level: gapLevel(gap),
        q: build('', 'science', first
          ? T('Qual destes acontecimentos foi o primeiro?', 'Which of these happened first?')
          : T('Qual destes acontecimentos foi o mais recente?', 'Which of these happened most recently?'),
          [txt(right)].concat(four.filter(function (d) { return d !== right; }).map(txt)), rand)
      };
    }));
  })();

  // ============================================================= portuguese
  (function () {
    var PERSONS = ['Eu', 'Tu', 'Ele', 'Nós', 'Eles'];
    var TENSES = {
      pres: { pt: 'presente do indicativo', en: 'present tense (presente do indicativo)' },
      perf: { pt: 'pretérito perfeito', en: 'simple past (pretérito perfeito)' },
      imp: { pt: 'pretérito imperfeito', en: 'past continuous (pretérito imperfeito)' },
      fut: { pt: 'futuro do indicativo', en: 'future tense (futuro do indicativo)' },
      cond: { pt: 'condicional', en: 'conditional (condicional)' },
      mqp: { pt: 'pretérito mais-que-perfeito', en: 'simple pluperfect (pretérito mais-que-perfeito)' },
      cpres: { pt: 'presente do conjuntivo', en: 'present subjunctive (presente do conjuntivo)' },
      cimp: { pt: 'pretérito imperfeito do conjuntivo', en: 'imperfect subjunctive (pretérito imperfeito do conjuntivo)' }
    };
    var TENSE_KEYS = Object.keys(TENSES);
    var END = {
      pres: { ar: ['o', 'as', 'a', 'amos', 'am'], er: ['o', 'es', 'e', 'emos', 'em'], ir: ['o', 'es', 'e', 'imos', 'em'] },
      perf: { ar: ['ei', 'aste', 'ou', 'ámos', 'aram'], er: ['i', 'este', 'eu', 'emos', 'eram'], ir: ['i', 'iste', 'iu', 'imos', 'iram'] },
      imp: { ar: ['ava', 'avas', 'ava', 'ávamos', 'avam'], er: ['ia', 'ias', 'ia', 'íamos', 'iam'], ir: ['ia', 'ias', 'ia', 'íamos', 'iam'] }
    };
    // Before an "e", -car, -gar and -çar verbs change their spelling: fiquei, chegue, comecei.
    function softStem(stem) {
      if (/c$/.test(stem)) return stem.slice(0, -1) + 'qu';
      if (/g$/.test(stem)) return stem.slice(0, -1) + 'gu';
      if (/ç$/.test(stem)) return stem.slice(0, -1) + 'c';
      return stem;
    }
    /** The five forms (eu, tu, ele, nós, eles) of a regular verb in a tense. */
    function conj(verb, tense) {
      var stem = verb.slice(0, -2), type = verb.slice(-2);
      var v = { ar: 'a', er: 'e', ir: 'i' }[type], va = { ar: 'á', er: 'ê', ir: 'í' }[type];
      switch (tense) {
        case 'fut': return ['ei', 'ás', 'á', 'emos', 'ão'].map(function (e) { return verb + e; });
        case 'cond': return ['ia', 'ias', 'ia', 'íamos', 'iam'].map(function (e) { return verb + e; });
        case 'mqp': return [stem + v + 'ra', stem + v + 'ras', stem + v + 'ra', stem + va + 'ramos', stem + v + 'ram'];
        case 'cimp': return [stem + v + 'sse', stem + v + 'sses', stem + v + 'sse', stem + va + 'ssemos', stem + v + 'ssem'];
        case 'cpres': {
          var cs = type === 'ar' ? softStem(stem) : stem, e = type === 'ar' ? 'e' : 'a';
          return [cs + e, cs + e + 's', cs + e, cs + e + 'mos', cs + e + 'm'];
        }
        default: {
          var forms = END[tense][type].map(function (x) { return stem + x; });
          if (tense === 'perf' && type === 'ar') forms[0] = softStem(stem) + 'ei';
          return forms;
        }
      }
    }
    // The subject as it is written in the sentence: "Que eu ___", "Se eu ___".
    function subject(tense, person) {
      if (tense === 'cpres') return 'Que ' + PERSONS[person].toLowerCase();
      if (tense === 'cimp') return 'Se ' + PERSONS[person].toLowerCase();
      return PERSONS[person];
    }
    function conjQ(verb, tense, person, right, all, rand) {
      return ask('', 'portuguese',
        T('Completa no ' + TENSES[tense].pt + ': "' + subject(tense, person) + ' ___ (' + verb + ')."',
          'Complete in the Portuguese ' + TENSES[tense].en + ': "' + subject(tense, person) + ' ___ (' + verb + ')."'),
        right, all, rand);
    }
    TEST_HOOKS.conj = conj;
    TEST_HOOKS.TENSES = TENSES;
    var items = [], tenseItems = [];
    var LV = { pres: 1, fut: 2, perf: 2, imp: 3, cond: 3, cpres: 3, mqp: 4, cimp: 4 };
    var tenseName = function (k) { return T(TENSES[k].pt, TENSES[k].pt); };
    F.VERBS_AR.concat(F.VERBS_ER, F.VERBS_IR).forEach(function (verb) {
      var forms = {}, where = {};
      TENSE_KEYS.forEach(function (t) {
        forms[t] = conj(verb, t);
        forms[t].forEach(function (f) { (where[f] = where[f] || {})[t] = true; });
      });
      var all = [].concat.apply([], TENSE_KEYS.map(function (t) { return forms[t]; }));
      TENSE_KEYS.forEach(function (t) {
        for (var p = 0; p < 5; p++) {
          (function (t, p) {
            items.push({ id: verb + '-' + t + p, level: clampLevel(LV[t] + (verb.slice(-2) === 'ar' ? 0 : 1)), make: function (rand) {
              return conjQ(verb, t, p, forms[t][p], all, rand);
            } });
            // "Which tense is «falaríamos»?" — only for forms that belong to a single tense.
            var form = forms[t][p];
            if (form === verb || Object.keys(where[form]).length !== 1 || (p === 2 && forms[t][0] === form)) return;
            tenseItems.push({ id: verb + '-' + t + p, level: LV[t] >= 3 ? 4 : 3, make: function (rand) {
              return ask('', 'portuguese', T('Em que tempo verbal está a forma "' + form + '" (verbo ' + verb + ')?',
                'Which Portuguese tense is the form "' + form + '" (verb ' + verb + ') in?'),
                tenseName(t), TENSE_KEYS.filter(function (k) { return k !== t; }).map(tenseName), rand);
            } });
          })(t, p);
        }
      });
    });
    F.VERBS_IRREGULAR.forEach(function (r) {
      var verb = r[0];
      var forms = { pres: r[1].split(','), perf: r[2].split(','), imp: r[3].split(','), fut: r[4].split(',') };
      var all = forms.pres.concat(forms.perf, forms.imp, forms.fut);
      var lv = { pres: 3, perf: 4, imp: 3, fut: 3 };
      Object.keys(forms).forEach(function (t) {
        for (var p = 0; p < 5; p++) {
          (function (t, p) {
            items.push({ id: verb + '-' + t + p, level: lv[t], make: function (rand) { return conjQ(verb, t, p, forms[t][p], all, rand); } });
          })(t, p);
        }
      });
    });
    GENS.push(listGen('conj', 'portuguese', items));
    GENS.push(listGen('conj-tense', 'portuguese', tenseItems));

    // Plurals: wrong answers are the plausible mistakes.
    function pluralMistakes(s) {
      var out = [];
      if (s.indexOf('-') > 0) {
        var parts = s.split('-');
        out.push(parts[0] + 's-' + parts.slice(1).join('-'), parts[0] + 's-' + parts.slice(1).join('-') + 's', s + 's', s + 'es');
      }
      if (/ão$/.test(s)) { var st = s.slice(0, -2); out.push(st + 'ões', st + 'ães', st + 'ãos', s + 'es'); }
      if (/el$/.test(s)) { var e = s.slice(0, -2); out.push(e + 'eis', e + 'éis', s + 's', s + 'es'); }
      if (/ol$/.test(s)) { var o = s.slice(0, -2); out.push(o + 'ois', o + 'óis', s + 's', s + 'es'); }
      if (/[ai]l$/.test(s)) { out.push(s.slice(0, -1) + 'is', s.slice(0, -1) + 'eis', s + 's', s + 'es'); }
      if (/ul$/.test(s)) { out.push(s + 's', s + 'es', s.slice(0, -1) + 'is'); }
      if (/m$/.test(s)) { out.push(s + 's', s.slice(0, -1) + 'ns', s + 'es'); }
      if (/[rzs]$/.test(s)) { out.push(s + 's', s + 'es', s + 'ses', s.replace(/[éêá]/, function (c) { return { 'é': 'e', 'ê': 'e', 'á': 'a' }[c]; }) + 'es'); }
      if (/[ueéi]$/.test(s)) { out.push(s + 's', s + 'es', s + 'is'); }
      out.push(s + 's', s + 'es', s + 'is', plain(s) + 's');
      return out;
    }
    var pItems = F.PLURALS.map(function (r, i) {
      var level = /ão$|il$|el$|ol$/.test(r[0]) ? 2 : r[0].indexOf('-') > 0 ? 4 : r[0] === r[1] ? 3 : 1;
      if (/ãos$|ães$/.test(r[1])) level = 3;
      return { id: 'pl-' + i, level: level, make: function (rand) {
        return ask('', 'portuguese', T('Qual é o plural de "' + r[0] + '"?', 'What is the plural of the Portuguese word "' + r[0] + '"?'),
          r[1], pluralMistakes(r[0]).filter(function (w) { return w !== r[1]; }), rand);
      } };
    });
    GENS.push(listGen('plural', 'portuguese', pItems));

    // Feminine and masculine
    var FEM = F.FEMININES;
    var fItems = [];
    FEM.forEach(function (r, i) {
      fItems.push({ id: 'fem-' + i, level: i < 20 ? 1 : 2, make: function (rand) {
        var naive = /[rlzão]$/.test(r[0]) ? [r[0] + 'a'] : [];
        return ask('', 'portuguese', T('Qual é o feminino de "' + r[0] + '"?', 'What is the feminine of the Portuguese word "' + r[0] + '"?'),
          r[1], naive.concat(FEM.map(function (x) { return x[1]; })), rand);
      } });
      fItems.push({ id: 'masc-' + i, level: i < 20 ? 2 : 3, make: function (rand) {
        return ask('', 'portuguese', T('Qual é o masculino de "' + r[1] + '"?', 'What is the masculine of the Portuguese word "' + r[1] + '"?'),
          r[0], FEM.map(function (x) { return x[0]; }), rand);
      } });
    });
    GENS.push(listGen('gender', 'portuguese', fItems));

    // Collective nouns
    var COL = F.COLLECTIVES;
    var colItems = [];
    // Overlapping groups: cattle can be a rebanho as well as a manada.
    var COL_CLASH = { manada: ['rebanho'], rebanho: ['manada'] };
    COL.forEach(function (r, i) {
      var clash = COL_CLASH[r[0]] || [];
      colItems.push({ id: 'col-' + i, level: i < 12 ? 2 : 3, make: function (rand) {
        return ask('', 'portuguese', T('Como se chama um conjunto de ' + r[1] + '?', 'In Portuguese, what is the collective noun for a group of ' + r[2] + ' (' + r[1] + ')?'),
          r[0], COL.filter(function (x) { return clash.indexOf(x[0]) < 0; }).map(function (x) { return x[0]; }), rand);
      } });
      colItems.push({ id: 'colr-' + i, level: i < 12 ? 2 : 4, make: function (rand) {
        return ask('', 'portuguese', T('"' + r[0] + '" é um conjunto de…', 'In Portuguese, the word "' + r[0] + '" means a group of…'),
          T(r[1], r[2]), COL.filter(function (x) { return clash.indexOf(x[0]) < 0; }).map(function (x) { return T(x[1], x[2]); }), rand);
      } });
    });
    GENS.push(listGen('collective', 'portuguese', colItems));

    // Synonyms: the wrong answers never share a stem with the group.
    var SYN = F.SYNONYMS;
    var sItems = [];
    SYN.forEach(function (g, gi) {
      var stems = g.map(function (w) { return plain(w).slice(0, 4); });
      var pool = [];
      SYN.forEach(function (o, oi) { if (oi !== gi) o.forEach(function (w) { if (stems.indexOf(plain(w).slice(0, 4)) < 0) pool.push(w); }); });
      g.forEach(function (w, wi) {
        g.forEach(function (s, si) {
          if (si === wi) return;
          sItems.push({ id: 'syn-' + gi + '-' + wi + '-' + si, level: wi === 0 ? 2 : wi + si >= 3 ? 4 : 3, make: function (rand) {
            return ask('', 'portuguese', T('Qual é o sinónimo de "' + w + '"?', 'Which Portuguese word is a synonym of "' + w + '"?'),
              s, pool, rand);
          } });
        });
      });
    });
    GENS.push(listGen('syn', 'portuguese', sItems));

    // Opposites (Portuguese and English share the logic)
    function oppositeGen(id, topic, pairs, clusters, qText, levelOf) {
      var words = [];
      pairs.forEach(function (p) { words.push(p[0], p[1]); });
      function clusterOf(w) {
        for (var c = 0; c < clusters.length; c++) if (clusters[c].indexOf(w) >= 0) return c;
        return -1;
      }
      var its = [];
      pairs.forEach(function (p, pi) {
        [[p[0], p[1]], [p[1], p[0]]].forEach(function (d, di) {
          var cw = clusterOf(d[0]), ca = clusterOf(d[1]);
          var pool = words.filter(function (w) {
            if (w === d[0] || w === d[1]) return false;
            var c = clusterOf(w);
            return c < 0 || (c !== cw && c !== ca);
          });
          its.push({ id: 'op-' + pi + '-' + di, level: levelOf(pi, di), make: function (rand) {
            return ask('', topic, qText(d[0]), d[1], pool, rand);
          } });
        });
      });
      return listGen(id, topic, its);
    }
    GENS.push(oppositeGen('ant', 'portuguese', F.ANTONYMS, F.ANTONYM_CLUSTERS, function (w) {
      return T('Qual é o antónimo (contrário) de "' + w + '"?', 'What is the antonym (opposite) of the Portuguese word "' + w + '"?');
    }, function (pi, di) { return pi < 30 ? 1 + di : pi < 60 ? 2 + di : 3 + di; }));

    // Word classes
    var WC = F.WORD_CLASSES;
    var classes = Object.keys(F.WORD_CLASS_NAMES);
    var wcItems = WC.map(function (r, i) {
      return { id: 'wc-' + i, level: r[1] === 'adv' ? 3 : 2, make: function (rand) {
        return build('', 'portuguese', T('A palavra "' + r[0] + '" é…', 'In Portuguese, the word "' + r[0] + '" is…'),
          [F.WORD_CLASS_NAMES[r[1]]].concat(classes.filter(function (c) { return c !== r[1]; }).map(function (c) { return F.WORD_CLASS_NAMES[c]; })), rand);
      } };
    });
    GENS.push(listGen('wc', 'portuguese', wcItems));
    var wcCount = 0;
    classes.forEach(function (c) {
      var n = WC.filter(function (r) { return r[1] === c; }).length;
      wcCount += n * choose(WC.length - n, 3);
    });
    GENS.push(comboGen('wc-which', 'portuguese', wcCount, function (rand) {
      var c = pick(rand, classes);
      var mine = WC.filter(function (r) { return r[1] === c; });
      var right = pick(rand, mine);
      var others = shuffle(WC.filter(function (r) { return r[1] !== c; }), rand).slice(0, 3);
      var n = F.WORD_CLASS_NAMES[c];
      return {
        key: c + WC.indexOf(right) + '.' + others.map(function (r) { return WC.indexOf(r); }).sort().join('.'),
        level: c === 'adv' ? 3 : c === 'noun' ? 1 : 2,
        q: build('', 'portuguese', T('Qual destas palavras é um ' + n.pt + '?', 'Which of these Portuguese words is ' + n.aen + '?'),
          [right[0]].concat(others.map(function (r) { return r[0]; })).map(both), rand)
      };
    }));

    // Spelling
    var spItems = F.SPELLING.map(function (r, i) {
      return { id: 'sp-' + i, level: +r[4], make: function (rand) {
        return build('', 'portuguese', T('Qual destas palavras está escrita corretamente?', 'Which of these Portuguese words is spelt correctly?'),
          r.slice(0, 4).map(both), rand);
      } };
    });
    GENS.push(listGen('spell', 'portuguese', spItems));
  })();

  // ================================================================ english
  (function () {
    // Vocabulary, both ways. Wrong answers come from the same category.
    var V = F.VOCAB.map(function (r, i) { return { i: i, cat: r[0], pt: r[1], en: r[2] }; });
    var EASY = ['animal', 'colour', 'family', 'body', 'school', 'food'];
    var HARD = ['weather', 'clothes', 'job', 'adj'];
    function vLevel(v, dir) { var b = EASY.indexOf(v.cat) >= 0 ? 1 : HARD.indexOf(v.cat) >= 0 ? 3 : 2; return clampLevel(b + dir); }
    var items = [];
    V.forEach(function (v) {
      var same = V.filter(function (o) { return o.cat === v.cat && !F.vocabClash(o.pt, v.pt); });
      items.push({ id: 'te-' + v.i, level: vLevel(v, 0), make: function (rand) {
        return ask('', 'english', T('Como se diz "' + v.pt + '" em inglês?', 'What is the Portuguese word "' + v.pt + '" in English?'),
          v.en, same.map(function (o) { return o.en; }), rand);
      } });
      items.push({ id: 'tp-' + v.i, level: vLevel(v, 1), make: function (rand) {
        return ask('', 'english', T('O que significa "' + v.en + '" em português?', 'What does "' + v.en + '" mean in Portuguese?'),
          v.pt, same.map(function (o) { return o.pt; }), rand);
      } });
    });
    GENS.push(listGen('voc', 'english', items));

    var cats = Object.keys(F.VOCAB_CATEGORIES);
    // Categories that overlap (an "orange" is food and a colour): never mixed.
    var CLASH = { food: ['animal', 'colour'], animal: ['food'], colour: ['food'], place: ['house', 'school'],
      house: ['place', 'school', 'clothes', 'food', 'animal', 'family'], school: ['job', 'place', 'house', 'clothes'], clothes: ['house', 'school'], job: ['school', 'family'], family: ['job'] };
    var inCat = V.filter(function (v) { return F.VOCAB_NOT_IN_CATEGORY.indexOf(v.pt) < 0; });
    var catCount = 0;
    cats.forEach(function (c) {
      var n = inCat.filter(function (v) { return v.cat === c; }).length;
      var m = V.filter(function (v) { return v.cat !== c && cats.indexOf(v.cat) >= 0 && (CLASH[c] || []).indexOf(v.cat) < 0; }).length;
      catCount += n * choose(m, 3);
    });
    GENS.push(comboGen('voc-cat', 'english', catCount, function (rand) {
      var c = pick(rand, cats);
      var right = pick(rand, inCat.filter(function (v) { return v.cat === c; }));
      var others = shuffle(V.filter(function (v) { return v.cat !== c && cats.indexOf(v.cat) >= 0 && (CLASH[c] || []).indexOf(v.cat) < 0; }), rand).slice(0, 3);
      var n = F.VOCAB_CATEGORIES[c];
      return {
        key: c + right.i + '.' + others.map(function (v) { return v.i; }).sort().join('.'),
        level: EASY.indexOf(c) >= 0 ? 1 : 2,
        q: build('', 'english', T('Qual destas palavras inglesas é ' + n.pt + '?', 'Which of these English words is ' + n.en + '?'),
          [right.en].concat(others.map(function (v) { return v.en; })).map(both), rand)
      };
    }));

    // Irregular verbs
    var IR = F.IRREGULAR.map(function (r, i) { return { i: i, base: r[0], past: r[1], pp: r[2], pt: r[3] }; });
    function regular(b) { return /e$/.test(b) ? b + 'd' : b + 'ed'; }
    var irItems = [];
    IR.forEach(function (v) {
      var common = ['go', 'eat', 'see', 'come', 'do', 'have', 'make', 'run', 'swim', 'drink', 'buy', 'write', 'read', 'say', 'take', 'give'].indexOf(v.base) >= 0;
      irItems.push({ id: 'past-' + v.i, level: common ? 2 : 3, make: function (rand) {
        var pool = [regular(v.base), v.pp, v.base, v.base + 's', regular(v.past)].concat(IR.map(function (o) { return o.past; }).filter(function () { return rand() < 0.1; }));
        return ask('', 'english', T('Qual é o passado (past simple) de "' + v.base + '"?', 'What is the past simple of "' + v.base + '"?'), v.past, pool, rand);
      } });
      irItems.push({ id: 'pp-' + v.i, level: common ? 3 : 4, make: function (rand) {
        var pool = [regular(v.base), v.past, v.base + 's', v.base + 'en', regular(v.pp)].concat(IR.map(function (o) { return o.pp; }).filter(function () { return rand() < 0.1; }));
        return ask('', 'english', T('Qual é o particípio passado de "' + v.base + '"?', 'What is the past participle of "' + v.base + '"?'), v.pp, pool, rand);
      } });
      irItems.push({ id: 'base-' + v.i, level: common ? 2 : 3, make: function (rand) {
        if (v.past === v.base) return null;
        return ask('', 'english', T('"' + v.past + '" é o passado de que verbo?', '"' + v.past + '" is the past simple of which verb?'), v.base,
          IR.filter(function (o) { return o.base !== v.past; }).map(function (o) { return o.base; }), rand);
      } });
      if (v.pt) {
        irItems.push({ id: 'mean-' + v.i, level: common ? 1 : 2, make: function (rand) {
          return ask('', 'english', T('O que significa o verbo "' + v.base + '"?', 'What does the verb "' + v.base + '" mean in Portuguese?'), v.pt,
            IR.filter(function (o) { return o.pt; }).map(function (o) { return o.pt; }), rand);
        } });
        irItems.push({ id: 'tr-' + v.i, level: common ? 1 : 2, make: function (rand) {
          return ask('', 'english', T('Como se diz "' + v.pt + '" em inglês?', 'What is "' + v.pt + '" in English?'), v.base,
            IR.filter(function (o) { return o.pt; }).map(function (o) { return o.base; }), rand);
        } });
      }
    });
    GENS.push(listGen('irr', 'english', irItems));

    // Numbers in words (British English)
    var ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
      'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    var TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    function words(n) {
      if (n < 20) return ONES[n];
      if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
      if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + words(n % 100) : '');
      var r = n % 1000;
      return words(Math.floor(n / 1000)) + ' thousand' + (r ? (r < 100 ? ' and ' : ' ') + words(r) : '');
    }
    function numLevel(n) { return n <= 20 ? 1 : n < 100 ? 2 : n < 1000 ? (n % 10 === 0 ? 3 : 4) : n % 100 === 0 ? 3 : 4; }
    var MAX_NUM = 20000;
    function nearNums(rand, n) {
      var c = [n + 1, n - 1, n + 10, n - 10, n + 100, n - 100, n + 1000, n - 1000, +String(n).split('').reverse().join('')];
      if (n % 10 === 0 && n < 100) c.push(n / 10 + 10);
      return shuffle(c.filter(function (x) { return x > 0 && x <= MAX_NUM && x !== n; }), rand);
    }
    TEST_HOOKS.words = words;
    TEST_HOOKS.ordinal = function (n) { return ordinal(n); };
    var numItems = [];
    for (var n = 1; n <= MAX_NUM; n++) {
      (function (n) {
        numItems.push({ id: 'w-' + n, level: numLevel(n), make: function (rand) {
          return ask('', 'english', T('Como se escreve ' + n + ' em inglês?', 'How do you write ' + n + ' in words?'), words(n), nearNums(rand, n).map(words), rand);
        } });
        numItems.push({ id: 'n-' + n, level: numLevel(n), make: function (rand) {
          return ask('', 'english', T('Que número é "' + words(n) + '"?', 'Which number is "' + words(n) + '"?'), String(n), nearNums(rand, n).map(String), rand);
        } });
      })(n);
    }
    // Ordinals 1st–31st
    var ORD = { 1: 'first', 2: 'second', 3: 'third', 5: 'fifth', 8: 'eighth', 9: 'ninth', 12: 'twelfth' };
    function ordinal(n) {
      if (ORD[n]) return ORD[n];
      if (n < 20) return ONES[n] + 'th';
      if (n % 10 === 0) return TENS[n / 10].slice(0, -1) + 'ieth';
      return TENS[Math.floor(n / 10)] + '-' + ordinal(n % 10);
    }
    for (var o = 1; o <= 31; o++) {
      (function (o) {
        numItems.push({ id: 'o-' + o, level: o <= 3 ? 1 : o <= 12 ? 2 : 3, make: function (rand) {
          var c = [o + 1, o - 1, o + 10, o - 10, o + 2].filter(function (x) { return x > 0 && x <= 40 && x !== o; });
          return ask('', 'english', T('Como se diz o ' + o + '.º em inglês?', 'How do you write the ordinal number ' + o + ' in English?'), ordinal(o),
            c.map(ordinal).concat([words(o) + 'th']), rand);
        } });
      })(o);
    }
    GENS.push(listGen('num', 'english', numItems));

    // Years (1100–1999), read the British way: "nineteen eighty-four", "fifteen hundred", "eighteen oh five".
    function year(y) {
      var a = Math.floor(y / 100), b = y % 100;
      return words(a) + ' ' + (b === 0 ? 'hundred' : b < 10 ? 'oh ' + ONES[b] : words(b));
    }
    TEST_HOOKS.year = year;
    var yItems = [];
    for (var y = 1100; y <= 1999; y++) {
      (function (y) {
        var near = [y + 1, y - 1, y + 10, y - 10, y + 100, y - 100].filter(function (x) { return x >= 1100 && x <= 1999; });
        yItems.push({ id: 'yw-' + y, level: 3, make: function (rand) {
          return ask('', 'english', T('Como se lê o ano ' + y + ' em inglês?', 'How do you say the year ' + y + ' in English?'), year(y), near.map(year), rand);
        } });
        yItems.push({ id: 'yn-' + y, level: 3, make: function (rand) {
          return ask('', 'english', T('Que ano é "' + year(y) + '"?', 'Which year is "' + year(y) + '"?'), String(y), near.map(String), rand);
        } });
      })(y);
    }
    GENS.push(listGen('years', 'english', yItems));

    // Dates: "the twenty-fifth of December".
    var MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var MONTHS_PT = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    var DAYS_IN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    function date(d, m) { return 'the ' + ordinal(d) + ' of ' + MONTHS_EN[m]; }
    var dItems = [];
    MONTHS_EN.forEach(function (_, m) {
      for (var d = 1; d <= DAYS_IN[m]; d++) {
        (function (d) {
          var near = [[d + 1, m], [d - 1, m], [d, (m + 1) % 12], [d, (m + 11) % 12], [d + 10, m], [d - 10, m]]
            .filter(function (x) { return x[0] >= 1 && x[0] <= DAYS_IN[x[1]]; });
          dItems.push({ id: 'dw-' + m + '-' + d, level: 3, make: function (rand) {
            return ask('', 'english', T('Como se diz a data ' + d + ' de ' + MONTHS_PT[m] + ' em inglês?', 'How do you say ' + d + '/' + (m + 1) + ' (day/month) in English?'),
              date(d, m), near.map(function (x) { return date(x[0], x[1]); }), rand);
          } });
          dItems.push({ id: 'dn-' + m + '-' + d, level: 3, make: function (rand) {
            var pt = function (x) { return T(x[0] + ' de ' + MONTHS_PT[x[1]], x[0] + '/' + (x[1] + 1)); };
            return ask('', 'english', T('Que data é "' + date(d, m) + '"?', 'Which date (day/month) is "' + date(d, m) + '"?'), pt([d, m]), near.map(pt), rand);
          } });
        })(d);
      }
    });
    GENS.push(listGen('dates', 'english', dItems));

    // Telling the time: "a quarter to eight".
    function clock(h, m) {
      var next = h % 12 + 1;
      if (m === 0) return words(h) + " o'clock";
      if (m === 15) return 'a quarter past ' + words(h);
      if (m === 30) return 'half past ' + words(h);
      if (m === 45) return 'a quarter to ' + words(next);
      if (m < 30) return words(m) + ' past ' + words(h);
      return words(60 - m) + ' to ' + words(next);
    }
    TEST_HOOKS.clock = clock;
    var tItems = [];
    for (var h = 1; h <= 12; h++) {
      for (var mi = 0; mi < 60; mi += 5) {
        (function (h, mi) {
          var hhmm = h + ':' + (mi < 10 ? '0' : '') + mi;
          var near = [[h, (mi + 30) % 60], [h % 12 + 1, mi], [(h + 10) % 12 + 1, mi], [h, 60 - mi === 60 ? 30 : 60 - mi], [h, (mi + 15) % 60]]
            .filter(function (x) { return x[0] !== h || x[1] !== mi; });
          var lvl = mi === 0 ? 1 : mi % 15 === 0 ? 2 : 3;
          tItems.push({ id: 'cw-' + hhmm, level: lvl, make: function (rand) {
            return ask('', 'english', T('Como se diz ' + hhmm + ' em inglês?', 'How do you say ' + hhmm + ' in English?'), clock(h, mi), near.map(function (x) { return clock(x[0], x[1]); }), rand);
          } });
        })(h, mi);
      }
    }
    GENS.push(listGen('clock', 'english', tItems));

    // Regular verbs: past simple, -ing form, third person and meaning.
    var RV = F.EN_REGULAR_VERBS.map(function (r, i) { return { i: i, base: r[0].replace('*', ''), dbl: r[0].indexOf('*') > 0, pt: r[1] }; });
    function past(v) {
      var b = v.base;
      if (v.dbl) return b + b.slice(-1) + 'ed';
      if (/e$/.test(b)) return b + 'd';
      if (/[^aeiou]y$/.test(b)) return b.slice(0, -1) + 'ied';
      return b + 'ed';
    }
    function ing(v) {
      var b = v.base;
      if (v.dbl) return b + b.slice(-1) + 'ing';
      if (/ie$/.test(b)) return b.slice(0, -2) + 'ying';
      if (/[^eoy]e$/.test(b)) return b.slice(0, -1) + 'ing';
      return b + 'ing';
    }
    function third(v) {
      var b = v.base;
      if (/(s|sh|ch|x|z|o)$/.test(b)) return b + 'es';
      if (/[^aeiou]y$/.test(b)) return b.slice(0, -1) + 'ies';
      return b + 's';
    }
    TEST_HOOKS.enVerb = { past: function (b) { return past(RV.filter(function (v) { return v.base === b; })[0]); },
      ing: function (b) { return ing(RV.filter(function (v) { return v.base === b; })[0]); },
      third: function (b) { return third(RV.filter(function (v) { return v.base === b; })[0]); } };
    var rvItems = [];
    RV.forEach(function (v) {
      var b = v.base;
      var pastWrong = [b + 'ed', b + 'd', b + b.slice(-1) + 'ed', b.slice(0, -1) + 'ied', b + 's', ing(v)];
      // "traveled" / "traveling" are right in American English.
      var usOk = v.dbl && /l$/.test(b);
      if (usOk) pastWrong = pastWrong.filter(function (x) { return x !== b + 'ed'; });
      rvItems.push({ id: 'past-' + v.i, level: v.dbl || /y$/.test(b) ? 3 : 2, make: function (rand) {
        return ask('', 'english', T('Qual é o passado (past simple) de "' + b + '"?', 'What is the past simple of "' + b + '"?'),
          past(v), pastWrong.filter(function (x) { return x !== past(v); }), rand);
      } });
      var ingWrong = [b + 'ing', b.slice(0, -1) + 'ing', b + b.slice(-1) + 'ing', b.slice(0, -2) + 'ying', past(v), third(v)];
      if (usOk) ingWrong = ingWrong.filter(function (x) { return x !== b + 'ing'; });
      rvItems.push({ id: 'ing-' + v.i, level: v.dbl || /e$/.test(b) ? 3 : 2, make: function (rand) {
        return ask('', 'english', T('Qual é a forma em -ing de "' + b + '"?', 'What is the -ing form of "' + b + '"?'),
          ing(v), ingWrong.filter(function (x) { return x !== ing(v) && /ing$/.test(x) || x === past(v) || x === third(v); }), rand);
      } });
      var thirdWrong = [b + 's', b + 'es', b.slice(0, -1) + 'ies', b, past(v)];
      rvItems.push({ id: '3rd-' + v.i, level: /(s|sh|ch|x|z|o|y)$/.test(b) ? 2 : 1, make: function (rand) {
        return ask('', 'english', T('Completa: "She ___ every day." (verbo "' + b + '")', 'Complete: "She ___ every day." (verb "' + b + '")'),
          third(v), thirdWrong.filter(function (x) { return x !== third(v); }), rand);
      } });
      rvItems.push({ id: 'mean-' + v.i, level: 2, make: function (rand) {
        return ask('', 'english', T('O que significa o verbo "' + b + '"?', 'What does the verb "' + b + '" mean in Portuguese?'), v.pt, RV.map(function (o) { return o.pt; }), rand);
      } });
      rvItems.push({ id: 'tr-' + v.i, level: 2, make: function (rand) {
        return ask('', 'english', T('Como se diz "' + v.pt + '" em inglês?', 'What is the Portuguese verb "' + v.pt + '" in English?'), b, RV.map(function (o) { return o.base; }), rand);
      } });
    });
    GENS.push(listGen('reg-verbs', 'english', rvItems));

    // English opposites
    GENS.push(oppositeGenEn());
    function oppositeGenEn() {
      var pairs = F.EN_OPPOSITES, clusters = F.EN_OPPOSITE_CLUSTERS;
      var words = [];
      pairs.forEach(function (p) { words.push(p[0], p[1]); });
      function clusterOf(w) { for (var c = 0; c < clusters.length; c++) if (clusters[c].indexOf(w) >= 0) return c; return -1; }
      var its = [];
      pairs.forEach(function (p, pi) {
        [[p[0], p[1]], [p[1], p[0]]].forEach(function (d, di) {
          var cw = clusterOf(d[0]), ca = clusterOf(d[1]);
          var pool = words.filter(function (w) {
            if (w === d[0] || w === d[1]) return false;
            var c = clusterOf(w);
            return c < 0 || (c !== cw && c !== ca);
          });
          its.push({ id: 'op-' + pi + '-' + di, level: pi < 20 ? 1 + di : pi < 40 ? 2 + di : 3 + Math.min(di, 1), make: function (rand) {
            return ask('', 'english', T('Qual é o contrário de "' + d[0] + '" em inglês?', 'What is the opposite of "' + d[0] + '"?'), d[1], pool, rand);
          } });
        });
      });
      return listGen('enopp', 'english', its);
    }

    // Plurals
    var plItems = F.EN_PLURALS.map(function (r, i) {
      var s = r[0];
      var regular = /(s|x|ch|sh)$/.test(s) || /[^aeiou]y$/.test(s);
      return { id: 'pl-' + i, level: regular ? 2 : 3, make: function (rand) {
        var pool = [s + 's', s + 'es', s.replace(/y$/, 'ies'), s.replace(/fe?$/, 'ves'), s + 'en', s.replace(/f$/, 'fs'), r[1] + 's', s + 'ren', s.replace(/oo/, 'ee'), s.replace(/ou/, 'i')];
        return ask('', 'english', T('Qual é o plural de "' + s + '" em inglês?', 'What is the plural of "' + s + '"?'), r[1], pool.filter(function (w) { return w !== s; }), rand);
      } };
    });
    GENS.push(listGen('enpl', 'english', plItems));

    // Comparatives and superlatives
    var cmpItems = [];
    F.EN_COMPARE.forEach(function (r, i) {
      var a = r[0], more = /^more /.test(r[1]);
      var naiveC = a + 'er', naiveS = a + 'est';
      cmpItems.push({ id: 'cmp-' + i, level: more ? 3 : 2, make: function (rand) {
        return ask('', 'english', T('Qual é o comparativo de "' + a + '"?', 'What is the comparative of "' + a + '"?'), r[1],
          [r[2], more ? naiveC : 'more ' + a, naiveC, a + a.slice(-1) + 'er', 'most ' + a], rand);
      } });
      cmpItems.push({ id: 'sup-' + i, level: more ? 3 : 2, make: function (rand) {
        return ask('', 'english', T('Qual é o superlativo de "' + a + '"?', 'What is the superlative of "' + a + '"?'), r[2],
          [r[1], more ? naiveS : 'most ' + a, naiveS, 'more ' + a, a + a.slice(-1) + 'est'], rand);
      } });
    });
    GENS.push(listGen('cmp', 'english', cmpItems));
  })();

  // ===================================================== genius science
  // Physics and chemistry, dealt on Science squares at Genius level. Numeric
  // questions are computed, so every answer is exact.
  (function () {
    function num(x) { var r = Math.round(x * 100) / 100; return T(String(r).replace('.', ','), String(r)); }
    function withUnit(x, u) { var n = num(x); return T(n.pt + ' ' + u, n.en + ' ' + u); }
    /** Four distinct numeric options: the answer plus typical mistakes, topped up with near values. */
    function numOpts(rand, ans, mistakes, u) {
      var out = [ans];
      mistakes.concat(nearNumbers(rand, ans, Math.max(2, Math.round(Math.abs(ans) / 3)), 0, ans * 4 + 10)).forEach(function (m) {
        m = Math.round(m * 100) / 100;
        if (out.length < 4 && m > 0 && out.indexOf(m) < 0) out.push(m);
      });
      while (out.length < 4) out.push(ans + out.length * 7);
      return out.map(function (x) { return withUnit(x, u); });
    }
    function physics(id, items) { var g = listGen(id, 'science', items); g.sub = 'physics'; return g; }
    function chemistry(id, items) { var g = listGen(id, 'science', items); g.sub = 'chemistry'; return g; }
    function combo(id, sub, count, sample) { var g = comboGen(id, 'science', count, sample); g.sub = sub; return g; }
    function each(a, b, f) { var out = []; a.forEach(function (x) { b.forEach(function (y) { var it = f(x, y); if (it) out.push(it); }); }); return out; }
    function q4(id, qpt, qen, ans, mistakes, u) {
      return { id: id, level: 4, make: function (rand) { return build('', 'science', T(qpt, qen), numOpts(rand, ans, mistakes, u), rand); } };
    }
    var range = function (a, b, step) { var r = []; for (var x = a; x <= b; x += step || 1) r.push(x); return r; };

    // ---------------------------------------------------------- physics
    var P = [];
    P = P.concat(each(range(5, 150, 5), range(1, 10), function (v, t) {
      var d = v * t;
      return q4('vkm-' + v + '-' + t, 'Um carro percorre ' + d + ' km em ' + t + ' h. Qual é a sua velocidade média?',
        'A car travels ' + d + ' km in ' + t + ' h. What is its average speed?', v, [d * t, d + t, v + 10], 'km/h');
    }));
    P = P.concat(each(range(1, 40), [2, 4, 5, 10, 20, 25, 50], function (v, t) {
      var d = v * t;
      return q4('vms-' + v + '-' + t, 'Um corpo percorre ' + d + ' m em ' + t + ' s. Qual é a sua velocidade média?',
        'A body travels ' + d + ' m in ' + t + ' s. What is its average speed?', v, [d * t, d - t, v * 10], 'm/s');
    }));
    P = P.concat(each(range(1, 60), range(1, 10), function (m, a) {
      return q4('fma-' + m + '-' + a, 'Que força resultante dá a um corpo de ' + m + ' kg uma aceleração de ' + a + ' m/s²?',
        'What net force gives a ' + m + ' kg body an acceleration of ' + a + ' m/s²?', m * a, [m + a, m * a * 10, m / a], 'N');
    }));
    P = P.concat(range(1, 500).map(function (m) {
      return q4('w-' + m, 'Qual é o peso de um corpo de ' + m + ' kg na Terra? (g = 10 N/kg)',
        'What is the weight of a ' + m + ' kg body on Earth? (g = 10 N/kg)', m * 10, [m, m * 100, m + 10], 'N');
    }));
    P = P.concat(each([1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 13, 19, 21], range(1, 20), function (rho, V) {
      var m = rho * V;
      return q4('rho-' + rho + '-' + V, 'Um objeto tem ' + m + ' g de massa e ' + V + ' cm³ de volume. Qual é a sua massa volúmica?',
        'An object has a mass of ' + m + ' g and a volume of ' + V + ' cm³. What is its density?', rho, [m * V, m + V, rho * 10], 'g/cm³');
    }));
    var RES = range(1, 20).concat([25, 30, 40, 50, 100]);
    P = P.concat(each(RES, range(1, 10), function (R, I) {
      return q4('ohm-' + R + '-' + I, 'Uma resistência de ' + R + ' Ω é percorrida por uma corrente de ' + I + ' A. Qual é a tensão aos seus terminais?',
        'A current of ' + I + ' A flows through a ' + R + ' Ω resistor. What is the voltage across it?', R * I, [R + I, R / I, R * I * 10], 'V');
    }));
    P = P.concat(each(RES, range(1, 10), function (R, I) {
      var V = R * I;
      return q4('ohmi-' + R + '-' + I, 'Aplica-se uma tensão de ' + V + ' V a uma resistência de ' + R + ' Ω. Qual é a corrente?',
        'A voltage of ' + V + ' V is applied across a ' + R + ' Ω resistor. What is the current?', I, [V * R, V - R > 0 ? V - R : I + 2, I * 10], 'A');
    }));
    P = P.concat(each([3, 6, 9, 12, 24, 110, 230], range(1, 20), function (V, I) {
      return q4('pvi-' + V + '-' + I, 'Um aparelho ligado a ' + V + ' V é percorrido por ' + I + ' A. Qual é a sua potência?',
        'A device on ' + V + ' V draws ' + I + ' A. What is its power?', V * I, [V + I, V / I, V * I * 2], 'W');
    }));
    P = P.concat(each(range(1, 20), range(1, 20), function (m, v) {
      return q4('ec-' + m + '-' + v, 'Qual é a energia cinética de um corpo de ' + m + ' kg a ' + v + ' m/s?',
        'What is the kinetic energy of a ' + m + ' kg body moving at ' + v + ' m/s?', m * v * v / 2, [m * v * v, m * v / 2, m * v], 'J');
    }));
    P = P.concat(each(range(1, 20), range(1, 30), function (m, h) {
      return q4('ep-' + m + '-' + h, 'Qual é a energia potencial gravítica de um corpo de ' + m + ' kg a ' + h + ' m de altura? (g = 10 N/kg)',
        'What is the gravitational potential energy of a ' + m + ' kg body ' + h + ' m high? (g = 10 N/kg)', m * 10 * h, [m * h, m * 10 + h, m * h * 100], 'J');
    }));
    P = P.concat(each(range(100, 5000, 100), [1, 2, 4, 5, 10], function (F, A) {
      return q4('p-' + F + '-' + A, 'Uma força de ' + F + ' N atua numa área de ' + A + ' m². Qual é a pressão?',
        'A force of ' + F + ' N acts on an area of ' + A + ' m². What is the pressure?', F / A, [F * A, F - A, F / A * 10], 'Pa');
    }));
    P = P.concat(each(range(1, 50), range(1, 10), function (f, l) {
      return q4('wave-' + f + '-' + l, 'Uma onda tem frequência ' + f + ' Hz e comprimento de onda ' + l + ' m. Qual é a sua velocidade?',
        'A wave has a frequency of ' + f + ' Hz and a wavelength of ' + l + ' m. What is its speed?', f * l, [f + l, f / l, f * l * 10], 'm/s');
    }));
    P = P.concat(each(range(1, 50), range(1, 20), function (F, d) {
      return q4('work-' + F + '-' + d, 'Uma força de ' + F + ' N desloca um corpo ' + d + ' m na sua direção. Que trabalho realiza?',
        'A ' + F + ' N force moves a body ' + d + ' m in its direction. How much work does it do?', F * d, [F + d, F / d, F * d * 10], 'J');
    }));
    P = P.concat(each(range(1, 60), range(2, 10), function (dv, dt) {
      if (dv % dt) return null;
      return q4('acc-' + dv + '-' + dt, 'Um carro passa de 0 a ' + dv + ' m/s em ' + dt + ' s. Qual é a aceleração média?',
        'A car goes from 0 to ' + dv + ' m/s in ' + dt + ' s. What is its average acceleration?', dv / dt, [dv * dt, dv - dt, dv / dt * 10], 'm/s²');
    }));
    P = P.concat(each(range(1, 10), range(1, 24), function (kw, h) {
      return q4('kwh-' + kw + '-' + h, 'Um aquecedor de ' + kw + ' kW está ligado ' + h + ' h. Quanta energia gasta?',
        'A ' + kw + ' kW heater is on for ' + h + ' h. How much energy does it use?', kw * h, [kw + h, kw * h * 1000, kw * h * 60], 'kWh');
    }));
    // Weight on the Moon, Mars and Jupiter.
    [['na Lua', 'on the Moon', 1.6], ['em Marte', 'on Mars', 3.7], ['em Júpiter', 'on Jupiter', 24.8]].forEach(function (pl) {
      P = P.concat(range(1, 100).map(function (m) {
        var w = Math.round(m * pl[2] * 10) / 10;
        return q4('wpl-' + pl[1] + '-' + m, 'Qual é o peso de um corpo de ' + m + ' kg ' + pl[0] + '? (g = ' + String(pl[2]).replace('.', ',') + ' N/kg)',
          'What does a ' + m + ' kg body weigh ' + pl[1] + '? (g = ' + pl[2] + ' N/kg)', w, [m * 10, m, Math.round(m / pl[2] * 10) / 10], 'N');
      }));
    });
    // Momentum, heat, charge, power and energy from power.
    P = P.concat(each(range(1, 30), range(1, 20), function (m, v) {
      return q4('mom-' + m + '-' + v, 'Qual é o momento linear de um corpo de ' + m + ' kg a ' + v + ' m/s?',
        'What is the momentum of a ' + m + ' kg body moving at ' + v + ' m/s?', m * v, [m + v, m * v * v / 2, m * v * 10], 'kg·m/s');
    }));
    P = P.concat(each(range(1, 10), range(1, 50), function (m, dT) {
      return q4('heat-' + m + '-' + dT, 'Que energia é preciso para aquecer ' + m + ' kg de água ' + dT + ' °C? (c = 4200 J/(kg·°C))',
        'How much energy heats ' + m + ' kg of water by ' + dT + ' °C? (c = 4200 J/(kg·°C))', m * 4200 * dT, [m * dT, 4200 * dT, m * 4200 * dT * 10], 'J');
    }));
    P = P.concat(each(range(1, 10), range(1, 60), function (I, t) {
      return q4('q-' + I + '-' + t, 'Uma corrente de ' + I + ' A passa durante ' + t + ' s. Que carga elétrica passou?',
        'A current of ' + I + ' A flows for ' + t + ' s. How much electric charge passed?', I * t, [I + t, I * t * 60, t / I > 0 ? Math.round(t / I * 100) / 100 : I * t + 1], 'C');
    }));
    P = P.concat(each(range(100, 2000, 100), [1, 2, 4, 5, 10], function (W, t) {
      return q4('pow-' + W + '-' + t, 'Uma máquina realiza ' + W + ' J de trabalho em ' + t + ' s. Qual é a sua potência?',
        'A machine does ' + W + ' J of work in ' + t + ' s. What is its power?', W / t, [W * t, W - t, W / t * 10], 'W');
    }));
    P = P.concat(each(range(10, 100, 10), range(1, 30), function (Pw, t) {
      return q4('ept-' + Pw + '-' + t, 'Uma lâmpada de ' + Pw + ' W está acesa durante ' + t + ' s. Quanta energia gasta?',
        'A ' + Pw + ' W lamp is on for ' + t + ' s. How much energy does it use?', Pw * t, [Pw + t, Pw * t * 60, Pw * t / 1000], 'J');
    }));
    P = P.concat(each(range(1, 20), range(1, 10), function (m, a) {
      var F = m * a;
      return q4('afm-' + m + '-' + a, 'Uma força resultante de ' + F + ' N atua num corpo de ' + m + ' kg. Qual é a aceleração?',
        'A net force of ' + F + ' N acts on a ' + m + ' kg body. What is its acceleration?', a, [F * m, F + m, a * 10], 'm/s²');
    }));
    P = P.concat(each(range(20, 120, 10), range(1, 8), function (v, t) {
      return q4('dkm-' + v + '-' + t, 'Um comboio viaja a ' + v + ' km/h durante ' + t + ' h. Que distância percorre?',
        'A train travels at ' + v + ' km/h for ' + t + ' h. How far does it go?', v * t, [v + t, v / t, v * t * 10], 'km');
    }));
    function factItems(rows, prefix) {
      return rows.map(function (r, i) {
        function bi(x) { var p = x.split('~'); return T(p[0], p[1]); }
        return { id: prefix + i, level: 4, make: function (rand) { return build('', 'science', T(r[0], r[1]), r.slice(2, 6).map(bi), rand); } };
      });
    }
    P = P.concat(factItems(F.PHYSICS_FACTS, 'pf-'));
    GENS.push(physics('phys', P));

    var CD = F.CONDUCTORS.map(function (r, i) { return { i: i, pt: r[0], en: r[1], c: r[2] === '1' }; });
    var nC = CD.filter(function (x) { return x.c; }).length, nI = CD.length - nC;
    GENS.push(combo('phys-cond', 'physics', nC * choose(nI, 3) + nI * choose(nC, 3), function (rand) {
      var want = rand() < 0.5;
      var right = pick(rand, CD.filter(function (x) { return x.c === want; }));
      var others = shuffle(CD.filter(function (x) { return x.c !== want; }), rand).slice(0, 3);
      return {
        key: (want ? 'c' : 'i') + right.i + '.' + others.map(function (x) { return x.i; }).sort().join('.'),
        level: 4,
        q: build('', 'science', want
          ? T('Qual destes materiais é um bom condutor elétrico?', 'Which of these materials is a good electrical conductor?')
          : T('Qual destes materiais é um isolador elétrico?', 'Which of these materials is an electrical insulator?'),
          [T(right.pt, right.en)].concat(others.map(function (x) { return T(x.pt, x.en); })), rand)
      };
    }));

    // -------------------------------------------------------- chemistry
    var EL = {};
    F.ELEMENTS.forEach(function (r) { EL[r[1]] = { z: +r[0], pt: r[2], en: r[3] }; });
    var CP = F.COMPOUNDS.map(function (r, i) {
      var comp = r[3].split(',').map(function (p) { var kv = p.split(':'); return [kv[0], +kv[1]]; });
      return { i: i, pt: r[0], en: r[1], f: r[2], comp: comp };
    });
    var C = [];
    CP.forEach(function (c) {
      C.push({ id: 'fname-' + c.i, level: 4, make: function (rand) {
        return ask('', 'science', T('Que substância tem a fórmula química ' + c.f + '?', 'Which substance has the chemical formula ' + c.f + '?'),
          T(c.pt, c.en), CP.map(function (o) { return T(o.pt, o.en); }), rand);
      } });
      C.push({ id: 'ff-' + c.i, level: 4, make: function (rand) {
        return ask('', 'science', T('Qual é a fórmula química de: ' + c.pt + '?', 'What is the chemical formula of ' + c.en + '?'),
          c.f, CP.map(function (o) { return o.f; }), rand);
      } });
      var atoms = c.comp.reduce(function (a, kv) { return a + kv[1]; }, 0);
      C.push(q4('atoms-' + c.i, 'Quantos átomos tem uma unidade de ' + c.f + '?', 'How many atoms are there in one unit of ' + c.f + '?',
        atoms, [c.comp.length, atoms + 1, atoms * 2], 'átomos'));
      var M = c.comp.reduce(function (a, kv) { return a + F.ATOMIC_MASS[kv[0]] * kv[1]; }, 0);
      var plainSum = c.comp.reduce(function (a, kv) { return a + F.ATOMIC_MASS[kv[0]]; }, 0);
      var given = c.comp.map(function (kv) { return kv[0] + ' = ' + String(F.ATOMIC_MASS[kv[0]]).replace('.', ','); }).join('; ');
      var givenEn = c.comp.map(function (kv) { return kv[0] + ' = ' + F.ATOMIC_MASS[kv[0]]; }).join('; ');
      C.push(q4('mm-' + c.i, 'Qual é a massa molar de ' + c.f + '? (' + given + ' g/mol)', 'What is the molar mass of ' + c.f + '? (' + givenEn + ' g/mol)',
        M, [plainSum, M + 2, M * 2], 'g/mol'));
    });
    // Moles (n = m / M) and concentration (c = n / V).
    [['H₂O', 18], ['CO₂', 44], ['NaCl', 58.5], ['O₂', 32], ['N₂', 28], ['H₂', 2], ['CH₄', 16], ['NH₃', 17], ['HCl', 36.5],
      ['NaOH', 40], ['CaCO₃', 100], ['C₆H₁₂O₆', 180], ['H₂SO₄', 98], ['KCl', 74.5], ['MgO', 40], ['CaO', 56], ['SO₂', 64],
      ['NO₂', 46], ['Fe₂O₃', 160], ['Al₂O₃', 102], ['HNO₃', 63], ['KOH', 56], ['Na₂CO₃', 106], ['CaCl₂', 111], ['MgCl₂', 95],
      ['CH₃COOH', 60], ['C₃H₈', 44], ['CuO', 79.5], ['C₂H₅OH', 46]].forEach(function (c) {
      for (var k = 1; k <= 20; k++) {
        var m = Math.round(c[1] * k * 10) / 10;
        C.push(q4('mol-' + c[0] + '-' + k, 'Quantas moles há em ' + String(m).replace('.', ',') + ' g de ' + c[0] + '? (M = ' + String(c[1]).replace('.', ',') + ' g/mol)',
          'How many moles are there in ' + m + ' g of ' + c[0] + '? (M = ' + c[1] + ' g/mol)', k, [k * 2, k * 10, k + 1], 'mol'));
      }
    });
    [0.5, 1, 2, 4, 5, 10].forEach(function (V) {
      for (var n = 1; n <= 20; n++) {
        C.push(q4('conc-' + n + '-' + V, 'Dissolvem-se ' + n + ' mol de soluto em ' + String(V).replace('.', ',') + ' L de solução. Qual é a concentração?',
          n + ' mol of solute are dissolved in ' + V + ' L of solution. What is the concentration?', n / V, [n * V, n + V, n / V * 10], 'mol/L'));
      }
    });
    // Atoms, isotopes and ions
    function sup(n) { return String(n).split('').map(function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]; }).join(''); }
    F.ISOTOPES.forEach(function (r) {
      var e = EL[r[0]], A = +r[1], name = e.pt.toLowerCase() + '-' + A, nameEn = e.en.toLowerCase() + '-' + A;
      var label = name + ' (' + sup(A) + r[0] + ')', labelEn = nameEn + ' (' + sup(A) + r[0] + ')';
      C.push(q4('n-' + r[0] + A, 'Quantos neutrões tem ' + (e.pt === 'Prata' ? 'a ' : 'o ') + label + '?', 'How many neutrons does ' + labelEn + ' have?', A - e.z, [A, e.z, A + e.z], ''));
      C.push(q4('p-' + r[0] + A, 'Quantos protões tem ' + (e.pt === 'Prata' ? 'a ' : 'o ') + label + '?', 'How many protons does ' + labelEn + ' have?', e.z, [A, A - e.z, e.z + 1], ''));
    });
    F.IONS.forEach(function (r) {
      var e = EL[r[0]], q = +r[1];
      var ion = r[0] + (Math.abs(q) > 1 ? sup(Math.abs(q)) : '') + (q > 0 ? '⁺' : '⁻');
      C.push(q4('ion-' + r[0], 'Quantos eletrões tem o ião ' + ion + '?', 'How many electrons does the ' + ion + ' ion have?', e.z - q, [e.z, e.z + q, e.z - 2 * q], ''));
    });
    // Electron configuration and valence electrons, Z = 1–20
    function shells(z) { var caps = [2, 8, 8, 2], out = []; for (var k = 0; k < caps.length && z > 0; k++) { out.push(Math.min(z, caps[k])); z -= caps[k]; } return out; }
    Object.keys(EL).forEach(function (sym) {
      var e = EL[sym];
      if (e.z > 20) return;
      var sh = shells(e.z), conf = sh.join('-');
      C.push({ id: 'conf-' + sym, level: 4, make: function (rand) {
        var wrong = [shells(e.z + 1).join('-'), shells(Math.max(1, e.z - 1)).join('-'), sh.slice().reverse().join('-'), sh.concat([1]).join('-'), [2].concat(sh).join('-'), sh.concat([8]).join('-')];
        return ask('', 'science', T('Qual é a distribuição eletrónica do ' + e.pt.toLowerCase() + ' (Z = ' + e.z + ')?', 'What is the electron arrangement of ' + e.en.toLowerCase() + ' (Z = ' + e.z + ')?'),
          conf, wrong, rand);
      } });
      C.push(q4('val-' + sym, 'Quantos eletrões de valência tem o ' + e.pt.toLowerCase() + ' (Z = ' + e.z + ')?', 'How many valence electrons does ' + e.en.toLowerCase() + ' (Z = ' + e.z + ') have?',
        sh[sh.length - 1], [e.z, sh.length, 8 - sh[sh.length - 1] || 2], ''));
    });
    // Separation techniques
    var SEP = F.SEPARATION;
    SEP.forEach(function (r, i) {
      C.push({ id: 'sep-' + i, level: 4, make: function (rand) {
        return ask('', 'science', T('Que técnica separa: ' + r[0] + '?', 'Which technique separates ' + r[1] + '?'), T(r[2], r[3]), SEP.map(function (x) { return T(x[2], x[3]); }), rand);
      } });
    });
    C = C.concat(factItems(F.CHEMISTRY_FACTS, 'cf-'));
    // Numeric answers that are plain counts need no unit.
    C.forEach(function (it) { var mk = it.make; it.make = function (rand) { var q = mk(rand); if (q) q.options.forEach(function (o) { o.pt = o.pt.replace(/ $/, '').replace(/ átomos$/, ''); o.en = o.en.replace(/ $/, '').replace(/ átomos$/, ''); }); return q; }; });
    GENS.push(chemistry('chem', C));

    // Acids and bases, physical and chemical changes
    var PH = F.PH_SUBSTANCES.map(function (r, i) { return { i: i, pt: r[0], en: r[1], k: r[2] }; });
    GENS.push(combo('chem-ph', 'chemistry', 5 * choose(7, 3) + 6 * choose(6, 3), function (rand) {
      var k = rand() < 0.5 ? 'acid' : 'base';
      var right = pick(rand, PH.filter(function (x) { return x.k === k; }));
      var others = shuffle(PH.filter(function (x) { return x.k !== k; }), rand).slice(0, 3);
      return {
        key: k + right.i + '.' + others.map(function (x) { return x.i; }).sort().join('.'),
        level: 4,
        q: build('', 'science', T('Qual destas substâncias é ' + F.PH_NAMES[k].apt + '?', 'Which of these substances is ' + F.PH_NAMES[k].aen + '?'),
          [T(right.pt, right.en)].concat(others.map(function (x) { return T(x.pt, x.en); })), rand)
      };
    }));
    GENS.push(combo('chem-phval', 'chemistry', 7 * 8 * 7 * 6 / 6 * 2, function (rand) {
      var acid = rand() < 0.5;
      var right = acid ? rnd(rand, 0, 6) : rnd(rand, 8, 14);
      var pool = shuffle(range(0, 14).filter(function (x) { return acid ? x >= 7 : x <= 7; }), rand).slice(0, 3);
      return {
        key: (acid ? 'a' : 'b') + right + '.' + pool.slice().sort(function (a, b) { return a - b; }).join('.'),
        level: 4,
        q: build('', 'science', acid
          ? T('Qual destes valores de pH corresponde a uma solução ácida?', 'Which of these pH values is an acidic solution?')
          : T('Qual destes valores de pH corresponde a uma solução básica?', 'Which of these pH values is a basic solution?'),
          [right].concat(pool).map(function (x) { return both('pH ' + x); }), rand)
      };
    }));
    var CH = F.CHANGES.map(function (r, i) { return { i: i, pt: r[0], en: r[1], chem: r[2] === 'chemical' }; });
    function capi(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    GENS.push(combo('chem-change', 'chemistry', 9 * choose(9, 3) * 2, function (rand) {
      var chem = rand() < 0.5;
      var right = pick(rand, CH.filter(function (x) { return x.chem === chem; }));
      var others = shuffle(CH.filter(function (x) { return x.chem !== chem; }), rand).slice(0, 3);
      return {
        key: (chem ? 'c' : 'f') + right.i + '.' + others.map(function (x) { return x.i; }).sort().join('.'),
        level: 4,
        q: build('', 'science', chem
          ? T('Qual destas é uma transformação química?', 'Which of these is a chemical change?')
          : T('Qual destas é uma transformação física?', 'Which of these is a physical change?'),
          [T(capi(right.pt), capi(right.en))].concat(others.map(function (x) { return T(capi(x.pt), capi(x.en)); })), rand)
      };
    }));
  })();

  // --------------------------------------------------------------- picking
  var BY_TOPIC = {};
  GENS.forEach(function (g) { (BY_TOPIC[g.topic] = BY_TOPIC[g.topic] || []).push(g); });

  /**
   * A question for `topic` at `level` from one of its generators, picked with
   * weight √count (capped), so the huge "which of these" families add variety
   * without crowding out the rest. A generator with nothing at this level is
   * dropped and another one is tried.
   */
  var MAX_WEIGHT = 45;

  /*
   * The youngest age each generator suits, by level (1 easy … 4 genius), from
   * when the subject is taught in Portuguese schools (1.º ano ≈ 6 years old,
   * 5.º ano ≈ 10, 7.º ano ≈ 12, 9.º ano ≈ 14, 10.º ano ≈ 15):
   *  - History of Portugal: Estudo do Meio (1.º–4.º) for the basics, História e
   *    Geografia de Portugal (5.º–6.º), História (7.º–9.º); politics later.
   *  - Geography: concelho, distrito, rivers and regions in Estudo do Meio 3.º–4.º.
   *  - Science: animals and the body in Estudo do Meio, the solar system and
   *    continents in 4.º, chemical elements in 8.º–9.º, acids and bases in 8.º,
   *    forces and electricity in 9.º, moles and concentration in 10.º.
   *  - Portuguese: present tense in 2.º, other indicative tenses in 3.º–5.º,
   *    the subjunctive in 7.º–8.º; word classes and collectives in 3.º–4.º.
   *  - English: from 3.º ano; past tenses in 5.º–6.º.
   * A number means every level; an array gives one age per level.
   */
  var MIN_AGE = {
    mon: [9, 10, 10, 11], 'mon-order': 10, pres: 11, 'pres-order': 12, ev: [9, 11, 11, 12], 'ev-order': [11, 11, 11, 12],
    ppl: [9, 10, 11, 12], pol: [11, 11, 13, 14], pm: 14, muni: [8, 9, 10, 11], geo: [8, 9, 10, 11], 'ev-gap': 11,
    el: [13, 14, 14, 14], atoms: 14, 'el-group': 14, 'el-z': 14, ani: [7, 7, 8, 10], 'ani-which': [7, 7, 8, 10],
    body: [8, 9, 11, 11], pl: 9, 'pl-cmp': 9, cont: 9, ocean: 9, units: [9, 13, 14, 15], conv: [9, 10, 12, 14],
    disc: [10, 10, 11, 12], 'disc-order': 11, phys: 15, 'phys-cond': 10, chem: 15, 'chem-ph': 13, 'chem-phval': 13, 'chem-change': 12,
    conj: [8, 9, 12, 13], 'conj-tense': 12, plural: [7, 8, 9, 10], gender: [7, 8, 9, 10], collective: [8, 9, 10, 11],
    syn: [8, 9, 10, 11], ant: [7, 8, 9, 10], wc: [8, 9, 10, 11], 'wc-which': [8, 9, 10, 11], spell: [8, 9, 10, 12],
    voc: [8, 9, 10, 11], 'voc-cat': [8, 9, 9, 9], irr: [10, 11, 11, 12], num: [8, 9, 10, 11], years: 11, dates: 10, clock: 10,
    'reg-verbs': [10, 11, 11, 12], enopp: [8, 9, 10, 11], enpl: [9, 10, 10, 11], cmp: [10, 11, 11, 12]
  };
  function minAge(g, level) {
    var m = MIN_AGE[g.id];
    if (m == null) return 0;
    return typeof m === 'number' ? m : m[Math.max(1, Math.min(4, level)) - 1];
  }
  function fitsAge(age) {
    return function (g) { return age == null || minAge(g, this) <= age; };
  }

  // Share of Genius-level Science questions drawn from physics and chemistry.
  var GENIUS_SCIENCE = 0.8;
  // Share of History questions about politics and about the geography of Portugal.
  var HISTORY_SUBS = { politics: 0.15, geo: 0.3 };

  /** A question for `topic` at `level`; with `age`, only from generators taught by that age. */
  function make(topic, level, rand, age) {
    var all = (BY_TOPIC[topic] || []).filter(fitsAge(age), level);
    if (topic === 'history') {
      var r = rand(), want = null;
      Object.keys(HISTORY_SUBS).forEach(function (k) { if (want === null) { if (r < HISTORY_SUBS[k]) want = k; else r -= HISTORY_SUBS[k]; } });
      var q1 = pickFrom(all.filter(function (g) { return (g.sub || null) === want; }), level, rand);
      if (q1) return q1;
    }
    if (topic === 'science' && level === 4 && rand() < GENIUS_SCIENCE) {
      var q0 = pickFrom(all.filter(function (g) { return g.sub; }), level, rand);
      if (q0) return q0;
    }
    return pickFrom(all, level, rand);
  }
  function pickFrom(list, level, rand) {
    var gens = list.slice();
    while (gens.length) {
      var weights = gens.map(function (g) { return Math.min(MAX_WEIGHT, Math.sqrt(g.count)) * (g.weight || 1); });
      var r = rand() * weights.reduce(function (a, b) { return a + b; }, 0), k = 0;
      while (k < gens.length - 1 && r > weights[k]) { r -= weights[k]; k++; }
      var q = gens[k].make(rand, level);
      if (q) { if (gens[k].sub) q.sub = gens[k].sub; q.minAge = minAge(gens[k], level); return q; }
      gens.splice(k, 1);
    }
    return null;
  }

  /** How many different questions each topic's generators can produce. */
  function counts() {
    var out = {};
    GENS.forEach(function (g) {
      var c = out[g.topic] = out[g.topic] || { total: 0, generators: {} };
      c.total += g.count;
      c.generators[g.id] = g.count;
    });
    return out;
  }

  var api = { GENS: GENS, make: make, counts: counts, minAge: minAge, MIN_AGE: MIN_AGE, _: TEST_HOOKS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PensaGenerators = api;
})(this);
