#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {assignment,audit}=require('./expert');
const cases=require('../src/expert-missions');
const {open}=require('../src/trajectory'),{svg}=require('../src/scene');
const {diff}=require('../src/layer-edit');

function page(rows){
  const payload=JSON.stringify(rows).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>FigureAtlas · 编辑回放</title>
<style>
*{box-sizing:border-box}body{background:#f4f5f1;color:#1c3739;font:16px -apple-system,sans-serif;margin:auto;max-width:1290px;padding:24px}
header,nav,footer{display:flex;align-items:center;gap:12px;flex-wrap:wrap}h1{font:600 34px Georgia;margin:0 auto 0 0}
select,button{font:inherit;padding:10px 14px;border:1px solid #b9c9c5;border-radius:8px;background:#fff;color:inherit;max-width:100%;cursor:pointer}
button[aria-pressed=true]{background:#075d56;border-color:#075d56;color:white}p{line-height:1.5}nav{margin:22px 0}
section{padding:16px;background:white;border:1px solid #d2ddda;border-radius:10px}img{display:block;width:100%;max-height:58vh;object-fit:contain}
#instruction{font-size:20px;font-weight:600;margin:10px 0}#change{color:#365756;overflow-wrap:anywhere}a{color:#0a6258;text-underline-offset:4px}
footer{padding:18px 0;color:#526361;font-size:14px}#steps{display:flex;gap:8px;flex-wrap:wrap}</style><body>
<header><h1>FigureAtlas</h1><label for="pick">编辑回放</label><select id="pick"></select></header>
<nav><div id="steps"></div><a id="svg" download>下载 SVG</a><a id="scene" download>分层 JSON</a></nav>
<section><img id="art" alt="分层画稿"><p id="instruction"></p><div id="change"></div></section>
<footer><span id="summary"></span><a href="episodes.jsonl" download>导出逐步记录</a><span>示意任务 · 仅核验修改结果 · 不含训练授权</span></footer>
<script type="application/json" id="data">${payload}</script><script>
const el=id=>document.getElementById(id),rows=JSON.parse(el('data').textContent);
rows.forEach((r,i)=>el('pick').add(new Option((i+1)+' / '+r.title,i)));
function show(i){
 const r=rows[+el('pick').value],step=r.steps[i],base='files/'+r.id+'-'+i;
 el('steps').replaceChildren(...r.steps.map((s,j)=>{
   const b=document.createElement('button');b.textContent=j?'第 '+j+' 步':'原稿';
   b.setAttribute('aria-pressed',String(i===j));b.onclick=()=>show(j);return b;
 }));
 el('art').src=el('svg').href=base+'.svg';el('scene').href=base+'.scene.json';
 el('instruction').textContent=step.instruction;
 el('change').textContent=step.detail;
 el('summary').textContent=r.id+' · '+r.teacher+' · '+(r.steps.length-1)+' 次操作 · 终稿校验通过';
}
el('pick').onchange=()=>show(0);show(0);
</script></body></html>`;
}

async function report(root,dest){
  const rows=[],packets=[];
  fs.mkdirSync(dest,{mode:0o700});
  fs.mkdirSync(path.join(dest,'files'),{mode:0o700});
  const write=(name,data)=>fs.writeFileSync(path.join(dest,name),data,{flag:'wx',mode:0o600});
  for(let i=1;i<=cases.length;i++){
    const task=assignment(root,i),summary=await audit(task);
    if(summary.status!=='verified')continue;
    const log=open(task.dir);
    const save=(scene,num)=>{
      const base='files/'+task.id+'-'+num;
      write(base+'.svg',svg(scene));
      write(base+'.scene.json',JSON.stringify(scene));
    };
    save(task.initial,0);
    const steps=[{instruction:'原始画稿',detail:'点击上方步骤，查看修改要求和实际变动。'}];
    const record={version:1,id:task.id,teacher:summary.teacher,identity:'runner-declared',
      source:'controlled-edit',training:false,initial:'files/'+task.id+'-0.scene.json',steps:[]};
    for(const e of log.events){
      const before=log.get(e.before.scene),after=log.get(e.after.scene);
      const changes=diff(before,after).changes;
      save(after,e.seq);
      const detail=changes.map(c=>c.name+' / '+c.key+'　'+c.before+' → '+c.after).join(' · ');
      steps.push({instruction:e.instruction,detail:e.error||detail||'图层未变化'});
      record.steps.push({seq:e.seq,instruction:e.instruction,sceneState:e.observation,
        stateSource:'reconstructed',action:e.args,changes,issues:e.issues,error:e.error,
        before:e.before.scene,after:e.after.scene,progress:e.progress});
    }
    rows.push({id:task.id,teacher:summary.teacher,title:task.initial.name,steps});
    packets.push(JSON.stringify(record));
  }
  if(!rows.length)throw Error('没有通过复核的轨迹');
  write('index.html',page(rows));
  write('episodes.jsonl',packets.join('\n')+'\n');
  return {episodes:rows.length,steps:rows.reduce((n,r)=>n+r.steps.length-1,0)};
}
module.exports={report};
if(require.main===module)report(...process.argv.slice(2)).then(console.log)
  .catch(error=>{console.error(error.message);process.exitCode=1;});
