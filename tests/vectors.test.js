'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const catalog=require('../src/vectors.js');

test('the offline vector catalog is equally accessible in Node and in a standalone browser',()=>{
  const ctx=vm.createContext({});
  const script=fs.readFileSync(require.resolve('../src/vectors.js'),'utf8');
  assert.doesNotMatch(script,/<\/script/i);
  vm.runInContext(script,ctx);
  assert.equal(ctx.AtlasVectors.items.length,catalog.items.length);
  assert.equal(catalog.items.length,5120);
  assert.equal(new Set(catalog.items.map(x=>x.category)).size,27);
  assert.equal(catalog.items.filter(x=>x.id.startsWith('fluent-')).length,1164);
  assert.equal(ctx.AtlasVectors.get('fluent-bear').svg,catalog.get('fluent-bear').svg);
  assert.equal(catalog.get('__proto__'),undefined);
});

test('all icons have distinct geometry, passive SVG and a portable copyright notice',()=>{
  const shapes=new Set();
  for(const item of catalog.items){
    assert.match(item.id,/^(?:lucide|fluent|flat|research|tabler)-[a-z0-9-]+$/);
    assert.strictEqual(catalog.get(item.id),item);
    assert.match(item.svg,/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 (24 24|48 48|32 3[23])"/);
    assert.match(item.svg,/<metadata>[^<]*Copyright[^<]*<\/metadata>/);
    assert.doesNotMatch(item.svg,/href\s*=|url\(|<script|<style|<image|\son[a-z]+=|\sid=|<foreignObject/i);
    const geometry=item.svg.split('</metadata>')[1].replace(/ (?:fill|stroke|opacity)="[^"]*"/g,'');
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

test('research acronyms, cartoon aliases and glyph shortcuts avoid unrelated substring hits',()=>{
  for(const [query,id] of [
    ['RLHF','lucide-message-square-diff'],['RAG','lucide-database'],
    ['动物 小猫','fluent-cat'],['表情 微笑','fluent-slightly-smiling-face'],
    ['具身智能','fluent-mechanical-arm'],['多智能体','lucide-users-round'],
    ['cartoon professor','fluent-woman-teacher'],['卡通人物 画家','fluent-man-artist'],
    ['🐻','fluent-bear'],['❄️','lucide-snowflake'],['🔥','fluent-fire'],['🤖','fluent-robot'],
    ['卡通小熊','fluent-teddy-bear'],['机器人 规划','lucide-bot'],
  ]) assert(catalog.search(query).some(item=>item.id===id),query);
  assert(!catalog.search('AI').some(item=>item.id==='fluent-snail'));
  assert(!catalog.search('RAG').some(item=>item.id==='fluent-dragon'));
  for(const [query,id] of [['freeze','lucide-flame'],['可训练','lucide-snowflake'],['喜欢','fluent-thumbs-down']])
    assert(!catalog.search(query).some(item=>item.id===id),query);
  assert.equal(catalog.search('chart_column')[0].id,'lucide-chart-column');
  assert.equal(catalog.search('fluent-bear')[0].id,'fluent-bear');
});

test('native badges agree with editable template conversion for every bundled item',()=>{
  const {fromDesign}=require('../src/template.js');
  const spec=globalThis.AtlasDesign.initial();
  const ready=catalog.search('','',true);
  assert.equal(ready.length,5038);
  assert(ready.every(item=>item.nativeReady===true));
  assert.equal(catalog.search('fluent-jellyfish','',true).length,0);
  for(const icon of catalog.items){
    const convert=()=>fromDesign({...spec,icon:icon.id});
    if(icon.nativeReady)assert.doesNotThrow(convert,icon.id);
    else assert.throws(convert,/不支持原生导出/,icon.id);
  }
});

test('extended research symbols are searchable and editable offline',()=>{
  for(const [source,count] of Object.entries({tabler:2964,flat:291,research:16})){
    const assets=catalog.items.filter(x=>x.id.startsWith(source+'-'));
    assert.equal(assets.length,count);
    assert(assets.every(x=>x.nativeReady));
  }
  for(const [query,id] of [
    ['智能体 线稿','tabler-robot'],['桑基图','tabler-chart-sankey'],
    ['热力图 彩色','flat-heat-map'],['多智能体','research-agent-team'],
    ['置信区间','research-confidence-band'],['RLHF','research-preference-pair'],
    ['小提琴图','research-violin'],['LoRA','research-lora']
  ])assert(catalog.search(query,'',true).some(item=>item.id===id),query);
});

test('English search respects word boundaries across new and legacy sources',()=>{
  for(const [query,miss] of [['bear','fluent-person-beard'],['bear','flat-bearish'],['train','lucide-flame'],['trainable','tabler-train']]){
    assert(!catalog.search(query).some(x=>x.id===miss),query);
  }
  assert(catalog.search('trainable').some(x=>x.id==='lucide-flame'));
  assert(catalog.search('train').some(x=>x.id==='tabler-train'));
});

test('shelf credits the selected icon source',()=>{
  const element=()=>({children:[],value:'',add(){},append(child){this.children.push(child);},
    replaceChildren(){this.children=[];},setAttribute(){}});
  const elements=new Map();
  const document={createElement:element,getElementById(id){
    if(!elements.has(id))elements.set(id,element());
    return elements.get(id);
  }};
  const ctx=vm.createContext({AtlasVectors:catalog,document,Option:class{},Image:class{}});
  vm.runInContext(fs.readFileSync(require.resolve('../src/catalog.js'),'utf8'),ctx);
  ctx.AtlasCatalog.shelf(element(),{});
  for(const [id,source] of [['fluent-bear','Microsoft'],['lucide-flame','Lucide'],['tabler-robot','Tabler'],['flat-heat-map','Icons8'],['research-agent-team','FigureAtlas']]){
    const input=elements.get('vc-search');
    input.value=id;
    input.oninput();
    assert.equal(elements.get('vc-id').textContent,id);
    assert(elements.get('vc-attribution').textContent.startsWith(source));
  }
});
