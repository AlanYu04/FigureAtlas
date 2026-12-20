'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const V=require('../src/vectors'),A=require('../src/starter-icons');
const {search,thumbnail}=require('../src/board-icons');

test('icon picker only offers unique editable illustrations and native library entries',()=>{
  const results=search('','fluent-bear'),ids=results.map(item=>item.id);
  assert.equal(ids[0],'fluent-bear');
  assert.equal(ids.length,new Set(ids).size);
  assert.equal(ids.filter(A.has).length,12);
  assert.ok(ids.every(id=>A.has(id)||V.get(id)?.nativeReady));
  assert.ok(!ids.includes(V.items.find(x=>!x.nativeReady).id));
  for(const [query,id] of [['冻结','lucide-snowflake'],['火焰','lucide-flame'],['小熊','fluent-bear'],['猫头鹰','atlas-planner'],['QUERY','atlas-query']]){
    assert.ok(search(query).some(entry=>entry.id===id));
  }
  assert.deepEqual(search('no-such-icon-xyz','atlas-query'),[]);
});

test('thumbnails use the chosen ink and only bundled artwork',()=>{
  const decode=(id,palette)=>decodeURIComponent(thumbnail(id,palette));
  for(const id of ['atlas-planner','fluent-bear','lucide-flame']){
    assert.match(decode(id,'press'),/^data:image\/svg\+xml,\s*<svg xmlns=/);
  }
  assert.notEqual(decode('atlas-planner','press'),decode('atlas-planner','studio'));
  assert.throws(()=>thumbnail('<img src=x>','field'));
});
