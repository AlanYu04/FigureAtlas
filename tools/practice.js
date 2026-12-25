#!/usr/bin/env node
'use strict';
// Deterministic environment checks. The reference scene and scripted actions are
// grader data. A policy sees only the damaged scene, requested edit and constraint.
const fs=require('node:fs'),path=require('node:path');
const {environment,hash}=require('../src/practice-env');
const {isDeepStrictEqual:equal,parseArgs}=require('node:util');
const S=require('../src/scene');
const {edit,anonymize}=require('../src/layer-edit');
const keys=['text','fill','stroke'];
const samples=['architecture','coast','orbit','orchestra','recall'];
const apply=(scene,a)=>edit(scene,a.name,a.key,a.value);
const patch=(layer,key)=>({name:layer.name,key,value:layer[key]});
function corrupt(action){
  const alternatives=action.key==='text'?['?','!']:['#CD3478','#3076BE'];
  return {...action,value:alternatives.find(v=>v!==action.value)};
}

function episode(env,kind,actions){
  env.reset();
  const steps=actions.map(action=>{
    const {error}=env.step(action);
    if(error)throw Error(error);
    const {targetCorrect,othersUnchanged}=env.grade();
    return {...env.history().at(-1),targetCorrect,othersUnchanged};
  });
  return {kind,steps,reward:env.grade().reward};
}

function practice(batch,base,scene,goal,other){
  const damage=corrupt(goal),initial=apply(scene,damage),wrong=corrupt(other);
  const task={id:[base,goal.name,goal.key].join('/'),base,goal,damage,start:hash(initial)};
  const env=environment({...batch,tasks:[task]},task.id);
  task.episodes=[episode(env,'direct',[goal]),episode(env,'collateral',[wrong,goal]),
    episode(env,'recovered',[wrong,other,goal])];
  if(!equal(task.episodes.map(e=>e.reward),[1,0,1]))throw Error('修复或错层对照失败 '+task.id);
  return task;
}

// Sample as many fills and strokes as text labels, spread across each tree.
function collect(limit,folios){
  const scenes={},tasks=[];
  const batch={version:1,source:'synthetic',actor:'scripted',constraint:'only_target_property'};
  if(folios!==undefined){
    if(!['development','holdout'].includes(folios))throw Error('请选择 development 或 holdout');
    batch.folios=folios;
  }
  const entries=folios?require('../src/folios').build().filter(r=>r.meta.split===folios)
    .map(r=>[r.meta.id,r.scene]):samples.map(base=>[base,JSON.parse(fs.readFileSync(path.join(__dirname,'../samples',base+'.json'),'utf8'))]);
  for(const [base,raw] of entries){
    const scene=anonymize(S.validate(raw.plan?.scene??raw.scene??raw));
    scenes[base]=scene;
    const layers=[];
    S.walk(scene.nodes,n=>layers.push(n));
    const pools={
      text:layers.filter(n=>n.type==='text'),
      fill:layers.filter(n=>n.fill?.startsWith('#')),
      stroke:layers.filter(n=>n.stroke?.startsWith('#')&&n.sw!==0)
    };
    // The extended set uses one probe per property per drawing, never mixing splits.
    for(let i=0;i<(folios?1:pools.text.length);i++){
      for(const key of keys){
        const pool=pools[key];
        const index=folios?parseInt(hash([base,key]).slice(0,6),16)%pool.length:Math.floor(i*pool.length/pools.text.length);
        const goal=patch(pool[index],key);
        const other=pools.fill.find(n=>n.name!==goal.name);
        tasks.push(practice({...batch,scenes},base,scene,goal,patch(other,'fill')));
        if(tasks.length===limit)break;
      }
      if(tasks.length===limit)break;
    }
    if(tasks.length===limit)break;
  }
  return {...batch,count:tasks.length,scenes,tasks};
}

function replay(dir){
  const file=path.join(dir,'practice.json');
  const info=fs.lstatSync(file);
  if(!info.isFile()||info.size>16*1024*1024)throw Error('无效的回放文件');
  const saved=JSON.parse(fs.readFileSync(file,'utf8'));
  if(!Number.isSafeInteger(saved.count)||saved.count<1)throw Error('无效的任务数');
  // Re-execute every fixed script against the bundled fixtures. Reject any drift
  // in base scenes, targets, intermediate states, actions or grades.
  const fresh=collect(saved.count,saved.folios);
  if(!equal(saved,fresh))throw Error('回放与记录不一致，请检查样例、操作和评分');
  return fresh;
}

function main(){
  const {values:{out,limit,folios,replay:dir}}=parseArgs({options:{
    out:{type:'string'},limit:{type:'string'},folios:{type:'string'},replay:{type:'string'}
  }});
  if(dir===''||out===''||dir&&(out||limit!==undefined||folios!==undefined)||
     limit!==undefined&&(!/^[1-9]\d*$/.test(limit)||!Number.isSafeInteger(Number(limit)))){
    throw Error('用法 node tools/practice.js [--folios development|holdout] [--limit N] [--out 新目录] 或 --replay 目录');
  }
  const batch=dir?replay(dir):collect(Number(limit??Infinity),folios);
  if(out){
    fs.mkdirSync(out,{mode:0o700});
    fs.writeFileSync(path.join(out,'practice.json'),JSON.stringify(batch),{flag:'wx',mode:0o600});
  }
  const {source,actor,scenes,tasks}=batch;
  const episodes=tasks.flatMap(t=>t.episodes);
  console.log(JSON.stringify({source,actor,scenes:Object.keys(scenes).length,tasks:tasks.length,
    properties:Object.fromEntries(keys.map(k=>[k,tasks.filter(t=>t.goal.key===k).length])),
    episodes:episodes.length,steps:episodes.reduce((n,e)=>n+e.steps.length,0),
    passed:episodes.filter(e=>e.reward===1).length,rejected:episodes.filter(e=>!e.reward).length}));
}

try{main();}
catch(error){console.error(error.message);process.exitCode=1;}
