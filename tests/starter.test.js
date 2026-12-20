'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const Starter=require('../src/starter'),Pilot=require('../src/pilot'),Memory=require('../src/memory');
const brief='Survey: Read the map → Sail by boat → Record the forest';
const presets=[
  ['field','Chalkboard SE',['arc','fold'],'Accent 1'],
  ['press','Georgia',['flow','arc'],'Inner rim 1'],
  ['studio','Arial',['fold','flow'],'Deck 1']
];
test('a starter is explicit, immutable and checked before calling a model',async()=>{
  a.deepEqual(Starter.list.map(s=>s.id),presets.map(x=>x[0]));
  const prior=Memory.learn(),snapshot=structuredClone(prior);
  const v=Starter.apply(prior,'field');
  v.colors[0]='#000000';
  a.deepEqual(prior,snapshot);
  a.equal(Starter.list[0].colors[0],'#075F5B');
  for(const starter of ['__proto__','',null,1]){
    await a.rejects(Pilot.run({brief,starter},{outline:()=>a.fail()}),/起始风格/);
  }
  const standard=await Pilot.run({brief});
  a.equal(standard.style.starter,undefined);
  a.ok(standard.candidates[0].scene.nodes.some(n=>n.name==='Printer mark'));
});
for(const [starter,font,layouts,decoration] of presets){
  test(starter+' preserves the story and supports both editable layouts and author memory',async()=>{
    const run=await Pilot.run({brief,starter});
    a.deepEqual(run.candidates.map(c=>c.layout),layouts);
    a.equal(run.approval,'pending');
    for(const c of run.candidates){
      a.equal(c.scene.font,font);
      a.equal(c.issues,0);
      const names=new Set();
      globalThis.AtlasScene.walk(c.scene.nodes,n=>{a.ok(!names.has(n.name));names.add(n.name);});
      for(const name of [decoration,'Icon 2 · fluent-sailboat','Label 3'])a.ok(names.has(name));
      const memory=Memory.remember(null,c);
      const personal=await Pilot.run({brief,memory});
      a.equal(personal.candidates[0].layout,c.layout);
      a.equal(personal.style.font,font);
      a.equal(personal.style.examples,1);
      a.equal(personal.style.starter,undefined);
      a.deepEqual(personal.story,run.story);
    }
  });
}
test('CLI style wins for this request only and is recorded in run.json',t=>{
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-style-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  const invoke=id=>spawnSync(process.execPath,[require.resolve('../tools/create'),'-','out','--style',id],
    {cwd,input:JSON.stringify({brief,starter:'field'}),encoding:'utf8'});
  a.equal(invoke('nope').status,1);
  a.deepEqual(fs.readdirSync(cwd),[]);
  const result=invoke('studio');
  a.equal(result.status,0,result.stderr);
  const trace=JSON.parse(fs.readFileSync(path.join(cwd,'out/run.json'),'utf8'));
  a.equal(trace.style.starter,'studio');
  a.equal(trace.style.font,'Arial');
  a.deepEqual(trace.candidates.map(c=>c.layout),['fold','flow']);
});
test('illustrated starters keep the subjects through edits, catalog overrides and a second task',async()=>{
  const S=require('../src/scene');
  const sets=[
    ['Evidence QA',['Query','Retrieve','Rerank','Answer'],['query','retrieve','rerank','answer']],
    ['绘图',['任务描述','选材','规划','作者'],['brief','picks','planner','author']],
    ['校对',['提纲','分层绘制','评审','保存偏好'],['outline','layers','review','memory']]
  ];
  for(const [starter] of presets)for(const [title,steps,icons] of sets){
    const run=await Pilot.run({title,steps,starter});
    a.deepEqual(run.story.steps.map(s=>s.icon),icons.map(id=>'atlas-'+id));
    for(const draft of run.candidates){
      const svg=S.svg(draft.scene);
      a.doesNotMatch(svg,/<image|<script|href=|<foreignObject/);
      a.equal(draft.issues,0);
      for(const id of icons)a.ok(svg.includes(' · atlas-'+id+'"'));
      const row=Memory.remember(null,draft).entries[0];
      a.deepEqual(row.colors,run.style.colors.map(c=>c.toLowerCase()));
      a.deepEqual(row.pairs.map(p=>p.icon),icons.map(id=>'atlas-'+id));
    }
  }
  const data={title:'Test',steps:[{label:'Query',icon:'lucide-search'},'Retrieve','Answer']};
  const hand=await Pilot.run({...data,starter:'press'});
  a.equal(hand.story.steps[0].icon,'lucide-search');
  const memory=Memory.remember(null,hand.candidates[0]);
  const again=await Pilot.run({title:'Test',steps:['Query','Retrieve','Answer'],memory});
  a.deepEqual(again.story,hand.story);
  const icon=d=>d.scene.nodes.find(n=>n.name==='Step 2').children.at(-1);
  const inks=d=>icon(d).children.map(n=>[n.fill,n.stroke]);
  a.deepEqual(inks(again.candidates[0]),inks(hand.candidates[0]));
  await a.rejects(Pilot.run({title:'A',steps:['B','C',{label:'D',icon:'atlas-__proto__'}]}),/图标/);
});
