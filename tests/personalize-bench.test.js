'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const B = require('../src/personalize-bench.js');
const A = globalThis.AtlasAgent;
const P = globalThis.AtlasPersonal;
const close = (x,y) => assert.ok(Math.abs(x-y)<1e-10, x + ' != ' + y);

test('stable authors have 10% error per bit while the pooled population is uniform', () => {
  const population = Array(8).fill(0);
  for (let center=0; center<8; center++) {
    const weights = B.targetWeights(center,true);
    assert.equal(weights.reduce((sum,n) => sum+n,0), 1000);
    for (const bit of [1,2,4]) {
      assert.equal(weights.reduce((sum,n,t) => sum + ((center ^ t) & bit ? n : 0),0),100);
    }
    weights.forEach((n,t) => { population[t] += n; });
    assert.deepEqual(B.targetWeights(center,false),A.priors.independent);
  }
  assert.deepEqual(population,Array(8).fill(1000));
});

test('a history session returns only the final residual mask, never a label', t => {
  t.mock.method(A,'sample',() => ({initial:0, lock:4, target:5}));
  const visited = [];
  const evidence = B.collect(A.rng(42),A.priors.aligned,(...observations) => {
    assert.equal(observations.length,1);
    const [state] = observations;
    assert.equal('target' in state,false);
    visited.push(state.possible);
    return [1,2,0][visited.length-1];
  });
  assert.deepEqual(visited,[255,170,34]);
  assert.equal(evidence,(1 << 1) | (1 << 5));
});

test('static majority only changes the unlocked bits away from their current minority', () => {
  const vote = B.majority([0,0.2,0,0.8,0,0,0,0]);
  assert.equal(vote(A.start(0)),1);
  assert.equal(vote(A.start(0,1)),2);
  assert.equal(vote(A.start(3)),0);
  assert.equal(vote(A.step(A.start(0),1,false)),2);
});

test('paired SE is stratified by author center', () => {
  const centers = [0,1,2,3,4,5,6,7];
  close(B.pairedSE([...centers,...centers]),0);
  close(B.pairedSE([...centers,...centers.map(x => x+2)]),1/Math.sqrt(8));
});

test('history prefixes, training controls and paired evaluation match the protocol', t => {
  // Exercise the full benchmark with a cheap frozen replacement for repeated fits.
  const histories = [];
  const frozen = A.train();
  t.mock.method(P,'train',(masks,seed,episodes) => {
    assert.equal(seed,17);
    assert.equal(episodes,60000);
    assert.ok(masks.every(m => Number.isInteger(m) && m>0 && m<=255));
    histories.push([...masks]);
    return frozen;
  });
  const report = B.run();
  const n = report.authors;
  assert.equal(histories.length,6*n);
  for (const start of [0,3*n]) {
    for (let i=0;i<n;i++) {
      const cases = histories[start+2*n+i];
      assert.equal(cases.length,8);
      assert.deepEqual(histories[start+i],cases.slice(0,1));
      assert.deepEqual(histories[start+n+i],cases.slice(0,4));
    }
  }
  assert.equal(report.results.length,32);
  const expected = AtlasEval.evaluate(frozen.choose,A.priors.independent);
  const uniform = A.priors.independent;
  assert.deepEqual(report.pooledOracle,AtlasEval.evaluate(AtlasEval.planner(uniform,true),uniform));
  for (const row of report.results) {
    if (row.method === 'personal') {
      const greedy = report.results.find(r => r.distribution === row.distribution &&
        r.k === row.k && r.method === 'greedy');
      // With personal frozen to Q, the two paired contrasts differ only in sign.
      close(row.greedyDelta,-greedy.delta);
      close(row.greedyStderr,greedy.stderr);
    } else {
      assert.ok(!('greedyDelta' in row) && !('greedyStderr' in row));
    }
    close(row.net - expected.net,row.delta);
    assert.equal(row.violations,0);
    if (row.method==='personal' || row.method==='q') {
      close(row.delta,0);
      close(row.stderr,0);
      close(row.success,expected.success);
    }
  }
});
