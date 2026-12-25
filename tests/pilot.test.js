'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../src/export/pilot'),S=require('../src/craft/scene'),M=require('../src/picker/memory');
const brief='Forest survey: Satellite images → Read the map → Visit by boat';
const role='方法';
test('offline draft reuses literal claims, suggests two geometries and learns a manual choice',async()=>{
  const run=await P.run({brief,role});
  a.deepEqual(run.story.steps.map(x=>x.label),['Satellite images','Read the map','Visit by boat']);
  a.deepEqual(run.story.steps.map(x=>x.icon),['fluent-satellite','fluent-world-map','fluent-sailboat']);
  a.equal(run.candidates.length,2);
  a.equal(run.approval,'pending');
  a.notEqual(run.candidates[0].layout,run.candidates[1].layout);
  a.equal(run.candidates[0].issues,0);
  a.ok(run.candidates[0].scene.notices.length>0);
  const pick=run.candidates[1],memory=M.remember(null,pick);
  const next=await P.run({brief:'森林巡查：标记森林，绘制地图，沿河行船',role,memory});
  a.equal(next.candidates[0].layout,pick.layout);
  a.equal(next.style.examples,1);
  a.doesNotMatch(JSON.stringify(next),/Forest survey|Visit by boat/);
});
test('offline protocol rejects missing content and invalid claims without network',async()=>{
  for(const req of [{brief:'only a heading'},{brief,required:['phantom']},{brief,role:'foo'},
    {title:'X',steps:['X','Y']},{brief,steps:[{label:'y',icon:'missing'},'b','c']}]){
    await a.rejects(P.run(req));
  }
  const x=await P.run({brief:'Observe 3.5 mm. Compare 4 mm. Log the difference.',required:['3.5 mm']});
  a.equal(x.story.steps[0].label,'Observe 3.5 mm');
});
test('only opt-in council receives aggregate style; it cannot replace the original with new numbers',async()=>{
  let calls=[];
  const secret='PRIVATE ROW';
  const request={role,brief:'Follow three stars',preference:{rows:[{id:'1',title:secret,role,colors:'#123456'}],votes:[{id:'1',choice:'keep'}]}};
  const outline=async task=>{calls.push(task);return {title:'Survey',steps:['Star','Sun','Moon'].map(label=>({label}))};};
  const evaluate=async task=>{calls.push(task);return {index:1,reviews:[{role:'taste',choice:1,reason:'angle'}]};};
  const run=await P.run(request,{outline,evaluate});
  a.equal(calls.length,2);
  a.ok(!JSON.stringify(calls).includes(secret));
  a.equal(run.index,1);a.equal(run.mode,'models');
  a.equal(S.validate(run.candidates[1].scene).version,1);
  await a.rejects(P.run(request,{outline:async()=>({title:'Gain 50%',steps:['a','b','c']}),evaluate}));
});
