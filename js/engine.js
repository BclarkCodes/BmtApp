/* Adaptive Engine: pure logic, no DOM.
   Loaded in the browser as a classic script (window.EFA.engine) and in Node for tests (module.exports). */
(function (global) {
  'use strict';

  var TIERS = ['Easy', 'Medium', 'Challenge'];
  var POINTS = { correct: [15, 25, 35], tried: 5 };

  /* Each question keeps its operands so the engine can build a visual scaffold for it. */
  var BANK = [
    [ // Easy: single-digit addition and subtraction
      { a: 3, op: '+', b: 2, options: [4, 5, 6, 7] },
      { a: 4, op: '+', b: 4, options: [6, 7, 8, 9] },
      { a: 6, op: '+', b: 3, options: [8, 9, 10, 11] },
      { a: 7, op: '−', b: 3, options: [3, 4, 5, 10] },
      { a: 9, op: '−', b: 4, options: [4, 5, 6, 13] }
    ],
    [ // Medium: crossing ten
      { a: 5, op: '+', b: 7, options: [10, 11, 12, 13] },
      { a: 8, op: '+', b: 6, options: [12, 13, 14, 15] },
      { a: 9, op: '+', b: 8, options: [15, 16, 17, 18] },
      { a: 15, op: '−', b: 6, options: [8, 9, 10, 21] },
      { a: 13, op: '−', b: 5, options: [7, 8, 9, 18] }
    ],
    [ // Challenge: multiplication and division
      { a: 4, op: '×', b: 6, options: [10, 20, 24, 28] },
      { a: 3, op: '×', b: 7, options: [10, 18, 21, 24] },
      { a: 5, op: '×', b: 5, options: [10, 20, 25, 30] },
      { a: 35, op: '÷', b: 5, options: [5, 6, 7, 8] },
      { a: 24, op: '÷', b: 4, options: [4, 5, 6, 8] }
    ]
  ];

  function solve(q) {
    switch (q.op) {
      case '+': return q.a + q.b;
      case '−': return q.a - q.b;
      case '×': return q.a * q.b;
      case '÷': return q.a / q.b;
      default: throw new Error('Unknown operator ' + q.op);
    }
  }

  function text(q) { return 'What is ' + q.a + ' ' + q.op + ' ' + q.b + '?'; }

  /* A description of the picture that explains the problem; the UI turns it into dots.
     groups: dots per group. crossed: how many dots (from the end) are taken away. */
  function scaffold(q) {
    switch (q.op) {
      case '+': return { groups: [q.a, q.b], crossed: 0, hint: 'Count the first group, then keep counting the second: ' + q.a + ' and ' + q.b + ' more.' };
      case '−': return { groups: [q.a], crossed: q.b, hint: 'Start with ' + q.a + ' dots and cross out ' + q.b + '. Count what is left.' };
      case '×': return { groups: repeat(q.a, q.b), crossed: 0, hint: q.b + ' groups of ' + q.a + '. Count all the dots.' };
      case '÷': return { groups: repeat(q.b, q.a / q.b), crossed: 0, hint: q.a + ' dots shared into groups of ' + q.b + '. Count the groups.' };
      default: return null;
    }
  }

  function repeat(value, times) { var out = []; for (var i = 0; i < times; i++) out.push(value); return out; }

  /* rng is injectable so tests are deterministic. */
  function createEngine(opts) {
    opts = opts || {};
    var rng = opts.rng || Math.random;
    var bank = opts.bank || BANK;
    var tier = typeof opts.startTier === 'number' ? opts.startTier : 1;
    var recent = [];
    var current = null;
    var stats = { answered: 0, correct: 0, championUnlocked: false };

    function pick(t) {
      var pool = bank[t].filter(function (q) { return recent.indexOf(q) === -1; });
      if (!pool.length) pool = bank[t].slice();
      var q = pool[Math.floor(rng() * pool.length)];
      recent.push(q);
      if (recent.length > 4) recent.shift();
      return q;
    }

    function next() {
      var q = pick(tier);
      current = {
        tier: tier,
        tierName: TIERS[tier],
        text: text(q),
        answer: solve(q),
        options: shuffle(q.options.slice(), rng),
        question: q
      };
      return current;
    }

    function answer(value) {
      if (!current) throw new Error('Call next() before answer()');
      var correct = Number(value) === current.answer;
      var from = tier;
      stats.answered += 1;
      var result = { correct: correct, from: from, fromName: TIERS[from], unlocked: null };

      if (correct) {
        stats.correct += 1;
        result.points = POINTS.correct[from];
        if (from === TIERS.length - 1 && !stats.championUnlocked) {
          stats.championUnlocked = true;
          result.unlocked = 'math-champion';
        }
        tier = Math.min(tier + 1, TIERS.length - 1);
        result.scaffold = null;
      } else {
        result.points = POINTS.tried;
        result.scaffold = scaffold(current.question);
        tier = Math.max(tier - 1, 0);
      }
      result.to = tier;
      result.toName = TIERS[tier];
      result.adapted = tier > from ? 'up' : tier < from ? 'down' : 'hold';
      result.correctAnswer = current.answer;
      return result;
    }

    return {
      next: next,
      answer: answer,
      get tier() { return tier; },
      get current() { return current; },
      get stats() { return { answered: stats.answered, correct: stats.correct, championUnlocked: stats.championUnlocked }; }
    };
  }

  function shuffle(arr, rng) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  var api = { TIERS: TIERS, POINTS: POINTS, BANK: BANK, solve: solve, scaffold: scaffold, createEngine: createEngine };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { global.EFA = global.EFA || {}; global.EFA.engine = api; }
})(typeof window !== 'undefined' ? window : this);
