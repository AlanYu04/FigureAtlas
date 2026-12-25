#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const {isDeepStrictEqual:equal}=require('node:util');
const {storage,serve}=require('./board');
const {roles}=require('../src/folios');
const reasons=['配色','图标','层次','拥挤','文字','留白','线条'];
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const check=ok=>{if(!ok)throw Error('Invalid comparison session');};

function pairs(items,count){
  check(Number.isInteger(count)&&count>0);
  const groups=new Map(roles.map(role=>[role,new Map()]));
  const ids=new Set();
  for(const {role,topic,id,family,split} of items){
    check(!ids.has(id));
    ids.add(id);
    if(split!=='development')continue;
    check(groups.has(role)&&typeof topic==='string'&&topic.trim()&&typeof family==='string'&&family.trim()&&
      typeof id==='string'&&/^[a-z]+-[0-9]+$/.test(id));
    const byTopic=groups.get(role);
    if(!byTopic.has(topic))byTopic.set(topic,[]);
    byTopic.get(topic).push({id,family});
  }
  // Interleave purposes, one comparison per topic. Stable shuffle avoids fixing one family on the left.
  const queues=roles.map(role=>Array.from(groups.get(role),([topic,views])=>{
    views.sort((a,b)=>digest(a.id).localeCompare(digest(b.id)));
    const left=views[0],right=views.find(v=>v.family!==left.family);
    return right&&{role,topic,left,right};
  }).filter(Boolean));
  const result=[];
  while(result.length<count){
    const round=queues.flatMap(q=>q.length?[q.shift()]:[]);
    check(round.length);
    result.push(...round);
  }
  return result.slice(0,count);
}

function session(root,target,count){
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
  check(manifest.version===1);
  const deck=pairs(manifest.items,count);
  const files=path.join(root,'files');
  check(fs.lstatSync(files).isDirectory());
  const images=new Map();
  for(const {left,right} of deck)for(const {id} of [left,right]){
    const file=path.join(files,id+'.svg');
    check(fs.lstatSync(file).isFile());
    // Only image-context data URLs. Never serve an SVG as a document.
    images.set(id,'data:image/svg+xml;base64,'+fs.readFileSync(file,'base64'));
  }
  return voteStore(target,{deck,images});
}
function voteStore(target,{deck,images}){
  const count=deck.length;
  const batch=digest([deck,[...images.values()]]);
  function choice(pair,{action,tags}){
    check(['left','right','neither','skip'].includes(action)&&Array.isArray(tags)&&
      tags.length===new Set(tags).size&&tags.every(t=>reasons.includes(t))&&(action!=='skip'||!tags.length));
    return {...pair,action,tags};
  }
  const initial={kind:'visual-comparison-v1',batch,revision:0,choices:[]};
  function decode(bytes){
    const saved=JSON.parse(bytes);
    const {revision,choices}=saved;
    check(Number.isSafeInteger(revision)&&Array.isArray(choices)&&revision>=choices.length&&choices.length<=count);
    check(equal(saved,{...initial,revision,choices:choices.map((c,i)=>choice(deck[i],c))}));
    return saved;
  }
  const filename='choices.json';
  const disk=storage(target,{filename,decode});
  function current(){
    for(const file of [target,path.join(target,filename)]){
      const stat=fs.lstatSync(file,{throwIfNoEntry:false});
      if(stat)check(!(stat.mode&0o077)&&stat.uid===process.getuid());
    }
    return disk.read()??initial;
  }
  current();
  return {
    read(){
      const {choices,revision}=current(),done=choices.length,pair=deck[done];
      const image=view=>images.get(view.id);
      return {batch,revision,done,count,reasons,pair:pair&&{role:pair.role,topic:pair.topic,axis:pair.axis,
        left:image(pair.left),right:image(pair.right)}};
    },
    decode(bytes){
      check(bytes.length<=1024);
      const input=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(bytes));
      check(typeof input.batch==='string'&&Number.isSafeInteger(input.revision));
      if(input.action!=='undo')choice({},input);
      return input;
    },
    save(input){
      const state=current();
      if(input.batch!==batch||state.revision!==input.revision)return null;
      const choices=state.choices.slice();
      if(input.action==='undo'){
        if(!choices.length)return {error:'没有可撤销的选择'};
        choices.pop();
      }else{
        if(choices.length>=count)return {error:'本轮已完成'};
        choices.push(choice(deck[choices.length],input));
      }
      return disk.save({...state,choices});
    }
  };
}

if(require.main===module){
  const [root,target,count='50',port='47384',report,...extra]=process.argv.slice(2);
  check(root&&target&&!extra.length&&/^\d{1,5}$/.test(port)&&Number(port)<=65535);
  const stores={'/compare':session(root,target,Number(count))};
  let page=fs.readFileSync(path.join(__dirname,'../src/compare.html'),'utf8');
  if(report){
    const {readMatched}=require('./matched');
    stores['/matched']=voteStore(path.join(target,'matched'),readMatched(report,Number(count)));
    page=page.replace('id="switch" hidden','id="switch"');
  }
  serve(Buffer.from(page),port,stores);
}
module.exports={pairs,session,voteStore};
