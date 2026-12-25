#!/usr/bin/env node
'use strict';
// Serve a single trusted, self-contained board. Client data never becomes markup or a path.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {randomUUID}=require('node:crypto');
const limit=2*1024*1024;
const text=x=>typeof x==='string'&&x.length<=16000&&x.isWellFormed()&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(x);
function valid(value,depth=0){
  if(depth>9)return false;
  if(typeof value==='string')return text(value)&&!/(?:data\s*:\s*(?:image|audio|video|application)\/|;base64,|[A-Za-z0-9+/]{500,})/i.test(value);
  if(Array.isArray(value))return value.length<=5000&&value.every(x=>valid(x,depth+1));
  if(value&&typeof value==='object')return Object.entries(value).every(([k,v])=>
    !/^(?:image|pixels|thumbnail|base64|blob|__proto__|prototype|constructor)$/i.test(k)&&
    k.length<=120&&text(k)&&valid(v,depth+1));
  return value===null||typeof value==='boolean'||Number.isFinite(value);
}
function parse(bytes){
  const s=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(bytes));
  if(!valid(s)||s?.version!==1||s.confirmed!==true||s.kind!=='figureatlas-selection'||![s.purpose,s.brief,s.notes].every(text)||
     !Array.isArray(s.items)||!s.items.length||!s.items.every(i=>i&&text(i.id)&&i.id.trim()&&['mine','papers','elements','style','custom'].includes(i.kind)&&
       [i.title,i.kind,i.note??'',i.suggestion??''].every(text)&&Array.isArray(i.aspects)&&i.aspects.length&&
       (!i.aspects.includes('整图')||i.aspects.length===1&&i.kind!=='custom')&&
       i.aspects.every(a=>['构图','配色','角色','叙事','线条','字体','内容','用图标','标注','反馈','留白','主体','整图'].includes(a)))||new Set(s.items.map(i=>String(i.id))).size!==s.items.length)
    throw Error('Invalid selection');
  return s;
}

function parseProfile(bytes){
  const Author=globalThis.AtlasAuthor||require('../src/picker/author');
  const profile=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(bytes));
  if(!valid(profile)||!Author.validate(profile))throw Error('Invalid profile');
  return profile;
}

function storage(target,{filename,decode,snapshots=false}){
  target=path.resolve(target);
  fs.mkdirSync(target,{recursive:true,mode:0o700});
  const original=fs.lstatSync(target);
  if(!original.isDirectory()||(original.mode&0o022))throw Error('Use a dedicated, non-shared directory');
  const dir=fs.realpathSync(target),latest=path.join(dir,filename);
  function read(){
    const current=fs.lstatSync(dir);
    if(original.ino!==current.ino||original.dev!==current.dev||!current.isDirectory())throw Error('Directory changed');
    const st=fs.lstatSync(latest,{throwIfNoEntry:false});
    if(!st)return null;
    if(!st.isFile()||st.nlink!==1||st.size>limit)throw Error('Unsafe selection');
    const fd=fs.openSync(latest,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
    try{
      const opened=fs.fstatSync(fd);
      if(opened.dev!==st.dev||opened.ino!==st.ino||opened.size>limit)throw Error('Selection changed');
      return decode(fs.readFileSync(fd));
    }finally{fs.closeSync(fd);}
  }
  function save(record){
    // Validate the old file and compare revisions before replacing it, with no await in between.
    const previous=read();
    if(!snapshots){
      if((previous?.revision??0)!==record.revision)return null;
      record={...record,revision:record.revision+1};
      if(!Number.isSafeInteger(record.revision))throw Error('Revision overflow');
    }
    const bytes=JSON.stringify(record);
    if(Buffer.byteLength(bytes)>limit)throw Error('Selection too large');
    const name=snapshots?'selection-'+Date.now()+'-'+randomUUID()+'.json':'profile-'+randomUUID();
    const draft=path.join(dir,'.'+name+'.tmp');
    fs.writeFileSync(draft,bytes,{mode:0o600,flag:'wx'});
    try{
      if(snapshots)fs.copyFileSync(draft,path.join(dir,name),fs.constants.COPYFILE_EXCL);
      fs.renameSync(draft,latest);
    }finally{fs.rmSync(draft,{force:true});}
    return snapshots?{snapshot:name}:{revision:record.revision};
  }
  if(snapshots)read();
  return {read,save,decode};
}

function main(){
  const [file,target,port='0',...rest]=process.argv.slice(2);
  if(!file||!target||rest.length||!/^\d{1,5}$/.test(port)||Number(port)>65535||!file.endsWith('.html')||
     !fs.lstatSync(file).isFile())throw Error('Invalid arguments');
  const page=fs.readFileSync(file);
  const selections=storage(target,{filename:'selection.json',decode:parse,snapshots:true});
  const profiles=storage(target,{filename:'profile.json',decode:parseProfile});
  serve(page,port,{'/profile':profiles,'/selection':selections});
}

function serve(page,port,stores){
  const server=http.createServer({requestTimeout:15000,headersTimeout:10000},async(req,res)=>{
    const address=server.address();
    if(!address){res.destroy();return;}
    const host='127.0.0.1:'+address.port,origin='http://'+host,h=req.headers;
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    function json(status,value){
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify(value));
    }
    const fail=(code,error)=>json(code,{error});
    const home=req.url==='/'||(Object.hasOwn(stores,'/pick')&&req.url==='/?style');
    const top=home&&req.method==='GET'&&h['sec-fetch-mode']==='navigate'&&h['sec-fetch-dest']==='document';
    if(h.host!==host||req.headersDistinct.host?.length!==1||(h.origin!==undefined&&h.origin!==origin)||
       (!top&&h['sec-fetch-site']&&!['same-origin','none'].includes(h['sec-fetch-site'])))return fail(403,'仅允许本机同源访问');
    if(home&&req.method==='GET'){
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
      return res.end(page);
    }
    const route=req.url.split('?')[0];
    const store=Object.hasOwn(stores,route)&&(route===req.url||route==='/pick'&&/^\/pick\?revision=\d+$/.test(req.url))?stores[route]:null;
    if(!store)return fail(404,'未找到');
    if(route!=='/selection'&&h.origin!==origin&&h['sec-fetch-site']!=='same-origin')return fail(403,'请从本机选图页访问');
    try{
      if(req.method==='GET')return json(200,await store.read(req.url));
      if(req.method!=='POST')return fail(405,'不支持此方法');
      if(h.origin!==origin)return fail(403,'请从本机选图页提交');
      if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(h['content-type']||'')||h['content-encoding'])
        return fail(415,'仅接受 UTF-8 JSON');
      const parts=[];
      let size=0;
      if(+h['content-length']>limit)return fail(413,'记录超过 2 MiB');
      for await(const chunk of req){
        if((size+=chunk.length)>limit)return fail(413,'记录超过 2 MiB');
        parts.push(chunk);
      }
      let record;
      try{record=store.decode(Buffer.concat(parts));}catch{return fail(400,'记录格式错误，禁止上传图片');}
      const saved=await store.save(record);
      if(!saved)return fail(409,'记录已在其他页面更新，请刷新后再试');
      if(saved.error)return fail(400,saved.error);
      return json(200,{ok:true,...saved});
    }catch{return fail(500,'无法安全读写记录，请检查保存目录和原文件');}
  });
  server.on('error',()=>{console.error('监听失败，请检查端口');process.exitCode=1;});
  server.listen(Number(port),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'));
}

if(module.parent)module.exports={serve,storage,valid};
else try{main();}catch{
  console.error('用法 node tools/board.js <独立页.html> <专用目录> [端口]。请检查路径、权限及已有选择记录。');
  process.exitCode=1;
}
