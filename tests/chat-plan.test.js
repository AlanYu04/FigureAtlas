'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {plan,roleFor,isEdit,example,pinned,isMore}=require('../src/export/chat-plan');
const Pilot=require('../src/export/pilot');
const brief='给我画一张方法图，先提问，然后检索，接着重排，最后回答。';
const qa=['提问','检索','重排','回答'];
test('example renders editable parallel alternatives with a single story and no method title',async()=>{
  const tasks=[0,6,12].flatMap(offset=>plan({message:example,offset}));
  a.equal(tasks.length,18);
  a.equal(new Set(tasks.map(t=>JSON.stringify(t.mix))).size,18);
  a.deepEqual(plan({message:example,offset:18}),[]);
  a.equal(new Set(tasks.slice(0,3).map(t=>t.mix.layout)).size,3);
  for(const task of tasks.slice(0,6)){
    a.equal(task.parallel,true);
    a.equal(task.mix.title,'hide');
    a.deepEqual(task.steps,tasks[0].steps);
    const run=await Pilot.run(task);
    a.equal(run.candidates[0].layout,task.mix.layout);
    a.equal(run.candidates[0].issues,0);
    a.equal(run.approval,'pending');
  }
});
test('Chinese narration and explicit short briefs produce the supplied steps only',()=>{
  for(const message of [brief,'检索问答：提问 → 检索 → 重排 → 回答','先提问再检索然后重排最后回答','提问，检索，重排，回答',
    '画一张图，先提问，再检索，接着重排，最后回答。',
    '我想让你画一张检索流程图，先提问，检索、重排，最后回答。']){
    const [task]=plan({message});
    a.deepEqual(task.steps.map(s=>s.label),qa);
    a.equal(task.parallel,false);
    a.equal(task.role,'方法');
  }
  a.equal(roleFor('请画宣传首图'),'宣传首图');
  a.equal(roleFor('Motivation figure'),'动机');
  a.equal(roleFor('实验图'),'实验');
  a.equal(isEdit(brief),false);
  a.equal(isEdit(brief+'换个配色。'),false);
  const [sequence]=plan({message:'先验分布 → 训练 → 模型再训练 → 再验证'});
  a.deepEqual(sequence.steps.map(x=>x.label),['先验分布','训练','模型再训练','再验证']);
  const [parallel]=plan({message:'先收到草稿，再并行检查内容、检查版式和检查风格，最后交给作者。'});
  a.equal(parallel.parallel,true);
  a.deepEqual(parallel.steps.map(x=>x.label),['收到草稿','检查内容','检查版式','检查风格','交给作者']);
  a.throws(()=>plan({message:'帮我弄得好看一点'}));
  a.throws(()=>plan({message:'a→b→c→d→e→f'}));
});
test('an exact rename, a layout change and a new batch leave the source untouched',()=>{
  const [base]=plan({message:brief});
  base.mix.density='regular';
  const initial=structuredClone(base);
  const message='把检索改成召回';
  a.equal(isEdit(message),true);
  const edited=plan({message,base});
  a.equal(edited.length,1);
  const expected=structuredClone(base);
  expected.steps[1].label='召回';
  a.deepEqual(edited[0],expected);
  a.equal(edited[0].steps[1].icon,'atlas-retrieve');
  a.throws(()=>plan({message:'把不存在改成召回',base}));
  a.equal(plan({base,message:'把配色改成酒红'})[0].mix.palette,'press');
  a.throws(()=>plan({base,message:'把检索改成检索'}));
  const style='字太小，换个排版，配色和图标不变';
  a.equal(isEdit(style),true);
  const [v]=plan({message:style,base});
  a.notEqual(v.mix.layout,base.mix.layout);
  a.deepEqual(v.mix,{...base.mix,density:'compact',layout:v.mix.layout});
  a.deepEqual(v.steps,base.steps);
  const more=plan({message:'换一批',base});
  a.equal(more.length,6);
  for(const t of more)a.notDeepEqual(t.mix,base.mix);
  a.deepEqual(base,initial);
  a.throws(()=>plan({message:'不要换个配色，排版不动',base}));
  a.throws(()=>plan({message:'字不要改，图标不要变，颜色保持',base}));
  const [review]=plan({message:example});
  a.equal(plan({base:review,message:'把构图评审改成布局评审'})[0].steps[2].label,'布局评审');
});
test('rename keeps native catalogue artwork even if the previous task only implied it',async()=>{
  const [base]=plan({message:'卫星观测 → 地图 → 统计'});
  delete base.steps[0].icon;
  const old=(await Pilot.run(base)).story.steps[0].icon;
  a.equal(old,'fluent-satellite');
  const [renamed]=plan({base,message:'把卫星观测改成观测仪'});
  a.equal(renamed.steps[0].icon,old);
  a.equal((await Pilot.run(renamed)).story.steps[0].icon,old);
  const [revised]=plan({base:{...renamed},message:'给地图加说明',outline:{
    title:'测绘',parallel:false,steps:[{label:'观测仪'},{label:'地图',detail:'覆盖区'},{label:'统计'}]
  }});
  a.equal(revised.steps[0].icon,old);
});
test('approved hints order drafts locally, explicit preferences win, no personal record travels with them',()=>{
  const preference={rows:[{id:'private-test',role:'方法',layout:'流程',colors:'#67233C',font:'Arial'}],
    votes:[{id:'private-test',choice:'keep'}]};
  const [task]=plan({message:brief,preference});
  a.equal(task.mix.layout,'flow');
  a.equal(task.mix.palette,'press');
  a.equal(task.mix.font,'Arial');
  a.doesNotMatch(JSON.stringify(task),/private-test/);
  const drafts=plan({message:brief+'配色用松绿。',preference});
  for(const d of drafts)a.equal(d.mix.palette,'field');
});
test('the next deck preserves explicit locks without repeating its base',()=>{
  const [base]=plan({message:brief});
  const locks=pinned('配色和图标别动，字体用 Georgia',base.mix);
  a.deepEqual(locks,{palette:base.mix.palette,icons:base.mix.icons,font:'Georgia'});
  a.equal(isMore(' 再来一批！ '),true);
  a.equal(isMore('换一批，再改个标题'),false);
  const tasks=plan({message:'换一批',base,locks});
  a.equal(tasks.length,3);
  for(const {mix} of tasks)a.deepEqual(mix,{...base.mix,...locks,layout:mix.layout});
  a.deepEqual(plan({message:'换一批',base,locks:base.mix}),[]);
  a.throws(()=>plan({message:'换一批',base,locks:{palette:'bad'}}));
});
test('only complete local edits are intercepted, mixed instructions require a plan',()=>{
  const [base]=plan({message:brief});
  a.equal(isEdit('把检索改成召回，图标和配色都别动'),true);
  for(const message of ['换个排版，增加一个复查步骤','换个排版并增加一个复查步骤',
    '把检索改成召回，增加一个复查步骤','配色不变，图标别动，换个排版，再增加一次检索']){
    a.equal(isEdit(message),false,message);
    a.throws(()=>plan({message,base}),/本地/,message);
  }
  const message='换个排版，增加一个复查步骤';
  const [next]=plan({message,base,outline:{title:'问答',parallel:false,
    steps:['提问','检索','复查','重排','回答'].map(label=>({label}))}});
  a.notEqual(next.mix.layout,base.mix.layout);
  a.equal(next.steps[2].label,'复查');
});
test('a repeated step stays in its position and only unambiguous icons carry forward',()=>{
  const [base]=plan({message:brief});
  base.steps[0].icon='atlas-planner';
  base.steps[1].icon='atlas-brief';
  const outline={title:'问答',parallel:false,steps:['提问','检索','重排','检索','回答'].map(label=>({label}))};
  const [t]=plan({message:'重排后再次检索',base,outline});
  a.deepEqual(t.steps.map(s=>s.label),outline.steps.map(s=>s.label));
  a.equal(t.steps[0].icon,'atlas-planner');
  a.equal(t.steps[1].icon,'atlas-retrieve');
  a.equal(t.steps[3].icon,'atlas-retrieve');
  t.steps[3].icon='atlas-picks';
  const [single]=plan({message:'只检索一次',base:t,outline:{...outline,steps:qa.map(label=>({label}))}});
  a.equal(single.steps[1].icon,'atlas-retrieve');
});
test('remote outlines yield clean drawing text only, no invented numbers or model assets',async()=>{
  const outline={title:'问答',steps:[{label:'提问',icon:'atlas-author',extra:'secret'},
    {label:' 检索 '},{label:'回答',detail:'列出引用'}],parallel:false,script:'secret'};
  const message='给我画一张有引用的问答图';
  const [t]=plan({message,outline});
  a.equal(t.steps.length,3);
  const revised=plan({message:'标题改成问答，配色、图标保持原样。',base:t,outline});
  for(const d of revised){
    a.equal(d.mix.palette,t.mix.palette);
    a.equal(d.mix.icons,t.mix.icons);
  }
  a.doesNotMatch(JSON.stringify(t),/secret|atlas-author/);
  await Pilot.run(t);
  for(const title of ['https://example.com','<script>','javascript:alert(1)','准确率99%','x'.repeat(61)])
    a.throws(()=>plan({message,outline:{...outline,title}}));
  a.throws(()=>plan({message,outline:{...outline,parallel:true}}));
  a.throws(()=>plan({message,outline:{...outline,steps:[{},...outline.steps]}}));
});
