#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const E=require('../src/editorial');
const {check,hash,sets}=E;
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
function library(root){
  const dir=path.join(root,'FigureAtlas-500'),topics=new Map();
  for(const m of read(path.join(dir,'manifest.json')).items){
    if(m.split!=='development')continue;
    const key=JSON.stringify([m.role,m.topic]);
    if(!topics.has(key))topics.set(key,[]);
    topics.get(key).push(m);
  }
  const groups=[...topics.values()],rows=groups.flat();
  for(const k of ['id','sceneHash'])check(new Set(rows.map(m=>m[k])).size===rows.length,'Duplicate '+k);
  return number=>{
    const rows=groups[number-1];
    check(Number.isInteger(number)&&rows?.length===5,'Unknown topic '+number);
    return rows.map(meta=>{
      check(/^[a-z]+-\d{3}$/.test(meta.id)&&meta.source==='programmatic-example','Invalid source');
      const scene=E.S.validate(read(path.join(dir,'files',meta.id+'.scene.json')));
      check(meta.sceneHash===hash(scene),'Scene hash mismatch');
      return {meta,scene};
    });
  };
}
const stages=['plan','focus','proof'];
function file(root,id,stage){return path.join(root,'editorial',id+'-'+stages[stage]+'.json');}
function load(root,id){
  const logs=[];
  for(let i=0;i<3;i++){
    const f=file(root,id,i);
    if(fs.existsSync(f)){check(i===logs.length,'Stage gap');logs.push(read(f));}
  }
  return logs;
}
function view(id,group,logs){
  const m=group[0].meta;
  console.log('@'+id,m.role,m.topic,stages[logs.length]||'complete');
  if(!logs.length)for(const b of E.brief(group))console.log(b.panel,b.family,b.summary,b.examples.join('/'));
  else if(logs.length<3)console.log(E.view(group,logs));
}
function main([op,root,...args]){
  const get=library(root);
  if(op==='view'){
    console.log('Order of sets:',sets.join(' '));
    for(const n of args)view(+n,get(+n),load(root,+n));
    return;
  }
  const stage=stages.indexOf(op),teacher=args[0];
  check(stage>=0&&args.length===1&&/^[a-zA-Z0-9_-]{1,48}$/.test(teacher),'Check stage or teacher');
  const chunks=fs.readFileSync(0,'utf8').trim().split(/^@(\d+)\s+/m);
  check(chunks.shift()===''&&chunks.length,'Start each group with @number');
  const pending=new Map();
  while(chunks.length){
    const id=Number(chunks.shift()),data=chunks.shift().trim(),group=get(id),logs=load(root,id);
    check(logs.length===stage&&!pending.has(id)&&logs.every(l=>l.teacher===teacher),'Wrong stage or teacher @'+id);
    try{
      const actions=stage===0?E.parsePlans(data):E.parseEdits(group,logs,data);
      const evidence=stage===0?E.brief(group):E.view(group,logs);
      const record={version:1,id,stage:op,teacher,source:'declared-model-batch',training:false,
        time:new Date().toISOString(),instruction:E.instructions[stage],previous:hash(logs),
        evidence,actions};
      // Bind the submitted choices to the full render, independent of the compressed observation.
      if(stage>0)record.renders=logs[0].actions.map((p,i)=>{
        const focus=stage===1?actions[i]:logs[1].actions[i];
        return {
          assembled:hash(E.compose(group,p)),
          marked:hash(E.compose(group,p,focus)),
          ...(stage===2?{final:hash(E.compose(group,p,focus,actions[i]))}:{})
        };
      });
      pending.set(id,record);
    }catch(e){throw Error('@'+id+' '+e.message);}
  }
  const folder=path.join(root,'editorial');
  if(!fs.existsSync(folder))fs.mkdirSync(folder,{mode:0o700});
  check(fs.lstatSync(folder).isDirectory()&&!(fs.statSync(folder).mode&0o077),'Private directory required');
  for(const [id,record] of pending){
    fs.writeFileSync(file(root,id,stage),JSON.stringify(record),{mode:0o600,flag:'wx'});
    console.log('@'+id,op,record.actions.length);
  }
}
if(require.main===module)try{main(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}
module.exports={library,load};
