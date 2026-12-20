'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/examples.js');
require('../src/agent.js');

test('each editable figure has visible style changes, stable groups and escaped text', () => {
  const {draw, rows} = globalThis.AtlasExamples;
  assert.equal(rows.length,6);
  for (const {id} of rows) {
    const variants = new Set();
    let names;
    for (let look=0; look<8; look++) {
      const svg = draw(id, {...AtlasAgent.theme(look),label:'A<&B'});
      assert.ok(svg.includes('A&lt;&amp;B</text>'));
      const groups = [...svg.matchAll(/<g id="([^"]+)"/g)].map(m=>m[1]);
      assert.ok(groups.length>=3 && new Set(groups).size===groups.length);
      if (!names) names = groups;
      assert.deepEqual(groups,names);
      variants.add(svg.replace(/stroke="none" stroke-width="[^"]+"/g,'stroke="none"'));
    }
    assert.equal(variants.size,8,id);
  }
});
