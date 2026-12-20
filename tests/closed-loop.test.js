'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {replay} = require('../src/closed-loop.js');

test('only the preceding feedback from the same policy reaches the next fit', () => {
  const tasks = [{initial:0,lock:2,target:1}, {initial:0,lock:2,target:0}];
  const histories = [];
  const result = replay(tasks, history => {
    histories.push(history);
    return state => {
      assert.equal('target' in state,false);
      return state.left === 3 ? 1 : 0;
    };
  });
  assert.deepEqual(histories,[[],[170]]);
  assert.deepEqual(result.history,[170,85]);
  assert.equal(result.turns,2);
  assert.ok(Math.abs(result.net - 0.1)<1e-12);
  const silent = replay(tasks, () => () => 0);
  assert.deepEqual(silent.history,[255,255]);
  assert.equal(silent.silent,2);
  assert.equal(silent.missed,1);
  assert.throws(() => replay(tasks, () => () => 2), /Invalid action/);
});

test('disagreement on locked attributes does not count as a missed edit', () => {
  const silent = replay([{initial:0,lock:2,target:2}], () => () => 0);
  assert.equal(silent.missed,0);
});
