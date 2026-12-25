'use strict';
const {createHash}=require('node:crypto'),{isDeepStrictEqual:equal}=require('node:util');
const {walk,validate}=require('./scene'),{edit}=require('./layer-edit');
const hash=scene=>createHash('sha256').update(JSON.stringify(scene)).digest('hex');

// Never give the policy the batch, grader or action history. Only send reset/step results.
function environment(batch,id){
  const task=batch.tasks.find(t=>t.id===id);
  if(!task||batch.version!==1||batch.constraint!=='only_target_property'||!Object.hasOwn(batch.scenes,task.base))
    throw Error('未知修复任务');
  const expected=structuredClone(validate(batch.scenes[task.base]));
  const {goal,damage}=structuredClone(task);
  const initial=edit(expected,damage.name,damage.key,damage.value);
  if(hash(initial)!==task.start||equal(expected,initial)||!equal(edit(initial,goal.name,goal.key,goal.value),expected))
    throw Error('任务起点或目标不一致');
  const field={text:'文字',fill:'填充色',stroke:'描边色'}[damage.key];
  let matches=0;
  walk(initial.nodes,n=>{if(n[damage.key]===damage.value)matches++;});
  if(!field||matches!==1)throw Error('需要唯一可定位的目标');
  const instruction='找到'+field+'为「'+damage.value+'」的图层，将其'+field+'改为「'+goal.value+'」，其他内容保持不变。';
  let scene=initial,steps=[];
  function reset(){
    scene=initial;steps=[];
    return structuredClone({scene,instruction,constraint:batch.constraint});
  }
  function step(input){
    const {name,key,value}=input??{};
    // Keep the original state after a failed tool call, so the policy can retry.
    const action={name:typeof name==='string'?name:null,key:typeof key==='string'?key:null,
      value:typeof value==='string'?value:null};
    let error;
    try{scene=edit(scene,action.name,action.key,action.value);}catch(e){error=e.message;}
    steps.push({action,after:hash(scene),...(error?{error}:{})});
    return {scene:structuredClone(scene),error};
  }
  function grade(){
    const masked=structuredClone(scene);
    let targetCorrect=false;
    walk(masked.nodes,n=>{
      if(n.name===goal.name){
        targetCorrect=n[goal.key]===goal.value;
        n[goal.key]=goal.value;
      }
    });
    return {steps:steps.length,reward:Number(equal(scene,expected)),targetCorrect,othersUnchanged:equal(masked,expected)};
  }
  return {reset,step,grade,history:()=>structuredClone(steps)};
}
module.exports={environment,hash};
