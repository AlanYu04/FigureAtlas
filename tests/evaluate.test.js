'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/agent.js');
require('../src/evaluate.js');
const A = globalThis.AtlasAgent;
const result = globalThis.AtlasEval.run();
const find = (distribution, method) =>
  result.results.find(r => r.distribution === distribution && r.method === method);
const close = (x, y) => assert.ok(Math.abs(x-y) < 1e-10, x + ' != ' + y);

test('fixed single edits repair all editable bits and match the analytic expectation', () => {
  for (const distribution of Object.keys(A.priors)) {
    const row = find(distribution, 'fixed');
    close(row.turns, 0.65 * 3 + 0.35 * 1.5);
    close(row.gain, row.turns / 2);
    close(row.net, 0.12375);
    close(row.success, 1);
  }
});

test('each trained seed is evaluated separately; all methods obey locks and Bayes bound', () => {
  assert.deepEqual(result.seeds, [17,37,73]);
  assert.equal(result.episodes, 60000);
  assert.equal(result.results.length, 15);
  for (const distribution of Object.keys(A.priors)) {
    const best = find(distribution, 'oracle');
    for (const method of ['fixed','greedy','myopic','q','oracle']) {
      const row = find(distribution, method);
      assert.equal(row.perSeed.length, 3);
      for (const n of row.perSeed) assert.ok(n <= best.net + 1e-10);
      close(row.net, row.perSeed.reduce((x,y) => x+y, 0) / 3);
      close(row.net, row.gain - A.cost * row.turns);
      assert.equal(row.violations, 0);
      assert.ok(row.success >= 0 && row.success <= 1 + 1e-10);
      assert.ok(row.turns >= 0 && row.turns <= 3 + 1e-10);
      assert.ok(row.gain >= 0 && row.gain <= 1.2375 + 1e-10);
    }
  }
  assert.notDeepEqual(find('aligned','q').perSeed, find('aligned','myopic').perSeed);
});

test('independent oracle matches a separate search on the sets of wrong bits', () => {
  // Under independent targets every subset of unlocked bits is initially equally likely.
  // Use total payoff across branches, without any calls to simulator transitions.
  function payoff(errors, bits, depth) {
    if (depth === 0 || errors.length === 0) return 0;
    let best = 0;
    for (let edit = 1; edit < (1 << bits); edit++) {
      const accepted = errors.filter(e => (e & edit) === edit).map(e => e ^ edit);
      if (!accepted.length) continue;
      const rejected = errors.filter(e => (e & edit) !== edit);
      const changed = edit.toString(2).replaceAll('0','').length;
      const net = accepted.length * changed - errors.length * A.cost;
      best = Math.max(best, net + payoff(accepted, bits, depth-1) + payoff(rejected, bits, depth-1));
    }
    return best;
  }
  const expected = bits => payoff(Array.from({length:1 << bits}, (_,i) => i), bits, 3) / (1 << bits);
  close(find('independent','oracle').net, 0.65*expected(3) + 0.175*(expected(1)+expected(2)));
});

test('repeated evaluation is deterministic and does not fit the shifted distribution', () => {
  assert.deepEqual(globalThis.AtlasEval.run(), result);
  assert.ok(find('shifted','greedy').net < find('shifted','oracle').net);
});

test('training and evaluation are isolated, with no target supplied to a policy', t => {
  const calls = [];
  let firstDecision = false;
  t.mock.method(A, 'train', (...args) => {
    assert.equal(firstDecision, false, 'retrained during evaluation');
    calls.push(args);
    return {
      choose(...observations) {
        firstDecision = true;
        assert.equal(observations.length, 1);
        const s = observations[0];
        assert.deepEqual(s, A.start(s.initial, s.lock));
        return 0;
      },
    };
  });
  const report = globalThis.AtlasEval.run();
  assert.deepEqual(calls, [0,1].flatMap(gamma => report.seeds.map(seed => [seed,60000,gamma])));
  for (const row of report.results.filter(r => ['q','myopic'].includes(r.method))) {
    assert.equal(row.net, 0);
    assert.equal(row.turns, 0);
    close(row.success, 0.65/8 + 0.175/4 + 0.175/2);
  }
});

test('CLI JSON and exported policy agree with the browser-facing API', () => {
  const {execFileSync} = require('node:child_process');
  const cli = (...args) => execFileSync(process.execPath, [require.resolve('../src/bench.js'),...args], {encoding:'utf8'});
  assert.deepEqual(JSON.parse(cli('--json')), result);
  assert.deepEqual(JSON.parse(cli('--policy')), A.exportTable(A.train()));
  assert.match(cli(), /shifted/);
});
