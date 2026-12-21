'use strict';
// Build only from the four pinned data archives. No package code is executed.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {tmpdir} = require('node:os');
const assert = require('node:assert/strict');
const root = path.join(__dirname,'..');
const read = file => fs.readFileSync(file,'utf8').trim();
const license = name => read(path.join(root,'licenses',name+'.txt'));

function extract(file, digest, dir) {
  const data = fs.readFileSync(file);
  assert.equal(createHash('sha256').update(data).digest('hex'),digest);
  fs.mkdirSync(dir);
  execFileSync('tar',['xzf','-', '-C',dir],{input:data});
}

function build(temp) {
  extract(process.argv[2],'d87c47325f0b2ac3ad2d6f056889da32b8f1216eafe4ed6534bc02786effe8cc',path.join(temp,'lucide'));
  extract(process.argv[3],'7d064769dee690815f823bc5bcc511d957198caf9f5edd8dd9c1aa48a6aeb175',path.join(temp,'flat'));
  const flat = JSON.parse(read(path.join(temp,'flat/package/icons.json')));
  extract(process.argv[4],'8a240158e3270b4eccbe6ce5c50c01f1d2aade54f67deea86b49362802c6c022',path.join(temp,'tabler'));
  extract(process.argv[5],'e52a26bddb5bd716536d521d217f70e0b7570b54726bc7dcb261cf5055e5e558',path.join(temp,'icons8'));
  const tabler=JSON.parse(read(path.join(temp,'tabler/package/tabler-nodes-outline.json')));
  const color=JSON.parse(read(path.join(temp,'icons8/package/icons.json')));
  const original=JSON.parse(read(path.join(__dirname,'research-icons.json')));
  const notices = {
    research:'Original icons. Copyright (c) FigureAtlas contributors.',
    tabler:'@tabler/icons 3.34.1\n'+license('tabler'),
    flat:'Icons8 Flat Color Icons via @iconify-json/flat-color-icons 1.2.0\n'+license('icons8'),
    fluent:'Microsoft Fluent Emoji Flat via @iconify-json/fluent-emoji-flat 1.2.6\n'+license('microsoft'),
    lucide:'lucide-static 0.468.0\n'+license('lucide')+'\n'+license('feather')
  };
  const entries = [], seen = new Set();
  let source,category;
  const lines=['vector-list.txt','vector-extended.txt'].flatMap(file=>read(path.join(__dirname,file)).split(/\r?\n/));
  for(const [key,[words]] of Object.entries(original)){
    lines.push(words.includes(',实验,')?'[research 实验与指标]':'[research 智能体与工具]',key+':'+words);
  }
  for(const line of lines){
    if(line.startsWith('[')){
      [,source,category]=/^\[(lucide|fluent|tabler|flat|research) ([^\]]+)\]$/.exec(line);
      continue;
    }
    const [key,words]=line.split(':');
    assert.match(key,/^[a-z0-9-]+$/);
    const [name,...tags]=words.split(',');
    const id=source+'-'+key;
    let body;
    if(source==='lucide'){
      const raw=read(path.join(temp,'lucide/package/icons',key+'.svg'));
      assert.match(raw,/viewBox="0 0 24 24"/);
      body=raw.match(/<svg[^>]*>([\s\S]+)<\/svg>/)[1].trim().replace(/>\s+</g,'><');
    } else if(source==='research'){
      body=original[key][1];
    } else if(source==='tabler'){
      body=tabler[key].map(([tag,attrs])=>'<'+tag+Object.entries(attrs).map(([k,v])=>' '+k+'="'+v+'"').join('')+'/>').join('');
    } else if(source==='flat'){
      const icon=color.icons[key];
      assert.equal(icon.width ?? color.width,48);
      assert.equal(icon.height ?? color.height,48);
      assert(!icon.rotate && !icon.hFlip && !icon.vFlip);
      body=icon.body;
    } else {
      const icon=flat.icons[key];
      assert.equal(icon.width ?? flat.width,32);
      assert.equal(icon.height ?? flat.height,key==='swan'?33:32);
      assert(!icon.rotate && !icon.hFlip && !icon.vFlip);
      body=icon.body;
      if(key==='teacher') body=body.replace(/<defs>.*?<\/defs>/g,'').replace(/ (clip-path|filter)="url\(#[\w-]+\)"/g,'');
      if(key==='student'){
        const shape=body.match(/<path id="[\w-]+"[^>]+\/>/)[0].replace(/ id="[\w-]+"/,'');
        body=body.replace(/<defs>.*?<\/defs>/g,'').replace(/ id="[\w-]+"/g,'').replace(/<use href="#[\w-]+"\/>/g,shape);
      }
    }
    // Strict subset of passive geometry. No CSS, URLs, scripts, identifiers or references.
    const remainder=body.replace(/<\/?(?:g|path|rect|circle|ellipse|line|polyline|polygon)(?: (?:d|x|y|x1|x2|y1|y2|cx|cy|r|rx|ry|width|height|points|fill|fill-rule|clip-rule|opacity)="[a-zA-Z0-9 .,#\-\+]+")*\s*\/?>/g,'');
    assert.equal(remainder,'',id+' '+remainder.slice(0,100));
    const geometry=body.replace(/ (?:fill|stroke|opacity)="[^"]*"/g,'');
    assert(body && !seen.has(geometry) && !seen.has(id),id);
    seen.add(geometry);seen.add(id);
    const aliases=(source==='lucide'||source==='tabler')?['图标 线稿 outline icon']:
      source==='fluent'?['卡通 彩色 插画 emoji cartoon']:['彩色 图标 插画 color icon'];
    if(category==='动物伙伴')aliases.push('动物 萌宠 animal mascot');
    if(category==='情绪与反馈')aliases.push('表情 emotion feedback');
    if(category==='手势与动作')aliases.push('手势 gesture');
    if(category==='卡通角色')aliases.push('卡通人物 角色 character');
    if(key==='bear'||key==='teddy-bear')aliases.push('卡通小熊 动物伙伴 动物 animal');
    entries.push([source,id,name,category,[key,...tags,...aliases].join(' '),body]);
  }
  const output=['// Generated by tools/build-vectors.js. See docs/VECTORS.md and licenses/.','('+install.toString()+')(',JSON.stringify(notices)+', [',entries.map(row=>JSON.stringify(row)).join(',\n'),']);',''].join('\n');
  assert(!/<\/script/i.test(output));
  fs.writeFileSync(path.join(root,'src','vectors.js'),output);
}

function install(notices, entries) {
  'use strict';
  const items=Object.freeze(entries.map(([source,id,name,category,tags,body])=>{
    const size=(source==='lucide'||source==='tabler')?24:source==='flat'?48:32;
    const attrs=size===24?' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"':'';
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+(id==='fluent-swan'?33:size)+'"'+attrs+'><metadata>'+notices[source]+'</metadata>'+body+'</svg>';
    // The native template converter currently rejects opacity and even-odd fills.
    const nativeReady=!/ (?:fill-rule="evenodd"|opacity=)/.test(body);
    return Object.freeze({id,name,category,tags,svg,nativeReady});
  }));
  const byId=new Map(items.map(item=>[item.id,item]));
  const normalize=s=>String(s).normalize('NFKC').toLowerCase().replace(/\ufe0f/g,'').replace(/[-_\s]+/g,' ').trim();
  const wholeWord=w=>/^[a-z]+$/.test(w)||w==='可训练'||w==='喜欢';
  const keywords=items.map(x=>' '+normalize([x.name,x.tags,x.category,x.id].join(' '))+' ');
  function search(query='',category='',nativeOnly=false){
    const q=normalize(query);
    const words=q.split(' ').map(w=>wholeWord(w)?' '+w+' ':w);
    const exact=[], partial=[];
    for(const [i,item] of items.entries()){
      if(nativeOnly && !item.nativeReady)continue;
      if(category && category!=='all' && category!==item.category)continue;
      if(!words.every(w=>keywords[i].includes(w)))continue;
      const direct=q && (q===item.name || q===normalize(item.id) || q===normalize(item.id.slice(item.id.indexOf('-')+1)));
      (direct?exact:partial).push(item);
    }
    return exact.concat(partial);
  }
  const api=Object.freeze({items,search,get:id=>byId.get(id)});
  globalThis.AtlasVectors=api;
  if(typeof module!=='undefined' && module.exports)module.exports=api;
}

const temp=fs.mkdtempSync(path.join(tmpdir(),'atlas-icons-'));
try {build(temp);} finally {fs.rmSync(temp,{recursive:true,force:true});}
