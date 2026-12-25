'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {empty,session,facets}=require('../src/picker/session'),pilot=require('../src/export/pilot');
const samples=require('../tools/library').load();
const task={title:'Data: input',steps:['Query','Retrieve','Answer']};

test('the starter vocabulary is open, and keyword feedback can redirect a live round',async()=>{
  a.equal(new Set(Object.values(facets).flat()).size,43);
  const app=session(samples),s=empty();
  await app.ask(s,{task,keywords:['问答'],count:4});
  app.act(s,'keep');
  const first=s.job.votes[0].id;
  app.tune(s,{prefer:['舒展'],avoid:['手写体'],keywords:['机器人']});
  a.equal(s.job.votes[0].id,first);
  a.equal(s.job.card.id,'example-recall');
  app.act(s,'finish');
  a.equal(s.job.tasks[0].mix.density,'regular');
  a.ok(s.job.tasks.every(t=>t.mix.font!=='Chalkboard SE'));
  await a.rejects(()=>app.ask(s,{task:{...task,title:'javascript:bad'}}));
});

test('navigation actions never invent negative feedback and undo restores the exact card',async()=>{
  const app=session(samples),s=empty();
  await app.ask(s,{task,count:3});
  const first=structuredClone(s.job.card);
  app.act(s,'finish');app.act(s,'undo');
  a.deepEqual(s.job.card,first);
  app.act(s,'keep');const second=structuredClone(s.job.card);
  app.act(s,'more');a.ok(s.job.count>3);app.act(s,'undo');a.equal(s.job.count,3);
  app.act(s,'finish');app.act(s,'more');
  a.equal(s.job.index,6);a.equal(app.status(s).skippedDrafts,0);
  app.act(s,'undo');a.equal(s.job.index,0);app.act(s,'undo');
  a.deepEqual(s.job.card,second);
  a.equal(app.status(s).profiles['方法'].kept,1);
});

test('explicit colours survive a label edit and explicit starter beats an older profile',async()=>{
  const app=session(samples),s=empty();
  await app.ask(s,{task,count:2});
  app.act(s,'skip');
  const colors=samples.rows.find(r=>r.id===s.job.card.id).colors.split(' ');
  app.act(s,'keep');app.act(s,'keep');
  const approved=app.status(s).selected;
  a.deepEqual(approved.accents,colors);
  const {candidates}=await pilot.run(approved);
  a.ok(JSON.stringify(candidates[0].scene).includes(colors[0]));
  await app.ask(s,{feedback:'把Retrieve改成Search'},true);
  a.deepEqual(s.job.tasks[0].accents,colors);
  a.equal(s.job.tasks[0].steps[1].label,'Search');
  app.act(s,'keep');
  await app.ask(s,{task:{...task,starter:'studio'},count:0});
  a.equal(s.job.tasks[0].mix.font,'Arial');
  a.equal(s.job.tasks[0].mix.palette,'studio');
  a.equal(s.job.tasks[0].accents,undefined);
});

test('a new layout vote can change the inherited layout without importing a colour vote',async()=>{
  const app=session({rows:[{id:'k',layout:'并行分支',title:'Branching',colors:'#feab11'}]}),s=empty();
  await app.ask(s,{task:{...task,mix:{layout:'arc'}},count:0});
  app.act(s,'keep');
  await app.ask(s,{task,count:1},true);
  app.act(s,'keep');
  a.equal(s.job.tasks[0].mix.layout,'fold');
  a.equal(s.job.tasks[0].accents,undefined);
});

test('do not use an unknown layout, another page of a seen paper, or a scoped prior as a vote',async()=>{
  const library={rows:[
    {id:'x',title:'Branching',layout:'层级',source:'https://example.org/a#1'},
    {id:'y',title:'Other',layout:'待核',colors:'#018273',source:'https://example.org/a#2'},
    {id:'z',title:'Unknown',layout:'待核',colors:'#123456'}
  ]};
  const record={id:'x',title:'Branching',auto:false,decision:'keep',role:'方法'};
  const app=session(library,[{...record,scope:'本篇'},{...record,parts:['配色']},{...record,auto:true}]);
  const s=empty();
  a.equal(app.status(s).profiles['方法'].priorVotes,0);
  await app.ask(s,{task,count:2,keywords:['Unknown']});
  a.equal(s.job.card.id,'x');
  app.act(s,'keep');a.equal(s.job.card.id,'z');
});

test('only request useful votes when the author has frozen a dimension',async()=>{
  const app=session(samples),s=empty();
  await app.ask(s,{task:{...task,mix:{layout:'fold'}},count:2});
  a.equal(s.job.card.axis,'colors');app.act(s,'keep');
  a.equal(s.job.card.axis,'colors');app.act(s,'skip');
  app.act(s,'keep');
  const previous=app.status(s).selected;
  await app.ask(s,{feedback:'换个排版，配色和图标别动',count:2},true);
  a.equal(s.job.phase,'drafts');
  a.notEqual(s.job.tasks[0].mix.layout,previous.mix.layout);
  a.deepEqual(s.job.tasks[0].accents,previous.accents);
  a.equal(s.job.tasks[0].mix.palette,previous.mix.palette);
  await app.ask(s,{task:{...task,accents:['#235449']},count:2});
  app.act(s,'skip');
  a.equal(s.job.card.axis,'layout');
});

test('a missing preview never erases a prior vote or creates a new negative example',async()=>{
  const app=session({...samples,image(){throw Error('removed');}}),s=empty();
  await app.ask(s,{task,count:4});
  app.act(s,'keep');
  const bad=s.job.card.id;
  a.equal(app.view(s).image,null);
  app.act(s,'unavailable');
  a.notEqual(s.job.card.id,bad);
  a.equal(app.status(s).seen,1);
  a.equal(app.status(s).picks.length,1);
});

test('new colour and layout sessions update only their own dimensions after an approved draft',async()=>{
  const app=session({rows:[{id:'a',title:'New',layout:'并行分支',colors:'#0000FF',font:'Georgia'}]}),s=empty();
  await app.ask(s,{task:{...task,accents:['#FFFFFF'],mix:{layout:'flow',icons:'press',font:'Arial'}},count:0});
  app.act(s,'keep');
  const old=app.status(s).selected;
  app.learn(s,{axes:['colors'],count:1});
  app.act(s,'keep');
  a.equal(app.status(s).learn,true);
  a.deepEqual(app.status(s).profiles['方法'].accents,['#0000FF']);
  app.act(s,'undo');
  a.deepEqual(app.status(s).profiles['方法'].accents,old.accents);
  app.act(s,'keep');
  const color=app.status(s).profiles['方法'];
  a.deepEqual(color.mix,{...old.mix,palette:'studio'});
  app.learn(s,{axes:['layout'],count:1});
  app.act(s,'keep');
  await app.ask(s,{task});
  a.equal(s.job.phase,'drafts');
  a.equal(app.status(s).learn,false);
  a.deepEqual(s.job.tasks[0].mix,{...color.mix,layout:'fold'});
  a.deepEqual(s.job.tasks[0].accents,['#0000FF']);
  a.equal(app.status(s).profiles['方法'].kept,2);
});

test('a fresh whole-style vote can update an approved style and the author can still request more references',async()=>{
  const app=session({rows:[{id:'a',title:'New',layout:'循环',colors:'#0000FF',font:'Georgia'}]}),s=empty();
  await app.ask(s,{task:{...task,accents:['#FFFFFF'],mix:{layout:'flow',font:'Arial'}},count:0});
  app.act(s,'keep');
  app.learn(s,{axes:['style'],count:1});
  app.act(s,'keep');
  await app.ask(s,{task,count:0});
  const {mix,accents}=s.job.tasks[0];
  a.equal(mix.layout,'arc');
  a.equal(mix.font,'Georgia');
  a.equal(mix.palette,'studio');
  a.notDeepEqual(accents,['#FFFFFF']);
  app.learn(s,{axes:['style'],count:1});
  app.act(s,'skip');
  await app.ask(s,{task,count:1});
  a.equal(s.job.phase,'references');
});

test('resume reports all kept axes and continuing cannot loop over an exhausted pool',()=>{
  const app=session({rows:[{id:'c',title:'A',colors:'#123456'},{id:'l',title:'B',layout:'循环'},{id:'z',title:'C'}]}),s=empty();
  app.learn(s,{axes:['colors'],count:1});
  app.act(s,'keep');
  a.equal(app.view(s).canMore,false);
  const before=structuredClone(s);
  a.throws(()=>app.act(s,'more'));
  a.deepEqual(s,before);
  app.learn(s,{resume:true,axes:['layout'],count:2});
  app.act(s,'keep');
  a.deepEqual(app.view(s).counts,{colors:1,layout:1});
  a.equal(app.view(s).canMore,false);
});

test('a drawing can reuse the learned role without losing explicit per-task precedence',async()=>{
  const app=session(samples),s=empty();
  app.learn(s,{role:'动机',axes:['colors'],count:1});
  app.act(s,'keep');
  const saved=app.status(s).profiles['动机'];
  await app.ask(s,{task:{...task,mix:{palette:'press'}}});
  a.equal(s.job.task.role,'动机');
  a.equal(s.job.phase,'drafts');
  a.equal(s.job.tasks[0].mix.palette,'press');
  a.equal(s.job.tasks[0].accents,undefined);
  a.deepEqual(app.status(s).profiles['动机'],saved);
});

test('resuming learning preserves the rotation and inaccessible cards until a deliberate reset',async()=>{
  const s=empty(),app=session(samples);
  await app.ask(s,{task,count:1});
  app.act(s,'skip');
  app.learn(s,{resume:true,count:2});
  a.equal(s.job.card.axis,'style');
  const bad=s.job.card.id;
  app.act(s,'unavailable');
  app.act(s,'keep');
  app.learn(s,{resume:true,count:3});
  a.equal(s.job.card.axis,'colors');
  a.deepEqual(s.job.unavailable,[bad]);
  app.act(s,'skip');
  app.learn(s,{resume:true,count:4,axes:['colors','style']});
  a.equal(s.job.card.axis,'colors');
  app.act(s,'keep');
  app.learn(s,{resume:true,count:5});
  a.deepEqual(s.job.axes,['colors','style']);
  a.equal(s.job.card.axis,'style');
  app.learn(s,{axes:['colors']});
  a.equal(s.job.unavailable?.length||0,0);
});

test('both ways to draw take the latest four palettes, newest first',async()=>{
  const rows=Array.from({length:6},(_,i)=>({id:'c'+i,title:'Color '+i,colors:'#12123'+i}));
  for(const learn of [true,false]){
    const app=session({rows}),s=empty();
    if(learn)app.learn(s,{axes:['colors'],count:6});
    else await app.ask(s,{task,count:6});
    const expected=[];
    for(let i=0;i<6;i++){
      expected.unshift(rows.find(r=>r.id===s.job.card.id).colors);
      app.act(s,'keep');
    }
    if(learn)await app.ask(s,{task,count:0});
    a.deepEqual(s.job.tasks[0].accents,expected.slice(0,4));
  }
});

test('projection hints remain distinct from scientific structure and are not in palette picks',async()=>{
  const rows=[{id:'x',title:'Geometry',layoutHint:'上二下一',colors:'#112233'},
    {id:'y',title:'Unlabelled',layoutHint:'未知'}];
  for(const axis of ['layout','style','colors']){
    const app=session({rows}),s=empty();
    app.learn(s,{axes:[axis],keywords:['上二下一'],count:1});
    app.act(s,'keep');
    const [pick]=app.status(s).picks;
    a.equal(pick.layoutHint,axis==='colors'?undefined:'上二下一');
    a.equal(pick.layout,undefined);
    if(axis==='layout')a.equal(app.view(s).canMore,false);
    await app.ask(s,{task,count:0});
    a.equal(s.job.tasks[0].parallel,false);
  }
});

test('explicit accent colours apply to every proposed variant',async()=>{
  const app=session(samples),s=empty();
  await app.ask(s,{task:{...task,accents:['#FF7F00']},count:0});
  a.ok(s.job.tasks.length>1);
  for(const t of s.job.tasks)a.deepEqual(t.accents,['#FF7F00']);
});

test('current colour instructions override older swatches and preserve explicit accents',async()=>{
  const app=session({rows:[{id:'x',title:'Blue',colors:'#0000FF'}]}),s=empty();
  app.learn(s,{count:1,axes:['colors']});
  app.act(s,'keep');
  await app.ask(s,{task,count:0,prefer:['酒红'],avoid:['钴蓝']});
  a.equal(s.job.tasks[0].mix.palette,'press');
  a.equal(s.job.tasks[0].accents,undefined);
  await app.ask(s,{task:{...task,accents:['#DABBCC']},count:0});
  a.deepEqual(s.job.tasks[0].accents,['#DABBCC']);
});

test('author collection overrides a historical reference’s machine category',async()=>{
  const row={id:'x',title:'Cycle',role:'方法',layout:'循环',font:'Georgia'};
  const app=session({rows:[row]},[{...row,auto:false,decision:'keep',collection:'motivation'}]),s=empty();
  const profiles=app.status(s).profiles;
  a.equal(profiles['方法'].priorVotes,0);
  a.equal(profiles['动机'].priorVotes,1);
  a.equal(profiles['动机'].priorStyle.layout,'arc');
  a.equal(profiles['动机'].priorStyle.font,'Georgia');
  await app.ask(s,{task:{...task,role:'动机'},count:0});
  a.equal(s.job.tasks[0].mix.layout,'arc');
  a.equal(s.job.tasks[0].mix.font,'Georgia');
});

test('explicit reference requests stay in their primary role through tune, skips and axis rotation',async()=>{
  for(const role of facets.role)for(const learn of [true,false]){
    const base={colors:'#234567',number:'4'};
    const rows=[{...base,id:'wrong',role:role==='方法'?'动机':'方法',also:role,title:'Agent',layout:'矩阵'},
      ...Array.from({length:4},(_,i)=>({...base,id:String(i),role,title:'Study '+i}))];
    const app=session({rows}),s=empty();
    if(learn)app.learn(s,{role,count:4});else await app.ask(s,{task:{...task,role},count:4});
    app.tune(s,{keywords:['智能体']});
    for(let i=0;i<4;i++){
      a.notEqual(s.job.card.id,'wrong');
      app.act(s,'skip');
    }
    a.equal(s.job.phase,learn?'saved':'drafts');
  }
});

test('show chapter and purpose on an experiment card and preserve both on approved picks',()=>{
  const app=session({rows:[
    {id:'lead',role:'实验',title:'Lead',number:'1'},
    {id:'body',role:'实验',title:'Body',number:'3',section:'5.1',sectionTitle:'Ablation',roleConfidenceBand:'high'}
  ]}),s=empty();
  app.learn(s,{role:'实验',axes:['style'],count:2,keywords:['Lead']});
  a.equal(s.job.card.id,'body');
  a.match(app.view(s).reason,/实验.*5\.1.*Ablation/);
  app.act(s,'keep');
  const info=app.status(s);
  a.equal(info.phase,'saved');
  a.equal(info.picks[0].role,'实验');
  a.equal(info.picks[0].section,'5.1');
  a.equal(info.picks[0].sectionTitle,'Ablation');
});

test('small catalogues flag cross-role fallback and never use a lead as an experiment substitute',()=>{
  const rows=[{id:'m',role:'architecture',title:'System',number:1},
    {id:'t',role:'宣传首图',title:'Teaser',number:1},
    {id:'e',role:'实验',title:'Performance',number:3}];
  const app=session({rows}),s=empty();
  app.learn(s,{role:'方法',count:2,axes:['style']});
  a.doesNotMatch(app.view(s).reason,/跨类/);
  app.act(s,'skip');
  a.match(app.view(s).reason,/跨类参考/);
  app.learn(s,{role:'实验',count:2,axes:['style']});
  a.equal(app.view(s).total,1);
  a.equal(app.view(s).canMore,false);
  a.throws(()=>app.act(s,'more'));
  app.act(s,'skip');
  a.equal(s.job.phase,'saved');
});

test('available capacity excludes missing previews and papers outside active axes',()=>{
  const rows=[{id:'a',role:'实验',title:'A',number:2,colors:'#123456'},
    {id:'b',role:'实验',title:'B',number:3,colors:'#234567'},
    {id:'layout',role:'实验',title:'Layout',number:4,layout:'循环'},
    {id:'lead',role:'实验',title:'Lead',number:1,colors:'#abcdef'}];
  const app=session({rows}),s=empty();
  app.learn(s,{role:'实验',axes:['colors'],count:1});
  a.equal(app.view(s).canMore,true);
  app.act(s,'unavailable');
  a.equal(app.view(s).total,1);
  a.equal(app.view(s).canMore,false);
  a.throws(()=>app.act(s,'more'));
  app.act(s,'keep');
  a.equal(app.view(s).canMore,false);
});

test('retune replaces an unswiped card after reclassification and preserves prior decisions',()=>{
  const lead={id:'lead',title:'Lead',role:'实验',number:1,colors:'#112233'};
  const rows=[lead,{id:'one',title:'Current',role:'实验',number:2,colors:'#112233'},
    {id:'two',title:'Other',role:'实验',number:3,colors:'#ffeedd'}];
  const app=session({rows},[{...lead,collection:'experiment',decision:'keep',auto:false}]),s=empty();
  app.learn(s,{role:'实验',axes:['colors'],count:2});
  a.equal(s.job.card.id,'one');
  a.match(s.job.card.reasons.join(' '),/配色接近保留组/);
  app.act(s,'keep');
  s.job.card.id='lead';
  const before=structuredClone(s);
  app.tune(s,{});
  a.equal(s.job.card.id,'two');
  before.job.card=s.job.card;
  a.deepEqual(s,before);
});

test('the assistant and the picker distinguish partial and exhausted keyword matches from browsing',()=>{
  const rows=[
    {id:'a',role:'方法',title:'Agent memory',layout:'循环'},
    {id:'b',role:'方法',title:'Agent review',layout:'分阶段'},
    {id:'c',role:'方法',title:'Other',layout:'层级'}
  ];
  const app=session({rows,image:()=>null}),s=empty();
  const options={role:'方法',keywords:['智能体','记忆']};
  const rec=app.suggest(s,options);
  a.deepEqual(rec.layouts.map(r=>r.keywordMatch.matched.length),[2,1,0]);
  a.deepEqual(rec.layouts[1].keywordMatch.missing,['记忆']);
  a.deepEqual(s,empty());
  app.learn(s,{...options,axes:['layout'],count:3});
  a.match(app.view(s).reason,/智能体.*记忆/);
  app.act(s,'skip');
  a.match(app.view(s).reason,/命中 1\/2/);
  app.act(s,'skip');
  a.match(app.view(s).reason,/关键词未命中/);
  a.deepEqual(app.view(s).keywordMatch.matched,[]);
  const none=app.suggest(empty(),{role:'方法',keywords:['no-such-thing']});
  a.ok(none.layouts.every(r=>r.keywordMatch.matched.length===0));
  a.ok(app.suggest(empty(),{role:'方法'}).layouts.every(r=>!r.keywordMatch));
});

test('retuning and undo keep the original reference but explain the current keywords',()=>{
  const rows=[{id:'yes',role:'方法',title:'Agent memory',layout:'循环'},
    {id:'other',role:'方法',title:'Survey of tool users',layout:'分阶段'}];
  const app=session({rows,image:()=>null}),s=empty();
  const query={role:'方法',keywords:['tool calling']};
  a.ok(app.suggest(s,query).layouts.every(v=>!v.keywordMatch.matched.length));
  app.learn(s,{role:'方法',keywords:['智能体','记忆'],prefer:['循环'],axes:['layout'],count:2});
  const old=app.view(s);
  app.act(s,'keep');
  app.tune(s,{keywords:query.keywords});
  app.act(s,'undo');
  const card=app.view(s);
  a.equal(card.title,old.title);
  a.match(card.reason,/偏好「循环」/);
  a.match(card.reason,/关键词未命中/);
  a.deepEqual(card.keywordMatch,{matched:[],missing:['tool calling']});
  app.act(s,'skip');
  app.tune(s,{keywords:[]});
  app.act(s,'undo');
  a.equal(app.view(s).keywordMatch,undefined);
  a.doesNotMatch(app.view(s).reason,/关键词未命中/);
});

test('exploring previously seen examples cannot hide a missed query',()=>{
  const app=session({rows:[
    {id:'a',role:'方法',title:'A',layout:'循环'},
    {id:'b',role:'方法',title:'B',layout:'分阶段'}
  ],image:()=>null}),s=empty();
  const data={role:'方法',axes:['layout'],keywords:['no-such-topic'],count:2};
  app.learn(s,data);
  app.act(s,'skip');app.act(s,'skip');
  app.learn(s,data);
  app.act(s,'skip');
  const {reason}=app.view(s);
  a.match(reason,/重看/);
  a.match(reason,/探索/);
  a.match(reason,/关键词未命中/);
});
