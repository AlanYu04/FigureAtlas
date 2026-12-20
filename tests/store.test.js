'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../src/store.js');
const { decision, merge, open } = globalThis.AtlasStore;

test('manual review takes precedence even when suggestions are enabled', () => {
  for (const manual of ['keep', 'skip', 'later']) {
    const row = Object.freeze({ decision: manual, auto: true });
    assert.equal(decision(row, true), manual);
    assert.equal(decision(row, false), manual);
  }
  const suggested = Object.freeze({ decision: '', auto: true });
  assert.equal(decision(suggested, true), 'auto');
  assert.equal(decision(suggested, false), '');
  assert.equal(decision(suggested, true), 'auto');
  assert.equal(decision({ auto: 'false' }, true), '');
  assert.equal(decision({}, true), '');
});

test('imports keep existing edits and accept only the first occurrence of new IDs', () => {
  const row = Object.freeze({ id: 'paper#1', note: '保留手改', decision: 'skip' });
  const existing = new Map([[row.id, row]]);
  const second = Object.freeze({ id: 'paper#2', note: '另一张图' });
  const incoming = Object.freeze([
    { id: row.id, decision: 'keep' }, second, { id: second.id, note: '重复' }, { id: 'paper#3' },
  ]);
  assert.deepEqual(merge(existing, incoming), { added: [second, { id: 'paper#3' }], skipped: 2 });
  assert.deepEqual(Array.from(existing.values()), [row]);
  assert.deepEqual(merge(existing, []), { added: [], skipped: 0 });
});

test('open rejects when browser storage is unavailable', async () => {
  if (!globalThis.indexedDB) await assert.rejects(open('test'));
});
