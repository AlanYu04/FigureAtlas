'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/agent.js');
require('../src/personalize.js');
const A = globalThis.AtlasAgent;
const P = globalThis.AtlasPersonal;
const base = A.priors.aligned.map(n => n/100);
const near = (x, y) => assert.ok(Math.abs(x-y) < 1e-8, x + ' != ' + y);

test('no information retains the exact population policy', () => {
  const original = A.exportTable(A.train());
  for (const evidence of [[], [0,255,0]]) {
    assert.deepEqual(P.estimate(evidence), base);
    assert.deepEqual(A.exportTable(P.train(evidence)), original);
  }
  for (const invalid of [[1.5],[-1],[256],['3'],[NaN],null]) {
    assert.throws(() => P.estimate(invalid));
  }
});

test('singleton masks count once, mixed masks share credit and contradictory sessions are ignored', () => {
  const precise = P.estimate([1, 8, 8]);
  base.forEach((p,t) => near(precise[t], (p + (t === 0 ? 1 : t === 3 ? 2 : 0))/4));
  const ambiguous = P.estimate([5]);
  near(ambiguous[0] + ambiguous[2], (base[0] + base[2] + 1)/2);
  near(ambiguous[0]/ambiguous[2], base[0]/base[2]);
  const evidence = Object.freeze([5, 2, 33, 5]);
  const estimate = P.estimate(evidence);
  near(estimate.reduce((x,y) => x+y,0), 1);
  assert.ok(estimate.every(n => n>0));
  assert.deepEqual(P.estimate([0,255,...evidence]), estimate);
  assert.deepEqual(P.estimate([...evidence].reverse()), estimate);
});

test('new training uses the estimated prior without changing population training', () => {
  const evidence = Array(8).fill(2);
  const model = P.train(evidence, 61, 5000);
  assert.deepEqual(A.exportTable(model), A.exportTable(A.train(61,5000,1,P.estimate(evidence))));
  assert.notDeepEqual(A.exportTable(model), A.exportTable(A.train(61,5000)));
  assert.equal(typeof model.update,'function');
  assert.deepEqual(A.priors.aligned, [32,4,3,5,6,3,7,40]);
});
