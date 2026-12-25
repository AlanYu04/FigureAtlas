#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const {isDeepStrictEqual:equal}=require('node:util');
const {serve,storage}=require('./board');

const check=value=>{if(!value)throw Error('Invalid reproduction package or feedback');};
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function readFile(file){
  check(fs.lstatSync(file).isFile());
  return fs.readFileSync(file,{flag:fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW});
}

function load(root,offline=false){
  const {version,items}=JSON.parse(readFile(path.join(root,'manifest.json')));
  check(version===1&&Array.isArray(items)&&items.length);
  const ids=new Set(),filenames=new Set();
  const deck=items.map(({id,title,source,number,venue='',role='',note='',fonts=[],type='',frame})=>{
    check(typeof id==='string'&&/^(?!.*\.\.)[\w-][\w.-]{0,99}$/.test(id)&&!filenames.has(id.toLowerCase()));
    filenames.add(id.toLowerCase());
    ids.add(id);
    check(Array.isArray(fonts)&&[title,source,venue,role,note,type,...fonts].every(s=>typeof s==='string')&&
      title.trim()&&['string','number'].includes(typeof number));
    if(frame!==undefined){
      check(Array.isArray(frame)&&frame.length===4&&frame.every(n=>Number.isFinite(n)&&n>=0&&n<=1));
      const [x,y,w,h]=frame;
      check(w>=.1&&h>=.1&&x+w<=1&&y+h<=1);
    }
    const url=new URL(source);
    check(['https:','http:'].includes(url.protocol)&&!url.username&&!url.password);
    return {id,title,source:url.href,number,venue,role,note,fonts,type,frame};
  });
  const dir=path.join(root,'files');
  check(fs.lstatSync(dir).isDirectory());
  const stores={},hashes=[];
  for(const {id} of deck){
    const files=['svg','webp'].map(ext=>path.join(dir,id+'.'+ext));
    function read(){
      check(fs.lstatSync(dir).isDirectory());
      return files.map(readFile);
    }
    const expected=read().map(digest);
    hashes.push(expected);
    // Only the current pair travels to the browser, always as image data.
    if(!offline)stores['/images/'+id]={
      decode(){throw Error('Read only');},
      read(){
        const bytes=read();
        check(equal(bytes.map(digest),expected));
        return ['svg+xml','webp'].map((mime,i)=>'data:image/'+mime+';base64,'+bytes[i].toString('base64'));
      }
    };
  }
  const batch=digest(JSON.stringify([deck,hashes]));
  const template=fs.readFileSync(path.join(__dirname,'../src/reproductions.html'),'utf8');
  const data=JSON.stringify({deck,offline,batch}).replaceAll('<','\\u003c');
  const page=template.replace('<!--PACKAGE-->',()=>data);
  return {page,stores,batch,ids};
}

function feedback(target,{batch,ids}){
  const initial={kind:'reproductions-v1',batch,revision:0,choices:[]};
  function choice({id,action}){
    check(ids.has(id)&&['keep','revise','skip'].includes(action));
    return {id,action};
  }
  const filename='reproductions.json';
  const disk=storage(target,{filename,decode(bytes){
    const saved=JSON.parse(bytes),{revision,choices}=saved;
    check(Number.isSafeInteger(revision)&&Array.isArray(choices)&&revision>=choices.length);
    check(equal(saved,{...initial,revision,choices:choices.map(choice)}));
    return saved;
  }});
  function read(){
    for(const file of [target,path.join(target,filename)]){
      const st=fs.lstatSync(file,{throwIfNoEntry:false});
      if(st)check(!(st.mode&0o077)&&st.uid===process.getuid());
    }
    return disk.read()??initial;
  }
  read();
  return {read,decode(bytes){
    check(bytes.length<=1024);
    const input=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(bytes));
    check(typeof input.batch==='string'&&Number.isSafeInteger(input.revision));
    if(input.action!=='undo')choice(input);
    return input;
  },save(input){
    const state=read();
    if(input.batch!==batch||input.revision!==state.revision)return null;
    const choices=state.choices.slice();
    if(input.action==='undo'){
      if(!choices.length)return {error:'没有可撤销的反馈'};
      choices.pop();
    }else choices.push(choice(input));
    return disk.save({...state,choices});
  }};
}

function writeOffline(root){
  const {page}=load(root,true);
  const temp=path.join(root,'.'+randomUUID()+'.tmp');
  fs.writeFileSync(temp,page,{mode:0o600,flag:'wx'});
  try{fs.renameSync(temp,path.join(root,'index.html'));}
  finally{fs.rmSync(temp,{force:true});}
}

if(require.main===module){
  const args=process.argv.slice(2),offline=args.includes('--offline');
  const [root,target,port='47385',...extra]=args.filter(x=>x!=='--offline');
  check(root&&(offline||target)&&!extra.length&&/^\d{1,5}$/.test(port)&&Number(port)<=65535);
  if(offline)writeOffline(root);
  else{
    const pack=load(root);
    serve(Buffer.from(pack.page),port,{...pack.stores,'/reproductions':feedback(target,pack)});
  }
}
module.exports={load,feedback,writeOffline};
