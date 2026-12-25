'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const S=require('../src/craft/scene'),P=require('../src/export/pptx');
const sample=require('../samples/recall.json');

function fixture(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-delivery-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const dest=path.join(root,'draft');
  const run=(input,file='-')=>spawnSync(process.execPath,[require.resolve('../tools/deliver.js'),file,dest],
    {input,encoding:'utf8',cwd:root});
  const read=file=>fs.readFileSync(path.join(dest,file));
  return {dest,run,read};
}

test('plan exports the exact same drawing in three formats and stays pending',t=>{
  const {run,read,dest}=fixture(t);
  const result=run('',require.resolve('../samples/recall.json'));
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(fs.readdirSync(dest).sort(),['figure.pptx','figure.scene.json','figure.svg','review.json']);
  const scene=JSON.parse(read('figure.scene.json'));
  assert.deepEqual(scene,sample.plan.scene);
  assert.equal(read('figure.svg').toString(),S.svg(scene));
  assert.deepEqual(read('figure.pptx'),Buffer.from(P.encode(scene)));
  assert.equal(JSON.parse(read('review.json')).approval,'pending');
});

test('stdin accepts a raw scene and a wrapped scene, without silently repairing contrast',t=>{
  const scene=structuredClone(sample.plan.scene);
  S.walk(scene.nodes,n=>{if(n.type==='text')n.fill='#ffffff';});
  for(const request of [scene,{scene,required:['Missing label']}]){
    const {run,read}=fixture(t);
    const result=run(JSON.stringify(request));
    assert.equal(result.status,0,result.stderr);
    assert.deepEqual(JSON.parse(read('figure.scene.json')),scene);
    const review=JSON.parse(read('review.json'));
    assert.equal(review.approval,'pending');
    assert.ok(review.rounds.at(-1).report.contrast.length>0);
    if(request.required)assert.ok(review.rounds.at(-1).report.integrity.length>0);
  }
});

test('invalid input creates no directory and existing destinations are never reused',t=>{
  const {run,read,dest}=fixture(t);
  for(const input of ['{','[]','{"brief":"hello"}','{"scene":{}}']){
    assert.notEqual(run(input).status,0);
    assert.equal(fs.existsSync(dest),false);
  }
  fs.mkdirSync(dest);
  fs.writeFileSync(path.join(dest,'figure.svg'),'existing drawing');
  assert.notEqual(run(JSON.stringify(sample)).status,0);
  assert.deepEqual(fs.readdirSync(dest),['figure.svg']);
  assert.equal(read('figure.svg').toString(),'existing drawing');
});
