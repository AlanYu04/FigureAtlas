'use strict';
// The library exposes metadata to the ranker. Only an exact catalogue ID can retrieve a preview.
const fs=require('node:fs'),path=require('node:path');
if(!globalThis.AtlasCSV)require('../src/picker/csv');
const MiB=1024**2;
const formats={webp:'webp',png:'png',jpg:'jpeg',jpeg:'jpeg'};
const same=(a,b)=>a.ino===b.ino&&a.dev===b.dev;

function read(file,limit,dir){
  const st=fs.lstatSync(file);
  if(!st.isFile()||st.nlink!==1||st.size>limit)throw Error('文件过大或链接不安全');
  const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
  try{
    const opened=fs.fstatSync(fd);
    if(!same(st,opened)||opened.size!==st.size||opened.nlink!==1||
       (dir&&!same(dir,fs.lstatSync(path.dirname(file)))))throw Error('参考库文件已改变');
    return fs.readFileSync(fd);
  }finally{fs.closeSync(fd);}
}
function text(value='',max=128){
  if(typeof value!=='string'||!value.isWellFormed()||value.length>max||
     /[\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e\u2066-\u2069]|;base64,/i.test(value))throw Error('请检查参考图的文字字段');
  return value.trim().replace(/\s+/g,' ');
}
function metadata(item){
  if(typeof item?.id!=='string'||!/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,99}$/.test(item.id)||item.id.includes('..'))
    throw Error('请给每张图提供安全的记录 ID');
  const title=text(item.title,800),source=text(item.source,2048);
  if(!title)throw Error('参考图缺少标题');
  if(source){
    const url=new URL(source);
    if(!/^https?:\/\//i.test(source)||url.username||url.password)throw Error('请使用 HTTP 或 HTTPS 来源链接');
  }
  const colors=(Array.isArray(item.colors)?item.colors:text(item.colors).split(/[\s,、]+/).filter(Boolean));
  if(colors.length>8||colors.some(x=>typeof x!=='string'||!/^#[a-f0-9]{6}$/i.test(x)))throw Error('请提供十六进制配色');
  const row={id:item.id,title,source,caption:text(item.caption,16000),colors:colors.join(' ')};
  // Allowlist only ranking and provenance fields. Never import votes, notes, ranks or image paths.
  for(const k of ['role','layout','layoutHint','tone','font','chart','also','arxiv','category','venue'])
    if(item[k]!==undefined)row[k]=text(item[k]);
  if(item.sectionTitle!==undefined)row.sectionTitle=text(item.sectionTitle);
  if(item.sectionVerified!==undefined){
    if(typeof item.sectionVerified!=='boolean')throw Error('请检查章节核验状态');
    row.sectionVerified=item.sectionVerified;
  }
  if(item.featured!==undefined){
    if(typeof item.featured!=='boolean')throw Error('请检查图库精选标记');
    row.featured=item.featured;
  }
  if(item.roleConfidenceBand!==undefined){
    if(!['high','medium','low'].includes(item.roleConfidenceBand))throw Error('请检查用途置信等级');
    row.roleConfidenceBand=item.roleConfidenceBand;
  }
  if(item.publicationStatus!==undefined){
    if(!['accepted','preprint-unconfirmed'].includes(item.publicationStatus))throw Error('请检查发表状态');
    row.publicationStatus=item.publicationStatus;
  }
  if(item.captionSource!==undefined)row.captionSource=text(item.captionSource);
  for(const k of ['paperId','number','page','year','section']){
    if(item[k]!==undefined)row[k]=Number.isSafeInteger(item[k])?String(item[k]):text(item[k]);
  }
  if(item.topics!==undefined){
    if(!Array.isArray(item.topics)||item.topics.length>32)throw Error('请检查参考图主题');
    row.topics=item.topics.map(v=>text(v,64));
  }
  if(item.visual!==undefined){
    if(!Array.isArray(item.visual)||item.visual.length!==32||!item.visual.every(x=>Number.isFinite(x)&&x>=0&&x<=1))
      throw Error('请提供 32 项图像特征');
    row.visual=item.visual;
  }
  return row;
}
function preview(file,type,dir){
  const bytes=read(file,8*MiB,dir);
  const valid=type==='svg+xml'||(type==='png'&&bytes.toString('hex',0,8)==='89504e470d0a1a0a')||
    (type==='jpeg'&&bytes.toString('hex',0,3)==='ffd8ff')||
    (type==='webp'&&bytes.toString('latin1',0,4)==='RIFF'&&bytes.toString('latin1',8,12)==='WEBP');
  if(!valid)throw Error('预览格式与文件名不符');
  return 'data:image/'+type+';base64,'+bytes.toString('base64');
}

// SVG is restricted to these fixed, repository-owned examples. Private libraries use raster files.
function examples(){
  const entries=[
    ['samples/styles/field','从提纲到改稿','方法','分阶段','智能体、图标、并行评审、手写体、绘图','#075F5B #26558A #AD4523 #F3B64A','Chalkboard SE'],
    ['samples/styles/press','问答两稿的并行评审','方法','并行分支','智能体、检索、重排、风格、圆章','#67233C #305244 #C79143 #362631','Georgia'],
    ['samples/styles/studio','跨任务复用图层','方法','层级','问答、检索、框架、图标、轴测','#17449F #DB4E24 #087378 #202B44','Arial'],
    ['media/showcase/figureatlas-method','FigureAtlas 协作方法总览','方法','循环','选图、归因、精绘、审稿、导出','#1E5BB8 #C85E18 #156A5D','Avenir Next'],
    ['samples/orchestra','智能体如何绘制和校对蝴蝶','宣传首图','循环','智能体、评审、图层、插画','#163740 #CD4E32 #06766F','Arial'],
    ['samples/recall','相同观察下的两次决策','动机','对照','机器人、记忆、决策、动作','#233646 #EDB889 #B4DCDC','Arial'],
    ['samples/coast','海岛的两条航线','宣传首图','对照','地图、航行、路径、手写体','#253D3C #87C3D7 #C78440','Chalkboard SE'],
    ['media/navigation','航行需要记忆吗','动机','对照','记忆、导航、规划','#122F42 #007568 #D94732','Arial'],
    ['media/route','利用地图重新规划','方法','分阶段','记忆、导航、规划','#D94732 #007568 #122F42','Arial'],
    ['samples/style','同一色板的两种视觉顺序','动机','对照','配色、对照、视觉顺序','#164576 #0B8271 #E3A442','Microsoft YaHei'],
    ['samples/matrix','质量与时延的色块表格示例','实验','矩阵','示例数据、比较、表格','#173149 #164576 #E3A442 #0B8271','Microsoft YaHei','色块表'],
    ['samples/rules','质量与时延的三线表示例','实验','矩阵','示例数据、比较、表格','#173149 #D9E3EA #164576','Microsoft YaHei','三线表']
  ];
  const files=new Map();
  const rows=entries.map(([name,title,role,layout,tags,colors,font,chart=''])=>{
    const id='example-'+path.basename(name);
    files.set(id,path.join(__dirname,'..',name+'.svg'));
    return {id,title,source:'',role,layout,topics:tags.split('、'),caption:tags,colors,font,chart};
  });
  return {rows,image(id){
    if(!files.has(id))throw Error('未知参考图');
    return preview(files.get(id),'svg+xml');
  }};
}

function load(file,previewDir){
  if(file===undefined&&previewDir===undefined)return examples();
  if(!file||!previewDir||!/\.(csv|json)$/i.test(file))throw Error('请同时提供 CSV 或 JSON 目录文件和预览目录');
  const input=new TextDecoder('utf-8',{fatal:true}).decode(read(file,64*MiB));
  const items=/\.csv$/i.test(file)?globalThis.AtlasCSV.parse(input):JSON.parse(input);
  if(!Array.isArray(items)||!items.length||items.length>50000)throw Error('请提供 1–50000 张参考图');
  const rows=items.map(metadata),ids=new Set(rows.map(row=>row.id));
  if(ids.size!==rows.length)throw Error('参考图 ID 重复');
  const root=path.resolve(previewDir),dir=fs.lstatSync(root);
  if(!dir.isDirectory())throw Error('预览目录不能是链接');
  function image(id){
    if(!ids.has(id))throw Error('未知参考图');
    if(!same(dir,fs.lstatSync(root)))throw Error('预览目录已改变');
    const names=/^local-[a-zA-Z0-9_-]/.test(id)?[id,id.slice(6)]:[id];
    for(const name of names)for(const [ext,type] of Object.entries(formats)){
      const file=path.join(root,name+'.'+ext);
      if(fs.lstatSync(file,{throwIfNoEntry:false}))return preview(file,type,dir);
    }
    throw Error('找不到参考图预览');
  }
  return {rows,image};
}
function palettes(file){
  if(file===undefined)return undefined;
  return JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(read(file,2*MiB)));
}
module.exports={load,palettes};
