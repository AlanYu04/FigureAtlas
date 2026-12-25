'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {pairs,session}=require('../tools/compare');
const {roles}=require('../src/folios');
const items=Array.from({length:14},(_,n)=>roles.flatMap(role=>['A','B'].map((family,i)=>({
  role,id:role+'-'+(2*n+i),family,topic:'<img onerror=bad>'+n,split:n?'development':'holdout'
})))).flat();

test('balanced and distinct same-topic development comparisons',()=>{
  const deck=pairs(items,50);
  assert.equal(deck.length,50);
  assert.deepEqual(deck,pairs(items,50));
  assert.deepEqual(roles.map(r=>deck.filter(x=>x.role===r).length),[13,13,12,12]);
  assert.equal(new Set(deck.map(p=>p.role+p.topic)).size,50);
  for(const p of deck){
    assert.notEqual(p.left.family,p.right.family);
    for(const {id} of [p.left,p.right])assert(items.some(i=>i.id===id&&i.role===p.role&&i.topic===p.topic&&i.split==='development'));
  }
  assert.throws(()=>pairs(items,53));
  assert.throws(()=>pairs([...items,{...items.at(-1),id:'../x'}],1));
});

test('same-origin comparison, private persistence, conflict, undo and resume',{timeout:15000},async t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'compare-')),target=path.join(root,'review');
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  fs.mkdirSync(path.join(root,'files'));
  fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify({version:1,items}));
  for(const {id,split} of items)if(split==='development')
    fs.writeFileSync(path.join(root,'files',id+'.svg'),'<svg><script>bad()</script></svg>');
  const child=spawn(process.execPath,[require.resolve('../tools/compare'),root,target,'3','0']);
  t.after(()=>child.kill());
  const url=String((await once(child.stdout,'data'))[0]).trim();
  const origin=new URL(url).origin;
  const headers={origin,'Content-Type':'application/json'};
  const read=async()=> (await fetch(url+'compare',{headers})).json();
  assert.equal((await fetch(url+'compare')).status,403);
  assert.equal((await fetch(url+'files/method-2.svg')).status,404);
  const page=await (await fetch(url)).text();
  assert(!page.includes('bad()'));
  const {batch,pair}=await read();
  assert.match(pair.left,/^data:image\/svg\+xml;base64,[a-zA-Z0-9+/=]+$/);
  const post=async(revision,action,tags=[],extra={})=>(await fetch(url+'compare',{
    method:'POST',headers:{...headers,...extra},body:JSON.stringify({revision,batch,action,tags})
  })).status;
  assert.equal(await post(0,'left',[],{origin:'https://example.org'}),403);
  assert.equal(await post(0,'left',['bogus']),400);
  assert.equal(await post(0,'undo'),400);
  assert.equal(await post(0,'left',['配色']),200);
  assert.equal(await post(0,'right'),409);
  assert.equal(await post(1,'right'),200);
  assert.equal(await post(2,'undo'),200);
  assert.equal(await post(3,'neither'),200);
  assert.equal(await post(4,'skip'),200);
  assert.equal(await post(5,'left'),400);
  assert.equal((await read()).pair,undefined);
  const file=path.join(target,'choices.json');
  assert.equal(fs.statSync(target).mode&0o077,0);
  assert.equal(fs.statSync(file).mode&0o077,0);
  const saved=JSON.parse(fs.readFileSync(file));
  assert.deepEqual(saved.choices.map(c=>c.action),['left','neither','skip']);
  assert.deepEqual(saved.choices[0].tags,['配色']);
  assert.equal(session(root,target,3).read().done,3);
  assert.throws(()=>session(root,target,2));
  fs.chmodSync(file,0o644);
  assert.throws(()=>session(root,target,3));
});
