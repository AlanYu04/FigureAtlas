'use strict';
const {createHash}=require('node:crypto');
const {isDeepStrictEqual:equal}=require('node:util');
const S=require('../scene'),{edit}=require('../layer-edit'),{reviews}=require('../team');
const roles=['method','motivation','teaser','experiment'];
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
function inspect(scene){
  S.validate(scene);
  const nodes=[],labels=[],geometry=[],names=new Set();
  S.walk(scene.nodes,n=>{
    if(names.has(n.name))throw Error('Duplicate layer '+n.name);
    names.add(n.name);
    if(n.type==='group')return;
    nodes.push(n);
    if(n.type==='text')labels.push(n);
    else geometry.push([n.type,n.x,n.y,n.w,n.h,n.d]);
    if(n.x!==undefined&&(n.x<0||n.y<0||n.x+n.w>scene.width+.01||n.y+n.h>scene.height+.01))
      throw Error('Outside canvas '+n.name);
  });
  const issues=Object.values(reviews(scene)).flat();
  if(issues.length||labels.length<5||!geometry.length)throw Error('Scene check '+scene.name+' '+JSON.stringify(issues));
  // Exercise text, fill and stroke on independent snapshots and restore the exact scene.
  for(const key of ['text','fill','stroke']){
    const target=nodes.find(n=>key==='text'?n.type==='text':n[key]?.startsWith('#')&&(key!=='stroke'||n.sw!==0));
    if(!target)throw Error('Missing editable '+key+' in '+scene.name);
    const value=key==='text'?'Test':target[key]==='#DE8052'?'#32784C':'#DE8052';
    const updated=edit(scene,target.name,key,value);
    if(equal(updated,scene)||!equal(edit(updated,target.name,key,target[key]),scene))throw Error('Round trip '+target.name);
  }
  return {sceneHash:hash(scene),geometryHash:hash(geometry),bodyHash:hash(labels.slice(2).map(n=>n.text)),
    objects:nodes.length,texts:labels.length,groups:names.size-nodes.length};
}
function build(){
  const rows=[],unique=['id','title','geometryHash','bodyHash'];
  const seen=Object.fromEntries(unique.map(k=>[k,new Set()]));
  for(const role of roles){
    const set=require('./'+role)();
    if(set.length!==125)throw Error('Incomplete '+role);
    for(const [i,{title,topic,family,brief,scene}] of set.entries()){
      if(![title,topic,family,brief].every(x=>typeof x==='string'&&x.trim()))throw Error('Missing metadata');
      const id=role+'-'+String(i+1).padStart(3,'0');
      const meta={id,role,title,topic,family,brief,source:'programmatic-example',
        split:hash([role,topic]).charCodeAt(0)%5===0?'holdout':'development',...inspect(scene)};
      for(const key of unique){
        if(seen[key].has(meta[key]))throw Error('Duplicate '+key+' in '+id);
        seen[key].add(meta[key]);
      }
      rows.push({meta,scene});
    }
  }
  return rows;
}
module.exports={build,inspect,roles};
