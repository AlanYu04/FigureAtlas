#!/usr/bin/env node
'use strict';
// Produce editable vector masters from the same plans used by the offline gallery.
const fs=require('node:fs'),path=require('node:path');
const team=require('../src/team'),S=require('../src/scene'),P=require('../src/pptx');
const tasks=[['01-FigureAtlas',require('../samples/orchestra.json')],['02-Recall',require('../samples/recall.json')],
  ['03-Navigation',team.examples[0]],['04-Map',team.examples[1]]];
function pad(scene){
  const next=structuredClone(scene),dy=(900-next.height)/2;
  if(next.width!==1600||dy<0)throw Error('Expected a landscape gallery example');
  next.height=900;
  S.walk(next.nodes,n=>{
    if(n.type==='group')return;
    if(n.type!=='path'){n.y+=dy;return;}
    let j=0;
    n.d=n.d.replace(/-?\d+(?:\.\d+)?/g,t=>(j++%2)?' '+S.round(Number(t)+dy)+' ':' '+t+' ');
  });
  return S.validate(next);
}
async function main(){
  if(process.argv.length!==3)throw Error('node tools/export-figures.js <新建目录>');
  const dest=process.argv[2];
  fs.mkdirSync(dest,{mode:0o700});
  const write=(name,content)=>fs.writeFileSync(path.join(dest,name),content,{flag:'wx'});
  const slides=[];
  for(const [id,task] of tasks){
    const {scene,issues}=await team.run(task);
    if(issues)throw Error(id+' has unresolved review items');
    write(id+'.svg',S.svg(scene));
    write(id+'.scene.json',JSON.stringify(scene,null,2)+'\n');
    write(id+'.pptx',P.encode(scene));
    slides.push(pad(scene));
  }
  write('FigureAtlas.pptx',P.encode(slides));
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={pad,tasks};
