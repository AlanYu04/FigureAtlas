#!/usr/bin/env node
'use strict';
// Local coordinator. The teacher receives observations and sends explicit actions.
// The grader and the immutable scene corpus stay on the coordinator's side.
const fs=require('node:fs'),path=require('node:path'),{isDeepStrictEqual:equal}=require('node:util');
const S=require('../src/scene'),{edit}=require('../src/layer-edit'),{reviews}=require('../src/team');
const {open,verify}=require('../src/trajectory'),{hash}=require('../src/practice-env');
const cases=require('../src/expert-missions');
const accent='#67347A';
const check=(ok,message='Invalid expert request')=>{if(!ok)throw Error(message);};
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
function labels(scene){
  const text=[];
  S.walk(scene.nodes,n=>{if(n.type==='text')text.push(n);});
  return text;
}
function assignment(root,number){
  check(Number.isInteger(number)&&number>=1&&number<=cases.length);
  const [id,first,from,to,second,highlight]=cases[number-1];
  const folder=path.join(root,'FigureAtlas-500');
  const meta=read(path.join(folder,'manifest.json')).items.find(m=>m.id===id);
  const initial=S.validate(read(path.join(folder,'files',id+'.scene.json')));
  check(meta?.split==='development'&&hash(initial)===meta.sceneHash,'Invalid or held-out example');
  const match=value=>{
    const matches=labels(initial).filter(n=>n.text===value);
    check(matches.length===1,'Ambiguous assignment '+id);
    return matches[0].name;
  };
  const intermediate=edit(initial,match(from),'text',to);
  const expected=edit(intermediate,match(highlight),'fill',accent);
  check(!equal(intermediate,initial)&&!equal(expected,intermediate));
  check(!Object.values(reviews(expected)).flat().length,'Layout issues in expected edit');
  const prompts=[first+' 仅改一个文字层，其余不变。',second+' 仅把该文字层的填充色改为 '+accent+'，保留先前修改和其余图层。'];
  return {number,id,initial,intermediate,expected,prompts,dir:path.join(root,'expert',id)};
}
function grade(task,scene){
  if(equal(scene,task.expected))return 2;
  return equal(scene,task.intermediate)?1:0;
}
function observation(task,scene,stage,revision){
  return {case:task.number,id:task.id,revision,stage,instruction:task.prompts[stage],
    labels:labels(scene).map(({text,fill,x,y},i)=>[i,text,fill,Math.round(x),Math.round(y)])};
}
function state(task,log){
  const last=log?.events.at(-1);
  const scene=last?log.get(last.after.scene):task.initial;
  return {scene,stage:last?.progress??0,revision:last?.seq??0};
}
function view(task){
  const log=fs.existsSync(task.dir)?open(task.dir):null;
  const {scene,stage,revision}=state(task,log);
  return stage===2?{case:task.number,complete:true}:observation(task,scene,stage,revision);
}
function act(task,teacher,proposal){
  const {number,id}=task;
  check(Array.isArray(proposal)&&proposal.length===5);
  const [num,rev,index,key,value]=proposal;
  check(num===number&&Number.isSafeInteger(rev)&&Number.isSafeInteger(index)&&index>=0);
  check(['text','fill'].includes(key)&&typeof value==='string'&&value.length<=250&&!/[\r\n]/.test(value));
  const log=open(task.dir,'edit');
  const {scene,stage,revision}=state(task,log);
  check(rev===revision&&revision<12&&stage<2,'Stale or finished assignment '+id);
  check(!revision||log.events[0].teacher===teacher,'Teacher changed');
  const node=labels(scene)[index];
  check(node,'Unknown text layer');
  let after=scene,error;
  try{after=edit(scene,node.name,key,value);}catch(err){error=err.message;}
  // Require the intermediate state before crediting the second request.
  const progress=grade(task,after)===stage+1?stage+1:stage;
  const issues=Object.values(reviews(after)).flat();
  // Identity is a claim from the runner. Replay checks the edits, not the caller.
  const event={episode:log.meta.id,actor:'cli',teacher,source:'editor-submission',
    training:false,case:number,id,instruction:task.prompts[stage],stage,
    observation:observation(task,scene,stage,revision),observationKind:'reconstructed-state',tool:'edit',
    args:{name:node.name,key,value},error,progress,issues,
    before:{scene:log.put(scene)},after:{scene:log.put(after)}};
  log.append(event);
  return {case:number,revision:revision+1,progress,issues,error,complete:progress===2,
    observation:progress===2?undefined:observation(task,after,progress,revision+1),
    next:progress===stage?'请检查动作和当前场景，必要时先撤销误改。':task.prompts[progress]};
}
async function audit(task){
  if(!fs.existsSync(task.dir))return {id:task.id,status:'pending',steps:0};
  const log=open(task.dir);
  await verify(log);
  let scene=task.initial,stage=0,misses=0;
  for(const e of log.events){
    const legacy=e.actor==='model'&&e.source==='agent-demonstration';
    check((legacy||e.actor==='cli'&&e.source==='editor-submission')&&e.teacher===log.events[0].teacher&&
      e.training===false&&e.episode===log.meta.id&&e.tool==='edit');
    check(e.id===task.id&&e.case===task.number&&e.stage===stage&&stage<2&&e.before.scene===hash(scene));
    check(e.instruction===task.prompts[stage]&&equal(observation(task,scene,stage,e.seq-1),e.observation));
    check(labels(scene).some(n=>n.name===e.args.name)&&['text','fill'].includes(e.args.key));
    scene=log.get(e.after.scene);
    if(grade(task,scene)===stage+1)stage++;else misses++;
    check(e.progress===stage&&equal(e.issues,Object.values(reviews(scene)).flat()));
  }
  return {id:task.id,teacher:log.events[0]?.teacher,steps:log.events.length,misses,status:stage===2?'verified':'incomplete'};
}
async function main([command,root,...args]){
  check(root&&fs.statSync(root).isDirectory());
  if(command==='view'&&args.length)return args.map(n=>view(assignment(root,Number(n))));
  if(command==='act'){
    check(args.length===1&&/^[\w-]{1,64}$/.test(args[0]));
    const proposals=read(0);
    check(Array.isArray(proposals)&&proposals.length<=cases.length&&new Set(proposals.map(p=>p[0])).size===proposals.length);
    return proposals.map(p=>act(assignment(root,p[0]),args[0],p));
  }
  check(command==='audit');
  const rows=[];
  for(let i=1;i<=cases.length;i++)rows.push(await audit(assignment(root,i)));
  return {training:false,verified:rows.filter(r=>r.status==='verified').length,
    attempts:rows.filter(r=>r.steps>0).length,steps:rows.reduce((s,r)=>s+r.steps,0),
    misses:rows.reduce((s,r)=>s+(r.misses||0),0),rows};
}
if(require.main===module)main(process.argv.slice(2)).then(s=>console.log(JSON.stringify(s)))
  .catch(err=>{console.error(err.message);process.exitCode=1;});
module.exports={assignment,view,act,audit};
