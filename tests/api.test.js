'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const cp=require('node:child_process');
const path=require('node:path');
const api=require('../atlas.js');
require('../src/csv.js');
require('../src/visual.js');
const {run}=api;
const cli=(action,input)=>cp.spawnSync(process.execPath,[path.join(__dirname,'../atlas.js'),action,'-'],
  {encoding:'utf8',input:JSON.stringify(input)});

test('a full cold start, confirmation and reranking never merge votes from another pool',()=>{
  const pack=run({action:'practice'});
  assert.equal(pack.rows.length,72);
  assert.equal(new Set(pack.rows.map(r=>r.id)).size,72);
  for(const r of pack.rows)assert.match(run({action:'draw',design:r.design}),/^<svg/);
  const ids=run({action:'sample',...pack});
  assert.equal(new Set(ids).size,50);
  pack.votes=ids.map((id,i)=>({id,choice:i%3?'skip':'keep'}));
  const {profile,ranked}=run({action:'rank',...pack});
  assert.equal(profile.kept,17);
  assert.equal(ranked.length,22);
  assert.ok(ranked.every(x=>!ids.includes(x.id)));
  pack.votes.push(...ranked.slice(0,10).map(x=>({id:x.id,choice:'keep'})));
  const next=run({action:'sample',...pack});
  assert.equal(next.length,12);
  assert.ok(next.every(id=>pack.votes.every(v=>v.id!==id)));
  assert.deepEqual(run({action:'practice'}).votes,[]);
});

test('portable features remove CSV identifiers and preserve paper grouping through the CLI',()=>{
  const rows=AtlasCSV.parse('论文题名,来源链接,备注\nSECRET_A,https://arxiv.org/abs/2601.00001,PRIVATE\nSECRET_B,https://arxiv.org/pdf/2601.00001v3.pdf#page=2,\nSECRET_C,,\nSECRET_D,,\n');
  const votes=[{id:rows[0].id,choice:'keep'}];
  const pack=api.portable(rows,votes);
  const rank=run({action:'rank',...pack});
  assert.equal(rank.ranked.length,2);
  assert.ok(rank.ranked.every(r=>r.id!==pack.rows[1].id));
  const research=run({action:'research',...pack});
  assert.doesNotMatch(JSON.stringify({pack,rank,research}),/SECRET|PRIVATE|2601\.00001|arxiv\.org/);
  assert.deepEqual(JSON.parse(cli('rank',pack).stdout),rank);
});

test('research keeps chart data, considers matching panels, excludes rejections and labels fallback palettes',()=>{
  const design=require('../samples/matrix.json');
  const rows=[
    {id:'a',paperId:1,role:'方法',colors:'#554433'},
    {id:'b',paperId:1,role:'动机',colors:'#223344'},
    {id:'c',paperId:2,role:'动机',colors:'#995511'},
    {id:'d',paperId:3,role:'方法',also:'动机',colors:'#aa7722'}
  ];
  const input={action:'research',role:'动机',rows,votes:[{id:'c',choice:'skip'},{id:'d',choice:'keep'}],design};
  const out=run(input);
  assert.equal(out.matched,3);
  assert.deepEqual(out.variants.map(v=>v.reference),['d','b',null]);
  assert.deepEqual(out.shortlist.map(x=>x.id),['b']);
  assert.ok(out.variants.every(x=>x.design.table===design.table));
  assert.equal(run({...input,query:'absent'}).variants.filter(v=>v.reference).length,0);
  assert.throws(()=>run({...input,design:{...design,type:'bar',table:'A,1,x,3\nB,2'}}));
  assert.throws(()=>run({...input,votes:[...input.votes,input.votes[0]]}));
  assert.throws(()=>run({...input,votes:[{id:'absent',choice:'keep'}]}));
});

test('the catalog and single-request CLI can retrieve and render a cartoon mascot',()=>{
  const catalog=run({action:'catalog'});
  assert.equal(catalog.vectors,1849);
  for(const query of ['火焰','冻结','卡通人物','小熊','导师','机器人']){
    assert.ok(run({action:'icons',query}).length>0);
  }
  const id='fluent-bear';
  const design={...require('../samples/method.json'),icon:id};
  assert.equal(cli('run',{action:'draw',design}).stdout,run({action:'draw',design}));
  assert.match(cli('icon',{id}).stdout,/^<svg/);
  const invalid=cli('icon',{id:'../../secret'});
  assert.notEqual(invalid.status,0);
  assert.equal(invalid.stdout,'');
});

test('pixel grid has bounded values, handles transparency and detects local colour',()=>{
  const data=new Uint8ClampedArray(48*48*4);
  assert.ok(AtlasVisual.describe(data).visual.every(x=>x===0));
  for(let r=0;r<12;r++)for(let c=0;c<12;c++)data.set([255,0,0,255],(r*48+c)*4);
  const {visual,colors}=AtlasVisual.describe(data);
  assert.equal(visual.length,32);assert.equal(colors,'#ff0000');assert.equal(visual[16],1);
  assert.ok(visual[0]>.69&&visual[0]<.71&&visual[1]===0);
});

test('rank CSV retains the paper link, leaves decisions empty, escapes formula text and supports reimport',()=>{
  const doc=AtlasCSV.serialize([{id:'x',title:'=A1',source:'https://example.org',reference:'ref-2',score:-12.3,reason:'=10+1'}],true);
  assert.match(doc,/,-12\.3,/);
  assert.match(doc,/推荐顺序,参考编号,排序分,推荐依据/);
  assert.ok(doc.includes('"\u0027=10+1"'));
  const row=AtlasCSV.parse(doc)[0];assert.equal(row.decision,'');assert.equal(row.source,'https://example.org');
});
test('paper zero is a valid group, and palette variants differ in displayed ink',()=>{
  const pack=api.portable([{id:'x',paperId:0},{id:'y',paperId:0}],[{id:'x',choice:'skip'}]);
  assert.equal(run({...pack,action:'rank'}).ranked.length,0);
  const rows=['#abcd11','#abcd22','#abcd33'].map((c,i)=>({id:'r'+i,colors:'#aabbcc '+c+' #abcdef #000011'}));
  const out=run({action:'research',type:'rules',rows});
  assert.equal(new Set(out.variants.map(({design})=>run({action:'draw',design}))).size,3);
  const design={...require('../samples/method.json'),colors:['#ABCDEF','#34B59E','#3456FF','#FFFF00']};
  const mixed=run({action:'research',design,rows:[
    {id:'a',colors:'#aabbcc'},{id:'b',colors:'#aabbcc #abcdef #34b59e'}
  ]});
  assert.equal(new Set(mixed.variants.map(v=>run({action:'draw',design:v.design}).toLowerCase())).size,3);
});

test('icons can be filtered for native export without changing SVG access',()=>{
  const all=run({action:'icons'});
  assert.equal(all.length,1849);
  assert.equal(all.filter(x=>x.nativeReady).length,1767);
  const [jellyfish]=run({action:'icons',query:'水母'});
  assert.equal(jellyfish.nativeReady,false);
  assert.deepEqual(run({action:'icons',query:'水母',nativeOnly:true}),[]);
  assert.throws(()=>run({action:'icons',nativeOnly:'false'}),/nativeOnly/);
  assert.match(run({action:'icon',id:jellyfish.id}),/^<svg/);
});
