#!/usr/bin/env node
'use strict';
// Never scan a workspace. A private catalogue must be supplied by its owner.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file));
const styles=Object.fromEntries(require('../src/starter').list.map(({id})=>[id,'samples/styles/'+id+'.svg']));
const assets={};
for(const [key,file] of Object.entries({...styles,team:'media/figureatlas-team.png',map:'samples/coast.svg',atlas:'media/atlas.png',orbit:'media/figureatlas.png'})){
  assets[key]='data:image/'+(file.endsWith('.png')?'png':'svg+xml')+';base64,'+read(file).toString('base64');
}
function catalogue(file){
  const info=fs.statSync(file);
  if(!info.isFile()||info.size>80*1024**2)throw Error('候选目录仅支持 80 MiB 以内的 JSON 文件');
  const list=JSON.parse(fs.readFileSync(file,'utf8'));
  if(!Array.isArray(list)||!list.length||list.length>500)throw Error('请提供 1–500 个候选');
  const ids=new Set(),picks=[];
  const rows=list.map(r=>{
    if(typeof r?.id!=='string'||typeof r.image!=='string'||!/^ref-[\w-]{1,80}$/.test(r?.id)||ids.has(r.id)||!['papers','mine','style'].includes(r.kind)||
      typeof r.title!=='string'||!r.title.trim()||r.title.length>400||
      !/^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(r.image))throw Error('请检查候选编号、标题、类型与本地图像');
    ids.add(r.id);
    if(r.recommend!==false)picks.push(r.id);
    const item={id:r.id,title:r.title,image:r.image,kind:r.kind};
    for(const key of ['subtitle','suggestion','group','layout','font','url']){
      if(typeof r[key]==='string')item[key]=r[key].slice(0,1200);
    }
    if(Array.isArray(r.topics))item.topics=r.topics.filter(t=>typeof t==='string'&&t.length<=24).slice(0,9);
    if(Array.isArray(r.colors))item.colors=r.colors.filter(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c)).slice(0,8);
    if(Array.isArray(r.visual)&&r.visual.length===32&&r.visual.every(x=>Number.isFinite(x)&&x>=0&&x<=1))item.visual=r.visual;
    return item;
  });
  return {personal:true,rows,picks};
}
const args=process.argv.slice(2);
const mixer=args[0]==='--mix';
if(mixer)args.shift();
if(args.length&&!(args.length===2&&args[0]==='--catalog'))throw Error('用法 node tools/build-board.js [--mix] [--catalog entries.json]');
const board={assets,...(args.length?catalogue(args[1]):{})};
const page=read('board.html').toString()
  .replace('<link rel="stylesheet" href="src/styles/board.css">',()=>'<style>'+read('src/styles/board.css')+'</style>')
  .replace('<link rel="stylesheet" href="src/styles/quick.css">',()=>'<style>'+read('src/styles/quick.css')+'</style>')
  .replace(/<link rel="stylesheet" href="(src\/styles\/board-(?:icons|mix)\.css)">/g,(_,file)=>'<style>'+read(file)+'</style>')
  .replace(/<script src="(src\/[a-z-]+\.js)"><\/script>/g,(_,file)=>'<script>'+read(file).toString().replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace('id="board-data" type="application/json">null</script>',()=>'id="board-data" type="application/json">'+JSON.stringify(board).replaceAll('<','\\u003c')+'</script>');
process.stdout.write(mixer?page.replace('<body class="fast">','<body class="fast" data-start="mix">'):page);
