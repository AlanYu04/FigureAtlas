// Explicit online option. Only a new task, aggregate style and schematic summaries leave the machine.
'use strict';
const {transport}=require('./director');
const S=require('./scene'),V=require('./vectors'),art=require('./starter-icons');
const layouts=['arc','flow','fold'];
const prompts={
  outline:'Outline a scientific illustration in the language of brief. Return {"title":"...","steps":[{"label":"...","icon":"..."}]}. Write a title of at most 60 characters and 3 to 5 ordered steps with single-line labels of at most 34 characters. Include each required phrase verbatim in a single label or the title. Only use supplied facts and numbers, preserve uncertainty and never invent results or causation. Optional icon is a concrete noun or an exact bundled icon ID.',
  composition:'Assess reading order, hierarchy, spacing and legibility using only the canvas size and text boxes [x,y,width,height,fontSize].',
  fidelity:'Check whether each story communicates the brief accurately, including required phrases and direction of relationships. Flag unsupported claims.',
  taste:'Compare the layouts with the ordered layout preferences and intended purpose. Consider how well each arrangement suits the content.'
};
const critics=['composition','fidelity','taste'];
// Optional constrained decoding for providers that support strict JSON Schema.
const voteFormat={
  type:'json_schema',
  json_schema:{name:'review',strict:true,schema:{
    type:'object',additionalProperties:false,required:['choice','reason'],
    properties:{choice:{type:'integer',enum:[0,1]},reason:{type:'string',minLength:1,maxLength:240}}
  }}
};
function line(value,max){
  return typeof value==='string'&&value.length<=max&&value.trim()&&value.isWellFormed()&&!/[\x00-\x1f\u2028\u2029]/.test(value);
}
function task({brief,role,required=[],style={}}){
  if(typeof brief!=='string'||!brief.trim()||brief.length>6000||!brief.isWellFormed()||
     !['动机','方法','宣传首图','实验'].includes(role)||!Array.isArray(required)||
     required.length>100||!required.every(v=>line(v,60)))throw Error('请检查绘图任务、用途和必留文字');
  const summary={};
  if(Array.isArray(style.colors))summary.colors=style.colors.filter(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c)).slice(0,8);
  if(Array.isArray(style.layouts))summary.layouts=style.layouts.filter(x=>layouts.includes(x)).slice(0,3);
  if(['Georgia','Arial','Chalkboard SE'].includes(style.font))summary.font=style.font;
  if(Number.isFinite(style.aspect)&&style.aspect>0&&style.aspect<=12)summary.aspect=style.aspect;
  if(Number.isFinite(style.whitespace)&&style.whitespace>=0&&style.whitespace<=1)summary.whitespace=style.whitespace;
  return {brief,role,required,style:summary};
}
function cleanStory(input){
  if(!line(input?.title,60)||!Array.isArray(input.steps)||input.steps.length<3||input.steps.length>5||
     !input.steps.every(step=>line(step?.label,34)))throw Error('请核对标题和 3 至 5 个步骤的长度');
  return {title:input.title,steps:input.steps.map(({label,icon})=>{
    // Unrecognised IDs must not resolve to unrelated substrings (fluent-map → maple leaf).
    const key=line(icon,64)?icon.trim():'';
    if(/^atlas-/i.test(key))return art.has(key)?{label,icon:key}:{label};
    const item=key&&(/^(?:fluent|lucide|flat|research|tabler)-/i.test(key)?V.get(key.toLowerCase()):V.search(key,'',true)[0]);
    return item?.nativeReady?{label,icon:item.id}:{label};
  })};
}
function compact({story,layout,scene,issues}){
  if(!layouts.includes(layout)||!Number.isSafeInteger(issues)||issues<0)throw Error('候选稿无效');
  S.validate(scene);
  const boxes=[];
  S.walk(scene.nodes,n=>{
    if(n.type==='text'&&boxes.length<20)boxes.push([n.x,n.y,n.w,n.h,n.size]);
  });
  const content=cleanStory(story);
  if(story.parallel===true)content.parallel=true;
  story.steps.forEach(({detail},i)=>{
    if(line(detail,24))content.steps[i].detail=detail.trim();
  });
  return {story:content,layout,issues,canvas:[scene.width,scene.height],boxes};
}
function create(config){
  const send=transport(config);
  async function outline(request){
    const input=task(request);
    const story=cleanStory(await send('outline',input,prompts.outline));
    const labels=[story.title,...story.steps.map(x=>x.label)];
    if(!input.required.every(term=>labels.some(x=>x.includes(term))))throw Error('规划稿缺少必留文字');
    const numbers=text=>text.match(/[-−+]?\d+(?:\.\d+)?%?/g)||[];
    const allowed=new Set(numbers([input.brief,...input.required].join(' ')));
    if(numbers(labels.join(' ')).some(n=>!allowed.has(n)))throw Error('规划稿出现任务未提供的数字');
    return story;
  }
  async function evaluate(request){
    if(!Array.isArray(request.candidates)||request.candidates.length!==2)throw Error('需要两张候选稿');
    const candidates=request.candidates.map(compact);
    const input={...task(request),candidates};
    const reviews=await Promise.all(critics.map(async role=>{
      const prompt=prompts[role]+(candidates[0].story.parallel?
        ' Middle steps are independent branches from the first step and converge at the last.':'')+
        ' Use only supplied summaries. Return {"choice":0,"reason":"..."}. Pick index 0 or 1. Give a concrete reason in the language of brief in one line under 240 characters. On a tie prefer index 0.';
      const reply=await send(role,input,prompt,config.jsonSchema===true?voteFormat:undefined);
      if(![0,1].includes(reply?.choice)||!line(reply.reason,240))throw Error('评审投票格式有误 · '+role);
      return {role,choice:reply.choice,reason:reply.reason};
    }));
    const majority=reviews.filter(x=>x.choice===1).length>=2?1:0;
    const [a,b]=candidates;
    const index=a.issues===b.issues?majority:Number(a.issues>b.issues);
    return {index,reviews,majority};
  }
  return {outline,evaluate};
}
function fromEnv(){
  const {ATLAS_CHAT_URL:url,ATLAS_API_KEY:key,ATLAS_MODEL:model}=process.env;
  const models=Object.fromEntries(Object.keys(prompts).map(k=>[k,process.env['ATLAS_'+k.toUpperCase()+'_MODEL']]));
  return create({url,key,model,models,jsonSchema:process.env.ATLAS_JSON_SCHEMA==='1'});
}
module.exports={create,fromEnv};
