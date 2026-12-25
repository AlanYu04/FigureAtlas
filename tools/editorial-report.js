#!/usr/bin/env node
'use strict';
// Reconstruct each episode from the original panels, never use a cached scene as the answer.
const fs=require('node:fs'),path=require('node:path');
const {isDeepStrictEqual:equal}=require('node:util');
const {library,load}=require('./editorial');
const E=require('../src/editorial');
const {S,check,hash,sets}=E;
const stages=['plan','focus','proof'];
function validateHistory(id,group,logs){
  check(logs.length===3,'Incomplete topic '+id);
  for(const [stage,l] of logs.entries()){
    const prev=logs.slice(0,stage);
    check(l.version===1&&l.id===id&&l.stage===stages[stage]&&l.training===false&&
      l.source==='declared-model-batch'&&l.instruction===E.instructions[stage]&&
      /^[a-zA-Z0-9_-]{1,48}$/.test(l.teacher)&&l.teacher===logs[0].teacher&&
      Number.isFinite(Date.parse(l.time))&&(!stage||Date.parse(l.time)>=Date.parse(prev.at(-1).time))&&
      l.previous===hash(prev)&&l.actions.length===sets.length,'Corrupt history '+id);
    check(equal(l.evidence,stage?E.view(group,prev):E.brief(group)),'Stale observation '+id);
  }
  const plans=logs[0].actions;
  check(equal(plans,E.parsePlans(plans.map(x=>x.order+' '+x.title).join('\n'))),'Bad plans');
  const cues=logs[1].actions.map((xs,i)=>xs.map((x,j)=>{
    const {scene}=group[plans[i].order[j]-1];
    return E.anchors(scene).findIndex(n=>n.name===x.layer)+1;
  }).join('')).join(' ');
  check(equal(logs[1].actions,E.parseEdits(group,logs.slice(0,1),cues)),'Bad focus');
  const tokens=logs[2].actions.map(x=>(group.findIndex(g=>g.meta.id===x.primary)+1)+x.style);
  check(equal(logs[2].actions,E.parseEdits(group,logs.slice(0,2),tokens.join(' '))),'Bad proof');
}
function inspect(scene,rows){
  const names=new Set();
  S.walk(scene.nodes,n=>{
    check(!names.has(n.name),'Duplicate layer '+n.name);
    names.add(n.name);
    if(n.x!=null)check(n.x>=-.01&&n.y>=-.01&&n.x+n.w<=scene.width+.01&&n.y+n.h<=scene.height+.01,'Out of bounds '+n.name);
  });
  const content=nodes=>{
    const values=[];
    S.walk(nodes,n=>values.push([n.type,n.text]));
    return values;
  };
  for(const {meta,scene:original} of rows){
    const panel=scene.nodes.find(n=>n.name===meta.id);
    check(panel&&equal(content(panel.children),content(original.nodes)),'Lost panel content '+meta.id);
  }
  S.svg(scene);
}
function verifyTopic(id,group,logs){
  validateHistory(id,group,logs);
  const {role,topic}=group[0].meta;
  return sets.map((key,i)=>{
    const [plan,cues,proof]=logs.map(l=>l.actions[i]);
    const rows=[...plan.order].map(k=>group[k-1]);
    const sources=rows.map(g=>g.meta.id);
    const scenes=[E.compose(group,plan),E.compose(group,plan,cues),E.compose(group,plan,cues,proof)];
    const [assembled,marked,final]=scenes.map(hash);
    check(equal(logs[2].renders[i],{assembled,marked,final})&&
      (!logs[1].renders||equal(logs[1].renders[i],{assembled,marked}))&&
      new Set([assembled,marked,final]).size===3,'Scene mismatch '+id+'-'+key);
    for(const s of scenes)inspect(s,rows);
    check(scenes[2].nodes.filter(n=>n.name==='Focus '+proof.primary).length===1&&
      scenes[2].nodes.filter(n=>n.name.startsWith('Focus ')).length===1,'Focal cue missing');
    const initial=logs[0].evidence.filter(b=>key.includes(String(b.panel)));
    const states=[initial,{order:plan.order,title:plan.title,height:scenes[0].height,
      options:rows.map(r=>E.anchors(r.scene).map(n=>[n.name,n.text]))},
      {order:plan.order,title:plan.title,height:scenes[1].height,marked:cues,choices:E.styles}];
    const hashes=[hash(initial),assembled,marked,final];
    const steps=logs.map((l,j)=>({tool:l.stage,time:l.time,instruction:l.instruction,observation:states[j],
      action:l.actions[i],before:hashes[j],after:hashes[j+1]}));
    return {version:1,id:'strip-'+id+'-'+key,group:id,key,role,topic,sources,
      source:'model-edits-on-synthetic-panels',teacher:logs[0].teacher,identity:'runner-declared',
      observationKind:'structured-projection',feedback:'scripted-request',training:false,humanApproved:false,steps};
  });
}
function collect(root,numbers){
  const get=library(root),rows=[],groups={},inputs=new Set(),outputs=new Set(),titles=new Set();
  const stats={hashesFirstCapturedAtProof:0,completed:0,steps:0,byRole:{},bySize:{},byEditor:{},byStyle:{},ordersChanged:0,training:false,humanVotes:0};
  const inc=(t,k)=>t[k]=(t[k]||0)+1;
  for(const id of numbers){
    const group=get(id),logs=load(root,id);
    groups[id]=group;
    if(!logs[1]?.renders)stats.hashesFirstCapturedAtProof+=sets.length;
    for(const e of verifyTopic(id,group,logs)){
      const input=[...e.sources].sort().join('/'),out=e.steps[2].after;
      check(!inputs.has(input)&&!outputs.has(out),'Duplicate input or final scene');
      inputs.add(input);outputs.add(out);titles.add(e.steps[0].action.title.toLowerCase());
      rows.push(e);
      inc(stats.byRole,e.role);inc(stats.bySize,e.sources.length);inc(stats.byEditor,e.teacher);
      inc(stats.byStyle,e.steps[2].action.style);
      if(e.steps[0].action.order!==e.key)stats.ordersChanged++;
    }
  }
  stats.completed=rows.length;stats.steps=rows.length*3;
  stats.distinctTitles=titles.size;stats.distinctSourceSets=inputs.size;stats.distinctFinalScenes=outputs.size;
  stats.usesPanels=new Set(rows.flatMap(e=>e.sources)).size;
  stats.topicGroups=numbers.length;
  stats.episodesHash=hash(rows);
  return {groups,rows,stats};
}
function player({groups,rows}){
  const src=name=>fs.readFileSync(path.join(__dirname,'../src',name),'utf8');
  const data=JSON.stringify({groups,rows:rows.map(e=>[e.group,e.id,...e.steps.map(s=>s.action)])}).replaceAll('<','\\u003c');
  return src('editorial-player.html').replace('/*SCENE*/',()=>src('scene.js'))
    .replace('/*LAYOUT*/',()=>src('editorial-layout.js')).replace('<!--DATA-->',()=>data);
}
function exportRun(root,dest,numbers){
  const data=collect(root,numbers);
  if(dest){
    fs.mkdirSync(dest,{mode:0o700});
    const save=(file,v)=>fs.writeFileSync(path.join(dest,file),v,{flag:'wx',mode:0o600});
    save('episodes.jsonl',data.rows.map(row=>JSON.stringify(row)).join('\n')+'\n');
    save('panels.json',JSON.stringify(data.groups));
    save('index.html',player(data));
    save('run.json',JSON.stringify(data.stats,null,2));
  }
  return data.stats;
}
function selection(root){
  const config=JSON.parse(fs.readFileSync(path.join(root,'editorial','selection.json'),'utf8'));
  check(config.version===1&&Array.isArray(config.include)&&config.include.length>0&&
    config.include.every(id=>Number.isInteger(id)&&id>0)&&new Set(config.include).size===config.include.length&&
    config.exclude.every(item=>!config.include.includes(item.id)),'Check topic selection');
  return config.include;
}
if(require.main===module){
  const [root,dest,...ids]=process.argv.slice(2);
  const numbers=ids.length?ids.map(Number):selection(root);
  console.log(JSON.stringify(exportRun(root,dest==='-'?null:dest,numbers),null,2));
}
module.exports={collect,verifyTopic,player};
