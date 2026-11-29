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

// whole games as they are played: plates are turned over in turn, a chance to ring is taken, the winner turns over next.
// Every plate must be one the mode allows, and a game must bring several chances to ring.
for (const mode of ['twin', 'five']) for (let n = 2; n <= 4; n++) for (const per of R.PER) {
  let poor = 0, total = 0; const runs = 400;
  for (let run = 0; run < runs; run++) {
    const tops = Array(n).fill(null), left = Array(n).fill(per); let turn = 0, rings = 0;
    while (left.some(x => x > 0)) {
      while (!left[turn]) turn = (turn + 1) % n;
      const c = R.next(mode, n, tops, turn); left[turn]--;
      assert.ok(c.f >= 0 && c.f < R.kinds(mode, n) && c.c >= 1 && c.c <= (mode === 'five' ? 5 : 1), 'a plate the mode does not have');
      tops[turn] = c;
      if (R.match(mode, tops) >= 0) { rings++; tops.fill(null); turn = Math.random() * n | 0; } else turn = (turn + 1) % n;
    }
    total += rings; if (rings < 2) poor++;
  }
  if (R.LUCK >= .3) assert.ok(poor <= runs * .03, mode + ', ' + n + ' players, ' + per + ' plates each: ' + poor + ' of ' + runs + ' games had fewer than two chances to ring');
  console.log(mode.padEnd(5), n + ' players', String(per).padStart(2) + ' plates each:', (total / runs).toFixed(1) + ' chances to ring per game');
}
console.log('rules ok');
