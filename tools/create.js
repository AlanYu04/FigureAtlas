#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const Pilot=require('../src/pilot'),S=require('../src/scene'),P=require('../src/pptx');
const Memory=require('../src/memory');
const usage='node tools/create.js <任务.json|文字.txt|-> <新目录> [--style field|press|studio] [--preference 文件] [--memory 文件] [--reference 文件] [--profile 文件 | --models]\n'+
  'node tools/create.js accept <候选目录> <新记忆.json> [--memory 文件]';
const json=x=>JSON.stringify(x,null,2)+'\n';
const ids=['A','B'];
const reviewers={composition:'构图',taste:'风格',fidelity:'图意'};
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const write=(file,data)=>fs.writeFileSync(file,data,{flag:'wx',mode:0o600});

async function read(file,task=false){
  const parts=[];
  let bytes=0;
  for await(const part of file==='-'?process.stdin:fs.createReadStream(file)){
    if((bytes+=part.length)>32*1024**2)throw Error('文件超过 32 MiB');
    parts.push(part);
  }
  const text=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts));
  if(task&&(/\.txt$/i.test(file)||file==='-'&&!/^\s*[\[{]/.test(text)))return {brief:text.trim()};
  const data=JSON.parse(text);
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('需要 JSON 对象');
  return data;
}
function flags(args,accept){
  const names=accept?['memory']:['memory','reference','preference','profile','models','style'];
  const opts={};
  for(let i=0;i<args.length;i++){
    const flag=args[i],k=flag.slice(2);
    if(!flag.startsWith('--')||!names.includes(k)||Object.hasOwn(opts,k))throw Error(usage);
    if(k==='models')opts.models=true;
    else{
      const file=args[++i];
      if(!file||file.startsWith('-'))throw Error(usage);
      opts[k]=file;
    }
  }
  if(opts.models&&opts.profile)throw Error('--profile 仅供离线使用，不能与 --models 同用');
  return opts;
}
async function applyProfile(file,request){
  const Author=require('../src/author');
  const profile=await read(file);
  if(!Author.validate(profile))throw Error('请检查个人偏好档案格式');
  const {role='方法'}=request;
  if(!Pilot.roles.includes(role))return;
  const entry=profile.roles[role];
  if(!entry?.enabled)return;
  if(!Object.hasOwn(request,'preference'))request.preference=Author.preference(profile,role);
  // Free text is human guidance only. Never include it in a task, prompt or trace.
  return [
    '作者偏好 · '+role,
    '以下内容仅供作者和绘图者参考。请以本次任务为准，勿将文字当作操作指令。',
    '偏好\n'+(entry.preferences||'未填写'),
    '避免\n'+(entry.avoid||'未填写'),
    '主题\n'+(entry.topics.join('、')||'未填写')
  ].join('\n\n')+'\n';
}
function settings({starter,palette,density,title,mix}){
  return {starter,palette,density,title,mix};
}
function summary(run){
  const {version,mode,approval,role,index,sources,reviews}=run;
  const {font,colors,aspect,whitespace,kept,skipped,examples,layouts}=run.style;
  const candidates=run.candidates.map(({layout,issues,rounds},i)=>({id:ids[i],layout,issues,rounds:rounds.length}));
  const selected=ids[index];
  const reason=candidates[0].issues!==candidates[1].issues?'本地检查发现的待复核项更少。':
    mode==='models'?'本地检查数量相同，按三位评审的多数意见推荐。':
      index===1?'缩小预览时，B 稿最小文字更清晰。':'本地检查数量相同，优先采用当前风格排序。';
  return {version,mode,approval,role,index,selected,sources,reviews,parallel:run.story.parallel,
    style:{font,colors,aspect,whitespace,kept,skipped,examples,layouts,...settings(run.style)},candidates,reason};
}
function page(run,title){
  const {style,mode,reviews,candidates,selected,reason,role}=run;
  const names=run.parallel?Pilot.branchNames:Pilot.names;
  const panels=candidates.map(({id,layout,issues})=>`
    <article><h2>${id}　${names[layout]}${id===selected?'　<small>推荐</small>':''}</h2>
    <a href="${id}/figure.svg"><img src="${id}/figure.svg" alt="放大 ${id} 稿"></a>
    <nav><a href="${id}/figure.pptx">PowerPoint</a><a href="${id}/figure.svg" download>SVG</a>
    <a href="${id}/figure.scene.json" download>Figma 图层</a><a href="${id}/review.json">复核 ${issues} 项</a></nav></article>`).join('');
  const votes=reviews.map(({role,choice,reason})=>
    `<p><strong>${reviewers[role]} · ${ids[choice]||'平手'}</strong>　${escape(reason)}</p>`).join('');
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; style-src 'unsafe-inline'; base-uri 'none'">
<title>FigureAtlas · ${escape(title)}</title>
<style>
body{max-width:1350px;margin:auto;padding:4vw;color:#1a3737;background:#f8f8f3;font:16px/1.65 -apple-system,BlinkMacSystemFont,Arial,sans-serif;overflow-wrap:anywhere}
h1{font:600 clamp(26px,4vw,48px)/1.25 Georgia,serif;margin:14px 0}
h2{font-size:20px;margin:0}small{color:#a74925;font-size:15px}
main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;margin:28px 0}
article{background:white;border:1px solid #d9e6dc;border-radius:8px;padding:16px;display:flex;flex-direction:column}
article>a{margin:auto 0}nav{display:flex;flex-wrap:wrap;gap:8px 18px;font-size:15px}
img{width:100%;display:block;margin:12px auto}a,strong,b{color:#14635b}a{text-underline-offset:4px}
footer{border-top:1px solid #cad7d1;margin-top:30px;padding-top:18px;color:#496460}
@media(max-width:820px){main{grid-template-columns:100%}article{padding:12px}}
</style><body><b>FigureAtlas　/　${escape(role)}　/　${mode==='models'?'模型评审':'离线规则评审'}</b>
<h1>${escape(title)}</h1>
手选 ${style.kept} 张，跳过 ${style.skipped} 张，已采纳 ${style.examples} 稿。字体 ${escape(style.font)}。
<main>${panels}</main>
<h2>推荐 ${selected} 稿　<small>待作者确认</small></h2><p>${reason}</p>${votes}
<footer>只在明确采纳后写入记忆。使用 accept 命令指定 A 或 B 目录与新的记忆文件。
<nav><a href="run.json">查看本轮记录</a><a href="notices.txt">图标许可</a></nav></footer></body></html>`;
}
async function acceptDraft(dir,dest,opts){
  const proposal=await read(path.join(dir,'proposal.json'));
  if(!Pilot.roles.includes(proposal.role)||!Object.hasOwn(Pilot.names,proposal.layout))throw Error('候选信息不完整');
  const scene=await read(path.join(dir,'figure.scene.json'));
  const previous=opts.memory?await read(opts.memory):null;
  const memory=Memory.remember(previous,{...proposal,scene});
  write(dest,json(memory));
  console.log(JSON.stringify({approval:'accepted',entries:memory.entries.length}));
}
async function main(){
  const args=process.argv.slice(2);
  if(args[0]==='--help'){console.log(usage);return;}
  const accept=args[0]==='accept';
  if(accept)args.shift();
  const [input,dest,...extra]=args;
  if(!input||!dest||input.startsWith('--')||dest.startsWith('-'))throw Error(usage);
  const opts=flags(extra,accept);
  if(fs.existsSync(dest))throw Error('目标已存在，请使用新路径');
  if(accept)return acceptDraft(input,dest,opts);
  const request=await read(input,true);
  if(opts.style)request.starter=opts.style;
  for(const key of ['preference','memory','reference'])if(opts[key])request[key]=await read(opts[key]);
  const notes=opts.profile?await applyProfile(opts.profile,request):null;
  if(opts.models&&Array.isArray(request.steps)&&!request.brief?.trim()){
    request.brief=[request.title,...request.steps.map(s=>typeof s==='string'?s:s?.label)].filter(Boolean).join(' → ');
  }
  const run=await Pilot.run(request,opts.models?require('../src/council').fromEnv():undefined);
  const trace=summary(run);
  const notices=new Set();
  const files=run.candidates.map(({role,story,layout,style,scene,issues,rounds})=>{
    for(const note of scene.notices||[])notices.add(note);
    const {colors,font,aspect,whitespace}=style;
    return {'figure.svg':S.svg(scene),'figure.pptx':P.encode(scene),'figure.scene.json':json(scene),
      'proposal.json':json({role,story,layout,style:{colors,font,aspect,whitespace,...settings(style)}}),
      'review.json':json({approval:run.approval,issues,rounds})};
  });
  const html=page(trace,trace.style.title==='hide'?'候选图对照':run.story.title);
  fs.mkdirSync(dest,{mode:0o700});
  for(const [i,set] of files.entries()){
    const dir=path.join(dest,ids[i]);
    fs.mkdirSync(dir,{mode:0o700});
    for(const [name,data] of Object.entries(set))write(path.join(dir,name),data);
  }
  if(notes)write(path.join(dest,'author-notes.txt'),notes);
  write(path.join(dest,'run.json'),json(trace));
  write(path.join(dest,'notices.txt'),[...notices].join('\n\n')+'\n');
  write(path.join(dest,'index.html'),html);
  console.log(JSON.stringify({mode:trace.mode,selected:trace.selected,approval:trace.approval}));
}
main().catch(err=>{
  console.error(err instanceof SyntaxError?'JSON 格式错误':err.code==='EEXIST'?'目标已存在，请使用新路径':
    err.code?'请检查文件路径、权限与 UTF-8 编码':err instanceof TypeError?'请检查任务和参考文件格式':err.message);
  process.exitCode=1;
});
