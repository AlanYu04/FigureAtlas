'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const E=require('../src/editorial');
const {load,library}=require('../tools/editorial');
const {collect,verifyTopic,player}=require('../tools/editorial-report');
const {matched}=require('../tools/matched');
function fixture(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-qa-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const folder=path.join(dir,'FigureAtlas-500');
  fs.mkdirSync(path.join(folder,'files'),{recursive:true});
  const items=require('../src/folios/method')().slice(0,5).map(({scene,...m},i)=>{
    const id='method-00'+(i+1);
    fs.writeFileSync(path.join(folder,'files',id+'.scene.json'),JSON.stringify(scene));
    return {...m,id,source:'programmatic-example',role:'method',split:'development',sceneHash:E.hash(scene)};
  });
  fs.writeFileSync(path.join(folder,'manifest.json'),JSON.stringify({items}));
  return dir;
}
function run(dir,stage,input,ok=true){
  const r=spawnSync(process.execPath,[require.resolve('../tools/editorial'),stage,dir,'test-only'],
    {input:'@1\n'+input,encoding:'utf8'});
  assert.equal(r.status===0,ok,r.stderr);
}
const plan=E.sets.map(key=>key+' Test only '+key).join('\n');
const focus=E.sets.map(key=>'1'.repeat(key.length)).join(' ');
const proof=E.sets.map(key=>key[0]+'e').join(' ');
test('isolated fixtures reject stale assignments, wrong cues, invalid heroes and changed sources',t=>{
  const dir=fixture(t);
  run(dir,'plan','21 One headline',false);
  run(dir,'plan',plan);
  run(dir,'plan',plan,false);
  run(dir,'focus',focus.replace(/^11/,'51'),false);
  run(dir,'focus',focus);
  run(dir,'proof',proof.replace(/^1e/,'3e'),false);
  run(dir,'proof',proof);
  const group=library(dir)(1),logs=load(dir,1);
  const {groups,rows,stats}=collect(dir,[1]);
  assert.equal(stats.completed,25);assert.equal(stats.steps,75);
  assert.equal(stats.distinctFinalScenes,25);
  assert.ok(rows.every(e=>e.training===false&&!e.humanApproved&&e.steps[1].after===e.steps[2].before));
  const html=player({groups,rows});
  assert(html.includes('strip-1-12')&&!html.includes('<!--DATA-->'));
  const bad=structuredClone(logs);
  bad[2].actions[0].style='d';
  assert.throws(()=>verifyTopic(1,group,bad),/mismatch/);
  logs[1].actions[0][0].text='tampered';
  assert.throws(()=>verifyTopic(1,group,logs));
  fs.writeFileSync(path.join(dir,'FigureAtlas-500/files/method-001.scene.json'),JSON.stringify(group[1].scene));
  assert.throws(()=>library(dir)(1),/mismatch/);
});
test('matched page keeps all labels in scale and color trials, separates alternatives from teachers',t=>{
  const dir=fixture(t);
  run(dir,'plan',plan);run(dir,'focus',focus);run(dir,'proof',proof);
  const {groups,rows}=collect(dir,[1]);
  const group=groups[1];
  const pack=matched({1:group,2:group,3:group},[1,2,3].map(id=>({...rows[id-1],group:id})),3);
  const xml=id=>Buffer.from(pack.images.get(id).split(',')[1],'base64').toString();
  for(const [i,{left:l,right:r}] of pack.deck.entries()){
    assert.notEqual(l.id,r.id);assert.notEqual(l.source,r.source);
    assert.equal(l.layout,r.layout);
    assert.equal(l.scale!==r.scale,i===1);
    assert.equal(l.ink!==r.ink,i===0);
    assert.equal(l.primary!==r.primary,i===2);
    const words=id=>[...xml(id).matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map(m=>m[1]);
    if(i<2)assert.deepEqual(words(l.id),words(r.id));
  }
});
