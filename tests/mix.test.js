'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const Pilot=require('../src/pilot'),Starter=require('../src/starter'),M=require('../src/memory');
const brief='Evidence QA: Query → Retrieve → Rerank → Answer';
const mix={layout:'arc',palette:'studio',font:'Georgia',icons:'field',density:'compact',title:'hide'};

test('mix changes independent dimensions and keeps a distinct alternative',async()=>{
  const request={brief,starter:'press',mix},before=structuredClone(request);
  const run=await Pilot.run(request);
  a.deepEqual(request,before);
  a.deepEqual(run.style.mix,mix);
  a.deepEqual(run.style.colors,Starter.list[2].colors);
  a.equal(run.style.font,'Georgia');
  a.equal(run.style.palette,'studio');
  a.equal(run.style.starter,'field');
  a.deepEqual(run.candidates.map(c=>c.layout),['arc','flow']);
  a.equal(run.style.title,'hide');
  a.equal(run.style.density,'compact');
  a.equal(run.story.steps[0].icon,'atlas-query');
  const only=await Pilot.run({brief,starter:'press',mix:{icons:'studio'}});
  a.equal(only.style.palette,'press');
  a.equal(only.style.font,'Georgia');
  const first=M.remember(null,only.candidates[1]);
  const repeated=await Pilot.run({brief,memory:first});
  const second=M.remember(first,repeated.candidates[0]);
  a.deepEqual(second.entries[0].mix,{palette:'press',icons:'studio'});
  a.deepEqual(only.style.mix,{icons:'studio'});
  a.equal((await Pilot.run({brief,mix:{icons:'studio'}})).style.palette,'field');
  a.deepEqual(await Pilot.run({brief,mix:{}}),await Pilot.run({brief}));
});
test('invalid settings, topology and hidden required words fail before review',async()=>{
  const agents={outline:()=>a.fail(),evaluate:()=>a.fail()};
  for(const value of [null,false,[],42,'press',{css:'x'},JSON.parse('{"__proto__":"press"}'),
    {font:'Comic Sans'},{layout:'grid'},{icons:'file:'},{palette:['press']},{density:100},{title:true}]){
    await a.rejects(Pilot.run({brief,mix:value},agents),/画风/);
  }
  for(const parallel of ['yes',1,null,true])await a.rejects(Pilot.run({brief,parallel},agents),/并行/);
  await a.rejects(Pilot.run({brief,mix,required:['Evidence']}),/指定原文/);
  await a.rejects(Pilot.run({steps:['A','B','C'],parallel:true},agents),/并行/);
  await a.rejects(Pilot.run({steps:[{label:'A',detail:'x'.repeat(25)},'B','C']},agents),/说明/);
  await a.rejects(Pilot.run({brief},{...agents,outline:()=>({title:'QA',steps:[{label:'A',detail:'100%'},'B','C']})}),/数值/);
});
test('keep explicit branch semantics and visible detail in the story',async()=>{
  const steps=['Draft',{label:'Review',detail:'  Text boxes  '},'Check','Choose'];
  const run=await Pilot.run({steps,parallel:true,required:['boxes'],mix});
  a.equal(run.story.parallel,true);
  for(const c of run.candidates){
    a.equal(c.issues,0);
    a.doesNotMatch(AtlasScene.svg(c.scene),/data-name="Title"/);
  }
  a.equal(run.story.steps[1].detail,'Text boxes');
  a.equal((await Pilot.run({steps,parallel:false})).story.parallel,undefined);
});
test('only accepted mixes carry settings forward, retaining edits and actual chosen layout',async()=>{
  const r=await Pilot.run({brief,mix}),d=r.candidates[1];
  d.scene.font='Arial';
  AtlasScene.walk(d.scene.nodes,n=>{if(n.name==='Accent 1')n.fill='#c02938';});
  const memory=M.remember(null,d);
  const again=await Pilot.run({brief,memory});
  a.equal(again.candidates[0].layout,d.layout);
  a.equal(again.style.font,'Arial');
  a.equal(again.style.colors[0],'#c02938');
  a.equal(again.style.starter,'field');
  a.equal(again.style.palette,'studio');
  a.equal(again.style.density,'compact');
  a.equal(again.style.title,'hide');
  a.equal(again.style.mix,undefined);
  a.equal((await Pilot.run({brief,role:'动机',memory})).style.density,undefined);
  const next=await Pilot.run({brief,memory,starter:'press',mix:{title:'show'}});
  a.equal(next.style.title,'show');
  a.equal(next.style.starter,'press');
  a.deepEqual(next.style.colors,Starter.list[1].colors);
  a.doesNotMatch(JSON.stringify(memory),/Evidence QA|Text boxes/);
  memory.entries[0].mix.extra='private';
  a.throws(()=>M.learn({memory}),/画风/);
});
test('CLI keeps validated selections and passes accepted choices through to a new task',t=>{
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-mix-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  const invoke=(args,task)=>{
    const result=spawnSync(process.execPath,[require.resolve('../tools/create'),...args],
      {cwd,input:JSON.stringify(task),encoding:'utf8'});
    a.equal(result.status,0,result.stderr);
  };
  const read=file=>JSON.parse(fs.readFileSync(path.join(cwd,file),'utf8'));
  invoke(['-','drafts','--style','studio'],{brief,starter:'field',mix,private:'secret'});
  for(const file of ['drafts/run.json','drafts/A/proposal.json']){
    const data=read(file);
    a.deepEqual(data.style.mix,mix);
    a.doesNotMatch(JSON.stringify(data),/secret/);
  }
  a.doesNotMatch(fs.readFileSync(path.join(cwd,'drafts/index.html'),'utf8'),/Evidence QA/);
  invoke(['accept','drafts/B','memory.json']);
  invoke(['-','again','--memory','memory.json'],{brief});
  a.equal(read('again/run.json').style.starter,'field');
  a.equal(read('again/run.json').style.title,'hide');
  a.equal(read('again/run.json').candidates[0].layout,read('drafts/run.json').candidates[1].layout);
});

test('partial settings preserve other dimensions and the accepted geometry across tasks',async()=>{
  function geometry(scene){
    const result=[];
    AtlasScene.walk(scene.nodes,n=>{
      if(n.name==='Printer mark'||/^(Label |Connector |Index |Deck |Inner rim |Accent )/.test(n.name))
        result.push([n.name,n.type,n.x,n.y,n.w,n.h,n.d]);
    });
    return result;
  }
  const original=await Pilot.run({brief});
  for(const selection of [{font:'Georgia'},{palette:'press'},{layout:'fold'},
    {icons:'field',palette:'field'},{icons:'studio'},{title:'hide'},{density:'compact'}]){
    const run=await Pilot.run({brief,mix:selection});
    const chosen=run.candidates[0];
    if(selection.font||selection.palette&&!selection.icons)
      a.deepEqual(geometry(chosen.scene),geometry(original.candidates[0].scene));
    if(selection.layout)
      a.deepEqual(geometry(chosen.scene),geometry(AtlasCompose.draw(original.story,original.style,selection.layout)));
    const memory=M.remember(null,chosen);
    const next=await Pilot.run({brief,memory});
    a.equal(next.candidates[0].layout,chosen.layout);
    a.equal(next.style.font,run.style.font);
    a.equal(next.style.starter,run.style.starter);
    a.deepEqual(geometry(next.candidates[0].scene),geometry(chosen.scene),JSON.stringify(selection));
  }
});
