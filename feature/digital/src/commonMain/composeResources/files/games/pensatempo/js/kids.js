/* Pensatempo — questions for young players (5 to 9 years old).
 *
 * The rest of the game asks questions at four levels (1 easy … 4 genius) that
 * suit players from about 10 years old. Younger players get these instead,
 * on four "kids tiers" that follow the Portuguese primary school:
 *   tier 1 — 5–6 years (pre-school / 1.º ano)
 *   tier 2 — 7 years (2.º ano)
 *   tier 3 — 8 years (3.º ano)
 *   tier 4 — 9 years (4.º ano)
 * See tierFor() in js/questions.js for how age and difficulty pick a tier.
 *
 * make(topic, tier, rand) returns a question in the same shape as the other
 * banks ({ key, topic, q:{pt,en}, options:[{pt,en}×4], correct }), or null.
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- helpers
  function rows(text) {
    return text.trim().split('\n').map(function (l) { return l.trim().split('|'); });
  }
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
  function T(pt, en) { return { pt: pt, en: en }; }
  function both(s) { return { pt: String(s), en: String(s) }; }
  function obj(x) { return typeof x === 'object' ? x : both(x); }
  function clampTier(t) { return Math.max(1, Math.min(4, t)); }
  /** A word with its picture in front, when it has one. */
  function pic(word, emoji) { return emoji ? emoji + ' ' + word : word; }
  /** Text followed by a picture, when there is one. */
  function withPic(text, emoji) { return emoji ? text + ' ' + emoji : text; }

  /** Build a question; answers[0] is the right one. */
  function build(topic, q, answers, rand) {
    var order = shuffle([0, 1, 2, 3], rand);
    return { key: '', topic: topic, q: q, options: order.map(function (i) { return answers[i]; }), correct: order.indexOf(0) };
  }

  /** Three wrong answers from `pool`, different from `right` (and each other) in both languages. */
  function ask(topic, q, right, pool, rand) {
    var r = obj(right);
    var out = [], seenPt = [r.pt], seenEn = [r.en];
    var p = shuffle(pool, rand);
    for (var i = 0; i < p.length && out.length < 3; i++) {
      var o = obj(p[i]);
      if (seenPt.indexOf(o.pt) >= 0 || seenEn.indexOf(o.en) >= 0) continue;
      seenPt.push(o.pt); seenEn.push(o.en);
      out.push(o);
    }
    return out.length === 3 ? build(topic, q, [r].concat(out), rand) : null;
  }

  /** Three distinct numbers near `n`, within [min, max]. */
  function near(rand, n, spread, min, max) {
    var out = [], guard = 0;
    while (out.length < 3 && guard++ < 300) {
      var v = n + rnd(rand, 1, spread) * (rand() < 0.5 ? -1 : 1);
      if (v >= min && v <= max && v !== n && out.indexOf(v) < 0) out.push(v);
    }
    for (var k = 1; out.length < 3; k++) if (out.indexOf(n + k) < 0) out.push(n + k);
    return out;
  }
  function numQ(topic, q, n, spread, min, max, rand, unit) {
    var u = unit || T('', '');
    var fmt = function (v) { return T(v + u.pt, v + u.en); };
    return build(topic, q, [fmt(n)].concat(near(rand, n, spread, min, max).map(fmt)), rand);
  }

  // Fixed questions: tier | question pt | question en | "pt~en" answers, right one first.
  function fixedItems(topic, table, prefix) {
    return table.map(function (r, i) {
      var answers = r.slice(3).map(function (a) { var x = a.split('~'); return T(x[0], x[1] === undefined ? x[0] : x[1]); });
      if (answers.length !== 4) throw new Error('kids question needs 4 answers: ' + r[1]);
      return { id: prefix + i, tier: +r[0], make: function (rand) { return build(topic, T(r[1], r[2]), answers, rand); } };
    });
  }

  // A generator over a list of items, each with its own tier.
  var GENS = [];
  // `weight` scales how often the generator is picked (combinatorial ones are toned down).
  function listGen(id, topic, items, weight) {
    var byTier = { 1: [], 2: [], 3: [], 4: [] };
    items.forEach(function (it) { byTier[it.tier].push(it); });
    GENS.push({
      id: id, topic: topic, count: items.length, weight: weight || 1,
      countAt: function (tier) { return (byTier[tier] || []).length; },
      tiers: Object.keys(byTier).filter(function (k) { return byTier[k].length; }).map(Number),
      make: function (rand, tier) {
        var list = byTier[tier] || [];
        for (var t = 0; t < 6 && list.length; t++) {
          var it = pick(rand, list);
          var q = it.make(rand);
          if (q) { q.key = 'k:' + id + ':' + it.id; return q; }
        }
        return null;
      }
    });
  }

  // ================================================================== words
  // emoji | pt | en | category | tier | syllables (pt)
  var WORDS = rows(`
    🐶|cão|dog|animal|1|cão
    🐱|gato|cat|animal|1|ga-to
    🐮|vaca|cow|animal|1|va-ca
    🐷|porco|pig|animal|1|por-co
    🐔|galinha|hen|animal|1|ga-li-nha
    🐴|cavalo|horse|animal|1|ca-va-lo
    🐟|peixe|fish|animal|1|pei-xe
    🐦|pássaro|bird|animal|1|pás-sa-ro
    🐭|rato|mouse|animal|1|ra-to
    🦆|pato|duck|animal|1|pa-to
    🦁|leão|lion|animal|1|le-ão
    🐘|elefante|elephant|animal|1|e-le-fan-te
    🐒|macaco|monkey|animal|1|ma-ca-co
    🐑|ovelha|sheep|animal|2|o-ve-lha
    🐸|sapo|toad|animal|2|sa-po
    🐰|coelho|rabbit|animal|2|co-e-lho
    🐻|urso|bear|animal|2|ur-so
    🦒|girafa|giraffe|animal|2|gi-ra-fa
    🐍|cobra|snake|animal|2|co-bra
    🐢|tartaruga|turtle|animal|2|tar-ta-ru-ga
    🦋|borboleta|butterfly|animal|2|bor-bo-le-ta
    🐝|abelha|bee|animal|2|a-be-lha
    🐧|pinguim|penguin|animal|2|pin-guim
    🐳|baleia|whale|animal|2|ba-lei-a
    🐜|formiga|ant|animal|3|for-mi-ga
    🐙|polvo|octopus|animal|3|pol-vo
    🦈|tubarão|shark|animal|3|tu-ba-rão
    🐺|lobo|wolf|animal|3|lo-bo
    🦊|raposa|fox|animal|3|ra-po-sa
    🐌|caracol|snail|animal|3|ca-ra-col
    🐬|golfinho|dolphin|animal|3|gol-fi-nho
    🦉|coruja|owl|animal|3|co-ru-ja
    🐊|crocodilo|crocodile|animal|3|cro-co-di-lo
    🐫|camelo|camel|animal|3|ca-me-lo
    🍎|maçã|apple|fruit|1|ma-çã
    🍊|laranja|orange|fruit|1|la-ran-ja
    🍓|morango|strawberry|fruit|2|mo-ran-go
    🍇|uvas|grapes|fruit|2|u-vas
    🍐|pera|pear|fruit|2|pe-ra
    🍋|limão|lemon|fruit|2|li-mão
    🍉|melancia|watermelon|fruit|3|me-lan-ci-a
    🍒|cerejas|cherries|fruit|3|ce-re-jas
    🍍|ananás|pineapple|fruit|3|a-na-nás
    🍑|pêssego|peach|fruit|3|pês-se-go
    🍞|pão|bread|food|1|pão
    🥛|leite|milk|food|1|lei-te
    🥚|ovo|egg|food|1|o-vo
    🍰|bolo|cake|food|1|bo-lo
    💧|água|water|food|1|á-gua
    🧀|queijo|cheese|food|2|quei-jo
    🥕|cenoura|carrot|food|2|ce-nou-ra
    🥔|batata|potato|food|2|ba-ta-ta
    🍦|gelado|ice cream|food|2|ge-la-do
    🥣|sopa|soup|food|2|so-pa
    🍚|arroz|rice|food|3|ar-roz
    🍯|mel|honey|food|3|mel
    🔴|vermelho|red|colour|1|ver-me-lho
    🔵|azul|blue|colour|1|a-zul
    🟡|amarelo|yellow|colour|1|a-ma-re-lo
    🟢|verde|green|colour|1|ver-de
    ⚫|preto|black|colour|1|pre-to
    ⚪|branco|white|colour|1|bran-co
    🟣|roxo|purple|colour|2|ro-xo
    🟤|castanho|brown|colour|2|cas-ta-nho
    🌸|cor-de-rosa|pink|colour|2|
    |cinzento|grey|colour|3|cin-zen-to
    👁️|olho|eye|body|1|o-lho
    👃|nariz|nose|body|1|na-riz
    👄|boca|mouth|body|1|bo-ca
    👂|orelha|ear|body|1|o-re-lha
    ✋|mão|hand|body|1|mão
    🦶|pé|foot|body|2|pé
    🦵|perna|leg|body|2|per-na
    🦷|dente|tooth|body|2|den-te
    💪|braço|arm|body|2|bra-ço
    🙂|cabeça|head|body|2|ca-be-ça
    💇|cabelo|hair|body|3|ca-be-lo
    👅|língua|tongue|body|3|lín-gua
    👗|vestido|dress|clothes|2|ves-ti-do
    👞|sapato|shoe|clothes|2|sa-pa-to
    🧦|meias|socks|clothes|2|mei-as
    🧢|boné|cap|clothes|2|bo-né
    👒|chapéu|hat|clothes|2|cha-péu
    👖|calças|trousers|clothes|3|cal-ças
    🧤|luvas|gloves|clothes|3|lu-vas
    🧣|cachecol|scarf|clothes|3|ca-che-col
    🧥|casaco|coat|clothes|3|ca-sa-co
    🚗|carro|car|transport|1|car-ro
    🚌|autocarro|bus|transport|1|au-to-car-ro
    ✈️|avião|plane|transport|1|a-vi-ão
    ⛵|barco|boat|transport|1|bar-co
    🚲|bicicleta|bicycle|transport|2|bi-ci-cle-ta
    🚂|comboio|train|transport|2|com-boi-o
    🛵|mota|motorbike|transport|3|mo-ta
    🚀|foguetão|rocket|transport|3|fo-gue-tão
    🚁|helicóptero|helicopter|transport|3|he-li-cóp-te-ro
    🚑|ambulância|ambulance|transport|3|am-bu-lân-ci-a
    🏠|casa|house|thing|1|ca-sa
    🛏️|cama|bed|thing|1|ca-ma
    📚|livro|book|thing|1|li-vro
    ⚽|bola|ball|thing|1|bo-la
    🚪|porta|door|thing|2|por-ta
    🪑|cadeira|chair|thing|2|ca-dei-ra
    ✏️|lápis|pencil|thing|2|lá-pis
    🎈|balão|balloon|thing|2|ba-lão
    🪟|janela|window|thing|3|ja-ne-la
    ☀️|sol|sun|nature|1|sol
    🌙|lua|moon|nature|1|lu-a
    ⭐|estrela|star|nature|1|es-tre-la
    🌳|árvore|tree|nature|1|ár-vo-re
    🌼|flor|flower|nature|1|flor
    🌧️|chuva|rain|nature|2|chu-va
    ❄️|neve|snow|nature|2|ne-ve
    🌊|mar|sea|nature|2|mar
    ☁️|nuvem|cloud|nature|2|nu-vem
    🔥|fogo|fire|nature|2|fo-go
    ⛰️|montanha|mountain|nature|3|mon-ta-nha
    👩|mãe|mother|family|1|mãe
    👨|pai|father|family|1|pai
    👦|menino|boy|family|1|me-ni-no
    👧|menina|girl|family|1|me-ni-na
    👶|bebé|baby|family|1|be-bé
    👵|avó|grandmother|family|2|a-vó
    👴|avô|grandfather|family|2|a-vô
    🧒|irmão|brother|family|2|ir-mão
    👱‍♀️|irmã|sister|family|2|ir-mã
  `).map(function (r, i) {
    return { i: i, emoji: r[0], pt: r[1], en: r[2], cat: r[3], tier: +r[4], syl: r[5] ? r[5].split('-').length : 0 };
  });

  var CAT_NAMES = {
    animal: T('um animal', 'an animal'), fruit: T('uma fruta', 'a fruit'), colour: T('uma cor', 'a colour'),
    body: T('uma parte do corpo', 'a part of the body'), clothes: T('uma peça de roupa', 'a piece of clothing'),
    transport: T('um meio de transporte', 'a means of transport')
  };
  // Categories that may overlap: never offered as wrong answers for each other.
  // People are animals too, and a horse or a camel is a means of transport.
  var CAT_CLASH = { fruit: ['food', 'colour'], food: ['fruit'], colour: ['fruit', 'nature'], nature: ['colour'], animal: ['family'], transport: ['animal'] };

  // =================================================================== math
  var COUNT_EMOJI = ['🍎', '⭐', '🐟', '🎈', '🌸', '🐞', '🍪', '⚽', '🚗', '🦆', '🐣', '🍓'];

  /** A generated maths question for a kids tier (1–4). */
  function genMath(rand, tier) {
    tier = clampTier(tier || 1);
    var kinds = [null,
      ['count', 'count', 'addPic', 'subPic', 'after', 'before', 'biggest', 'shape'],
      ['add20', 'sub20', 'double', 'missing20', 'skip', 'tens', 'after', 'biggest', 'time'],
      ['add100', 'sub100', 'table', 'table', 'half', 'skip', 'missing100', 'story', 'money', 'time', 'shape'],
      ['add1000', 'sub1000', 'table', 'divide', 'storyMul', 'quarter', 'money', 'measure', 'shape']][tier];
    var kind = pick(rand, kinds);
    var a, b, ans, q, e, m;
    switch (kind) {
      case 'count':
        ans = rnd(rand, 2, 9); e = pick(rand, COUNT_EMOJI);
        q = T('Quantos há? ' + e.repeat(ans), 'How many are there? ' + e.repeat(ans));
        return withKey(numQ('math', q, ans, 2, 1, 12, rand), 'count' + ans + e);
      case 'addPic':
        a = rnd(rand, 1, 5); b = rnd(rand, 1, 5); e = pick(rand, COUNT_EMOJI);
        q = T(e.repeat(a) + ' + ' + e.repeat(b) + ' — quantos são ao todo?', e.repeat(a) + ' + ' + e.repeat(b) + ' — how many altogether?');
        return withKey(numQ('math', q, a + b, 2, 1, 12, rand), 'addPic' + a + '+' + b);
      case 'subPic':
        a = rnd(rand, 3, 9); b = rnd(rand, 1, a - 1);
        q = T('Tinhas ' + a + ' 🎈 e voaram ' + b + '. Quantos ficaram?', 'You had ' + a + ' 🎈 and ' + b + ' flew away. How many are left?');
        return withKey(numQ('math', q, a - b, 2, 0, 10, rand), 'subPic' + a + '-' + b);
      case 'after':
        a = rnd(rand, 1, tier === 1 ? 19 : 99);
        q = T('Que número vem a seguir ao ' + a + '?', 'Which number comes after ' + a + '?');
        return withKey(numQ('math', q, a + 1, 3, 0, 101, rand), 'after' + a);
      case 'before':
        a = rnd(rand, 2, 20);
        q = T('Que número vem antes do ' + a + '?', 'Which number comes before ' + a + '?');
        return withKey(numQ('math', q, a - 1, 3, 0, 22, rand), 'before' + a);
      case 'biggest':
        var top = tier === 1 ? 20 : 100;
        var ns = [];
        while (ns.length < 4) { var v = rnd(rand, 1, top); if (ns.indexOf(v) < 0) ns.push(v); }
        ans = Math.max.apply(null, ns);
        return withKey(build('math', T('Qual é o número maior?', 'Which is the biggest number?'),
          [ans].concat(ns.filter(function (x) { return x !== ans; })).map(both), rand), 'big' + ns.slice().sort().join('.'));
      case 'shape':
        var shapes = [null,
          [['triângulo', 'triangle', 3], ['quadrado', 'square', 4]],
          null,
          [['retângulo', 'rectangle', 4], ['pentágono', 'pentagon', 5], ['triângulo', 'triangle', 3]],
          [['hexágono', 'hexagon', 6], ['pentágono', 'pentagon', 5], ['octógono', 'octagon', 8]]][tier];
        var s = pick(rand, shapes);
        q = T('Quantos lados tem um ' + s[0] + '?', 'How many sides does a ' + s[1] + ' have?');
        return withKey(numQ('math', q, s[2], 2, 2, 10, rand), 'shape-' + s[1]);
      case 'add20':
        a = rnd(rand, 2, 12); b = rnd(rand, 2, 20 - a);
        return withKey(numQ('math', T('Quanto é ' + a + ' + ' + b + '?', 'What is ' + a + ' + ' + b + '?'), a + b, 3, 0, 25, rand), 'add' + a + '+' + b);
      case 'sub20':
        a = rnd(rand, 8, 20); b = rnd(rand, 2, a - 1);
        return withKey(numQ('math', T('Quanto é ' + a + ' − ' + b + '?', 'What is ' + a + ' − ' + b + '?'), a - b, 3, 0, 20, rand), 'sub' + a + '-' + b);
      case 'double':
        a = rnd(rand, 2, 10);
        return withKey(numQ('math', T('Qual é o dobro de ' + a + '?', 'What is double ' + a + '?'), 2 * a, 3, 1, 25, rand), 'dbl' + a);
      case 'missing20':
        a = rnd(rand, 2, 10); ans = rnd(rand, 2, 10);
        return withKey(numQ('math', T(a + ' + ? = ' + (a + ans) + '. Qual é o número que falta?', a + ' + ? = ' + (a + ans) + '. What is the missing number?'), ans, 3, 0, 20, rand), 'miss' + a + '+' + ans);
      case 'skip':
        b = pick(rand, tier === 2 ? [2, 5, 10] : [2, 3, 4, 5, 10]); a = b * rnd(rand, 0, 5);
        var seq = [a, a + b, a + 2 * b, a + 3 * b];
        q = T('Qual é o número seguinte: ' + seq.join(', ') + ', …?', 'What number comes next: ' + seq.join(', ') + ', …?');
        return withKey(numQ('math', q, a + 4 * b, b, 0, 100, rand), 'skip' + a + '/' + b);
      case 'tens':
        a = rnd(rand, 2, 9);
        q = T('Quantas dezenas tem o número ' + (a * 10) + '?', 'How many tens are there in ' + (a * 10) + '?');
        return withKey(numQ('math', q, a, 2, 1, 10, rand), 'tens' + a);
      case 'time':
        var times = tier === 2
          ? [['Quantos dias tem uma semana', 'days are there in a week', 7], ['Quantos meses tem um ano', 'months are there in a year', 12], ['Quantos dias tem um fim de semana', 'days are there in a weekend', 2]]
          : [['Quantos minutos tem uma hora', 'minutes are there in an hour', 60], ['Quantas horas tem um dia', 'hours are there in a day', 24], ['Quantos minutos tem meia hora', 'minutes are there in half an hour', 30], ['Quantos segundos tem um minuto', 'seconds are there in a minute', 60]];
        var tm = pick(rand, times);
        return withKey(numQ('math', T(tm[0] + '?', 'How many ' + tm[1] + '?'), tm[2], tm[2] > 20 ? 10 : 3, 1, 100, rand), 'time-' + tm[1]);
      case 'add100':
        a = rnd(rand, 11, 69); b = rnd(rand, 5, 99 - a);
        return withKey(numQ('math', T('Quanto é ' + a + ' + ' + b + '?', 'What is ' + a + ' + ' + b + '?'), a + b, 10, 0, 120, rand), 'add' + a + '+' + b);
      case 'sub100':
        a = rnd(rand, 30, 99); b = rnd(rand, 5, a - 10);
        return withKey(numQ('math', T('Quanto é ' + a + ' − ' + b + '?', 'What is ' + a + ' − ' + b + '?'), a - b, 10, 0, 100, rand), 'sub' + a + '-' + b);
      case 'table':
        a = tier === 3 ? pick(rand, [2, 3, 4, 5, 10]) : rnd(rand, 2, 10); b = rnd(rand, 1, 10);
        return withKey(numQ('math', T('Quanto é ' + a + ' × ' + b + '?', 'What is ' + a + ' × ' + b + '?'), a * b, Math.max(2, a), 0, 100, rand), 'mul' + a + 'x' + b);
      case 'half':
        a = 2 * rnd(rand, 3, 25);
        return withKey(numQ('math', T('Qual é a metade de ' + a + '?', 'What is half of ' + a + '?'), a / 2, 3, 1, 50, rand), 'half' + a);
      case 'missing100':
        a = rnd(rand, 10, 60); ans = rnd(rand, 5, 39);
        return withKey(numQ('math', T(a + ' + ? = ' + (a + ans) + '. Qual é o número que falta?', a + ' + ? = ' + (a + ans) + '. What is the missing number?'), ans, 5, 0, 100, rand), 'miss' + a + '+' + ans);
      case 'story':
        a = rnd(rand, 8, 30); b = rnd(rand, 3, 15);
        m = pick(rand, [['berlindes', 'marbles'], ['cromos', 'stickers'], ['lápis', 'pencils']]);
        if (rand() < 0.5) {
          q = T('Tens ' + a + ' ' + m[0] + ' e ganhas mais ' + b + '. Quantos tens agora?', 'You have ' + a + ' ' + m[1] + ' and get ' + b + ' more. How many do you have now?');
          return withKey(numQ('math', q, a + b, 4, 0, 60, rand), 'st+' + a + '+' + b + m[1]);
        }
        q = T('Tens ' + (a + b) + ' ' + m[0] + ' e dás ' + b + '. Quantos ficam?', 'You have ' + (a + b) + ' ' + m[1] + ' and give away ' + b + '. How many are left?');
        return withKey(numQ('math', q, a, 4, 0, 60, rand), 'st-' + a + '+' + b + m[1]);
      case 'money':
        if (tier === 3) {
          a = pick(rand, [10, 20, 50]); b = rnd(rand, 2, 5);
          q = T('Quantos cêntimos fazem ' + b + ' moedas de ' + a + ' cêntimos?', 'How many cents do ' + b + ' coins of ' + a + ' cents make?');
          return withKey(numQ('math', q, a * b, a, 0, 300, rand, T(' cêntimos', ' cents')), 'coins' + a + 'x' + b);
        }
        a = pick(rand, [5, 10, 20]); b = pick(rand, [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (x) { return x < a; }));
        q = T('Pagas uma coisa de ' + b + ' € com uma nota de ' + a + ' €. Quanto recebes de troco?', 'You pay for something that costs €' + b + ' with a €' + a + ' note. How much change do you get?');
        return withKey(numQ('math', q, a - b, 3, 0, 20, rand, T(' €', ' €')), 'change' + a + '-' + b);
      case 'add1000':
        a = rnd(rand, 100, 600); b = rnd(rand, 20, 300);
        return withKey(numQ('math', T('Quanto é ' + a + ' + ' + b + '?', 'What is ' + a + ' + ' + b + '?'), a + b, 10, 0, 1000, rand), 'add' + a + '+' + b);
      case 'sub1000':
        a = rnd(rand, 200, 900); b = rnd(rand, 20, a - 100);
        return withKey(numQ('math', T('Quanto é ' + a + ' − ' + b + '?', 'What is ' + a + ' − ' + b + '?'), a - b, 10, 0, 1000, rand), 'sub' + a + '-' + b);
      case 'divide':
        b = rnd(rand, 2, 10); ans = rnd(rand, 2, 10);
        return withKey(numQ('math', T('Quanto é ' + (b * ans) + ' ÷ ' + b + '?', 'What is ' + (b * ans) + ' ÷ ' + b + '?'), ans, 3, 1, 12, rand), 'div' + (b * ans) + '/' + b);
      case 'storyMul':
        a = rnd(rand, 3, 9); b = pick(rand, [2, 4, 5, 6, 10]);
        q = T('Há ' + a + ' caixas com ' + b + ' ovos cada uma. Quantos ovos há ao todo?', 'There are ' + a + ' boxes with ' + b + ' eggs each. How many eggs are there altogether?');
        return withKey(numQ('math', q, a * b, Math.max(3, b), 1, 100, rand), 'eggs' + a + 'x' + b);
      case 'quarter':
        a = 4 * rnd(rand, 2, 25);
        return withKey(numQ('math', T('Quanto é um quarto de ' + a + '?', 'What is a quarter of ' + a + '?'), a / 4, 3, 1, 50, rand), 'qtr' + a);
      default: // measure
        var ms = [['centímetros tem um metro', 'centimetres are there in a metre', 100], ['gramas tem um quilograma', 'grams are there in a kilogram', 1000],
          ['metros tem um quilómetro', 'metres are there in a kilometre', 1000], ['dias tem o mês de abril', 'days are there in April', 30], ['dias tem um ano (que não é bissexto)', 'days are there in a year (not a leap year)', 365]];
        m = pick(rand, ms);
        var opts = { 100: [10, 50, 1000], 1000: [100, 10, 500], 30: [31, 28, 29], 365: [366, 360, 300] }[m[2]];
        return withKey(build('math', T('Quantos ' + m[0] + '?', 'How many ' + m[1] + '?'), [m[2]].concat(opts).map(both), rand), 'measure-' + m[1]);
    }
  }
  function withKey(q, key) { q.key = 'kmath:' + key; return q; }

  // ================================================================ history
  // "Estudo do Meio": family, calendar, the past, and Portugal.
  (function () {
    listGen('k-hist', 'history', fixedItems('history', rows(`
      1|Qual é a capital de Portugal?|What is the capital of Portugal?|Lisboa~Lisbon|Porto~Porto|Faro~Faro|Madrid~Madrid
      1|Quais são as cores principais da bandeira de Portugal?|What are the main colours of the Portuguese flag?|Verde e vermelho~Green and red|Azul e branco~Blue and white|Amarelo e azul~Yellow and blue|Preto e branco~Black and white
      1|Onde viviam os reis e as rainhas?|Where did kings and queens live?|Num castelo~In a castle|Numa gruta~In a cave|Num iglu~In an igloo|Numa tenda~In a tent
      1|Quem usava armadura e espada para combater?|Who wore armour and carried a sword to fight?|Os cavaleiros~Knights|Os pescadores~Fishermen|Os padeiros~Bakers|Os pastores~Shepherds
      1|O que usa um rei na cabeça?|What does a king wear on his head?|Uma coroa~A crown|Um boné~A cap|Um capacete de bicicleta~A bicycle helmet|Um chapéu de palha~A straw hat
      1|Em que dia se festeja o Natal?|On which day is Christmas celebrated?|25 de dezembro~25 December|1 de janeiro~1 January|25 de abril~25 April|10 de junho~10 June
      1|Em que dia começa o ano novo?|On which day does the new year begin?|1 de janeiro~1 January|25 de dezembro~25 December|1 de maio~1 May|5 de outubro~5 October
      1|Que língua se fala em Portugal?|Which language is spoken in Portugal?|Português~Portuguese|Espanhol~Spanish|Inglês~English|Francês~French
      1|Em que festa as pessoas se mascaram e brincam?|At which festival do people dress up in costumes?|Carnaval~Carnival|Natal~Christmas|Páscoa~Easter|Ano Novo~New Year
      1|Que doce de chocolate é tradicional na Páscoa?|Which chocolate treat is traditional at Easter?|Ovos de chocolate~Chocolate eggs|Bolo-rei~King cake|Pastéis de nata~Custard tarts|Gelado~Ice cream
      1|A mãe da tua mãe é a tua…|Your mother's mother is your…|Avó~Grandmother|Tia~Aunt|Prima~Cousin|Irmã~Sister
      1|O pai do teu pai é o teu…|Your father's father is your…|Avô~Grandfather|Tio~Uncle|Primo~Cousin|Irmão~Brother
      1|Antes de haver carros, como se viajava em terra?|Before there were cars, how did people travel over land?|A cavalo ou de carroça~On horseback or by cart|De avião~By plane|De trotinete elétrica~By electric scooter|De metro~By underground
      1|Antes da eletricidade, o que se usava para ter luz à noite?|Before electricity, what did people use for light at night?|Velas~Candles|Lâmpadas~Light bulbs|Telemóveis~Mobile phones|Televisões~Televisions
      1|Os dinossauros viveram…|Dinosaurs lived…|Muito antes das pessoas~Long before people|Ao mesmo tempo que os avós~At the same time as grandparents|No ano passado~Last year|Depois dos castelos~After castles were built
      1|O que é um museu?|What is a museum?|Um sítio que guarda coisas antigas e arte~A place that keeps old things and art|Uma loja de brinquedos~A toy shop|Um parque aquático~A water park|Uma piscina~A swimming pool
      1|Quem manda num reino?|Who rules a kingdom?|O rei~The king|O padeiro~The baker|O pirata~The pirate|O palhaço~The clown
      2|Como viajavam os navegadores dos Descobrimentos?|How did the explorers of the Age of Discovery travel?|Em barcos à vela~In sailing ships|De avião~By plane|De comboio~By train|De autocarro~By bus
      1|Que animal montavam os cavaleiros?|Which animal did knights ride?|O cavalo~The horse|A vaca~The cow|O porco~The pig|A galinha~The hen
      1|Antigamente, sem máquina, como se lavava a roupa?|Long ago, without a machine, how were clothes washed?|À mão, no rio ou no tanque~By hand, in a river or wash tub|No micro-ondas~In the microwave|No forno~In the oven|Na televisão~In the television
      1|Antigamente, como se enviavam notícias a quem estava longe?|Long ago, how did people send news to someone far away?|Por carta~By letter|Por email~By email|Por mensagem no telemóvel~By text message|Por videochamada~By video call
      1|Quem nasceu primeiro?|Who was born first?|O teu avô~Your grandfather|O teu pai~Your father|Tu~You|O teu irmão bebé~Your baby brother
      1|O que é uma fotografia antiga?|What is an old photograph?|Uma imagem do passado~A picture from the past|Um desenho do futuro~A drawing of the future|Um brinquedo novo~A new toy|Um jogo de computador~A computer game
      2|O irmão do teu pai é o teu…|Your father's brother is your…|Tio~Uncle|Avô~Grandfather|Primo~Cousin|Sobrinho~Nephew
      2|O filho do teu tio é o teu…|Your uncle's son is your…|Primo~Cousin|Irmão~Brother|Sobrinho~Nephew|Avô~Grandfather
      2|Que moeda usamos hoje em Portugal?|Which currency do we use in Portugal today?|Euro~Euro|Dólar~Dollar|Libra~Pound|Escudo~Escudo
      2|Em que continente fica Portugal?|On which continent is Portugal?|Europa~Europe|África~Africa|América~America|Ásia~Asia
      2|Que país faz fronteira com Portugal?|Which country borders Portugal?|Espanha~Spain|França~France|Itália~Italy|Brasil~Brazil
      2|Que oceano banha a costa de Portugal?|Which ocean washes the coast of Portugal?|Atlântico~Atlantic|Pacífico~Pacific|Índico~Indian|Ártico~Arctic
      2|Como se chamavam os barcos dos Descobrimentos?|What were the ships of the Age of Discovery called?|Caravelas~Caravels|Submarinos~Submarines|Canoas~Canoes|Iates~Yachts
      2|Em que dia se celebra o Dia da Criança?|On which day is Children's Day celebrated?|1 de junho~1 June|25 de dezembro~25 December|1 de novembro~1 November|14 de fevereiro~14 February
      2|Que língua se fala no Brasil?|Which language is spoken in Brazil?|Português~Portuguese|Espanhol~Spanish|Brasileiro~Brazilian|Inglês~English
      2|Que animal é o famoso símbolo de Barcelos?|Which animal is the famous symbol of Barcelos?|Galo~Rooster|Cavalo~Horse|Leão~Lion|Águia~Eagle
      2|Para que serviam as muralhas dos castelos?|What were castle walls for?|Para defender dos inimigos~To keep enemies out|Para enfeitar~For decoration|Para guardar comboios~To keep trains|Para jogar à bola~To play football
      2|Que doce de Natal tem uma fava escondida lá dentro?|Which Christmas cake has a broad bean hidden inside?|Bolo-rei~King cake|Pastel de nata~Custard tart|Bola de Berlim~Doughnut|Pão de ló~Sponge cake
      2|Que peixe se come tradicionalmente na noite de Natal em Portugal?|Which fish is traditionally eaten on Christmas Eve in Portugal?|Bacalhau~Salt cod|Tubarão~Shark|Peixe-palhaço~Clownfish|Peixe-dourado~Goldfish
      3|Em que dia se festeja o Dia de Reis?|On which day is Epiphany (Three Kings' Day) celebrated?|6 de janeiro~6 January|25 de dezembro~25 December|1 de maio~1 May|10 de junho~10 June
      3|Nas festas de Santo António, em Lisboa, que peixe se come assado?|At the Saint Anthony festivities in Lisbon, which fish is grilled?|Sardinha~Sardine|Bacalhau~Salt cod|Atum~Tuna|Salmão~Salmon
      2|Como se chamava o primeiro rei de Portugal?|What was the name of Portugal's first king?|D. Afonso Henriques~Afonso Henriques|D. Sebastião~Sebastião|D. Manuel II~Manuel II|D. Carlos~Carlos
      3|Segundo a tradição, em que cidade nasceu Portugal?|According to tradition, in which city was Portugal born?|Guimarães~Guimarães|Lisboa~Lisbon|Faro~Faro|Évora~Évora
      3|Como se chama o hino nacional de Portugal?|What is the Portuguese national anthem called?|A Portuguesa~A Portuguesa|A Marselhesa~La Marseillaise|Grândola, Vila Morena~Grândola, Vila Morena|Hino da Alegria~Ode to Joy
      3|Que arquipélagos portugueses ficam no oceano Atlântico?|Which Portuguese archipelagos are in the Atlantic Ocean?|Açores e Madeira~The Azores and Madeira|Canárias e Baleares~The Canaries and Balearics|Cabo Verde e Canárias~Cape Verde and the Canaries|Havai e Galápagos~Hawaii and the Galápagos
      3|Que rio passa em Lisboa?|Which river flows through Lisbon?|Tejo~Tagus|Douro~Douro|Mondego~Mondego|Minho~Minho
      3|Que rio passa no Porto?|Which river flows through Porto?|Douro~Douro|Tejo~Tagus|Guadiana~Guadiana|Sado~Sado
      3|Que torre de Lisboa é um símbolo dos Descobrimentos?|Which Lisbon tower is a symbol of the Age of Discovery?|Torre de Belém~Belém Tower|Torre Eiffel~Eiffel Tower|Torre dos Clérigos~Clérigos Tower|Torre de Pisa~Leaning Tower of Pisa
      3|O que se celebra em Portugal a 25 de Abril?|What is celebrated in Portugal on 25 April?|O Dia da Liberdade~Freedom Day|O Natal~Christmas|O Dia da Criança~Children's Day|O Ano Novo~New Year
      3|Qual é a segunda maior cidade de Portugal?|What is the second largest city in Portugal?|Porto~Porto|Braga~Braga|Coimbra~Coimbra|Aveiro~Aveiro
      3|Quem pintava animais nas paredes das grutas?|Who painted animals on cave walls?|Os homens pré-históricos~Prehistoric people|Os Romanos~The Romans|Os marinheiros~Sailors|Os astronautas~Astronauts
      3|O que se levantava para fechar a entrada de um castelo?|What was raised to close the entrance of a castle?|A ponte levadiça~The drawbridge|O telhado~The roof|A chaminé~The chimney|A torre de menagem~The keep
      4|O que se celebra a 10 de junho?|What is celebrated on 10 June?|O Dia de Portugal~Portugal Day|O Dia da Liberdade~Freedom Day|O Natal~Christmas|O Dia do Trabalhador~Labour Day
      4|O que se celebra a 5 de outubro?|What is celebrated on 5 October?|A Implantação da República~The founding of the Republic|O Natal~Christmas|O Dia da Liberdade~Freedom Day|O Dia de Portugal~Portugal Day
      4|Que navegador português foi o primeiro a chegar à Índia por mar?|Which Portuguese navigator was the first to reach India by sea?|Vasco da Gama~Vasco da Gama|Cristóvão Colombo~Christopher Columbus|Pedro Álvares Cabral~Pedro Álvares Cabral|Fernão de Magalhães~Ferdinand Magellan
      4|Que navegador português foi o primeiro a chegar ao Brasil?|Which Portuguese navigator was the first to reach Brazil?|Pedro Álvares Cabral~Pedro Álvares Cabral|Vasco da Gama~Vasco da Gama|Bartolomeu Dias~Bartolomeu Dias|Gil Eanes~Gil Eanes
      4|Que poeta escreveu "Os Lusíadas"?|Which poet wrote "Os Lusíadas"?|Luís de Camões~Luís de Camões|Fernando Pessoa~Fernando Pessoa|Eça de Queirós~Eça de Queirós|Sophia de Mello Breyner~Sophia de Mello Breyner
      4|Qual era a moeda de Portugal antes do euro?|What was Portugal's currency before the euro?|Escudo~Escudo|Peseta~Peseta|Franco~Franc|Marco~Mark
      4|Que povo construiu estradas, pontes e o templo de Évora?|Which people built roads, bridges and the temple in Évora?|Os Romanos~The Romans|Os Vikings~The Vikings|Os Egípcios~The Egyptians|Os Astecas~The Aztecs
      4|Qual é a capital da Madeira?|What is the capital of Madeira?|Funchal~Funchal|Ponta Delgada~Ponta Delgada|Angra do Heroísmo~Angra do Heroísmo|Porto Santo~Porto Santo
      4|Qual é a maior ilha dos Açores?|Which is the largest island in the Azores?|São Miguel~São Miguel|Pico~Pico|Faial~Faial|Flores~Flores
      4|Qual é a montanha mais alta de Portugal?|What is the highest mountain in Portugal?|Montanha do Pico~Mount Pico|Serra do Marão~Serra do Marão|Serra de Sintra~Sintra Hills|Serra de Monchique~Serra de Monchique
      4|Em que cidade fica a Torre dos Clérigos?|In which city is the Clérigos Tower?|Porto~Porto|Lisboa~Lisbon|Braga~Braga|Coimbra~Coimbra
      4|Quem governa um município (a câmara municipal)?|Who runs a municipality (the town council)?|O presidente da câmara~The mayor|O rei~The king|O diretor da escola~The head teacher|O padre~The priest
      4|Em que cidade portuguesa fica a universidade mais antiga do país?|In which Portuguese city is the country's oldest university?|Coimbra~Coimbra|Faro~Faro|Aveiro~Aveiro|Viseu~Viseu
      4|Que lendária padeira lutou na Batalha de Aljubarrota com uma pá?|Which legendary baker fought at the Battle of Aljubarrota with a shovel?|Brites de Almeida~Brites de Almeida|Maria da Fonte~Maria da Fonte|Inês de Castro~Inês de Castro|Rainha Santa Isabel~Queen Saint Elizabeth
    `), 'f-'));

    // The calendar: days of the week and months, in order.
    var DAYS = [T('segunda-feira', 'Monday'), T('terça-feira', 'Tuesday'), T('quarta-feira', 'Wednesday'), T('quinta-feira', 'Thursday'),
      T('sexta-feira', 'Friday'), T('sábado', 'Saturday'), T('domingo', 'Sunday')];
    var MONTHS = [T('janeiro', 'January'), T('fevereiro', 'February'), T('março', 'March'), T('abril', 'April'), T('maio', 'May'), T('junho', 'June'),
      T('julho', 'July'), T('agosto', 'August'), T('setembro', 'September'), T('outubro', 'October'), T('novembro', 'November'), T('dezembro', 'December')];
    var cal = [];
    DAYS.forEach(function (d, i) {
      var next = DAYS[(i + 1) % 7], prev = DAYS[(i + 6) % 7];
      cal.push({ id: 'da-' + i, tier: 1, make: function (rand) {
        return ask('history', T('Que dia da semana vem depois de ' + d.pt + '?', 'Which day of the week comes after ' + d.en + '?'), next, DAYS.filter(function (x) { return x !== d; }), rand);
      } });
      cal.push({ id: 'db-' + i, tier: 2, make: function (rand) {
        return ask('history', T('Que dia da semana vem antes de ' + d.pt + '?', 'Which day of the week comes before ' + d.en + '?'), prev, DAYS.filter(function (x) { return x !== d; }), rand);
      } });
      cal.push({ id: 'dy-' + i, tier: 3, make: function (rand) {
        return ask('history', T('Se ontem foi ' + prev.pt + ', que dia é amanhã?', 'If yesterday was ' + prev.en + ', what day is tomorrow?'), next, DAYS.filter(function (x) { return x !== prev; }), rand);
      } });
    });
    MONTHS.forEach(function (m, i) {
      var next = MONTHS[(i + 1) % 12], prev = MONTHS[(i + 11) % 12];
      cal.push({ id: 'ma-' + i, tier: 2, make: function (rand) {
        return ask('history', T('Que mês vem depois de ' + m.pt + '?', 'Which month comes after ' + m.en + '?'), next, MONTHS.filter(function (x) { return x !== m; }), rand);
      } });
      cal.push({ id: 'mb-' + i, tier: 3, make: function (rand) {
        return ask('history', T('Que mês vem antes de ' + m.pt + '?', 'Which month comes before ' + m.en + '?'), prev, MONTHS.filter(function (x) { return x !== m; }), rand);
      } });
      cal.push({ id: 'mn-' + i, tier: 4, make: function (rand) {
        return numQ('history', T('Qual é o número do mês de ' + m.pt + ' no calendário?', 'What number is the month of ' + m.en + ' in the calendar?'), i + 1, 2, 1, 12, rand);
      } });
    });
    listGen('k-cal', 'history', cal);

    // Long ago or not so long ago: which came first?
    var ERAS = [
      T('os dinossauros', 'dinosaurs'), T('as pinturas nas grutas', 'cave paintings'), T('as pirâmides do Egito', 'the pyramids of Egypt'),
      T('os Romanos', 'the Romans'), T('o primeiro rei de Portugal', 'the first king of Portugal'), T('as caravelas dos Descobrimentos', 'the caravels of the Age of Discovery'),
      T('o comboio a vapor', 'the steam train'), T('o primeiro automóvel', 'the first car'), T('o primeiro avião', 'the first aeroplane'),
      T('a televisão', 'television'), T('o primeiro homem na Lua', 'the first man on the Moon'), T('a internet', 'the internet'), T('os telemóveis com ecrã tátil', 'touchscreen mobile phones')
    ];
    var eraItems = [];
    for (var a = 0; a < ERAS.length; a++) for (var b = a + 1; b < ERAS.length; b++) for (var c = b + 1; c < ERAS.length; c++) for (var d = c + 1; d < ERAS.length; d++) {
      (function (idx) {
        var gap = Math.min(idx[1] - idx[0], idx[2] - idx[1], idx[3] - idx[2]);
        var tier = gap >= 3 ? 2 : gap === 2 ? 3 : 4;
        var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
        var opts = idx.map(function (k) { return T(cap(ERAS[k].pt), cap(ERAS[k].en)); });
        eraItems.push({ id: 'old-' + idx.join('.'), tier: tier, make: function (rand) {
          return build('history', T('Qual destas coisas é a mais antiga?', 'Which of these came first?'), opts, rand);
        } });
        eraItems.push({ id: 'new-' + idx.join('.'), tier: tier, make: function (rand) {
          return build('history', T('Qual destas coisas é a mais recente?', 'Which of these is the most recent?'), [opts[3], opts[0], opts[1], opts[2]], rand);
        } });
      })([a, b, c, d]);
    }
    listGen('k-era', 'history', eraItems, 0.35);
  })();

  // Geography of Portugal (Estudo do Meio): History squares ask these too.
  (function () {
    listGen('k-geo', 'history', fixedItems('history', rows(`
      1|Em que país fica Lisboa?|Which country is Lisbon in?|Portugal~Portugal|Espanha~Spain|França~France|Brasil~Brazil
      1|O que há à volta de uma ilha?|What is all around an island?|Água~Water|Neve~Snow|Areia do deserto~Desert sand|Relva~Grass
      1|Para que serve um mapa?|What is a map for?|Para saber onde ficam os lugares~To know where places are|Para ver as horas~To tell the time|Para medir a febre~To take a temperature|Para ouvir música~To listen to music
      1|O que nos mostra um globo?|What does a globe show us?|A Terra~The Earth|A Lua~The Moon|O Sol~The Sun|Uma bola de futebol~A football
      1|Onde encontramos areia e ondas?|Where do we find sand and waves?|Na praia~At the beach|Na sala de aula~In the classroom|No frigorífico~In the fridge|No telhado~On the roof
      2|Que país é vizinho de Portugal?|Which country is Portugal's neighbour?|Espanha~Spain|Itália~Italy|Alemanha~Germany|Brasil~Brazil
      2|Que oceano banha a costa de Portugal?|Which ocean washes the coast of Portugal?|Oceano Atlântico~Atlantic Ocean|Oceano Pacífico~Pacific Ocean|Oceano Índico~Indian Ocean|Oceano Ártico~Arctic Ocean
      2|A água do mar é…|Sea water is…|Salgada~Salty|Doce~Fresh|Com gás~Fizzy|Açucarada~Sugary
      3|De que lado nasce o Sol?|Where does the Sun rise?|A este (nascente)~In the east|A oeste (poente)~In the west|A norte~In the north|A sul~In the south
      2|Num mapa, a cor azul costuma mostrar…|On a map, the colour blue usually shows…|Água (mar e rios)~Water (sea and rivers)|Estradas~Roads|Florestas~Forests|Cidades~Cities
      4|Qual é a capital de Espanha?|What is the capital of Spain?|Madrid~Madrid|Barcelona~Barcelona|Lisboa~Lisbon|Paris~Paris
      3|Em que continente fica Portugal?|Which continent is Portugal in?|Europa~Europe|África~Africa|América~America|Ásia~Asia
      3|Que rio passa em Lisboa?|Which river flows through Lisbon?|Tejo~Tagus|Douro~Douro|Mondego~Mondego|Minho~Minho
      3|Que rio passa no Porto?|Which river flows through Porto?|Douro~Douro|Tejo~Tagus|Guadiana~Guadiana|Sado~Sado
      4|Qual é a serra mais alta de Portugal continental?|Which is the highest mountain range in mainland Portugal?|Serra da Estrela~Serra da Estrela|Serra de Sintra~Serra de Sintra|Serra de Monchique~Serra de Monchique|Serra da Arrábida~Serra da Arrábida
      4|Qual é a região mais a sul de Portugal continental?|Which is the southernmost region of mainland Portugal?|Algarve~Algarve|Minho~Minho|Beira Alta~Beira Alta|Trás-os-Montes~Trás-os-Montes
      3|Na rosa dos ventos, o que fica do lado oposto ao Norte?|On a compass rose, what is opposite North?|Sul~South|Este~East|Oeste~West|Noroeste~North-west
      3|Que instrumento nos mostra onde fica o Norte?|Which instrument shows us where North is?|A bússola~A compass|O termómetro~A thermometer|A balança~A scale|O relógio~A clock
      3|Quem governa um concelho?|Who runs a municipality (concelho)?|A câmara municipal~The town council|O rei~The king|O diretor da escola~The head teacher|O médico de família~The family doctor
      4|Como se chamam os dois arquipélagos de Portugal?|What are Portugal's two archipelagos called?|Açores e Madeira~Azores and Madeira|Canárias e Baleares~Canaries and Balearics|Açores e Canárias~Azores and Canaries|Madeira e Cabo Verde~Madeira and Cape Verde
      4|Quantos distritos tem Portugal continental?|How many districts does mainland Portugal have?|18~18|10~10|25~25|7~7
      4|Que rio passa em Coimbra?|Which river flows through Coimbra?|Mondego~Mondego|Tejo~Tagus|Douro~Douro|Guadiana~Guadiana
      4|Qual é o maior rio que nasce e desagua em Portugal?|Which is the longest river that both rises and reaches the sea in Portugal?|Mondego~Mondego|Tejo~Tagus|Douro~Douro|Guadiana~Guadiana
      4|Qual destes rios nasce em Espanha e passa por Portugal?|Which of these rivers rises in Spain and flows through Portugal?|Tejo~Tagus|Mondego~Mondego|Vouga~Vouga|Sado~Sado
      4|Em que região há grandes planícies com sobreiros e searas de trigo?|Which region has wide plains with cork oaks and wheat fields?|Alentejo~Alentejo|Minho~Minho|Madeira~Madeira|Açores~Azores
      4|Qual é o ponto mais alto de Portugal?|What is the highest point in Portugal?|A Montanha do Pico, nos Açores~Mount Pico, in the Azores|A Torre, na Serra da Estrela~Torre, in Serra da Estrela|O Cabo da Roca~Cabo da Roca|O Pico Ruivo, na Madeira~Pico Ruivo, in Madeira
      4|Qual é a capital da Região Autónoma da Madeira?|What is the capital of the Autonomous Region of Madeira?|Funchal~Funchal|Ponta Delgada~Ponta Delgada|Angra do Heroísmo~Angra do Heroísmo|Faro~Faro
      4|De que lados faz Portugal continental fronteira com Espanha?|On which sides does mainland Portugal border Spain?|A norte e a este~North and east|A sul e a oeste~South and west|Só a sul~Only south|Só a oeste~Only west
      4|Qual é o ponto mais ocidental da Europa continental?|What is the westernmost point of mainland Europe?|Cabo da Roca~Cabo da Roca|Cabo de São Vicente~Cabo de São Vicente|Serra da Estrela~Serra da Estrela|Ponta de Sagres~Ponta de Sagres
    `), 'geo-'));
  })();

  // ================================================================ science
  (function () {
    listGen('k-sci', 'science', fixedItems('science', rows(`
      1|Com que parte do corpo vemos?|Which part of the body do we see with?|Os olhos~Eyes|As orelhas~Ears|O nariz~Nose|As mãos~Hands
      1|Com que parte do corpo ouvimos?|Which part of the body do we hear with?|As orelhas~Ears|Os olhos~Eyes|A boca~Mouth|Os pés~Feet
      1|Com que parte do corpo cheiramos?|Which part of the body do we smell with?|O nariz~Nose|Os joelhos~Knees|As orelhas~Ears|Os cotovelos~Elbows
      1|Com que parte do corpo sentimos o sabor da comida?|Which part of the body tastes food?|A língua~Tongue|As orelhas~Ears|O cotovelo~Elbow|O joelho~Knee
      1|Quantos dedos tem uma mão?|How many fingers does one hand have?|5~5|4~4|6~6|10~10
      1|De que cor é o céu num dia de sol?|What colour is the sky on a sunny day?|Azul~Blue|Verde~Green|Cor-de-rosa~Pink|Castanho~Brown
      1|O que cai das nuvens quando chove?|What falls from the clouds when it rains?|Água~Water|Areia~Sand|Leite~Milk|Folhas~Leaves
      1|Quando é que vemos as estrelas no céu?|When can we see the stars in the sky?|À noite~At night|Ao meio-dia~At midday|À hora do almoço~At lunchtime|Nunca~Never
      1|O que acontece ao gelo ao sol?|What happens to ice in the sun?|Derrete~It melts|Cresce~It grows|Fica mais frio~It gets colder|Fica duro como pedra~It turns to stone
      1|O que precisa uma planta para crescer?|What does a plant need to grow?|Água e luz~Water and light|Chocolate~Chocolate|Escuridão~Darkness|Sumo~Juice
      1|Qual é a estação do ano mais quente?|Which is the hottest season of the year?|Verão~Summer|Inverno~Winter|Outono~Autumn|Primavera~Spring
      1|Em que estação do ano faz mais frio?|In which season is it coldest?|Inverno~Winter|Verão~Summer|Primavera~Spring|Outono~Autumn
      1|De onde vem o leite que bebemos?|Where does the milk we drink come from?|Da vaca~From cows|Das galinhas~From hens|Das árvores~From trees|Dos peixes~From fish
      1|De onde vêm os ovos que comemos?|Where do the eggs we eat come from?|Das galinhas~From hens|Das vacas~From cows|Das árvores~From trees|Dos porcos~From pigs
      1|Que animal faz o mel?|Which animal makes honey?|A abelha~The bee|A formiga~The ant|A borboleta~The butterfly|O caracol~The snail
      1|O que devemos fazer antes de comer?|What should we do before eating?|Lavar as mãos~Wash our hands|Correr~Run|Dormir~Sleep|Ver televisão~Watch TV
      1|Quantas vezes por dia devemos lavar os dentes?|How many times a day should we brush our teeth?|Pelo menos 2~At least 2|Nunca~Never|Uma vez por semana~Once a week|Uma vez por mês~Once a month
      1|Qual destes alimentos é o mais saudável?|Which of these foods is the healthiest?|Fruta~Fruit|Gomas~Gummy sweets|Batatas fritas~Crisps|Refrigerante~Fizzy drink
      1|O que nos dá luz e calor durante o dia?|What gives us light and warmth during the day?|O Sol~The Sun|A Lua~The Moon|As nuvens~The clouds|O vento~The wind
      1|O sinal vermelho do semáforo para peões quer dizer…|A red pedestrian light means…|Parar~Stop|Atravessar a correr~Run across|Dançar~Dance|Saltar~Jump
      1|Para que servem os dentes?|What are teeth for?|Para mastigar~To chew|Para ouvir~To hear|Para ver~To see|Para cheirar~To smell
      1|Quantas estações tem o ano?|How many seasons are there in a year?|4~4|2~2|5~5|12~12
      1|Qual é o planeta onde vivemos?|Which planet do we live on?|Terra~Earth|Marte~Mars|Lua~Moon|Sol~Sun
      1|Porque devemos fechar a torneira enquanto lavamos os dentes?|Why should we turn off the tap while brushing our teeth?|Para poupar água~To save water|Para a água ficar quente~So the water gets warm|Para lavar melhor~To clean better|Para fazer barulho~To make noise
      1|O que nos protege do sol na praia?|What protects us from the sun at the beach?|Protetor solar e chapéu~Sun cream and a hat|Um casaco de lã~A wool coat|Um guarda-chuva fechado~A closed umbrella|Gelado~Ice cream
      2|Em que estação do ano caem as folhas de muitas árvores?|In which season do many trees lose their leaves?|Outono~Autumn|Primavera~Spring|Verão~Summer|Inverno~Winter
      2|Em que estação do ano nascem muitas flores?|In which season do many flowers bloom?|Primavera~Spring|Outono~Autumn|Inverno~Winter|Verão~Summer
      2|Que animal nos dá a lã?|Which animal gives us wool?|A ovelha~The sheep|A vaca~The cow|A galinha~The hen|O porco~The pig
      2|Qual é o animal mais alto do mundo?|What is the tallest animal in the world?|A girafa~The giraffe|O elefante~The elephant|O cavalo~The horse|O camelo~The camel
      2|Em que se transforma uma lagarta?|What does a caterpillar turn into?|Numa borboleta~A butterfly|Numa abelha~A bee|Numa formiga~An ant|Num pássaro~A bird
      2|De onde nascem os pintainhos?|What do chicks hatch from?|De ovos~Eggs|De sementes~Seeds|De flores~Flowers|De nuvens~Clouds
      2|Que órgão bate no peito e envia o sangue para o corpo?|Which organ beats in the chest and pumps blood around the body?|O coração~The heart|O estômago~The stomach|O nariz~The nose|O joelho~The knee
      2|Com que órgãos respiramos?|Which organs do we breathe with?|Os pulmões~The lungs|O coração~The heart|O estômago~The stomach|Os rins~The kidneys
      2|Com que órgão pensamos?|Which organ do we think with?|O cérebro~The brain|O coração~The heart|O estômago~The stomach|Os pulmões~The lungs
      2|Quantos sentidos temos?|How many senses do we have?|5~5|3~3|7~7|10~10
      2|O que anda à volta da Terra?|What goes around the Earth?|A Lua~The Moon|O Sol~The Sun|Marte~Mars|As estrelas~The stars
      2|Que parte da planta fica debaixo da terra e absorve a água?|Which part of a plant is underground and takes in water?|A raiz~The root|A flor~The flower|A folha~The leaf|O fruto~The fruit
      2|Qual destes materiais é transparente?|Which of these materials is transparent?|Vidro~Glass|Madeira~Wood|Pedra~Stone|Ferro~Iron
      2|Qual destes objetos flutua na água?|Which of these objects floats in water?|Uma rolha de cortiça~A cork|Uma pedra~A stone|Uma chave~A key|Uma moeda~A coin
      2|Em que ecoponto se põe uma garrafa de vidro?|Which recycling bin does a glass bottle go in?|Verde (vidrão)~Green (glass)|Azul (papelão)~Blue (paper)|Amarelo (embalão)~Yellow (packaging)|Vermelho (pilhão)~Red (batteries)
      2|Em que ecoponto se põe uma caixa de cartão?|Which recycling bin does a cardboard box go in?|Azul (papelão)~Blue (paper)|Verde (vidrão)~Green (glass)|Amarelo (embalão)~Yellow (packaging)|Vermelho (pilhão)~Red (batteries)
      2|Em que ecoponto se põe uma garrafa de plástico?|Which recycling bin does a plastic bottle go in?|Amarelo (embalão)~Yellow (packaging)|Azul (papelão)~Blue (paper)|Verde (vidrão)~Green (glass)|Vermelho (pilhão)~Red (batteries)
      2|Para que número se liga numa emergência?|Which number do you call in an emergency?|112~112|123~123|100~100|999 999~999 999
      2|Azul misturado com amarelo dá…|Blue mixed with yellow makes…|Verde~Green|Roxo~Purple|Cor de laranja~Orange|Castanho~Brown
      2|Vermelho misturado com amarelo dá…|Red mixed with yellow makes…|Cor de laranja~Orange|Verde~Green|Roxo~Purple|Azul~Blue
      2|Branco misturado com preto dá…|White mixed with black makes…|Cinzento~Grey|Cor-de-rosa~Pink|Amarelo~Yellow|Verde~Green
      2|As plantas fabricam o seu alimento com a luz do…|Plants make their food using light from the…|Sol~Sun|Frigorífico~Fridge|Candeeiro da rua~Street lamp|Telemóvel~Mobile phone
      3|O gelo é água no estado…|Ice is water in the … state|Sólido~Solid|Líquido~Liquid|Gasoso~Gaseous|Mole~Soft
      3|O que acontece à água quando ferve?|What happens to water when it boils?|Transforma-se em vapor~It turns into steam|Transforma-se em gelo~It turns into ice|Fica verde~It turns green|Fica sólida~It turns solid
      3|Quanto tempo leva a Terra a dar uma volta ao Sol?|How long does the Earth take to go once around the Sun?|Um ano~A year|Um dia~A day|Uma semana~A week|Um mês~A month
      3|Quanto tempo leva a Terra a dar uma volta sobre si mesma?|How long does the Earth take to spin once on its axis?|Um dia~A day|Um ano~A year|Uma hora~An hour|Um mês~A month
      3|Qual é o planeta vermelho?|Which is the red planet?|Marte~Mars|Vénus~Venus|Júpiter~Jupiter|Saturno~Saturn
      3|Qual é o maior animal do mundo?|What is the largest animal in the world?|A baleia-azul~The blue whale|O elefante~The elephant|A girafa~The giraffe|O tubarão-branco~The great white shark
      3|Qual é o animal terrestre mais rápido?|What is the fastest land animal?|A chita~The cheetah|O leão~The lion|O cavalo~The horse|A lebre~The hare
      3|Em que se transforma um girino?|What does a tadpole turn into?|Numa rã~A frog|Num peixe~A fish|Numa cobra~A snake|Numa tartaruga~A turtle
      3|Qual destes materiais é atraído por um íman?|Which of these materials is attracted by a magnet?|Ferro~Iron|Madeira~Wood|Plástico~Plastic|Vidro~Glass
      3|De que parte da planta nasce o fruto?|Which part of a plant does the fruit grow from?|Da flor~The flower|Da raiz~The root|Do caule~The stem|Da terra~The soil
      3|Vermelho misturado com azul dá…|Red mixed with blue makes…|Roxo~Purple|Verde~Green|Amarelo~Yellow|Cor de laranja~Orange
      3|O nariz é o órgão de que sentido?|The nose is the organ of which sense?|Olfato~Smell|Tato~Touch|Visão~Sight|Audição~Hearing
      3|A pele é o órgão de que sentido?|The skin is the organ of which sense?|Tato~Touch|Paladar~Taste|Visão~Sight|Olfato~Smell
      3|A língua é o órgão de que sentido?|The tongue is the organ of which sense?|Paladar~Taste|Tato~Touch|Audição~Hearing|Visão~Sight
      3|Como se chama o conjunto de todos os ossos do corpo?|What do we call all the bones of the body together?|Esqueleto~Skeleton|Músculo~Muscle|Pele~Skin|Estômago~Stomach
      3|Que osso protege o cérebro?|Which bone protects the brain?|O crânio~The skull|O fémur~The thigh bone|A costela~A rib|O joelho~The knee
      3|Que instrumento mede a temperatura?|Which instrument measures temperature?|Termómetro~Thermometer|Régua~Ruler|Balança~Scales|Relógio~Clock
      4|A que temperatura a água pura congela?|At what temperature does pure water freeze?|0 °C~0 °C|10 °C~10 °C|100 °C~100 °C|−50 °C~−50 °C
      4|Quantos planetas tem o Sistema Solar?|How many planets are there in the Solar System?|8~8|9~9|7~7|12~12
      4|Qual é o maior planeta do Sistema Solar?|What is the largest planet in the Solar System?|Júpiter~Jupiter|Terra~Earth|Marte~Mars|Mercúrio~Mercury
      4|Qual é o planeta mais perto do Sol?|Which planet is closest to the Sun?|Mercúrio~Mercury|Terra~Earth|Júpiter~Jupiter|Neptuno~Neptune
      4|De que gás precisamos para respirar?|Which gas do we need to breathe?|Oxigénio~Oxygen|Fumo~Smoke|Hélio~Helium|Vapor~Steam
      4|O morcego é…|A bat is…|Um mamífero~A mammal|Uma ave~A bird|Um inseto~An insect|Um réptil~A reptile
      4|A baleia é…|A whale is…|Um mamífero~A mammal|Um peixe~A fish|Um réptil~A reptile|Um anfíbio~An amphibian
      4|Qual destes animais é um inseto?|Which of these animals is an insect?|A formiga~The ant|A aranha~The spider|A minhoca~The earthworm|O caracol~The snail
      4|Quantas patas tem um inseto?|How many legs does an insect have?|6~6|8~8|4~4|10~10
      4|Quantos dentes de leite tem uma criança?|How many baby teeth does a child have?|20~20|32~32|10~10|50~50
      4|Como se chama a passagem da água a vapor com o calor do Sol?|What do we call water turning into vapour with the Sun's heat?|Evaporação~Evaporation|Congelação~Freezing|Fusão~Melting|Chuva~Rain
      4|Os pontos cardeais são Norte, Sul, Este e…|The cardinal points are North, South, East and…|Oeste~West|Centro~Centre|Cima~Up|Esquerda~Left
      4|De que lado do horizonte nasce o Sol?|On which side of the horizon does the Sun rise?|Este (nascente)~East|Oeste (poente)~West|Norte~North|Sul~South
      4|Que instrumento nos mostra onde fica o norte?|Which instrument shows us where north is?|A bússola~The compass|O termómetro~The thermometer|A balança~The scales|O microscópio~The microscope
      4|Que órgão digere os alimentos depois de os engolirmos?|Which organ digests food after we swallow it?|O estômago~The stomach|Os pulmões~The lungs|O coração~The heart|O cérebro~The brain
    `), 'f-'));

    // Animals: sounds, legs, homes, coats, babies and diets.
    // emoji | pt | en | sound | legs | home | coat | baby pt | baby en | diet | tier
    var ANIMALS = rows(`
      🐮|vaca|cow|muu|4|farm|fur|vitelo|calf|herb|1
      🐶|cão|dog|ão-ão|4|house|fur|cachorro|puppy|omni|1
      🐱|gato|cat|miau|4|house|fur|gatinho|kitten|carn|1
      🐷|porco|pig|óinc-óinc|4|farm||leitão|piglet|omni|1
      🐔|galinha|hen|có-có-có|2|farm|feathers|pintainho|chick|omni|1
      🦆|pato|duck|quá-quá|2|farm|feathers|patinho|duckling|omni|1
      🐑|ovelha|sheep|méé|4|farm||cordeiro|lamb|herb|1
      🐴|cavalo|horse|hiii-hiii|4|farm|fur|potro|foal|herb|1
      🦁|leão|lion||4|savanna|fur|leãozinho|lion cub|carn|1
      🐸|sapo|toad|cróc-cróc|4|pond|skin|girino|tadpole|carn|2
      🐍|cobra|snake|sss|0||scales||||2
      🐟|peixe|fish||0|sea|scales||||2
      🐘|elefante|elephant||4|savanna||||herb|2
      🦒|girafa|giraffe||4|savanna||||herb|2
      🐒|macaco|monkey||4|jungle|fur|||omni|2
      🐧|pinguim|penguin||2|polar|feathers||||2
      🐻‍❄️|urso-polar|polar bear||4|polar|fur||||2
      🦈|tubarão|shark||0|sea|||||2
      🐬|golfinho|dolphin||0|sea|||||2
      🐜|formiga|ant||6||||||3
      🐝|abelha|bee||6||||||3
      🦋|borboleta|butterfly||6||||||3
      🕷️|aranha|spider||8||||||3
      🐺|lobo|wolf||4|forest|fur|||carn|3
      🦊|raposa|fox||4|forest|fur|||omni|3
      🦉|coruja|owl||2|forest|feathers|||carn|3
      🐊|crocodilo|crocodile||4|pond|scales|||carn|3
      🐰|coelho|rabbit||4|forest|fur|||herb|3
      🐐|cabra|goat||4|farm|fur|cabrito|kid|herb|3
      🐫|camelo|camel||4|desert|fur|||herb|3
    `).map(function (r, i) {
      return { i: i, emoji: r[0], pt: r[1], en: r[2], sound: r[3], legs: +r[4], home: r[5], coat: r[6], babyPt: r[7], babyEn: r[8], diet: r[9], tier: +r[10] };
    });
    var name = function (a) { return T(a.emoji + ' ' + a.pt, a.emoji + ' ' + a.en); };
    var HOMES = { farm: T('Na quinta', 'On a farm'), sea: T('No mar', 'In the sea'), savanna: T('Na savana', 'In the savanna'), jungle: T('Na selva', 'In the jungle'),
      polar: T('No gelo do Polo', 'On the polar ice'), house: T('Em casa, com as pessoas', 'At home with people'), forest: T('No bosque', 'In the woods'), pond: T('No charco ou no rio', 'In a pond or river'), desert: T('No deserto', 'In the desert') };
    // Homes that overlap for some animals: never offered together.
    var HOME_CLASH = { house: ['farm'], farm: ['forest', 'pond', 'house'], forest: ['farm', 'jungle', 'pond'], jungle: ['forest', 'savanna', 'pond'], savanna: ['jungle', 'desert', 'pond'],
      desert: ['savanna'], pond: ['farm', 'forest', 'jungle', 'sea', 'savanna'], sea: ['pond', 'polar'], polar: ['sea'] };
    var COATS = { fur: T('Pelo', 'Fur'), feathers: T('Penas', 'Feathers'), scales: T('Escamas', 'Scales'), skin: T('Pele lisa e húmida', 'Smooth damp skin') };
    var items = [];
    ANIMALS.forEach(function (a) {
      if (a.sound) items.push({ id: 'snd-' + a.i, tier: 1, make: function (rand) {
        return ask('science', T('Que animal faz «' + a.sound + '»?', 'Which animal goes "' + a.sound + '" (in Portuguese)?'), name(a),
          ANIMALS.filter(function (o) { return o.sound; }).map(name), rand);
      } });
      items.push({ id: 'legs-' + a.i, tier: a.legs === 6 || a.legs === 8 ? 3 : 2, make: function (rand) {
        var pool = [0, 2, 4, 6, 8].filter(function (n) { return n !== a.legs; });
        return build('science', T('Quantas patas tem ' + article(a) + a.pt + '? ' + a.emoji, 'How many legs does ' + (/^[aeiou]/.test(a.en) ? 'an ' : 'a ') + a.en + ' have? ' + a.emoji),
          [a.legs].concat(shuffle(pool, rand).slice(0, 3)).map(both), rand);
      } });
      if (a.home) items.push({ id: 'home-' + a.i, tier: a.home === 'farm' || a.home === 'house' ? 1 : a.home === 'forest' || a.home === 'pond' || a.home === 'desert' ? 3 : 2, make: function (rand) {
        var pool = Object.keys(HOMES).filter(function (h) { return h !== a.home && HOME_CLASH[a.home].indexOf(h) < 0; }).map(function (h) { return HOMES[h]; });
        return ask('science', T('Onde vive ' + article(a) + a.pt + '? ' + a.emoji, 'Where does the ' + a.en + ' live? ' + a.emoji), HOMES[a.home], pool, rand);
      } });
      if (a.coat) items.push({ id: 'coat-' + a.i, tier: 3, make: function (rand) {
        var pool = Object.keys(COATS).filter(function (c) { return c !== a.coat; }).map(function (c) { return COATS[c]; });
        return build('science', T('O corpo ' + (article(a) === 'a ' ? 'da ' : 'do ') + a.pt + ' está coberto de… ' + a.emoji, 'What covers the body of ' + (/^[aeiou]/.test(a.en) ? 'an ' : 'a ') + a.en + '? ' + a.emoji), [COATS[a.coat]].concat(pool), rand);
      } });
      if (a.babyPt) items.push({ id: 'baby-' + a.i, tier: a.tier === 1 ? 2 : 3, make: function (rand) {
        return ask('science', T('Como se chama a cria ' + (article(a) === 'a ' ? 'da ' : 'do ') + a.pt + '? ' + a.emoji, 'What is a baby ' + a.en + ' called in Portuguese? ' + a.emoji),
          T(a.babyPt, a.babyPt), ANIMALS.filter(function (o) { return o.babyPt; }).map(function (o) { return T(o.babyPt, o.babyPt); }), rand);
      } });
    });
    listGen('k-ani', 'science', items);

    // "Which of these animals eats only plants / other animals?"
    var herb = ANIMALS.filter(function (a) { return a.diet === 'herb'; });
    var carn = ANIMALS.filter(function (a) { return a.diet === 'carn' && a.pt !== 'gato'; });
    var dietItems = [];
    herb.forEach(function (h) {
      dietItems.push({ id: 'herb-' + h.i, tier: 4, make: function (rand) {
        return ask('science', T('Qual destes animais é herbívoro (só come plantas)?', 'Which of these animals is a herbivore (eats only plants)?'), name(h), carn.map(name), rand);
      } });
    });
    carn.forEach(function (c) {
      dietItems.push({ id: 'carn-' + c.i, tier: 4, make: function (rand) {
        return ask('science', T('Qual destes animais é carnívoro (come outros animais)?', 'Which of these animals is a carnivore (eats other animals)?'), name(c), herb.map(name), rand);
      } });
    });
    listGen('k-diet', 'science', dietItems);

    // "Which of these is a fruit / a means of transport / a part of the body…?"
    listGen('k-cat', 'science', categoryItems('science', ['fruit', 'transport', 'body', 'animal', 'clothes'], 'Qual destes é ', 'Which of these is '));

    function article(a) { return /a$/.test(a.pt) || a.pt === 'formiga' ? 'a ' : 'o '; }
  })();

  // Items for "which of these is a …?" over WORDS, with wrong answers from other categories.
  function categoryItems(topic, cats, qpt, qen) {
    var out = [];
    cats.forEach(function (c) {
      WORDS.filter(function (w) { return w.cat === c; }).forEach(function (w) {
        out.push({ id: 'cat-' + w.i, tier: Math.min(4, w.tier + (c === 'animal' ? 0 : 1)), make: function (rand) {
          var pool = WORDS.filter(function (o) { return o.cat !== c && (CAT_CLASH[c] || []).indexOf(o.cat) < 0 && !(c === 'transport' && o.pt === 'balão'); });
          var e = function (o) { return T(pic(o.pt, o.emoji), pic(o.en, o.emoji)); };
          return ask(topic, T(qpt + CAT_NAMES[c].pt + '?', qen + CAT_NAMES[c].en + '?'), e(w), pool.map(e), rand);
        } });
      });
    });
    return out;
  }

  // ============================================================= portuguese
  (function () {
    var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    var VOWELS = 'AEIOU'.split('');
    function plain(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, ''); }
    var first = function (w) { return plain(w.pt).charAt(0).toUpperCase(); };

    var items = [];
    WORDS.forEach(function (w) {
      var f = first(w);
      items.push({ id: 'first-' + w.i, tier: f === 'H' ? 2 : w.tier <= 2 ? 1 : 2, make: function (rand) {
        return ask('portuguese', T(withPic('Com que letra começa a palavra «' + w.pt + '»?', w.emoji), withPic('Which letter does the Portuguese word "' + w.pt + '" start with?', w.emoji)),
          f, LETTERS.filter(function (l) { return l !== f; }), rand);
      } });
      if (w.syl) items.push({ id: 'syl-' + w.i, tier: w.syl >= 4 ? 3 : 2, make: function (rand) {
        var n = w.syl;
        var pool = [1, 2, 3, 4, 5, 6].filter(function (x) { return x !== n; }).sort(function (x, y) { return Math.abs(x - n) - Math.abs(y - n); }).slice(0, 3);
        return build('portuguese', T(withPic('Quantas sílabas tem a palavra «' + w.pt + '»?', w.emoji), withPic('How many syllables does the Portuguese word "' + w.pt + '" have?', w.emoji)),
          [n].concat(pool).map(both), rand);
      } });
    });
    // "Which of these words starts with M?"
    var byFirst = {};
    WORDS.forEach(function (w) { (byFirst[first(w)] = byFirst[first(w)] || []).push(w); });
    Object.keys(byFirst).forEach(function (l) {
      if (l === 'H') return;
      byFirst[l].forEach(function (w) {
        items.push({ id: 'starts-' + w.i, tier: w.tier <= 2 ? 1 : 2, make: function (rand) {
          var pool = WORDS.filter(function (o) { return first(o) !== l; }).map(function (o) { return both(pic(o.pt, o.emoji)); });
          return ask('portuguese', T('Qual destas palavras começa pela letra «' + l + '»?', 'Which of these Portuguese words starts with the letter "' + l + '"?'), both(pic(w.pt, w.emoji)), pool, rand);
        } });
      });
    });
    // The alphabet.
    LETTERS.forEach(function (l, i) {
      if (i < 25) items.push({ id: 'abc-after-' + l, tier: i < 10 ? 1 : 2, make: function (rand) {
        return ask('portuguese', T('Que letra vem a seguir ao «' + l + '» no alfabeto?', 'Which letter comes after "' + l + '" in the alphabet?'), LETTERS[i + 1], LETTERS.filter(function (x) { return x !== l; }), rand);
      } });
      if (i > 0) items.push({ id: 'abc-before-' + l, tier: i < 10 ? 2 : 3, make: function (rand) {
        return ask('portuguese', T('Que letra vem antes do «' + l + '» no alfabeto?', 'Which letter comes before "' + l + '" in the alphabet?'), LETTERS[i - 1], LETTERS.filter(function (x) { return x !== l; }), rand);
      } });
    });
    VOWELS.forEach(function (v) {
      items.push({ id: 'vowel-' + v, tier: 1, make: function (rand) {
        return ask('portuguese', T('Qual destas letras é uma vogal?', 'Which of these letters is a vowel?'), v, LETTERS.filter(function (x) { return VOWELS.indexOf(x) < 0 && x !== 'Y' && x !== 'W'; }), rand);
      } });
    });
    listGen('k-letters', 'portuguese', items);

    // Rhymes: words in the same group rhyme.
    var RHYMES = [
      ['pão', 'mão', 'cão', 'limão', 'avião', 'leão', 'balão', 'chão', 'botão'],
      ['gato', 'pato', 'rato', 'sapato', 'prato'],
      ['bola', 'cola', 'escola', 'mola', 'sacola'],
      ['janela', 'panela', 'vela', 'cadela', 'canela'],
      ['flor', 'cor', 'calor', 'tambor', 'amor'],
      ['sol', 'caracol', 'farol', 'anzol', 'lençol'],
      ['vaca', 'faca', 'macaca', 'barraca'],
      ['cama', 'lama', 'chama', 'pijama'],
      ['dente', 'pente', 'quente', 'serpente', 'gente'],
      ['coelho', 'joelho', 'espelho', 'vermelho'],
      ['chapéu', 'céu', 'véu', 'troféu'],
      ['bolo', 'consolo', 'tijolo', 'miolo']
    ];
    var rh = [];
    RHYMES.forEach(function (g, gi) {
      g.forEach(function (w) {
        rh.push({ id: 'rhyme-' + w, tier: gi < 2 ? 1 : 2, make: function (rand) {
          var right = pick(rand, g.filter(function (x) { return x !== w; }));
          var pool = [].concat.apply([], RHYMES.filter(function (_, k) { return k !== gi; }));
          return ask('portuguese', T('Que palavra rima com «' + w + '»?', 'Which Portuguese word rhymes with "' + w + '"?'), right, pool, rand);
        } });
      });
    });
    listGen('k-rhyme', 'portuguese', rh);

    // Opposites. Pairs in the same cluster are too close to be wrong answers for each other.
    var OPP = [
      [['grande', 'pequeno'], ['alto', 'baixo'], ['gordo', 'magro']],
      [['claro', 'escuro'], ['dia', 'noite']],
      [['alegre', 'triste'], ['rir', 'chorar']],
      [['abrir', 'fechar'], ['entrar', 'sair'], ['dentro', 'fora']],
      [['muito', 'pouco'], ['cheio', 'vazio']],
      [['rápido', 'lento']], [['quente', 'frio']], [['novo', 'velho']], [['limpo', 'sujo']],
      [['perto', 'longe']], [['primeiro', 'último']], [['forte', 'fraco']], [['doce', 'salgado']]
    ];
    var op = [];
    OPP.forEach(function (cl, ci) {
      var pool = [].concat.apply([], [].concat.apply([], OPP.filter(function (_, k) { return k !== ci; })));
      cl.forEach(function (pair, pi) {
        [0, 1].forEach(function (s) {
          op.push({ id: 'opp-' + ci + '-' + pi + '-' + s, tier: ci < 3 ? 2 : 3, make: function (rand) {
            return ask('portuguese', T('Qual é o contrário de «' + pair[s] + '»?', 'What is the opposite of the Portuguese word "' + pair[s] + '"?'), pair[1 - s], pool, rand);
          } });
        });
      });
    });
    listGen('k-opp', 'portuguese', op);

    // Animal voices (vozes dos animais).
    var VOICES = rows(`
      cão|ladra
      gato|mia
      vaca|muge
      cavalo|relincha
      porco|grunhe
      ovelha|bale
      leão|ruge
      galinha|cacareja
      pato|grasna
      burro|zurra
      abelha|zumbe
      lobo|uiva
      sapo|coaxa
      pássaro|chilreia
      cobra|sibila
    `);
    // Dogs howl too, and a wolf can bark.
    var VOICE_CLASH = { 'cão': ['uiva'], lobo: ['ladra'] };
    var vo = VOICES.map(function (r, i) {
      return { id: 'voice-' + i, tier: i < 7 ? 3 : 4, make: function (rand) {
        var art = /a$/.test(r[0]) ? 'A ' : 'O ';
        return ask('portuguese', T('Completa: «' + art + r[0] + '…»', 'Complete with the animal\'s voice in Portuguese: "' + art + r[0] + '…"'), r[1], VOICES.map(function (x) { return x[1]; }).filter(function (v) { return (VOICE_CLASH[r[0]] || []).indexOf(v) < 0; }), rand);
      } };
    });
    listGen('k-voice', 'portuguese', vo);

    // Word classes: nouns, verbs and adjectives.
    var CLASSES = {
      noun: { pt: 'um nome (substantivo)', en: 'a noun', words: ['casa', 'gato', 'mesa', 'livro', 'escola', 'bola', 'árvore', 'janela', 'menino', 'cidade'] },
      verb: { pt: 'um verbo', en: 'a verb', words: ['correr', 'saltar', 'comer', 'brincar', 'ler', 'escrever', 'dormir', 'cantar', 'nadar', 'pintar'] },
      adj: { pt: 'um adjetivo', en: 'an adjective', words: ['bonito', 'magro', 'feliz', 'grande', 'veloz', 'gordo', 'alegre', 'pequeno', 'contente', 'lindo'] }
    };
    var wc = [];
    Object.keys(CLASSES).forEach(function (c) {
      var others = [].concat.apply([], Object.keys(CLASSES).filter(function (k) { return k !== c; }).map(function (k) { return CLASSES[k].words; }));
      CLASSES[c].words.forEach(function (w) {
        wc.push({ id: 'wc-' + w, tier: 4, make: function (rand) {
          return ask('portuguese', T('Qual destas palavras é ' + CLASSES[c].pt + '?', 'Which of these Portuguese words is ' + CLASSES[c].en + '?'), w, others, rand);
        } });
      });
    });
    listGen('k-wc', 'portuguese', wc);

    listGen('k-port', 'portuguese', fixedItems('portuguese', rows(`
      1|Quantas vogais tem o alfabeto?|How many vowels are there in the alphabet?|5~5|3~3|7~7|26~26
      2|Os nomes de pessoas e de terras escrevem-se com letra…|Names of people and places are written with a…|Maiúscula~Capital letter|Minúscula~Lower-case letter|Sempre a vermelho~Always in red|Ao contrário~Backwards letter
      2|Qual é o plural de «gato»?|What is the plural of the Portuguese word "gato"?|gatos~gatos|gatoes~gatoes|gatas~gatas|gatõs~gatõs
      2|Qual é o plural de «flor»?|What is the plural of the Portuguese word "flor"?|flores~flores|flors~flors|floris~floris|florres~florres
      2|Qual é o feminino de «menino»?|What is the feminine of the Portuguese word "menino"?|menina~menina|meninoa~meninoa|meninos~meninos|meniná~meniná
      2|Qual é o feminino de «gato»?|What is the feminine of the Portuguese word "gato"?|gata~gata|gatoa~gatoa|gatinho~gatinho|gatos~gatos
      2|Qual é o feminino de «rei»?|What is the feminine of the Portuguese word "rei"?|rainha~rainha|reia~reia|reina~reina|reis~reis
      2|Qual é o feminino de «pai»?|What is the feminine of the Portuguese word "pai"?|mãe~mãe|paia~paia|pais~pais|tia~tia
      2|Qual é o diminutivo de «casa»?|What is the diminutive of the Portuguese word "casa"?|casinha~casinha|casarão~casarão|casas~casas|caseiro~caseiro
      2|Qual é o diminutivo de «gato»?|What is the diminutive of the Portuguese word "gato"?|gatinho~gatinho|gatão~gatão|gatos~gatos|gata~gata
      3|Qual é o plural de «cão»?|What is the plural of the Portuguese word "cão"?|cães~cães|cãos~cãos|cões~cões|cãoes~cãoes
      3|Qual é o plural de «mão»?|What is the plural of the Portuguese word "mão"?|mãos~mãos|mães~mães|mões~mões|mãoses~mãoses
      3|Qual é o plural de «balão»?|What is the plural of the Portuguese word "balão"?|balões~balões|balãos~balãos|balães~balães|balãoes~balãoes
      3|Qual é o plural de «lápis»?|What is the plural of the Portuguese word "lápis"?|lápis~lápis|lápises~lápises|lápiss~lápiss|lápis-s~lápis-s
      3|Qual é o feminino de «leão»?|What is the feminine of the Portuguese word "leão"?|leoa~leoa|leã~leã|leona~leona|leãa~leãa
      3|Qual é o feminino de «galo»?|What is the feminine of the Portuguese word "galo"?|galinha~galinha|gala~gala|galoa~galoa|galã~galã
      3|Qual é o feminino de «cavalo»?|What is the feminine of the Portuguese word "cavalo"?|égua~égua|cavala~cavala|cavaloa~cavaloa|vaca~vaca
      3|Qual é o diminutivo de «pé»?|What is the diminutive of the Portuguese word "pé"?|pezinho~pezinho|peinho~peinho|pézão~pézão|pés~pés
      3|Qual é o diminutivo de «flor»?|What is the diminutive of the Portuguese word "flor"?|florzinha~florzinha|florsinha~florsinha|florão~florão|flores~flores
      3|Que sinal se põe no fim de uma pergunta?|Which punctuation mark goes at the end of a question?|Ponto de interrogação (?)~Question mark (?)|Ponto final (.)~Full stop (.)|Vírgula (,)~Comma (,)|Dois pontos (:)~Colon (:)
      3|Que sinal se põe no fim de uma frase que mostra espanto ou alegria?|Which punctuation mark ends a sentence showing surprise or joy?|Ponto de exclamação (!)~Exclamation mark (!)|Ponto final (.)~Full stop (.)|Vírgula (,)~Comma (,)|Ponto de interrogação (?)~Question mark (?)
      3|Como se escreve corretamente?|Which spelling is correct in Portuguese?|chuva~chuva|xuva~xuva|chúva~chúva|shuva~shuva
      3|Como se escreve corretamente?|Which spelling is correct in Portuguese?|girafa~girafa|jirafa~jirafa|guirafa~guirafa|girrafa~girrafa
      3|Como se escreve corretamente?|Which spelling is correct in Portuguese?|queijo~queijo|keijo~keijo|queigo~queigo|quejo~quejo
      3|Como se escreve corretamente?|Which spelling is correct in Portuguese?|cozinha~cozinha|cosinha~cosinha|couzinha~couzinha|cozinia~cozinia
      3|Como se escreve corretamente?|Which spelling is correct in Portuguese?|homem~homem|omem~omem|homen~homen|ómem~ómem
      3|Como se escreve corretamente?|Which spelling is correct in Portuguese?|escola~escola|iscola~iscola|escóla~escóla|eskola~eskola
      3|Quantas letras tem o alfabeto português?|How many letters are there in the Portuguese alphabet?|26~26|23~23|20~20|30~30
      4|Na frase «O gato bebe leite», qual é o verbo?|In the sentence "O gato bebe leite" (the cat drinks milk), which word is the verb?|bebe~bebe|gato~gato|leite~leite|O~O
      4|Na frase «O Pedro come uma maçã», qual é o nome próprio?|In the sentence "O Pedro come uma maçã", which word is the proper noun?|Pedro~Pedro|come~come|maçã~maçã|uma~uma
      4|Na frase «A bola azul rolou», qual é o adjetivo?|In the sentence "A bola azul rolou" (the blue ball rolled), which word is the adjective?|azul~azul|bola~bola|rolou~rolou|A~A
      4|Qual é o aumentativo de «casa»?|What is the augmentative of the Portuguese word "casa"?|casarão~casarão|casinha~casinha|casota~casota|casas~casas
      4|Qual é o aumentativo de «cão»?|What is the augmentative of the Portuguese word "cão"?|canzarrão~canzarrão|cãozinho~cãozinho|cães~cães|canil~canil
      4|Qual é o aumentativo de «nariz»?|What is the augmentative of the Portuguese word "nariz"?|narigão~narigão|narizinho~narizinho|narizes~narizes|narizito~narizito
      4|Qual é o plural de «papel»?|What is the plural of the Portuguese word "papel"?|papéis~papéis|papels~papels|papeles~papeles|papeis~papeis
      4|Qual é o plural de «animal»?|What is the plural of the Portuguese word "animal"?|animais~animais|animals~animals|animales~animales|animalis~animalis
      4|Qual é o feminino de «ator»?|What is the feminine of the Portuguese word "ator"?|atriz~atriz|atora~atora|atrice~atrice|atoriz~atoriz
      4|Qual é o feminino de «cão»?|What is the feminine of the Portuguese word "cão"?|cadela~cadela|cã~cã|cãoa~cãoa|gata~gata
      4|Como se escreve corretamente?|Which spelling is correct in Portuguese?|açúcar~açúcar|assúcar~assúcar|açucar~açucar|açúcare~açúcare
      4|Como se escreve corretamente?|Which spelling is correct in Portuguese?|girassol~girassol|girasol~girasol|jirassol~jirassol|girrassol~girrassol
      4|Que palavra é um sinónimo de «contente»?|Which Portuguese word is a synonym of "contente" (happy)?|alegre~alegre|triste~triste|zangado~zangado|cansado~cansado
    `), 'f-'));
  })();

  // ================================================================ english
  (function () {
    var EASY = ['animal', 'colour', 'family', 'body', 'fruit'];
    var items = [];
    WORDS.forEach(function (w) {
      if (w.pt === w.en) return;
      var tier = Math.min(4, w.tier + (EASY.indexOf(w.cat) >= 0 ? 0 : 1));
      var same = WORDS.filter(function (o) { return o.cat === w.cat; });
      items.push({ id: 'te-' + w.i, tier: tier, make: function (rand) {
        return ask('english', T(withPic('Como se diz «' + w.pt + '» em inglês?', w.emoji), withPic('What is the Portuguese word "' + w.pt + '" in English?', w.emoji)), w.en, same.map(function (o) { return o.en; }), rand);
      } });
      items.push({ id: 'tp-' + w.i, tier: Math.min(4, tier + 1), make: function (rand) {
        return ask('english', T('O que quer dizer «' + w.en + '» em português?', 'What does "' + w.en + '" mean in Portuguese?'), w.pt, same.map(function (o) { return o.pt; }), rand);
      } });
    });
    listGen('k-voc', 'english', items);

    // Numbers.
    var NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen',
      'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
    var TENS = { 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety', 100: 'one hundred' };
    var nums = [];
    NUM.forEach(function (w, n) { if (n > 0) nums.push([n, w]); });
    Object.keys(TENS).forEach(function (n) { nums.push([+n, TENS[n]]); });
    var numItems = [];
    nums.forEach(function (p) {
      var tier = p[0] <= 5 ? 1 : p[0] <= 10 ? 2 : p[0] <= 20 ? 3 : 4;
      var pool = nums.filter(function (o) { return o[0] !== p[0] && Math.abs(o[0] - p[0]) <= (tier === 4 ? 40 : 6); });
      numItems.push({ id: 'num-' + p[0], tier: tier, make: function (rand) {
        return ask('english', T('Como se diz o número ' + p[0] + ' em inglês?', 'How do you say the number ' + p[0] + ' in English?'), p[1], pool.map(function (o) { return o[1]; }), rand);
      } });
      numItems.push({ id: 'numr-' + p[0], tier: Math.min(4, tier + 1), make: function (rand) {
        return ask('english', T('Que número é «' + p[1] + '»?', 'Which number is "' + p[1] + '"?'), String(p[0]), pool.map(function (o) { return String(o[0]); }), rand);
      } });
    });
    listGen('k-num', 'english', numItems);

    // Days of the week and months.
    var DAYS = rows(`
      segunda-feira|Monday
      terça-feira|Tuesday
      quarta-feira|Wednesday
      quinta-feira|Thursday
      sexta-feira|Friday
      sábado|Saturday
      domingo|Sunday
    `);
    var MONTHS = rows(`
      janeiro|January
      fevereiro|February
      março|March
      abril|April
      maio|May
      junho|June
      julho|July
      agosto|August
      setembro|September
      outubro|October
      novembro|November
      dezembro|December
    `);
    var cal = [];
    DAYS.forEach(function (d, i) {
      cal.push({ id: 'day-' + i, tier: 3, make: function (rand) {
        return ask('english', T('Como se diz «' + d[0] + '» em inglês?', 'What is the Portuguese "' + d[0] + '" in English?'), d[1], DAYS.map(function (x) { return x[1]; }), rand);
      } });
    });
    MONTHS.forEach(function (m, i) {
      cal.push({ id: 'month-' + i, tier: 4, make: function (rand) {
        return ask('english', T('Como se diz «' + m[0] + '» em inglês?', 'What is the Portuguese "' + m[0] + '" in English?'), m[1], MONTHS.map(function (x) { return x[1]; }), rand);
      } });
    });
    listGen('k-cal-en', 'english', cal);

    // Animal sounds in English, and what colour things are.
    var SOUNDS = rows(`
      🐶|cão|dog|woof
      🐱|gato|cat|meow
      🐮|vaca|cow|moo
      🦆|pato|duck|quack
      🐷|porco|pig|oink
      🐑|ovelha|sheep|baa
      🐴|cavalo|horse|neigh
      🦉|coruja|owl|hoot
      🦁|leão|lion|roar
      🐍|cobra|snake|hiss
      🐝|abelha|bee|buzz
      🐸|rã|frog|ribbit
    `);
    var snd = SOUNDS.map(function (r, i) {
      return { id: 'snd-' + i, tier: i < 7 ? 2 : 3, make: function (rand) {
        var e = function (x) { return T(x[0] + ' ' + x[1], x[0] + ' ' + x[2]); };
        return ask('english', T('Em inglês, que animal faz «' + r[3] + '»?', 'Which animal says "' + r[3] + '"?'), e(r), SOUNDS.filter(function (x) { return !(r[3] === 'hiss' && x[2] === 'cat'); }).map(e), rand);
      } };
    });
    listGen('k-snd', 'english', snd);

    var COLOURS = rows(`
      🍌|a banana|a banana|yellow
      🌿|a relva|grass|green
      🍓|o morango|a strawberry|red
      ❄️|a neve|snow|white
      🌌|o céu à noite|the night sky|black
      🐘|o elefante|an elephant|grey
      🍫|o chocolate|chocolate|brown
      🍊|a laranja|an orange|orange
      🍆|a beringela|an aubergine|purple
      🐷|o porquinho|a piglet|pink
      🌊|o mar|the sea|blue
    `);
    var COLOUR_WORDS = ['yellow', 'green', 'red', 'white', 'black', 'grey', 'brown', 'orange', 'purple', 'pink', 'blue'];
    var col = COLOURS.map(function (r, i) {
      return { id: 'col-' + i, tier: i < 5 ? 2 : 3, make: function (rand) {
        var clash = { black: ['purple', 'blue', 'grey'], purple: ['black', 'pink'], grey: ['white', 'black'], white: ['grey'], blue: ['green', 'purple'], green: ['blue'],
          orange: ['yellow', 'red'], yellow: ['orange'], red: ['pink', 'orange'], pink: ['red', 'purple'], brown: ['black'] }[r[3]] || [];
        return ask('english', T('De que cor é ' + r[1] + '? Responde em inglês. ' + r[0], 'What colour is ' + r[2] + '? ' + r[0]), r[3],
          COLOUR_WORDS.filter(function (c) { return clash.indexOf(c) < 0; }), rand);
      } };
    });
    listGen('k-col', 'english', col);

    listGen('k-eng', 'english', fixedItems('english', rows(`
      1|Como se diz «olá» em inglês?|What is the Portuguese "olá" in English?|Hello~Hello|Goodbye~Goodbye|Thank you~Thank you|Please~Please
      1|Como se diz «adeus» em inglês?|What is the Portuguese "adeus" in English?|Goodbye~Goodbye|Hello~Hello|Sorry~Sorry|Yes~Yes
      1|Como se diz «obrigado» em inglês?|What is the Portuguese "obrigado" in English?|Thank you~Thank you|Please~Please|Hello~Hello|Good night~Good night
      1|Como se diz «sim» em inglês?|What is the Portuguese "sim" in English?|Yes~Yes|No~No|Hi~Hi|Bye~Bye
      1|O que quer dizer «good morning»?|What does "good morning" mean in Portuguese?|Bom dia~Bom dia|Boa noite~Boa noite|Adeus~Adeus|Obrigado~Obrigado
      2|O que quer dizer «good night»?|What does "good night" mean in Portuguese?|Boa noite~Boa noite|Bom dia~Bom dia|Boa tarde~Boa tarde|Olá~Olá
      2|Como se diz «por favor» em inglês?|What is the Portuguese "por favor" in English?|Please~Please|Sorry~Sorry|Thank you~Thank you|Goodbye~Goodbye
      2|Como se diz «desculpa» em inglês?|What is the Portuguese "desculpa" in English?|Sorry~Sorry|Please~Please|Hello~Hello|Yes~Yes
      2|O que quer dizer «Happy birthday!»?|What does "Happy birthday!" mean in Portuguese?|Feliz aniversário!~Feliz aniversário!|Bom Natal!~Bom Natal!|Boa sorte!~Boa sorte!|Bom dia!~Bom dia!
      2|O que quer dizer «What's your name?»?|What does "What's your name?" mean in Portuguese?|Como te chamas?~Como te chamas?|Quantos anos tens?~Quantos anos tens?|Onde moras?~Onde moras?|Como estás?~Como estás?
      3|O que quer dizer «How old are you?»?|What does "How old are you?" mean in Portuguese?|Quantos anos tens?~Quantos anos tens?|Como te chamas?~Como te chamas?|Como estás?~Como estás?|Onde moras?~Onde moras?
      3|O que quer dizer «How are you?»?|What does "How are you?" mean in Portuguese?|Como estás?~Como estás?|Quem és?~Quem és?|Quantos anos tens?~Quantos anos tens?|Onde estás?~Onde estás?
      3|O que quer dizer «I have a dog»?|What does "I have a dog" mean in Portuguese?|Eu tenho um cão~Eu tenho um cão|Eu sou um cão~Eu sou um cão|Eu gosto de gatos~Eu gosto de gatos|O cão é meu amigo~O cão é meu amigo
      3|O que quer dizer «I like pizza»?|What does "I like pizza" mean in Portuguese?|Eu gosto de piza~Eu gosto de piza|Eu como piza~Eu como piza|Eu quero piza~Eu quero piza|Eu faço piza~Eu faço piza
      3|O que quer dizer «See you later!»?|What does "See you later!" mean in Portuguese?|Até logo!~Até logo!|Olha ali!~Olha ali!|Bom dia!~Bom dia!|Anda cá!~Anda cá!
      3|Qual é o plural de «cat»?|What is the plural of "cat"?|cats~cats|cates~cates|caties~caties|cat~cat
      4|Completa: «I ___ a boy.»|Complete: "I ___ a boy."|am~am|is~is|are~are|be~be
      4|Completa: «She ___ my sister.»|Complete: "She ___ my sister."|is~is|am~am|are~are|be~be
      4|Completa: «They ___ happy.»|Complete: "They ___ happy."|are~are|is~is|am~am|be~be
      4|O que quer dizer «Open your book»?|What does "Open your book" mean in Portuguese?|Abre o teu livro~Abre o teu livro|Fecha o teu livro~Fecha o teu livro|Lê o teu livro~Lê o teu livro|Arruma o teu livro~Arruma o teu livro
      4|O que quer dizer «Sit down, please»?|What does "Sit down, please" mean in Portuguese?|Senta-te, por favor~Senta-te, por favor|Levanta-te, por favor~Levanta-te, por favor|Cala-te, por favor~Cala-te, por favor|Vem cá, por favor~Vem cá, por favor
      4|Qual é o plural de «box»?|What is the plural of "box"?|boxes~boxes|boxs~boxs|boxies~boxies|boxen~boxen
      4|Completa: «I ___ got a cat.»|Complete: "I ___ got a cat."|have~have|has~has|am~am|is~is
      4|Como se diz «cachorro» (cão bebé) em inglês?|What is a baby dog called in English?|puppy~puppy|kitten~kitten|calf~calf|lamb~lamb
      4|Como se diz «gatinho» (gato bebé) em inglês?|What is a baby cat called in English?|kitten~kitten|puppy~puppy|chick~chick|foal~foal
    `), 'f-'));
  })();

  // ================================================================= french
  // Very simple French: greetings, numbers, colours and words with pictures.
  (function () {
    var FRW = (typeof module !== 'undefined' && module.exports) ? require('./french.js').WORDS : (root.PensaFrench && root.PensaFrench.WORDS) || {};
    var items = [];
    var withFr = WORDS.filter(function (w) { return FRW[w.pt]; });
    // Words that look alike in both languages (girafa / la girafe) are the easiest: a young child can guess them.
    function plainWord(s) { return s.replace(/^(le|la|les|l')\s*/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
    function cognate(w) { var a = plainWord(w.pt), b = plainWord(FRW[w.pt]); return a.slice(0, 3) === b.slice(0, 3) || a.slice(0, 4) === b.slice(0, 4); }
    withFr.forEach(function (w) {
      var same = withFr.filter(function (o) { return o.cat === w.cat; });
      var tier = cognate(w) ? 1 : w.cat === 'colour' ? 2 : Math.min(4, w.tier + 1);
      items.push({ id: 'fr-' + w.i, tier: tier, make: function (rand) {
        return ask('french', T(withPic('Como se diz «' + w.pt + '» em francês?', w.emoji), withPic('What is the Portuguese word "' + w.pt + '" in French?', w.emoji)),
          FRW[w.pt], same.map(function (o) { return FRW[o.pt]; }), rand);
      } });
    });
    listGen('k-fr-words', 'french', items);

    var NUM = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt'];
    var nums = [];
    NUM.forEach(function (word, n) {
      if (!n) return;
      var tier = n <= 5 ? 1 : n <= 10 ? 2 : 3;
      var pool = NUM.filter(function (_, k) { return k && k !== n && Math.abs(k - n) <= 5; });
      nums.push({ id: 'fr-n' + n, tier: tier, make: function (rand) {
        return ask('french', T('Como se diz o número ' + n + ' em francês?', 'How do you say the number ' + n + ' in French?'), word, pool, rand);
      } });
      nums.push({ id: 'fr-nr' + n, tier: Math.min(4, tier + 1), make: function (rand) {
        return ask('french', T('Que número é «' + word + '»?', 'Which number is the French "' + word + '"?'), String(n),
          NUM.map(function (_, k) { return String(k); }).filter(function (k) { return +k && Math.abs(+k - n) <= 5; }), rand);
      } });
    });
    listGen('k-fr-num', 'french', nums);

    listGen('k-fr', 'french', fixedItems('french', rows(`
      1|Como se diz «olá» / «bom dia» em francês?|How do you say "hello" in French?|Bonjour~Bonjour|Merci~Merci|Au revoir~Au revoir|Oui~Oui
      1|Como se diz «obrigado» em francês?|How do you say "thank you" in French?|Merci~Merci|Bonjour~Bonjour|Pardon~Pardon|Non~Non
      1|Como se diz «adeus» em francês?|How do you say "goodbye" in French?|Au revoir~Au revoir|Bonjour~Bonjour|Merci~Merci|Pardon~Pardon
      1|Como se diz «sim» em francês?|How do you say "yes" in French?|Oui~Oui|Non~Non|Merci~Merci|Yes~Yes
      1|Como se diz «não» em francês?|How do you say "no" in French?|Non~Non|Oui~Oui|Nein~Nein|Nada~Nada
      1|Em que país se fala francês e fica a Torre Eiffel? 🗼|In which country is French spoken and the Eiffel Tower found? 🗼|França~France|Espanha~Spain|Itália~Italy|Brasil~Brazil
      2|Como se diz «por favor» em francês?|How do you say "please" in French?|S'il vous plaît~S'il vous plaît|Merci~Merci|Bonjour~Bonjour|Au revoir~Au revoir
      2|O que quer dizer «Bonne nuit»? 🌙|What does "Bonne nuit" mean? 🌙|Boa noite~Good night|Bom dia~Good morning|Bom apetite~Enjoy your meal|Até logo~See you later
      2|Qual é a capital de França?|What is the capital of France?|Paris~Paris|Lyon~Lyon|Madrid~Madrid|Lisboa~Lisbon
      3|O que quer dizer «Comment tu t'appelles ?»|What does "Comment tu t'appelles ?" mean?|Como te chamas?~What's your name?|Quantos anos tens?~How old are you?|Onde moras?~Where do you live?|Gostas de gatos?~Do you like cats?
      3|O que quer dizer «J'ai huit ans»?|What does "J'ai huit ans" mean?|Tenho oito anos~I am eight|Tenho oito gatos~I have eight cats|Moro na casa oito~I live at number eight|São oito horas~It's eight o'clock
      3|Como se diz «Feliz aniversário!» em francês? 🎂|How do you say "Happy birthday!" in French? 🎂|Joyeux anniversaire !~Joyeux anniversaire !|Joyeux Noël !~Joyeux Noël !|Bonne nuit !~Bonne nuit !|Bon appétit !~Bon appétit !
      4|Completa: «Je ___ un garçon.» (eu sou)|Complete: "Je ___ un garçon." (I am)|suis~suis|es~es|est~est|ai~ai
      4|Completa: «J'___ un chien.» (eu tenho)|Complete: "J'___ un chien." (I have)|ai~ai|as~as|a~a|suis~suis
      4|O que quer dizer «J'aime le chocolat»? 🍫|What does "J'aime le chocolat" mean? 🍫|Eu gosto de chocolate~I like chocolate|Eu como chocolate~I eat chocolate|Eu quero chocolate~I want chocolate|Eu faço chocolate~I make chocolate
    `), 'f-'));
  })();

  // ------------------------------------------------------------------- api
  var BY_TOPIC = {};
  GENS.forEach(function (g) { (BY_TOPIC[g.topic] = BY_TOPIC[g.topic] || []).push(g); });
  var MAX_WEIGHT = 30;

  /** A question for a kids tier (1–4), or null when the topic has none at that tier. */
  function make(topic, tier, rand) {
    tier = clampTier(tier);
    if (topic === 'math') return genMath(rand, tier);
    var gens = (BY_TOPIC[topic] || []).filter(function (g) { return g.tiers.indexOf(tier) >= 0; });
    while (gens.length) {
      var weights = gens.map(function (g) { return Math.min(MAX_WEIGHT, Math.sqrt(g.countAt(tier)) * 2) * g.weight; });
      var r = rand() * weights.reduce(function (a, b) { return a + b; }, 0), k = 0;
      while (k < gens.length - 1 && r > weights[k]) { r -= weights[k]; k++; }
      var q = gens[k].make(rand, tier);
      if (q) { if (gens[k].id === 'k-geo') q.sub = 'geo'; return q; }
      gens.splice(k, 1);
    }
    return null;
  }

  /** How many different kids questions each topic has (maths not counted: it is generated). */
  function counts() {
    var out = {};
    GENS.forEach(function (g) {
      var c = out[g.topic] = out[g.topic] || { total: 0, generators: {} };
      c.total += g.count;
      c.generators[g.id] = g.count;
    });
    return out;
  }

  var api = { make: make, genMath: genMath, GENS: GENS, counts: counts, WORDS: WORDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PensaKids = api;
})(this);
