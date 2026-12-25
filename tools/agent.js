#!/usr/bin/env node
'use strict';
// Talk to a local agent through stdin and loopback only. Never read the surrounding project.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {randomUUID,createHash}=require('node:crypto');
const {serve,storage,valid}=require('./board'),{session,empty,facets}=require('../src/picker/session');
const Pilot=require('../src/export/pilot'),PPTX=require('../src/export/pptx'),Scene=require('../src/craft/scene');
const {isAsset,checkId}=require('../src/craft/materials');
const {guided,axes}=require('../src/picker/guided');
const usage='node tools/agent.js start <私有目录> [端口 [目录.csv 预览目录 [人工记录.csv]]]\n'+
  'node tools/agent.js migrate <旧会话目录> <新空目录> <旧目录.csv|json> <新目录.csv|json> <预览目录>\n'+
  'node tools/agent.js learn|suggest|ask|tune|refine|finish|remember|note|confirm|withdraw|status|wait http://127.0.0.1:端口/\nnode tools/agent.js tags';
const check=(value,message=usage)=>{if(!value)throw Error(message);};
const decode=bytes=>{
  const value=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(bytes));
  check(valid(value)&&value&&Object.getPrototypeOf(value)===Object.prototype,'请检查 JSON');
  return value;
};
const only=(x,keys)=>Object.keys(x).every(k=>keys.includes(k));
function deliver(dir,task,draft){
  const {scene,issues}=draft;
  const files={'figure.svg':Scene.svg(scene),'figure.pptx':PPTX.encode(scene),
    'figure.scene.json':JSON.stringify(scene),'task.json':JSON.stringify(task,null,2),
    'review.json':JSON.stringify({issues,rounds:draft.rounds},null,2)};
  if(scene.notices?.length)files['notices.txt']=scene.notices.join('\n\n');
  const name='draft-'+randomUUID(),folder=path.join(dir,name);
  fs.mkdirSync(folder,{mode:0o700});
  for(const [file,data] of Object.entries(files))
    fs.writeFileSync(path.join(folder,file),data,{mode:0o600,flag:'wx'});
  return name;
}
const libraryKey=rows=>createHash('sha256').update(JSON.stringify(rows.map(x=>[x.id,x.title]))).digest('hex');
function sessionStore(target,libraryId){
  return storage(target,{filename:'session.json',decode:bytes=>{
    const s=decode(bytes);
    check(s.version===1&&Number.isSafeInteger(s.revision)&&s.revision>0&&s.libraryId===libraryId,
      '会话版本或图库不匹配。扩库时请先用 migrate 迁移到新目录');
    return s;
  }});
}

// Keep the currently selected export usable. Historical exports remain in the original studio.
function copyExport(source,dir,name){
  check(/^draft-[a-f0-9-]{36}$/.test(name),'无法识别原导出目录');
  const from=path.join(source,name),to=path.join(dir,name);
  check(fs.lstatSync(from).isDirectory(),'原导出目录不可用');
  fs.mkdirSync(to,{mode:0o700});
  for(const file of ['figure.svg','figure.pptx','figure.scene.json','task.json','review.json','notices.txt']){
    const src=path.join(from,file),st=fs.lstatSync(src,{throwIfNoEntry:false});
    if(!st&&file==='notices.txt')continue;
    check(st?.isFile()&&st.nlink===1,'原导出文件缺失或不安全');
    const fd=fs.openSync(src,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
    try{
      const opened=fs.fstatSync(fd);
      check(st.dev===opened.dev&&st.ino===opened.ino,'原导出文件已改变');
      fs.writeFileSync(path.join(to,file),fs.readFileSync(fd),{mode:0o600,flag:'wx'});
    }finally{fs.closeSync(fd);}
  }
}
function migrate(args){
  check(args.length===5&&args.every(Boolean));
  const [source,target,previous,catalog,previews]=args;
  check(fs.lstatSync(source).isDirectory(),'旧会话目录不可用');
  const {load}=require('./library');
  const old=load(previous,previews).rows;
  const store=sessionStore(source,libraryKey(old)),state=store.read();
  const object=v=>v&&Object.getPrototypeOf(v)===Object.prototype;
  const ids=new Set(old.map(row=>row.id));
  const assetId=v=>v.axis==='palette'?checkId(v.id):v.axis==='font'?globalThis.AtlasStarter.list.some(f=>'font-'+f.id===v.id):
    v.axis==='icons'&&globalThis.AtlasVectors.get(v.id)?.nativeReady;
  const validCard=v=>v&&(isAsset(v.axis)?assetId(v):ids.has(v.id)&&['style','layout','colors'].includes(v.axis));
  const validVotes=(votes,test=validCard)=>Array.isArray(votes)&&votes.every(v=>test(v)&&['keep','skip'].includes(v.choice));
  const job=state?.job;
  const currentCard=job?.guide?v=>v&&axes.includes(v.axis)&&job.guide.deck[v.axis]?.some(c=>c.id===v.id):validCard;
  check(object(state?.profiles)&&Object.entries(state.profiles).every(([role,p])=>
    Pilot.roles.includes(role)&&object(p)&&validVotes(p.votes)&&Array.isArray(p.prefer)&&Array.isArray(p.avoid))&&
    object(job)&&Pilot.roles.includes(job.task?.role)&&validVotes(job.votes,currentCard)&&Array.isArray(job.nav)&&
    (!job.guide||job.learn||validVotes(job.guide.votes,currentCard))&&
    ['references','saved','drafts','chosen','exhausted'].includes(job.phase)&&
    (job.phase!=='references'||currentCard(job.card))&&
    (job.phase!=='saved'||job.learn===true)&&
    (!job.learn||Array.isArray(job.axes)&&job.axes.length>0&&job.axes.every(a=>job.guide?axes.includes(a):isAsset(a)||['style','layout','colors'].includes(a)))&&
    (!['drafts','chosen','exhausted'].includes(job.phase)||Array.isArray(job.tasks)&&Number.isInteger(job.index)&&object(job.tasks[job.index]))&&
    (job.phase!=='chosen'||typeof job.output==='string'),'旧会话内容或版本不受支持');
  const rows=load(catalog,previews).rows;
  const titles=new Map(rows.map(r=>[r.id,r.title]));
  check(old.every(r=>titles.get(r.id)===r.title),'新图库缺少旧记录，或同一 ID 的题名已改变');
  const libraryId=libraryKey(rows);
  check(state.libraryId!==libraryId,'图库标识未变，可直接复用旧会话');
  const origin=fs.realpathSync(source),base=fs.realpathSync(path.dirname(path.resolve(target)));
  const dest=path.join(base,path.basename(path.resolve(target)));
  check(!dest.startsWith(origin+path.sep)&&dest!==origin,'目标必须独立于旧会话目录');
  const current=fs.lstatSync(dest,{throwIfNoEntry:false});
  check(!current||(current.isDirectory()&&!(current.mode&0o022)&&!fs.readdirSync(dest).length),
    '请选择新的空目录');
  // Publish a complete directory atomically. A nonempty destination cannot be replaced.
  const stage=fs.mkdtempSync(path.join(base,'.atlas-migrate-'));
  try{
    if(job.phase==='chosen')copyExport(origin,stage,job.output);
    fs.writeFileSync(path.join(stage,'session.json'),JSON.stringify({...state,libraryId}),{mode:0o600,flag:'wx'});
    sessionStore(stage,libraryId).read();
    check(store.read()?.revision===state.revision,'请先停用旧会话，再迁移');
    fs.renameSync(stage,dest);
  }catch(error){
    fs.rmSync(stage,{recursive:true,force:true});
    throw error;
  }
  console.log(JSON.stringify({previous:old.length,library:rows.length,revision:state.revision,phase:job.phase}));
}
function start(args){
  const [target,port='0',catalog,previews,history]=args;
  check(target&&[1,2,4,5].includes(args.length)&&/^\d{1,5}$/.test(port)&&Number(port)<=65535);
  const library=require('./library').load(catalog,previews);
  const palettes=require('./library').palettes(process.env.FIGUREATLAS_PALETTES);
  library.examples=!catalog;
  const manual=history?globalThis.AtlasCSV.parse(fs.readFileSync(history,'utf8')):[];
  const app=guided(session(library,manual,palettes),library,manual,palettes);
  const libraryId=libraryKey(library.rows),store=sessionStore(target,libraryId);
  const dir=fs.realpathSync(target);
  let state=store.read()||{...empty(),libraryId},card,current,busy=false;
  const traceDir=process.env.FIGUREATLAS_TRACE_DIR;
  const trace=traceDir?require('../src/export/trajectory').sessionTrace(traceDir,dir,state):null;
  const view=(s,draft)=>({...app.view(s,draft),...(trace?.active?{recording:true}:{})});
  const status=()=>({...app.status(state),...(trace?{recording:trace.active,
    confirmed:!!state.job?.output&&trace.confirmed(state.job.output)}:{})});
  const render=async s=>{
    const j=s.job;
    if(!j?.tasks)return;
    return (await Pilot.run(j.tasks[j.index])).candidates[0];
  };
  function save(input,picking){
    if(busy||input.revision!==state.revision)return null;
    if(picking&&!!input.recording!==!!trace?.active)return null;
    busy=true;
    return commit(input,picking).finally(()=>{busy=false;});
  }
  async function commit(input,picking){
    const note=options=>trace?.record(input,state,current,options);
    const fail=error=>{note({error});return {error};};
    if(picking&&input.action==='display'){
      if(!trace?.active||!['references','drafts'].includes(state.job?.phase)||!card.image)return {error:'当前没有可见候选'};
      if(!trace.noted('display',state.revision))note();
      return {revision:state.revision};
    }
    if(!picking&&input.command==='note'){
      if(!trace?.active)return {error:'本次会话未开启轨迹记录'};
      const {text,revision}=input.data;
      if(revision!==state.revision||!['drafts','chosen','references'].includes(state.job?.phase)||
        typeof text!=='string'||!text.trim()||text.length>300||/[\r\n]/.test(text))return fail('请绑定当前版本，只提交一条简短改图意见');
      note();
      return status();
    }
    if(!picking&&['confirm','withdraw'].includes(input.command)){
      if(!trace?.active)return {error:'本次会话未开启轨迹记录'};
      if(state.job?.phase!=='chosen'||!state.job.output||input.data.output!==state.job.output)
        return fail('只能确认或撤回当前选定的导出版本');
      if(trace.confirmed(state.job.output)!==(input.command==='confirm'))note();
      return status();
    }
    if(!picking&&input.command==='suggest'){
      let result;
      try{result=app.suggest(state,input.data);}catch(err){return fail(err.message);}
      note({result});
      return result;
    }
    const next=structuredClone(state);
    delete next.trace;
    try{
      if(picking)app.act(next,input.action);
      else if(input.command==='finish'){
        check(next.job?.guide&&next.job.learn,'请先打开逐类筛选');
        app.act(next,'finish');
      }
      else if(input.command==='remember')app.remember(next,input.data);
      else if(input.command==='learn')app.learn(next,input.data);
      else if(input.command==='tune')app.tune(next,input.data);
      else await app.ask(next,input.data,input.command==='refine');
    }catch(err){return fail(err.message);}
    let draft,preview;
    try{draft=await render(next);preview=view(next,draft);}
    catch{ return fail('生成预览失败'); }
    if(next.job?.guide&&!valid(JSON.parse(JSON.stringify(next))))return {error:'素材元数据无法安全保存，已保留上次进度'};
    if(next.job.phase==='chosen'&&input.command!=='remember'){
      if((store.read()?.revision??0)!==state.revision)return null;
      try{next.job.output=deliver(dir,next.job.tasks[next.job.index],draft);}
      catch{return fail('导出未完成，请检查本机目录');}
    }
    note({next,draft});
    let ok;
    try{ok=store.save(next);}finally{trace?.finish(!!ok);}
    if(!ok)return null;
    next.revision=preview.revision=ok.revision;
    if(trace?.active)preview.recording=true;
    state=next;card=preview;current=draft;
    return picking?card:status();
  }
  const pick={
    decode(bytes){
      const v=decode(bytes);
      check(only(v,['revision','action','recording'])&&(v.recording===undefined||typeof v.recording==='boolean')&&(axes.some(a=>v.action==='focus-'+a)||['skip','keep','finish','more','undo','unavailable','display'].includes(v.action)));
      return v;
    },
    read(url){return url==='/pick?revision='+state.revision?{unchanged:true,...(trace?.active?{recording:true}:{})}:card;},
    save:v=>save(v,true)
  };
  const agent={
    decode(bytes){
      const v=decode(bytes);
      check(only(v,['revision','command','data'])&&(['finish','remember'].includes(v.command)||['ask','refine','tune','learn','suggest','note','confirm','withdraw'].includes(v.command))&&v.data&&Object.getPrototypeOf(v.data)===Object.prototype&&
        (v.data.resume===undefined||typeof v.data.resume==='boolean')&&
        only(v.data,v.command==='finish'?[]:v.command==='remember'?['output','axes']:v.command==='note'?['text','revision']:['confirm','withdraw'].includes(v.command)?['output']:v.command==='suggest'?['role','keywords','labels']:v.command==='learn'?['role','count','keywords','prefer','avoid','axes','perAxis','resume','brief','operations','iconUses']:
          v.command==='tune'?['mix','keywords','prefer','avoid']:['task','count','keywords','prefer','avoid','feedback']));
      return v;
    },
    read:status,save:v=>save(v,false)
  };
  return render(state).then(draft=>{
    current=draft;card=view(state,draft);
    serve(Buffer.from(require('./picker')()),port,{'/pick':pick,'/agent':agent});
  });
}
async function read(stream){
  const chunks=[];
  let n=0;
  for await(const chunk of stream){
    check((n+=chunk.length)<=512*1024,'任务或摘要超过 512 KiB');
    chunks.push(chunk);
  }
  return decode(Buffer.concat(chunks));
}
async function api(port,body){
  const host='127.0.0.1:'+port;
  const res=await new Promise((resolve,reject)=>{
    const req=http.request({hostname:'127.0.0.1',port,path:'/agent',method:body?'POST':'GET',
      headers:{host,origin:'http://'+host,'content-type':'application/json'},
      signal:AbortSignal.timeout(15000),agent:false},resolve);
    req.on('error',reject);
    req.end(body?JSON.stringify(body):undefined);
  });
  if(res.statusCode===409){res.destroy();throw Error('已有人更新，请重读 status');}
  const info=await read(res);
  check(!info.error,info.error);
  check(res.statusCode===200&&Number.isSafeInteger(info.revision),'本机服务未接受请求');
  return info;
}
async function main(){
  const [command,...args]=process.argv.slice(2);
  if(command==='migrate')return migrate(args);
  if(command==='start')return start(args);
  if(command==='tags')return console.log(JSON.stringify(facets,null,2));
  const port=Number(/^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})\/?$/.exec(args[0])?.[1]);
  check(args.length===1&&port&&port<=65535&&['finish','remember','ask','refine','tune','learn','suggest','note','confirm','withdraw','status','wait'].includes(command));
  let info=await api(port);
  if(['finish','remember','ask','tune','refine','learn','suggest','note','confirm','withdraw'].includes(command)){
    const data=command==='finish'?{}:await read(process.stdin);
    info=await api(port,{command,data,revision:info.revision});
  }else if(command==='wait'){
    while(['drafts','references'].includes(info.phase)){
      await new Promise(resolve=>setTimeout(resolve,1000));
      info=await api(port);
    }
  }
  console.log(JSON.stringify({...info,url:'http://127.0.0.1:'+port+'/'},null,2));
}
main().catch(err=>{
  console.error(err.code?'本地服务或文件不可用 · '+err.code:err instanceof SyntaxError?'请检查 JSON':err.message);
  process.exitCode=1;
});
