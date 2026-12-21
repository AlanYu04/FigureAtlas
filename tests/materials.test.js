'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {empty,session}=require('../src/session'),Pilot=require('../src/pilot');
const {catalogue}=require('../src/materials'),Mix=require('../src/board-mix');
const {load,palettes}=require('../tools/library'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const samples=load();
const sample={id:'pal-brown',tone:'暖色',role:'方法',background:'#fff9f0',text:'#102130',
  accent:'#97561b',series:['#97561b','#256699','#2f664f','#874044'],representativeId:'private'};
const task={role:'方法',title:'模型',steps:['机器人','冻结','训练']};

test('material inputs are isolated, allowlisted, and safe to use as a specimen',t=>{
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-scheme-'));
  t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
  const file=path.join(folder,'index.json'),link=path.join(folder,'fake.json');
  fs.writeFileSync(file,JSON.stringify([sample]));
  fs.symlinkSync(file,link);
  a.throws(()=>palettes(link));
  const m=catalogue(palettes(file));
  a.equal(m.counts.palette,1);
  a.equal(m.describe('palette',sample.id).representativeId,undefined);
  for(const change of [{text:'#fffaf3'},{tone:'<script>'},{accent:'#abcdef'},{series:['#97561b','#97561B']},
    {series:['#97561b','<svg>']},{id:'../asset'},{role:'mystery'}])a.throws(()=>catalogue([{...sample,...change}]));
  a.throws(()=>catalogue([sample,sample]));
  a.throws(()=>catalogue([]));
  a.throws(()=>catalogue({}));
});

test('read-only recommendations include matching layouts and never confuse trainable and frozen weights',()=>{
  const app=session(samples,[],[sample]),s=empty(),before=structuredClone(s);
  const info=app.suggest(s,{keywords:['智能体'],labels:['训练','不可训练','解冻','多智能体','工具调用','火焰','小熊','无匹配代号xyz']});
  a.deepEqual(s,before);
  a.ok(info.layouts.length>0);
  a.equal(info.palettes[0].id,sample.id);
  a.equal(info.fonts.length,3);
  a.deepEqual(info.icons.slice(0,5).map(x=>x.options[0].id),
    ['lucide-flame','lucide-snowflake','lucide-flame','research-agent-team','research-tool-call']);
  a.ok(info.icons[0].options.every(v=>!v.id.includes('snowflake')));
  a.ok(info.icons.at(-2).options.some(v=>v.id==='fluent-bear'));
  a.deepEqual(info.icons.at(-1).options,[]);
  a.doesNotMatch(JSON.stringify(info),/base64|private/);
  a.throws(()=>app.suggest(s,{role:'other'}));
});

test('explicit material votes survive undo, resume, editing, scene export and board reimport',async()=>{
  const app=session(samples,[],[sample]),s=empty();
  app.learn(s,{role:'方法',keywords:['火焰'],axes:['palette','icons','font'],count:3,prefer:['Georgia']});
  a.equal(app.view(s).axis,'palette');
  a.deepEqual(app.view(s).colors,sample.series);
  app.act(s,'keep');
  const card=structuredClone(s.job.card);
  a.equal(card.axis,'icons');
  app.act(s,'skip');app.act(s,'undo');
  a.deepEqual(s.job.card,card);
  app.act(s,'skip');
  a.equal(app.view(s).title,'Georgia');
  app.act(s,'keep');
  a.equal(s.job.phase,'saved');
  app.learn(s,{resume:true,axes:['icons'],count:4});
  a.equal(s.job.card.id,'fluent-fire');
  app.act(s,'keep');
  const restored=JSON.parse(JSON.stringify(s));
  const kept=app.status(restored).picks;
  a.deepEqual(kept.map(v=>v.axis),['palette','font','icons']);
  a.equal(app.suggest(restored,{labels:['火焰']}).icons[0].options[0].id,'fluent-fire');
  a.equal(app.status(restored).profiles['实验'].scheme,undefined);
  await app.ask(restored,{task});
  const first=restored.job.tasks[0];
  a.equal(first.steps[2].icon,'fluent-fire');
  a.equal(first.steps[1].icon,'lucide-snowflake');
  a.equal(first.mix.font,'Georgia');
  a.deepEqual(first.scheme,Pilot.scheme(sample));
  for(const parallel of [true,false]){
    const input=parallel?{...first,parallel,steps:[...first.steps,{label:'结束'}]}:first;
    const reopened=Mix.taskFor(await Mix.readTask(input));
    const run=await Pilot.run(reopened);
    for(const {scene} of run.candidates){
      const svg=globalThis.AtlasScene.svg(scene).toLowerCase();
      a.ok(svg.includes(sample.background)&&svg.includes(sample.text));
      a.ok(svg.includes(sample.accent));
      a.equal(Buffer.from(require('../src/pptx').encode(scene)).toString('ascii',0,2),'PK');
    }
  }
  app.act(restored,'keep');
  await app.ask(restored,{feedback:'把训练改成更新参数'},true);
  a.deepEqual(restored.job.tasks[0].scheme,first.scheme);
  a.equal(restored.job.tasks[0].steps[2].icon,'fluent-fire');
  await app.ask(restored,{task:{...task,starter:'studio'},count:0});
  a.equal(restored.job.tasks[0].scheme,undefined);
  a.equal(restored.job.tasks[0].steps[2].icon,'lucide-flame');
});

test('one vote applies to one axis, explicit task inputs override memory, and catalog exhaustion ends the round',async()=>{
  const app=session({rows:[]},[],[sample]),s=empty();
  app.learn(s,{axes:['palette'],count:4});
  a.equal(app.view(s).total,1);
  app.act(s,'keep');
  a.equal(app.view(s).canMore,false);
  a.equal(app.status(s).profiles['方法'].mix,undefined);
  app.act(s,'undo');
  a.equal(app.status(s).profiles['方法'].scheme,undefined);
  app.act(s,'unavailable');
  a.equal(app.status(s).seen,0);
  app.learn(s,{axes:['icons'],keywords:['找不到这个图标xyz']});
  a.equal(s.job.phase,'saved');
  await app.ask(s,{task:{...task,paletteId:sample.id},count:0});
  a.deepEqual(s.job.tasks[0].scheme,Pilot.scheme(sample));
  app.act(s,'keep');
  await app.ask(s,{task:{...task,accents:['#887766']},count:0});
  a.deepEqual(s.job.tasks[0].accents,['#887766']);
  a.equal(s.job.tasks[0].scheme,undefined);
  await a.rejects(()=>app.ask(s,{task:{...task,paletteId:'missing'}}));
  await a.rejects(()=>app.ask(s,{task:{...task,paletteId:sample.id,accents:['#222222']}}));
});

test('separate color modes can both outrank an unobserved midpoint and skip never becomes keep',()=>{
  const blue={...sample,id:'pal-blue',accent:'#1429b0',series:['#1429b0','#284cce']};
  const red={...sample,id:'pal-red',accent:'#b82914',series:['#b82914','#ce4828']};
  const other={...sample,id:'pal-green',accent:'#137240',series:['#137240','#46a060']};
  const m=catalogue([blue,red,other,{...blue,id:'pal-navy',series:['#1429b0','#2852cb']},
    {...red,id:'pal-rust',series:['#b82914','#cf4928']}]);
  const votes=[blue,red,other].map((x,i)=>({axis:'palette',id:x.id,choice:i===2?'skip':'keep'}));
  const best=m.rank('palette',{votes,role:'方法',limit:2});
  a.deepEqual(best.map(c=>c.id).sort(),['pal-navy','pal-rust']);
  a.ok(!m.rank('palette',{votes,suggest:true,limit:5}).some(c=>c.id===other.id));
});

test('English substrings never imply unrelated objects and specific research topics beat generic illustrations',async()=>{
  for(const term of ['Generation','Evaluate','classification','tokenizer'])a.equal(Pilot.match(term),undefined);
  const result=await Pilot.run({title:'test',starter:'field',steps:['trainable','检索增强生成','评审智能体']});
  a.deepEqual(result.story.steps.map(s=>s.icon),['lucide-flame','research-retrieval','research-critic']);
});

test('the latest exclusions override old palette and icon choices, but explicit task fields win',async()=>{
  for(const mode of ['avoid','skip','switch']){
    const app=session(samples,[],[sample]),s=empty();
    const learn=()=>app.learn(s,{axes:['palette','icons'],count:2,keywords:['fluent-robot']});
    learn();app.act(s,'keep');app.act(s,'keep');
    if(mode==='skip'){learn();app.act(s,'skip');app.act(s,'skip');}
    const avoid=mode==='skip'?[]:['fluent-robot',mode==='switch'?'松绿':'暖色'];
    await app.ask(s,{task,avoid,count:0,prefer:mode==='switch'?['酒红']:[]});
    a.equal(s.job.tasks[0].scheme,undefined);
    a.equal(s.job.tasks[0].accents,undefined);
    a.notEqual(s.job.tasks[0].steps[0].icon,'fluent-robot');
    const steps=[{label:'机器人',icon:'fluent-robot'},'冻结','更新'];
    await app.ask(s,{task:{...task,steps,paletteId:sample.id},count:0});
    const exported=JSON.parse(JSON.stringify(s.job.tasks[0]));
    a.equal(exported.steps[0].icon,'fluent-robot');
    a.deepEqual(exported.scheme,Pilot.scheme(sample));
    await app.ask(s,{task:exported,count:0});
    a.deepEqual(s.job.tasks[0].scheme,exported.scheme);
    app.act(s,'keep');
    await app.ask(s,{feedback:'配色换成钴蓝'},true);
    a.equal(s.job.tasks[0].scheme,undefined);
  }
});

test('preset geometry cannot bypass an excluded icon and the standalone catalogue strips provenance',async()=>{
  const s=empty(),app=session(samples);
  app.learn(s,{axes:['palette'],count:1});
  app.act(s,'keep');
  await app.ask(s,{task:{...task,starter:'press'},avoid:['fluent-robot','松绿'],count:0});
  a.notEqual(s.job.tasks[0].steps[0].icon,'fluent-robot');
  a.equal(app.suggest(s).activeScheme,undefined);
  const html=require('../tools/material-index').build([sample]);
  a.ok(html.includes(sample.id)&&html.includes('fluent-bear'));
  a.ok(!html.includes('representativeId')&&!html.includes('localStorage'));
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  a.equal(scripts.length,2);
  for(const [,script] of scripts)new (require('node:vm').Script)(script);
});
