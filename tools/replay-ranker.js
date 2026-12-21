#!/usr/bin/env node
'use strict';
// Retrospective comparison of whole-figure ranking, not a simulated swipe session.
// No persistent state, no reads of image bytes, no individual predictions in the report.
const {readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const {load}=require('./library');
const {rank,primaryRole,experimentCandidate}=require('../src/recommend');
require('../src/groups');

const {paper}=globalThis.AtlasPreference;
const groups=globalThis.AtlasGroups;
const keyOf=(role,source)=>createHash('sha256').update(JSON.stringify(['paper-fold-v1',role,source])).digest('hex');
function replay(rows,judgments,ranker=rank){
  const byId=new Map(rows.map(r=>[r.id,r]));
  // Mirror the session's import checks. Keep original vote roles even after relabeling.
  const votes=new Map();
  for(const v of judgments){
    const r=byId.get(v.id);
    if(!r||r.title!==v.title||v.auto!==false||v.parts?.length||String(v.scope||'').trim()||(v.axis&&v.axis!=='style')||!['skip','keep'].includes(v.decision))continue;
    const role=groups.names[groups.assigned(v)];
    if(role)votes.set(v.id,{id:v.id,role,choice:v.decision,paper:paper(r)});
  }
  const report=[];
  for(const role of Object.values(groups.names)){
    const all=[...votes.values()].filter(v=>v.role===role);
    const eligible=new Map();
    for(const v of all){
      const row=byId.get(v.id);
      if(primaryRole(row.role)!==role||(role==='实验'&&!experimentCandidate(row)))continue;
      // Select a single test representative per paper independent of its label.
      if(!eligible.has(v.paper)||eligible.get(v.paper).id>v.id)eligible.set(v.paper,v);
    }
    const papers=[...eligible.values()].map(v=>({...v,key:keyOf(role,v.paper)})).sort((a,b)=>a.key.localeCompare(b.key));
    const kept=papers.filter(v=>v.choice==='keep').length;
    const entry={role,history:all.length,eligible:papers.length,kept};
    report.push(entry);
    if(papers.length<24||Math.min(kept,papers.length-kept)<3){entry.skipped='insufficient support';continue;}
    let hits=0,randomHits=0,wins=0,pairs=0;
    const folds=3,k=5;
    for(let i=0;i<folds;i++){
      const test=papers.filter((v,j)=>j%folds===i),hidden=new Set(test.map(v=>v.paper));
      const truth=new Map(test.map(v=>[v.id,v.choice==='keep']));
      const train=all.filter(v=>!hidden.has(v.paper)).map(({id,choice})=>({id,choice}));
      const pool=[...test,...train].map(v=>byId.get(v.id));
      const ordered=ranker(pool,{role,votes:train,limit:test.length,recent:[],primaryOnly:true});
      if(ordered.length!==test.length||new Set(ordered.map(r=>r.id)).size!==test.length||
        !ordered.every(r=>truth.has(r.id)))throw Error('Held-out candidate coverage changed');
      const labels=ordered.map(r=>truth.get(r.id));
      const pos=labels.filter(Boolean).length;
      randomHits+=k*pos/test.length;
      hits+=labels.slice(0,k).filter(Boolean).length;
      pairs+=pos*(labels.length-pos);
      let above=0;
      for(const yes of labels)if(yes)above++;else wins+=above;
    }
    Object.assign(entry,{folds,k,hits,expectedHits:+randomHits.toFixed(2),slots:folds*k,wins,pairs});
  }
  return report;
}
module.exports={replay};
if(require.main===module){
  const [library,preview,history,strategy='auto']=process.argv.slice(2);
  if(!library||!preview||!history)throw Error('Usage: node tools/replay-ranker.js library.json preview author-votes.csv [auto|average|neighbors]');
  const {rows}=load(library,preview);
  const labels=globalThis.AtlasCSV.parse(readFileSync(history,'utf8'));
  console.log(JSON.stringify(replay(rows,labels,(pool,opts)=>rank(pool,{...opts,strategy})),null,2));
}
