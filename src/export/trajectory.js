'use strict';
// Private, immutable event log. No model API, raw browser payload or chat history.
const fs=require('node:fs'),path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const Scene=require('../craft/scene'),{edit}=require('./layer-edit');
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const check=(ok,why='轨迹缺失、损坏或与会话不一致')=>{if(!ok)throw Error(why);};
const eventFile=n=>'event-'+String(n).padStart(9,'0')+'.json';
const blobFile=key=>{
  check(typeof key==='string'&&/^[0-9a-f]{64}$/.test(key));
  return key+'.json';
};

// Each trace directory belongs to a single local writer. Publish complete files only.
function open(target,mode,owner){
  if(mode)fs.mkdirSync(target,{recursive:true,mode:0o700});
  const origin=fs.lstatSync(target);
  check(origin.isDirectory()&&!(origin.mode&0o077),'请使用独立的 0700 私有轨迹目录');
  const root=fs.realpathSync(target);
  function file(name){
    const st=fs.lstatSync(root);
    check(st.isDirectory()&&st.ino===origin.ino&&st.dev===origin.dev);
    return path.join(root,name);
  }
  function read(name){
    const fd=fs.openSync(file(name),fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
    try{
      const st=fs.fstatSync(fd);
      check(st.isFile()&&st.nlink===1&&!(st.mode&0o077)&&st.size<=32*1024*1024);
      return JSON.parse(fs.readFileSync(fd,'utf8'));
    }finally{fs.closeSync(fd);}
  }
  function publish(name,value,replace=false){
    const bytes=JSON.stringify(value);
    check(Buffer.byteLength(bytes)<=32*1024*1024,'单条轨迹过大');
    const temp=file('.tmp-'+randomUUID());
    fs.writeFileSync(temp,bytes,{mode:0o600,flag:'wx',flush:true});
    if(replace)fs.renameSync(temp,file(name));
    else try{fs.linkSync(temp,file(name));}finally{fs.unlinkSync(temp);}
  }
  const names=fs.readdirSync(root);
  if(mode){
    // A crash between link and unlink leaves two names for a fully written file.
    for(const name of names.filter(n=>/^\.tmp-[0-9a-f-]{36}$/.test(n))){
      const tmp=fs.lstatSync(file(name));
      if(!tmp.isFile()||tmp.nlink!==2)continue;
      const linked=names.some(n=>{
        if(!/^(?:event-\d{9}|trace|[a-f0-9]{64})\.json$/.test(n))return false;
        const st=fs.lstatSync(file(n),{throwIfNoEntry:false});
        return st?.ino===tmp.ino&&st.dev===tmp.dev;
      });
      if(linked)fs.unlinkSync(file(name));
    }
    if(!names.length)publish('trace.json',{version:1,id:randomUUID(),mode,owner,training:false});
  }
  const meta=read('trace.json');
  check(meta.version===1&&['edit','session'].includes(meta.mode)&&meta.training===false);
  if(mode){
    check(meta.mode===mode&&meta.owner===owner,'请选择同一任务的原轨迹目录，或指定新空目录');
    if(!names.includes('.gitignore'))fs.writeFileSync(file('.gitignore'),'*\n',{flag:'wx',mode:0o600});
  }
  function get(key){
    const value=read(blobFile(key));
    check(digest(value)===key);
    return value;
  }
  function put(value){
    const key=digest(value),name=blobFile(key);
    if(fs.lstatSync(file(name),{throwIfNoEntry:false}))get(key);
    else publish(name,value);
    return key;
  }
  const events=[],keys=[];
  function load(key,write){
    const e=get(key),seq=events.length+1;
    check(e.seq===seq&&e.trace===meta.id&&e.previous===(keys.at(-1)??null));
    if(write){
      publish(eventFile(seq),{key});
      publish('trace.json',{...meta,head:{seq,key}},true);
    }
    keys.push(key);events.push(e);
  }
  for(const name of names.filter(n=>/^event-.*\.json$/.test(n)).sort()){
    check(name===eventFile(events.length+1));
    load(read(name).key,false);
  }
  // Reject a missing tail, including a lost withdrawal that would revive a confirmation.
  if(meta.head)check(keys[meta.head.seq-1]===meta.head.key);
  function prepare(event){
    const seq=events.length+1;
    const key=put({...event,seq,trace:meta.id,previous:keys.at(-1)??null,time:new Date().toISOString()});
    return {id:meta.id,seq,key};
  }
  function commit(pointer){
    check(pointer.id===meta.id&&Number.isSafeInteger(pointer.seq)&&pointer.seq>0);
    if(events.length<pointer.seq)load(pointer.key,true);
    else check(keys[pointer.seq-1]===pointer.key);
  }
  const append=e=>commit(prepare(e));
  return {meta,events,get,put,commit,prepare,append};
}

function recordEdit({dir,before,after,action,error}){
  const log=open(dir,'edit');
  const source=log.put(before),result=log.put(after);
  const parent=log.events.findLast(e=>e.after.scene===source);
  const branch=parent??log.events.findLast(e=>e.before.scene===source);
  log.append({episode:branch?.episode??randomUUID(),parent:parent?.seq??null,
    actor:'cli',tool:'edit',args:action,error,before:{scene:source},after:{scene:result}});
}

// Only record fields consumed by the tool. Reference pixels stay in the original catalog.
function observe(log,state,draft){
  const j=state.job;
  const base={revision:state.revision,phase:j?.phase??'idle',library:state.libraryId};
  if(!j)return base;
  const ref=j.phase==='references'?j.card:undefined;
  const result={...base,role:j.task.role,keywords:j.keywords,
    ...(ref?{card:{id:ref.id,axis:ref.axis,position:j.votes.length+1,reasons:ref.reasons}}:{})};
  if(draft)Object.assign(result,{scene:log.put(draft.scene),task:j.tasks[j.index],
    position:j.index+1,issues:draft.issues,output:j.output});
  return result;
}
function ranking(result){
  const ids=items=>items.map(({id})=>id);
  return {layouts:ids(result.layouts),palettes:ids(result.palettes),fonts:ids(result.fonts),
    icons:result.icons.map(r=>ids(r.options))};
}
function sessionTrace(target,dir,state){
  const log=open(target,'session',digest(dir));
  // The session store is the commit point. Recover a pending event after a process exit.
  if(state.trace?.id===log.meta.id)log.commit(state.trace);
  const last=log.events.at(-1);
  check(!last||last.after.revision===state.revision,'会话曾在未记录时变化，请使用新轨迹目录');
  // A newly enabled trace starts at the next new task, never an existing private draft.
  let active=!state.job||state.trace?.id===log.meta.id;
  const stack=[];
  function track(e){
    if(e.error)return;
    if(['learn','ask','refine'].includes(e.tool))stack.length=0;
    if(e.actor==='picker'&&e.tool!=='display'&&e.tool!=='unavailable'){
      if(e.tool==='undo')stack.pop();
      else stack.push(e.seq);
    }
  }
  log.events.forEach(track);
  let pending;
  function record(input,prev,oldDraft,{next,draft,error,result}={}){
    if(pending)throw Error('轨迹提交中断，请重启服务');
    const data=input.data??{},tool=input.action??input.command;
    const fresh=!!next&&(tool==='ask'||(tool==='learn'&&data.resume!==true));
    if(!active&&!fresh)return;
    const before=active?observe(log,prev,oldDraft):{revision:prev.revision,phase:'unrecorded'};
    const prior=log.events.at(-1);
    const episode=fresh||!prior?randomUUID():prior.episode;
    const after=next?{...observe(log,next,draft),revision:prev.revision+1}:before;
    const event={episode,actor:input.action?'picker':'agent',tool,before,after};
    if(fresh&&tool==='ask'&&prev.job?.learn&&before.role===after.role)event.referencesFrom=prior?.episode;
    if(error)event.error=error;
    else{
      if(input.data){
        const {count,axes,resume,keywords,labels,prefer,avoid,role,feedback,output}=data;
        event.args={count,axes,resume:typeof resume==='boolean'?resume:undefined,keywords,labels,prefer,avoid,role,output,
          feedback:typeof feedback==='string'?feedback.slice(0,600):undefined};
        if(next&&['ask','refine','tune'].includes(tool))event.args.task=next.job.task;
      }
      if(tool==='note'){
        event.args={text:data.text};
        if(before.task?.mix)event.suggestedMix=require('./feedback').suggest(data.text,before.task.mix);
      }
      if(result)event.ranking=ranking(result);
      if(tool==='undo'){
        event.undoOf=stack.at(-1)??null;
        if(before.output&&confirmed(before.output))event.revokes=before.output;
      }
    }
    if(next){
      pending=log.prepare(event);
      next.trace=pending;
    }else log.append(event);
  }
  function finish(saved){
    if(!pending)return;
    if(saved){log.commit(pending);track(log.events.at(-1));active=true;}
    pending=null;
  }
  function noted(tool,revision){
    return log.events.some(e=>!e.error&&e.tool===tool&&e.before.revision===revision);
  }
  function confirmed(output){
    return log.events.findLast(e=>!e.error&&(e.revokes===output||
      (['confirm','withdraw'].includes(e.tool)&&e.after.output===output)))?.tool==='confirm';
  }
  return {record,finish,noted,confirmed,get active(){return active;}};
}

async function verify(log){
  const {events,get,meta}=log,seen=new Set();
  let edits=0,renders=0,errors=0,previous;
  for(const e of events){
    const {before,after}=e;
    if(e.error)errors++;
    if(meta.mode==='edit'){
      const {name,key,value}=e.args;
      const input=Scene.validate(get(before.scene));
      let actual=input,error;
      try{actual=edit(input,name,key,value);}catch(err){error=err.message;}
      check(error===e.error&&digest(actual)===after.scene);
      Scene.validate(get(after.scene));edits++;
    }else{
      if(previous)check(previous.revision===before.revision&&previous.scene===before.scene&&
        previous.phase===before.phase&&previous.output===before.output);
      for(const s of [before,after]){
        if(!s.scene||seen.has(s.scene))continue;
        Scene.validate(get(s.scene));
        const {candidates}=await require('./pilot').run(s.task);
        check(digest(candidates[0].scene)===s.scene,'重绘与已存场景不符，事件 '+e.seq);
        seen.add(s.scene);renders++;
      }
      previous=after;
    }
  }
  return {mode:meta.mode,events:events.length,episodes:new Set(events.map(e=>e.episode)).size,
    edits,renders,errors,training:false};
}
module.exports={open,recordEdit,sessionTrace,verify};
