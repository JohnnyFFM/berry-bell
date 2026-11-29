// Checks the rules (src/30-rules.js) without a browser. Usage: node test-rules.js
const assert = require('assert'), R = require('./src/30-rules.js');
const P = (f, c) => ({ f, c: c || 1 });

// twin: two open plates with the same fruit
assert.strictEqual(R.match('twin', [P(0), P(1)]), -1);
assert.strictEqual(R.match('twin', [P(2), null, P(2)]), 2);
assert.strictEqual(R.match('twin', [null, null]), -1);
assert.strictEqual(R.match('twin', [P(5), P(3), P(1), P(3)]), 3);

// five: exactly five of one fruit over all open plates
assert.strictEqual(R.match('five', [P(0, 5), P(1, 2)]), 0);
assert.strictEqual(R.match('five', [P(0, 2), P(0, 3)]), 0);
assert.strictEqual(R.match('five', [P(0, 3), P(0, 3)]), -1, 'six is too many');
assert.strictEqual(R.match('five', [P(0, 4), P(1, 1)]), -1);
assert.strictEqual(R.match('five', [P(3, 1), P(3, 1), P(3, 2), P(3, 1)]), 3);
assert.strictEqual(R.match('five', [P(0, 5), P(0, 1)]), -1, 'a five next to one more is six');

// decks: the right size, only fruit the mode uses, and every game can be won at least once
for (const mode of ['twin', 'five']) for (let n = 2; n <= 4; n++) for (const per of R.PER) {
  let withMatch = 0;
  for (let run = 0; run < 200; run++) {
    const d = R.deck(mode, n, per);
    assert.strictEqual(d.length, n * per);
    for (const c of d) { assert.ok(c.f >= 0 && c.f < R.kinds(mode, n)); assert.ok(c.c >= 1 && c.c <= (mode === 'five' ? 5 : 1)); }
    // play it through without anyone ringing: does a chance to ring come up?
    const tops = Array(n).fill(null); let hit = false;
    for (let i = 0; i < d.length; i++) { tops[i % n] = d[d.length - 1 - i]; if (R.match(mode, tops) >= 0) { hit = true; break; } }
    if (hit) withMatch++;
  }
  assert.ok(withMatch > 180, mode + ' with ' + n + ' players and ' + per + ' plates: only ' + withMatch + ' of 200 games had a chance to ring');
}
console.log('rules ok');
