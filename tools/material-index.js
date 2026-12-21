#!/usr/bin/env node
'use strict';
// Portable, read-only catalogue. No paper IDs, rankings or session data in the exported file.
const fs=require('node:fs');
const {catalogue}=require('../src/materials'),{palettes}=require('./library');
function build(input){
  const assets=catalogue(input),colors=input.map(p=>assets.describe('palette',p.id));
  const source=fs.readFileSync(require.resolve('../src/vectors'),'utf8');
  if(/<\/script/i.test(source))throw Error('图标包无法嵌入页面');
  const data=JSON.stringify(colors).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:;">
<title>FigureAtlas · 素材目录</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f8f8f4;color:#192f2e;font:15px/1.55 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}
main{max-width:1290px;margin:auto;padding:25px 4vw 60px}header,nav,.tools,.foot,.row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}header,.foot,.row{justify-content:space-between}
header{border-bottom:2px solid #243e3c;padding-bottom:16px}strong{font:700 26px Georgia,serif;letter-spacing:-.8px}
small,.meta,output{color:#49635c;font-size:13px}h1{font-size:32px;letter-spacing:-.04em;margin:24px 0 3px}
p{margin:0 0 18px;color:#47605b}button,select,input,a{font:inherit;color:inherit}
button,a{cursor:pointer}button,select,input{background:white;border:1px solid #b9c8c0;border-radius:8px;padding:9px 14px}
button[aria-pressed=true]{background:#16493f;border-color:#16493f;color:#fff}button:hover,select:hover,input:hover,a:hover{border-color:#186c5a}
nav{gap:6px}input{flex:1;min-width:200px}select{max-width:100%}.tools{margin:18px 0 11px}output{display:block;margin-bottom:14px}
#grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(292px,1fr));gap:16px}
#grid.icons{grid-template-columns:repeat(auto-fill,minmax(156px,1fr));gap:12px}
article,.icon{background:white;border:1px solid #d6dfd9;border-radius:12px;padding:16px;min-width:0}
.icon{display:flex;flex-direction:column;align-items:center;justify-content:center;text-decoration:none;gap:6px;font-size:14px;text-align:center}
.icon img{height:72px;width:72px;margin:7px 0 9px}.icon small,.icon b{overflow-wrap:anywhere;max-width:100%}
.icon small{font-size:12px}.swatch{display:flex;gap:3px;margin:12px 0 16px}.swatch div{flex:1;text-align:center;min-width:0}
.swatch i{display:block;height:68px;border-radius:5px;margin-bottom:6px}.swatch code{font:12px ui-monospace,monospace}
.preview{display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border:1px solid #172f2c22;border-radius:6px;gap:6px}
.preview b{font-size:18px}.preview small{color:inherit;font-size:12px}
.foot{margin-top:13px;gap:0}.foot a{font-size:13px;text-underline-offset:3px}.foot code{font-size:11px;color:#48615d}
#more{display:block;margin:25px auto}[hidden]{display:none!important}
@media(max-width:600px){main{padding:18px 14px}h1{font-size:26px}#grid.icons{grid-template-columns:1fr 1fr}button{padding:8px 12px}.icon img{width:60px;height:60px}}
</style>
<main><header><strong>FigureAtlas</strong><small>本地素材目录　/　只读浏览，不记录偏好</small></header>
<h1 id="heading"></h1><p id="hint"></p>
<nav><button id="pal" type="button"></button><button id="vec" type="button"></button></nav>
<section class="tools"><input type="search" id="search" aria-label="搜索" maxlength="80">
<select id="facet" aria-label="筛选分类"></select><select id="kind" aria-label="筛选类型"></select></section>
<output id="status" aria-live="polite"></output><section id="grid"></section><button id="more">显示更多</button></main>
<script>${source}</script>
<script>
'use strict';
const colors=${data},vectors=globalThis.AtlasVectors;
const $=id=>document.getElementById(id),grid=$('grid');
const first=['research-agent-team','research-agent-memory','research-critic','research-tool-call','research-preference-pair','research-lora',
  'research-confidence-band','research-violin','research-error-bars','research-pareto','fluent-teacher','fluent-student','fluent-robot',
  'fluent-bear','fluent-teddy-bear','fluent-fire','fluent-snowflake','lucide-flame','lucide-snowflake','lucide-brain-circuit'];
const lead=[...new Set(first.map(id=>vectors.get(id)).filter(Boolean))];
const fmt=n=>n.toLocaleString('en-US'),native=vectors.items.filter(v=>v.nativeReady).length;
$('pal').textContent='配色　'+fmt(colors.length);
$('vec').textContent='图标　'+fmt(vectors.items.length);
const node=(tag,value)=>{const el=document.createElement(tag);if(value)el.textContent=value;return el};
const box=cls=>{const el=node('div');el.className=cls;return el};
function file(data,type,name,title){
  const a=node('a',title);a.download=name;a.href='data:'+type+';charset=utf-8,'+encodeURIComponent(data);return a;
}
function palette(item){
  const card=node('article'),row=box('row'),sample=box('preview'),swatch=box('swatch'),foot=box('foot');
  row.append(node('b',item.role||'预设'),node('small',item.title));
  for(const color of item.series){
    const part=node('div'),fill=node('i');fill.style.backgroundColor=color;
    part.append(fill,node('code',color.toUpperCase()));swatch.append(part);
  }
  sample.style.backgroundColor=item.background;sample.style.color=item.text;
  sample.append(node('b','Aa  12.5'),node('small','正文 '+item.text+'　底 '+item.background));
  foot.append(node('code',item.id),file(JSON.stringify(item,null,2),'application/json',item.id+'.json','下载 JSON'));
  card.append(row,swatch,sample,foot);return card;
}
function icon(v){
  const link=file(v.svg,'image/svg+xml',v.id+'.svg'),img=node('img');
  link.className='icon';link.title=v.id+' · '+v.category+' · 下载 SVG';img.alt='';img.src=link.href;
  link.append(img,node('b',v.name),node('small',v.id),node('small',v.nativeReady?'原生图层':'仅 SVG'));return link;
}
let icons=false,items=[],offset=0;
function show(){
  const group=items.slice(offset,offset+36);
  grid.append(...group.map(icons?icon:palette));offset+=group.length;
  $('more').hidden=offset>=items.length;
  $('status').textContent=items.length?'已显示 '+fmt(offset)+' / '+fmt(items.length):'没有匹配的素材，试试其他关键词。';
}
function filter(){
  const term=$('search').value.trim().toLowerCase(),f=$('facet').value,k=$('kind').value;
  if(icons){
    items=term?vectors.search(term,f):lead.concat(vectors.items.filter(v=>!lead.includes(v))).filter(v=>!f||v.category===f);
    items=items.filter(v=>!k||(k==='原生图层'?v.nativeReady:k==='仅 SVG'?!v.nativeReady:
      (k==='线稿')===/^(tabler|lucide)-/.test(v.id)));
  }else items=colors.filter(v=>(!f||v.role===f)&&(!k||v.title===k)&&
    [v.id,v.role,v.title,v.text,v.background,...v.series].some(t=>t&&t.toLowerCase().includes(term)));
  offset=0;grid.replaceChildren();show();
}
function list(id,placeholder,values){
  $(id).replaceChildren(new Option(placeholder,''),...[...new Set(values.filter(Boolean))].map(v=>new Option(v,v)));
}
function change(mode){
  icons=mode;grid.className=icons?'icons':'';
  $('heading').textContent=icons?'科研图标':'论文配色';
  $('hint').textContent=icons?fmt(native)+' 个支持原生图层。点击图标下载含署名的 SVG。':'每套含四个系列色、正文和背景。首色为强调色，点击下载可保存完整色值。';
  $('pal').setAttribute('aria-pressed',String(!icons));$('vec').setAttribute('aria-pressed',String(icons));
  $('search').value='';$('search').placeholder=icons?'搜索关键词或 ID，例如 智能体、火焰、冻结、小熊':'搜索色调、色值或色板 ID';
  list('facet',icons?'全部分类':'全部用途',icons?vectors.items.map(v=>v.category):colors.map(v=>v.role));
  list('kind',icons?'全部类型':'全部色调',icons?['彩色','线稿','原生图层','仅 SVG']:colors.map(v=>v.title));
  filter();
}
$('search').oninput=filter;$('facet').onchange=filter;$('kind').onchange=filter;$('more').onclick=show;
$('pal').onclick=()=>change(false);$('vec').onclick=()=>change(true);change(location.hash==='#icons');
</script></html>`;
}
if(require.main===module){
  const [input,output]=process.argv.slice(2);
  if(!input||!output)throw Error('node tools/material-index.js palettes.json output.html');
  fs.writeFileSync(output,build(palettes(input)),{flag:'wx',mode:0o600});
}
module.exports={build};
