'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { BANK, TIERS, POINTS, solve, scaffold, createEngine } = require('../js/engine.js');

/* Small deterministic RNG so question order is reproducible. */
function seeded(seed) {
  return function () {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

test('every bank question has its answer among four distinct options', () => {
  BANK.forEach((tier, t) => tier.forEach((q) => {
    const ans = solve(q);
    assert.ok(Number.isInteger(ans), `${TIERS[t]} ${q.a}${q.op}${q.b} has a whole-number answer`);
    assert.ok(q.options.includes(ans), `${q.a}${q.op}${q.b} lists ${ans}`);
    assert.equal(new Set(q.options).size, 4);
  }));
});

test('a correct answer levels up and pays the tier rate', () => {
  const e = createEngine({ rng: seeded(1), startTier: 0 });
  const q = e.next();
  const r = e.answer(q.answer);
  assert.equal(r.correct, true);
  assert.equal(r.points, POINTS.correct[0]);
  assert.equal(r.adapted, 'up');
  assert.equal(e.tier, 1);
  assert.equal(r.scaffold, null);
});

test('a wrong answer steps down, pays the effort rate and returns a scaffold', () => {
  const e = createEngine({ rng: seeded(2), startTier: 2 });
  const q = e.next();
  const wrong = q.options.find((o) => o !== q.answer);
  const r = e.answer(wrong);
  assert.equal(r.correct, false);
  assert.equal(r.points, POINTS.tried);
  assert.equal(r.adapted, 'down');
  assert.equal(e.tier, 1);
  assert.ok(r.scaffold && r.scaffold.groups.length > 0);
  assert.equal(r.correctAnswer, q.answer);
});

test('tiers are clamped at Easy and Challenge', () => {
  const low = createEngine({ rng: seeded(3), startTier: 0 });
  const q = low.next();
  assert.equal(low.answer(q.options.find((o) => o !== q.answer)).adapted, 'hold');
  assert.equal(low.tier, 0);

  const high = createEngine({ rng: seeded(4), startTier: 2 });
  const h = high.next();
  assert.equal(high.answer(h.answer).adapted, 'hold');
  assert.equal(high.tier, 2);
});

test('Math Champion unlocks once, on the first correct Challenge answer', () => {
  const e = createEngine({ rng: seeded(5), startTier: 1 });
  let q = e.next();
  assert.equal(e.answer(q.answer).unlocked, null); // Medium -> Challenge
  q = e.next();
  assert.equal(e.answer(q.answer).unlocked, 'math-champion');
  q = e.next();
  assert.equal(e.answer(q.answer).unlocked, null);
  assert.equal(e.stats.championUnlocked, true);
});

test('the same question is not served twice in a row', () => {
  const e = createEngine({ rng: seeded(6), startTier: 0 });
  let prev = e.next().text;
  for (let i = 0; i < 20; i++) {
    const q = e.current;
    e.answer(q.options.find((o) => o !== q.answer)); // stay on Easy
    const now = e.next().text;
    assert.notEqual(now, prev);
    prev = now;
  }
});

test('scaffolds add up to the problem', () => {
  const sum = (g) => g.reduce((a, b) => a + b, 0);
  assert.deepEqual(scaffold({ a: 5, op: '+', b: 7 }).groups, [5, 7]);
  const minus = scaffold({ a: 15, op: '−', b: 6 });
  assert.equal(sum(minus.groups) - minus.crossed, 9);
  assert.equal(sum(scaffold({ a: 4, op: '×', b: 6 }).groups), 24);
  assert.equal(scaffold({ a: 35, op: '÷', b: 5 }).groups.length, 7);
});

test('answer() before next() is an error, not a silent pass', () => {
  assert.throws(() => createEngine().answer(5), /next\(\)/);
});
