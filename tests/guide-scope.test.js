'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {session,empty}=require('../src/picker/session');
const {guided}=require('../src/picker/guided');
const {examples}=require('../src/picker/guide-examples');
const {palettes}=require('../src/picker/guide-materials');
const kit=examples();
const task={role:'方法',title:'问答',steps:['提问','检索','保存']};
function fixture(custom,lib={...kit,rows:kit.rows.map(({role,...row})=>row)}){
  return guided(session(lib,[],custom),lib,[],custom);
}
test('small personal collections are used across axes. Missing previews are replaced without a vote',()=>{
  const app=fixture(),s=empty();
  app.learn(s,{role:'动机',keywords:['检索'],axes:['task','layout','style','colors']});
  for(const [axis,cards] of Object.entries(s.job.guide.deck)){
    assert.equal(cards.length,20,axis);assert.ok(cards.every(c=>!c.sample),axis);
  }
  assert.equal(app.suggest(s,{}).role,'动机');
  assert.equal(app.suggest(s,{}).icons[0].label,'检索');
  const offline=fixture(undefined,{...require('../tools/library').load(),examples:true}),t=empty();
  offline.learn(t,{axes:['task']});
  const id=t.job.card.id;
  offline.act(t,'unavailable');
  assert.notEqual(t.job.card.id,id);
  assert.equal(offline.status(t).seen,0);
  assert.equal(offline.status(t).sections[0].total,20);
});
test('a saved selection retains the actual colors even when a custom ID is reassigned',async()=>{
  const app=fixture(palettes),s=empty();
  app.learn(s,{axes:['palette']});
  app.act(s,'keep');app.act(s,'finish');
  const [pick]=app.status(s).picks;
  const edited=palettes.map(p=>p.id===pick.id?{...palettes.at(-1),id:p.id}:p);
  const second=fixture(edited);
  assert.deepEqual(second.status(s).picks[0],pick);
  await second.ask(s,{task,count:0});
  assert.deepEqual(s.job.tasks[0].scheme.series,pick.series);
});
test('same-role reuse requires remember and never overrides an explicit starter or a different role',async()=>{
  const a=fixture(),s=empty();
  const accept=async(output,starter)=>{
    a.act(s,'finish');await a.ask(s,{task:{...task,role:s.job.task.role,starter},count:0});
    a.act(s,'keep');s.job.output=output;
    return s.job.tasks[0];
  };
  a.learn(s,{axes:['task','style','font','colors']});
  for(const axis of s.job.axes){a.act(s,'focus-'+axis);a.act(s,'skip');a.act(s,'keep');}
  const picks=a.status(s).picks;
  const draft=await accept('first');
  assert.equal(draft.mix.font,picks[2].font);
  assert.deepEqual(a.status(s).memory,{});
  a.remember(s,{output:'first',axes:['task','style','font','colors']});
  a.learn(s,{axes:['task','style']});
  assert.equal(s.job.card.id,picks[0].id);
  assert.equal(s.job.guide.deck.style[0].id,picks[1].id);
  assert.deepEqual(a.status(s).picks,[]);
  const reused=await accept('second');
  assert.equal(reused.mix.font,draft.mix.font);
  assert.deepEqual(reused.accents,draft.accents);
  await a.ask(s,{feedback:'换个配色'},true);
  assert.equal(s.job.tasks[0].accents,undefined);
  a.act(s,'keep');s.job.output='third';
  a.learn(s,{axes:['task']});
  const explicit=await accept('fourth','studio');
  assert.equal(explicit.mix.font,'Arial');assert.equal(explicit.accents,undefined);
  a.learn(s,{role:'动机',axes:['task']});
  const other=await accept('fifth');
  assert.notEqual(other.mix.font,draft.mix.font);
});

test('negated training labels preserve meaning and never leak opposite symbols into fallback',()=>{
  for(const [label,positive,negative] of [
    ['unfreeze',/flame|fire/,/snowflake/],['不冻结',/flame|fire/,/snowflake/],
    ['non-trainable',/snowflake|ice|lock/,/flame/]
  ]){
    const app=fixture(),s=empty();
    app.learn(s,{axes:['icons'],iconUses:[label]});
    const icons=s.job.guide.deck.icons;
    assert.match(icons[0].id,positive);
    assert.ok(icons.every(c=>!negative.test(c.id)));
  }
});
test('a caption boundary cannot corrupt a saved vote or turn a string into a resume request',()=>{
  const lib={...kit,rows:kit.rows.map(row=>({...row,caption:'x'.repeat(159)+'📚'}))};
  const a=fixture(undefined,lib),s=empty();
  a.learn(s,{axes:['task']});
  a.act(s,'keep');a.act(s,'finish');
  assert.ok(require('../tools/board').valid(JSON.parse(JSON.stringify(s))));
  assert.throws(()=>a.learn(s,{resume:'false'}));
  assert.equal(s.job.phase,'saved');
});
