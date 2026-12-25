'use strict';
const {isDeepStrictEqual}=require('node:util');
const S=require('../craft/scene.js');

function edit(input,name,key,value){
  if(typeof name!=='string'||!name.trim()||!['stroke','fill','text'].includes(key)||typeof value!=='string'){
    throw Error('请指定唯一图层名、stroke / fill / text 和字符串值');
  }
  if(key!=='text'&&!/^#[0-9a-f]{6}$/i.test(value))throw Error('颜色格式应为 #RRGGBB');
  const scene=structuredClone(S.validate(input)),matches=[];
  S.walk(scene.nodes,node=>{if(node.name===name)matches.push(node);});
  if(matches.length!==1)throw Error('图层名须唯一匹配，当前命中 '+matches.length+' 个图层');
  const [layer]=matches;
  if(layer.type==='group'||!Object.hasOwn(layer,key)||(key==='text'&&layer.type!=='text')){
    throw Error('所选图层不支持该属性');
  }
  layer[key]=value;
  return S.validate(scene);
}

// Assign once on entry to a synthetic task. Keep these names across edits.
// This hides labels in names only. Visible text and licensing remain intact.
function anonymize(input){
  const scene=structuredClone(S.validate(input));
  scene.name='scene';
  let id=0;
  S.walk(scene.nodes,node=>{node.name='layer-'+(++id);});
  return scene;
}

// Match siblings, preserving unchanged instances of repeated names first.
// With no permanent IDs, pair remaining occurrences in drawing order.
function pairs(old,next){
  const matches=new Map();
  const rows=nodes=>Map.groupBy(nodes.map((node,i)=>({node,i})),r=>r.node.name);
  const previous=rows(old);
  for(const [name,group] of rows(next)){
    const prior=previous.get(name);
    if(!prior)continue;
    if(prior.length===1&&group.length===1){
      matches.set(group[0].i,prior[0].i);
      continue;
    }
    const key=({node})=>JSON.stringify(node,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)
      ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
    const exact=Map.groupBy(prior,key);
    for(const row of group){
      const same=exact.get(key(row))?.shift();
      if(same){matches.set(row.i,same.i);same.used=true;}
    }
    const remaining=prior.filter(r=>!r.used);
    for(const row of group)if(!matches.has(row.i)&&remaining.length)matches.set(row.i,remaining.shift().i);
  }
  return matches;
}

// Paths index into the new tree, except remove.path and move.from (old tree).
// Inserts and deletes do not change the relative order of surviving layers.
function diff(before,after){
  S.validate(before);S.validate(after);
  const changes=[];
  function compare(a,b,from,path){
    const name=b.name;
    for(const key of [...new Set([...Object.keys(a),...Object.keys(b)])].sort()){
      if(key==='nodes'||key==='children')continue;
      if(isDeepStrictEqual(a[key],b[key]))continue;
      const change={op:'set',name,path,key};
      if(a[key]!==undefined)change.before=structuredClone(a[key]);
      if(b[key]!==undefined)change.after=structuredClone(b[key]);
      changes.push(change);
    }
    const old=a.nodes??a.children??[],next=b.nodes??b.children??[];
    if(!old.length&&!next.length)return;
    const matches=pairs(old,next),survivors=new Set(matches.values());
    const order=[];
    old.forEach((node,i)=>{
      if(survivors.has(i))order.push(i);
      else changes.push({op:'remove',name:node.name,path:[...from,i]});
    });
    let rank=0;
    next.forEach((node,i)=>{
      const prior=matches.get(i),to=[...path,i];
      if(prior===undefined){changes.push({op:'add',name:node.name,path:to});return;}
      const source=[...from,prior];
      if(order[rank++]!==prior)changes.push({op:'move',name:node.name,path:to,from:source});
      compare(old[prior],node,source,to);
    });
  }
  compare(before,after,[],[]);
  return {changes,count:changes.length};
}

module.exports={edit,diff,anonymize};
