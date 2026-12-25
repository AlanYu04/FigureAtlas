'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const S=require('../src/scene');
const tool=path.join(__dirname,'../tools/practice.js');

function fixture(t){
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-practice-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  const run=(...args)=>spawnSync(process.execPath,[tool,...args],{cwd,encoding:'utf8'});
  return {cwd,run,file:path.join(cwd,'demo','practice.json')};
}

test('scripted repair checks the target and all other layers, then replays offline',t=>{
  const {run,file,cwd}=fixture(t);
  const trial=run('--limit','3');
  assert.equal(trial.status,0,trial.stderr);
  assert.deepEqual(fs.readdirSync(cwd),[]);
  const saved=run('--limit','3','--out','demo');
  assert.equal(saved.status,0,saved.stderr);
  assert.equal(saved.stdout,trial.stdout);
  assert.equal(fs.statSync(file).mode&0o077,0);
  assert.equal(fs.statSync(path.dirname(file)).mode&0o077,0);
  const batch=JSON.parse(fs.readFileSync(file,'utf8'));
  assert.equal(batch.source,'synthetic');
  assert.equal(batch.actor,'scripted');
  assert.deepEqual(batch.tasks.map(t=>t.goal.key),['text','fill','stroke']);
  for(const task of batch.tasks){
    const names=[];
    S.walk(batch.scenes[task.base].nodes,n=>names.push(n.name));
    assert.equal(new Set(names).size,names.length);
    assert.notEqual(task.damage.value,task.goal.value);
    const [direct,collateral,recovered]=task.episodes;
    assert.deepEqual(task.episodes.map(e=>e.reward),[1,0,1]);
    assert.equal(collateral.steps.at(-1).targetCorrect,true);
    assert.equal(collateral.steps.at(-1).othersUnchanged,false);
    assert.equal(recovered.steps[1].after,task.start);
    assert.equal(recovered.steps.at(-1).after,direct.steps[0].after);
  }
  const replay=run('--replay','demo');
  assert.equal(replay.status,0,replay.stderr);
  assert.equal(replay.stdout,saved.stdout);
  assert.notEqual(run('--limit','1','--out','demo').status,0);
  assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),batch);
  for(const mutate of [b=>b.tasks[0].episodes[0].reward=0,
    b=>b.tasks[0].episodes[2].steps[0].after='changed',b=>b.tasks.pop()]){
    const copy=structuredClone(batch);
    mutate(copy);
    fs.writeFileSync(file,JSON.stringify(copy));
    assert.notEqual(run('--replay','demo').status,0);
  }
});

test('invalid limits and mixed modes cannot create output',t=>{
  const {run,cwd}=fixture(t);
  for(const limit of ['0','-1','1.5','abc'])assert.notEqual(run('--out','bad','--limit',limit).status,0);
  assert.notEqual(run('--out','bad','--replay','bad').status,0);
  assert.deepEqual(fs.readdirSync(cwd),[]);
});

test('an external policy sees a detached observation, can recover and is graded on the whole scene',t=>{
  const {run,file}=fixture(t);
  assert.equal(run('--limit','1','--out','demo').status,0);
  const saved=JSON.parse(fs.readFileSync(file,'utf8')),task=saved.tasks[0];
  const env=require('../src/practice-env').environment(saved,task.id);
  const observation=env.reset();
  assert.deepEqual(Object.keys(observation).sort(),['constraint','instruction','scene']);
  assert.ok(observation.instruction.includes(task.damage.value));
  assert.ok(observation.instruction.includes(task.goal.value));
  assert.ok(!observation.instruction.includes(task.goal.name));
  const matches=[];
  S.walk(observation.scene.nodes,n=>{if(n.text==='?')matches.push(n.name);});
  assert.equal(matches.length,1);
  observation.scene.nodes.length=0;
  assert.equal(env.grade().reward,0);
  const bad=env.step({name:'missing',key:'text',value:'x'});
  assert.match(bad.error,/唯一/);
  assert.ok(bad.scene.nodes.length);
  const first=env.step({name:matches[0],key:'text',value:task.goal.value});
  assert.equal(first.error,undefined);
  assert.equal(env.grade().reward,1);
  assert.equal(env.grade().steps,2);
  env.step(task.episodes[1].steps[0].action);
  assert.deepEqual(env.grade(),{steps:3,reward:0,targetCorrect:true,othersUnchanged:false});
  env.reset();
  assert.equal(env.grade().steps,0);
  assert.deepEqual(env.history(),[]);
  env.step(task.goal);
  assert.equal(env.history()[0].after,task.episodes[0].steps[0].after);
  assert.throws(()=>require('../src/practice-env').environment(saved,'bad id'));
});

test('extended practice set draws separate layer actions from the assigned split',t=>{
  const {run,file}=fixture(t);
  assert.notEqual(run('--folios','unknown').status,0);
  const result=run('--folios','development','--limit','6','--out','demo');
  assert.equal(result.status,0,result.stderr);
  const batch=JSON.parse(fs.readFileSync(file,'utf8'));
  assert.equal(batch.folios,'development');
  assert.equal(Object.keys(batch.scenes).length,2);
  assert.deepEqual(batch.tasks.map(t=>t.goal.key),['text','fill','stroke','text','fill','stroke']);
  assert.equal(run('--replay','demo').status,0);
  assert.notEqual(run('--replay','demo','--folios','holdout').status,0);
});
