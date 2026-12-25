#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {build,roles}=require('../src/folios');
const {svg}=require('../src/scene'),{encode}=require('../src/pptx');
function gallery(items){
  const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  // Show examples from all four roles above the fold without changing catalog IDs.
  const featured=['method-019','experiment-010','motivation-053','teaser-011',
    'method-013','experiment-028','motivation-027','teaser-033'];
  const order=id=>featured.includes(id)?featured.indexOf(id):featured.length;
  const cards=items.toSorted((a,b)=>order(a.id)-order(b.id)).map(({id,title,family,role,brief})=>`<article data-role="${role}">
<a href="files/${id}.svg" target="_blank" rel="noopener"><img loading="lazy" src="files/${id}.svg" alt="${esc(title)}"></a>
<div><small>${id}　·　${esc(family)}</small><h2>${esc(title)}</h2><p>${esc(brief)}</p>
<footer><a href="files/${id}.svg" download>SVG</a><a href="files/${id}.pptx" download>PPTX</a><a href="files/${id}.scene.json" download>图层 JSON</a></footer></div></article>`).join('\n');
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>FigureAtlas · 可编辑画稿</title>
<style>
*{box-sizing:border-box}body{background:#f5f5f1;color:#152d35;font:16px -apple-system,BlinkMacSystemFont,sans-serif;margin:auto;max-width:1620px;padding:3vw}
h1{font:600 clamp(36px,5vw,80px) Georgia;margin:.15em 0}nav{position:sticky;top:0;display:flex;align-items:center;gap:10px;background:#f5f5f1;padding:18px 0;flex-wrap:wrap}
input,select{padding:10px;font:inherit;max-width:100%;border:1px solid #b8c6c4;border-radius:8px}input{flex:1;min-width:140px}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,395px),1fr));gap:22px}article{background:white;border:1px solid #d7deda;border-radius:12px;overflow:hidden;display:flex;flex-direction:column}article[hidden]{display:none}article div{padding:14px 20px 20px;display:flex;flex:1;flex-direction:column}
img{width:100%;aspect-ratio:1.75;object-fit:contain;padding:5px}h2{font-size:19px;line-height:1.3;margin:.5em 0}p{line-height:1.5;color:#4b6064;margin:0 0 1em}small{color:#54656a}footer{margin-top:auto}a{color:#056357;text-underline-offset:4px}footer a{margin-right:20px}a:hover{color:#a44724}
</style><body><h1>FigureAtlas</h1><p>可编辑画稿库　/　点击缩略图查看原图。实验图使用合成数据，仅供示意。<a href="NOTICE.txt">图标许可</a></p>
<nav><select id="role" aria-label="用途"><option value="">全部用途</option>${roles.map(r=>'<option>'+r+'</option>').join('')}</select>
<select id="family" aria-label="构图"><option value="">全部构图</option></select>
<input type="search" id="q" placeholder="搜索英文主题或画稿编号" aria-label="搜索"><output id="count"></output></nav>
<main>${cards}</main>
<script>
const get=id=>document.getElementById(id),type=get('role'),family=get('family'),q=get('q'),cards=Array.from(document.querySelectorAll('article'));
const group=c=>c.querySelector('small').textContent.split('　·　').slice(1).join('　·　');
const matches=c=>!type.value||type.value===c.dataset.role;
function filter(){
 let count=0;
 for(const c of cards){
 c.hidden=!matches(c)||(family.value&&group(c)!==family.value)||!c.textContent.toLowerCase().includes(q.value.trim().toLowerCase());
 if(!c.hidden)count++;
 }
 get('count').textContent=count+' / '+cards.length;
}
function update(){family.length=1;for(const v of new Set(cards.filter(matches).map(group)))family.add(new Option(v,v));filter()}
type.onchange=update;family.onchange=q.oninput=filter;update();
</script></body></html>`;
}

function run(command,root){
  if(!['build','verify'].includes(command)||!root)throw Error('用法 node tools/folios.js build|verify <目录>');
  const rows=build(),items=rows.map(row=>row.meta),writing=command==='build';
  if(writing){
    fs.mkdirSync(root,{mode:0o700});
    fs.mkdirSync(path.join(root,'files'),{mode:0o700});
  }
  function check(file,bytes){
    const dest=path.join(root,file);
    if(writing)fs.writeFileSync(dest,bytes,{mode:0o600,flag:'wx'});
    const st=fs.lstatSync(dest);
    if(!st.isFile()||st.size!==Buffer.byteLength(bytes)||!fs.readFileSync(dest).equals(Buffer.from(bytes)))throw Error('画稿与源文件不一致 '+file);
  }
  const notices=new Set();
  for(const {meta:{id},scene} of rows){
    const base='files/'+id;
    check(base+'.scene.json',JSON.stringify(scene));
    check(base+'.svg',svg(scene));
    check(base+'.pptx',encode(scene));
    for(const notice of scene.notices??[])notices.add(notice);
  }
  check('NOTICE.txt',[...notices].join('\n\n'));
  check('manifest.json',JSON.stringify({version:1,items},null,2));
  check('index.html',gallery(items));
  return {count:items.length,roles:Object.fromEntries(roles.map(r=>[r,items.filter(i=>i.role===r).length])),
    families:new Set(items.map(m=>m.role+'/'+m.family)).size,objects:items.reduce((a,m)=>a+m.objects,0),
    textLayers:items.reduce((a,m)=>a+m.texts,0),holdout:items.filter(m=>m.split==='holdout').length};
}
module.exports={run};
if(require.main===module)try{
  console.log(JSON.stringify(run(...process.argv.slice(2))));
}catch(e){console.error(e.message);process.exitCode=1;}
