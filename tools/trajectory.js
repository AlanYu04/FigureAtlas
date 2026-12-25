#!/usr/bin/env node
'use strict';
const {open,verify}=require('../src/trajectory');
const {diff}=require('../src/layer-edit');
const {validate}=require('../src/scene');
const usage='用法 node tools/trajectory.js verify|list <目录> 或 scene|diff|show <目录> <事件序号> [before|after]';
async function run([command,dir,index,side,...extra]){
  if(!dir||extra.length||!['verify','list','scene','diff','show'].includes(command))throw Error(usage);
  const log=open(dir);
  if(['verify','list'].includes(command)){
    if(index!==undefined)throw Error(usage);
    if(command==='verify')return verify(log);
    return log.events.map(({seq,episode,actor,tool,before,after,undoOf,error,parent})=>({
      seq,episode,actor,tool,failed:!!error,phase:after.phase,revision:after.revision,
      undoOf,parent,axis:before.card?.axis,scene:after.scene,output:after.output
    }));
  }
  if(!/^[1-9]\d*$/.test(index)||side!==undefined&&(command!=='scene'||!['before','after'].includes(side)))throw Error(usage);
  const event=log.events[Number(index)-1];
  if(!event)throw Error('不存在的事件序号');
  if(command==='show')return event;
  function scene(which){
    const key=event[which].scene;
    if(!key)throw Error('这个时间点没有分层画稿');
    return validate(log.get(key));
  }
  return command==='diff'?diff(scene('before'),scene('after')):scene(side??'after');
}
run(process.argv.slice(2)).then(result=>console.log(JSON.stringify(result,null,2))).catch(error=>{
  console.error(error.code?'本地记录不可用 · '+error.code:error instanceof SyntaxError?'无法解析轨迹':error.message);
  process.exitCode=1;
});
