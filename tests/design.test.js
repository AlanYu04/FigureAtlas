'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/craft/design.js');
const D = globalThis.AtlasDesign;
test('each design exports real text, escaped labels, unique layers and safe colors', () => {
  for (const type of Object.keys(D.types)) {
    const spec = {...D.initial(), type, title:'X<&"示例'};
    const svg = D.draw(spec);
    assert.ok(svg.includes('X&lt;&amp;'));
    assert.ok(svg.includes('<text '));
    const ids = Array.from(svg.matchAll(/ id="([^"]+)"/g), m=>m[1]);
    assert.equal(ids.length, new Set(ids).size);
    assert.ok(ids.length >= 5);
  }
  assert.throws(()=>D.draw({...D.initial(),colors:['red','<a>','#111111','#222222']}));
  assert.throws(()=>D.draw({...D.initial(),font:'<script>'}));
  assert.throws(()=>D.draw({...D.initial(),type:'__proto__'}));
  assert.throws(()=>D.draw({...D.initial(),icon:'constructor'}));
});
test('charts reject bad values and normalize the two independent series separately', () => {
  const base={...D.initial(),type:'nested'};
  for(const bad of ['A,0,0\nB,0,0','A,1,3\nB,-1,9','A,1,4\nB,3','A,1e400,2\nB,1,6','A,1,0\nB,2,0']){
    assert.throws(()=>D.draw({...base,table:bad}));
  }
  const solid = D.draw({...base,table:'甲,0,2\n乙,5,0'});
  assert.ok(solid.includes('100%'));
  assert.match(solid, /<circle id="slice-1-1"[^>]*r="107"[^>]*fill="none"[^>]*stroke-width="36"/);
  assert.match(solid, /<circle id="slice-2-0"[^>]*r="65.5"[^>]*fill="none"[^>]*stroke-width="39"/);
  assert.match(D.draw({...base,type:'pie',table:'甲,0\n乙,5'}), /<circle id="slice-1-1"[^>]*r="125" fill="#0b8271"/);
  assert.equal(D.draw({...base,table:'甲,3,9\n乙,1,1'}).includes('75%'),true);
  const extreme=D.draw({...base,table:'A,999999999,1\nB,1,999999999'});
  for (const id of ['slice-1-0','slice-2-1']) {
    const path=extreme.match(new RegExp('id="'+id+'" d="([^"]+)"'))[1];
    assert.equal((path.match(/ A/g)||[]).length,4);
  }
});
test('style import copies only the permitted fields and preserves content', () => {
  const s=D.initial(), style=D.style(s);
  assert.equal(style.title,undefined);
  assert.equal(style.table,undefined);
  assert.deepEqual(D.style({...s,...style}),style);
  assert.throws(()=>D.style({...style,colors:['#112233']}));
});

test('motivation and table designs use distinct groups and preserve custom content',()=>{
  for(const [type,id] of [['style','variant-2'],['evidence','column-3'],['failure','step-2']]){
    assert.ok(D.isDiagram(type));
    const svg=D.draw({...D.initial(),type,stages:['A&B','<foo>','最终需求']});
    assert.ok(svg.includes('id="'+id+'"'));
    for(const label of ['A&amp;B','&lt;foo&gt;','最终需求'])assert.ok(svg.includes(label));
  }
  for(const type of ['rules','matrix']){
    const spec={...D.initial(),type,table:'指标\t方案一\t方案二\n延迟,31.0 ms,15 ms\n误差，-2.00，<0.5'};
    assert.ok(D.isTable(type));
    const svg=D.draw(D.forExport(spec));
    assert.equal(svg.includes('id="rules"'),type==='rules');
    assert.match(svg,/id="cell-2-2"/);
    assert.match(svg,/31.0 ms/);
    assert.match(svg,/&lt;0.5/);
    assert.match(svg,/-2.00/);
    for(const table of ['A,B,C','A,B,C\n1,2','A,B,C\n1,,3','A,B,C\n1,2,3,4',
      'A,B,C\n1,2,'+'a'.repeat(13),'A,B,C\n'+'1,2,3\n'.repeat(6)])
      assert.throws(()=>D.draw({...spec,table}));
  }
});
test('a library icon fits the slot, keeps its own viewBox and colors, and uses only catalog SVG',t=>{
  const prior=globalThis.AtlasVectors;
  t.after(()=>{globalThis.AtlasVectors=prior;});
  globalThis.AtlasVectors={get:id=>id==='test-icon'?{
    svg:'<svg width="44" height="44" viewBox="0 0 44 44"><path fill="#fa1900" stroke="currentColor" d="M0 0h5"/></svg>'
  }:undefined};
  const draft=D.readDesign({...D.initial(),icon:'test-icon',svg:'<script></script>'});
  const svg=D.draw(draft);
  assert.match(svg,/<svg x="\d+" y="\d+" width="34" height="34" viewBox="0 0 44 44">/);
  assert.ok(svg.includes('stroke="'+draft.colors[1]+'"'));
  assert.match(svg,/fill="#fa1900"/);
  assert.doesNotMatch(svg,/script|currentColor/);
  assert.throws(()=>D.style({...draft,icon:'<svg/>'}));
});
