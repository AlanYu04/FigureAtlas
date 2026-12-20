'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const catalog=require('../vectors.js');

test('the offline vector catalog is equally accessible in Node and in a standalone browser',()=>{
  const ctx=vm.createContext({});
  const script=fs.readFileSync(require.resolve('../vectors.js'),'utf8');
  assert.doesNotMatch(script,/<\/script/i);
  vm.runInContext(script,ctx);
  assert.equal(ctx.AtlasVectors.items.length,catalog.items.length);
  assert.equal(catalog.items.length,533);
  assert.equal(new Set(catalog.items.map(x=>x.category)).size,11);
  assert.equal(catalog.items.filter(x=>x.id.startsWith('fluent-')).length,157);
  assert.equal(ctx.AtlasVectors.get('fluent-bear').svg,catalog.get('fluent-bear').svg);
  assert.equal(catalog.get('__proto__'),undefined);
});

test('all icons have distinct geometry, passive SVG and a portable copyright notice',()=>{
  const shapes=new Set();
  for(const item of catalog.items){
    assert.match(item.id,/^(?:lucide|fluent)-[a-z0-9-]+$/);
    assert.strictEqual(catalog.get(item.id),item);
    assert.match(item.svg,/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 (24 24|32 3[23])"/);
    assert.match(item.svg,/<metadata>[^<]*Copyright[^<]*<\/metadata>/);
    assert.doesNotMatch(item.svg,/href\s*=|url\(|<script|<style|<image|\son[a-z]+=|\sid=|<foreignObject/i);
    const geometry=item.svg.split('</metadata>')[1];
    assert(!shapes.has(geometry),item.id);
    shapes.add(geometry);
  }
});

test('users can find bilingual concepts and narrow results by category',()=>{
  for(const [term,id] of Object.entries({'火焰':'lucide-flame','冻结':'lucide-snowflake','小熊':'fluent-bear','小熊 玩偶':'fluent-teddy-bear','导师':'fluent-teacher','学生':'fluent-student','Agent 机器人':'fluent-robot','TRAINABLE':'lucide-flame','chart_column':'lucide-chart-column'})){
    assert(catalog.search(term).some(x=>x.id===id),term);
  }
  assert.equal(catalog.search().length,catalog.items.length);
  assert.equal(catalog.search('小熊','训练与推理').length,0);
  assert.equal(catalog.search('小熊','卡通角色').length,2);
});

