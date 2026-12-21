'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {spawn,spawnSync}=require('node:child_process'),{once}=require('node:events');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const script=require.resolve('../tools/agent');
const brief={task:{title:'问答',steps:['提问','检索','回答']},keywords:['检索'],prefer:['对照'],avoid:['矩阵'],count:2};

async function studio(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-agent-'));
  let child,url,origin;
  async function stop(){
    if(child&&child.exitCode===null&&child.signalCode===null){
      const closed=once(child,'close');child.kill();await closed;
    }
  }
  t.after(async()=>{await stop();fs.rmSync(dir,{recursive:true,force:true});});
  async function restart(){
    await stop();
    child=spawn(process.execPath,[script,'start',dir,'0'],{cwd:dir});
    url=await Promise.race([once(child.stdout,'data').then(([data])=>data.toString().trim()),
      once(child,'exit').then(()=>{throw Error('Agent failed to start');})]);
    assert.match(url,/^http:\/\/127\.0\.0\.1:\d+\/$/);
    origin=new URL(url).origin;
  }
  await restart();
  function cli(command,input,fail=false){
    const r=spawnSync(process.execPath,[script,command,url],{
      input:JSON.stringify(input),cwd:dir,encoding:'utf8',timeout:10000
    });
    if(fail){assert.equal(r.status,1);assert.ok(r.stderr);return;}
    assert.equal(r.status,0,r.stderr);
    return JSON.parse(r.stdout);
  }
  const get=async(suffix='')=>(await fetch(url+'pick'+suffix,{headers:{origin}})).json();
  async function vote(revision,action,expected=200){
    const r=await fetch(url+'pick',{method:'POST',headers:{origin,'content-type':'application/json'},
      body:JSON.stringify({revision,action})});
    assert.equal(r.status,expected);
    const body=await r.json();
    if(expected===200)assert.equal(body.revision,revision+1,body.error);
    return body;
  }
  return {dir,cli,get,vote,restart};
}

test('agent and picker share reviewed aspects, immutable exports and a role-specific profile across restarts',async t=>{
  const {dir,cli,get,vote,restart}=await studio(t);
  assert.equal(cli('status').phase,'idle');
  const start=cli('ask',brief);
  assert.equal(start.phase,'references');
  const first=await get();
  assert.equal(first.axis,'layout');
  assert.equal(first.revision,start.revision);
  const second=await vote(first.revision,'keep');
  assert.equal(second.axis,'colors');
  assert.ok(second.colors.length);
  await vote(first.revision,'skip',409);
  assert.deepEqual(await get('?revision='+second.revision),{unchanged:true});
  const restored=await vote(second.revision,'undo');
  assert.equal(restored.title,first.title);
  assert.equal(restored.kept,0);
  const palette=await vote(restored.revision,'skip');
  const drafts=await vote(palette.revision,'keep');
  assert.equal(drafts.phase,'drafts');
  const pending=cli('status');
  assert.equal(pending.seen,2);
  assert.deepEqual(pending.picks.map(p=>p.axis),['colors']);
  assert.ok(pending.picks[0].colors);
  assert.equal(pending.picks[0].layout,undefined);
  assert.equal(pending.selected,undefined);
  const next=await vote(drafts.revision,'skip');
  assert.equal(next.index,2);
  const picked=await vote(next.revision,'keep');
  assert.equal(picked.phase,'chosen');
  const result=cli('wait');
  assert.equal(result.skippedDrafts,1);
  const file=name=>path.join(dir,result.output,name);
  const svg=fs.readFileSync(file('figure.svg'));
  assert.deepEqual(svg,Buffer.from(next.image.split(',')[1],'base64'));
  assert.deepEqual(JSON.parse(fs.readFileSync(file('task.json'))),result.selected);
  assert.ok(JSON.parse(fs.readFileSync(file('figure.scene.json'))).nodes.length);
  assert.ok(Array.isArray(JSON.parse(fs.readFileSync(file('review.json'))).rounds));
  assert.equal(fs.readFileSync(file('figure.pptx')).toString('ascii',0,2),'PK');
  await restart();
  const resumed=cli('status');
  assert.deepEqual(resumed.selected,result.selected);
  assert.deepEqual(resumed.profiles['方法'].prefer,['对照']);
  assert.deepEqual(resumed.profiles['动机'].prefer,[]);
  assert.equal(resumed.profiles['方法'].kept,1);
  const edited=cli('refine',{feedback:'把检索改成召回'});
  assert.equal(edited.phase,'drafts');
  assert.equal(edited.selected,undefined);
  await vote(edited.revision,'keep');
  const latest=cli('status');
  assert.notEqual(latest.output,result.output);
  assert.equal(latest.selected.steps[1].label,'召回');
  assert.deepEqual(latest.selected.mix,result.selected.mix);
  assert.deepEqual(fs.readFileSync(file('figure.svg')),svg);
  assert.equal(latest.profiles['方法'].seen,2);
});

test('invalid commands and exhausting the batch never authorize a draft',async t=>{
  const {dir,cli,vote}=await studio(t);
  cli('unknown',{},true);
  cli('ask',{...brief,count:-1},true);
  cli('ask',{...brief,transcript:'ignored'},true);
  assert.equal(cli('status').revision,0);
  const pending=cli('ask',brief);
  cli('refine',{feedback:'换个排版'},true);
  await vote(pending.revision,'choose-all',400);
  let card=await vote(pending.revision,'finish');
  assert.equal(card.phase,'drafts');
  const n=card.total;
  for(let i=0;i<n;i++)card=await vote(card.revision,'skip');
  assert.equal(card.phase,'exhausted');
  const result=cli('status');
  assert.equal(result.selected,undefined);
  assert.equal(result.output,undefined);
  assert.equal(result.profiles['方法'].kept,0);
  assert.equal(result.profiles['方法'].mix,undefined);
  assert.deepEqual(fs.readdirSync(dir),['session.json']);
  assert.equal((await vote(card.revision,'undo')).index,n);
});

test('learn stops after three isolated decisions, supports undo after restart, and waits for ask to draw',async t=>{
  const {dir,cli,get,vote,restart}=await studio(t);
  const start=cli('learn',{role:'方法',count:3});
  assert.equal(start.phase,'references');
  const style=await get();
  assert.equal(style.learn,true);
  assert.equal(style.axis,'style');
  const colors=await vote(style.revision,'keep');
  assert.equal(colors.axis,'colors');
  const layout=await vote(colors.revision,'skip');
  assert.equal(layout.axis,'layout');
  const saved=await vote(layout.revision,'keep');
  assert.equal(saved.phase,'saved');
  assert.equal(saved.image,undefined);
  assert.deepEqual(saved.counts,{style:1,colors:0,layout:1});
  const status=cli('wait');
  assert.equal(status.phase,'saved');
  assert.equal(status.seen,3);
  assert.deepEqual(status.picks.map(p=>p.axis),['style','layout']);
  assert.equal(status.selected,undefined);
  assert.equal(status.output,undefined);
  await restart();
  const restored=await get();
  assert.equal(restored.phase,'saved');
  assert.deepEqual(restored.counts,saved.counts);
  const previous=await vote(restored.revision,'undo');
  assert.equal(previous.title,layout.title);
  assert.equal(previous.axis,'layout');
  assert.equal(previous.kept,1);
  const finished=await vote(previous.revision,'finish');
  assert.equal(finished.phase,'saved');
  assert.equal(finished.total,2);
  assert.deepEqual(finished.counts,{style:1,colors:0,layout:0});
  assert.equal(cli('status').profiles['方法'].seen,2);
  assert.deepEqual(fs.readdirSync(dir),['session.json']);
  const request=cli('ask',{...brief,count:0});
  assert.equal(request.phase,'drafts');
  assert.equal(request.profiles['方法'].kept,1);
  assert.equal(request.profiles['方法'].seen,2);
  assert.deepEqual(fs.readdirSync(dir),['session.json']);
  assert.equal((await vote(request.revision,'keep')).phase,'chosen');
  assert.ok(fs.existsSync(path.join(dir,cli('status').output,'figure.svg')));
});

test('resuming an ask as learn keeps reference votes, discards pending drafts and stops at the combined total',async t=>{
  const {dir,cli,get,vote}=await studio(t);
  const first=cli('ask',brief);
  const second=await vote(first.revision,'keep');
  const drafts=await vote(second.revision,'skip');
  assert.equal(drafts.phase,'drafts');
  const before=cli('status');
  assert.equal(before.seen,2);
  assert.equal(before.picks.length,1);
  const resumed=cli('learn',{resume:true,count:5});
  assert.equal(resumed.phase,'references');
  assert.deepEqual(resumed.picks,before.picks);
  assert.deepEqual(resumed.keywords,before.keywords);
  let card=await get();
  assert.equal(card.index,3);
  assert.equal(card.total,5);
  for(const axis of ['style','colors','layout']){
    assert.equal(card.axis,axis);
    card=await vote(card.revision,axis==='colors'?'keep':'skip');
  }
  assert.equal(card.phase,'saved');
  const final=cli('wait');
  assert.equal(final.seen,5);
  assert.equal(final.profiles['方法'].seen,5);
  assert.equal(final.profiles['方法'].kept,2);
  assert.deepEqual(final.picks[0],before.picks[0]);
  assert.equal(final.picks[1].axis,'colors');
  assert.equal(final.selected,undefined);
  assert.deepEqual(fs.readdirSync(dir),['session.json']);
});

test('suggest returns local suggestions without creating state or mutating an active round',async t=>{
  const {dir,cli,get,vote,restart}=await studio(t);
  const request={role:'方法',keywords:['智能体'],labels:['训练','冻结','工具调用']};
  const initial=cli('suggest',request);
  assert.equal(initial.revision,0);
  assert.equal(initial.palettes.length,3);
  assert.equal(initial.icons[2].options[0].id,'research-tool-call');
  assert.ok(!fs.existsSync(path.join(dir,'session.json')));
  cli('learn',{role:request.role,axes:['palette','icons','font'],keywords:['火焰'],count:3});
  const before=await get();
  assert.equal(before.axis,'palette');
  const {ok,...icon}=await vote(before.revision,'keep');
  assert.equal(ok,true);
  assert.equal(icon.axis,'icons');
  await restart();
  assert.deepEqual(await get(),icon);
  const bytes=fs.readFileSync(path.join(dir,'session.json'));
  const answer=cli('suggest',request);
  assert.equal(answer.revision,icon.revision);
  assert.deepEqual(answer.activeScheme.series,before.colors);
  assert.deepEqual(await get(),icon);
  assert.deepEqual(bytes,fs.readFileSync(path.join(dir,'session.json')));
  const type=await vote(icon.revision,'keep');
  assert.equal(type.axis,'font');
  const end=await vote(type.revision,'keep');
  assert.equal(end.phase,'saved');
  assert.deepEqual(end.counts,{palette:1,icons:1,font:1});
  const drafts=cli('ask',{task:{steps:['提问','训练','生成']},count:0});
  await vote(drafts.revision,'keep');
  const chosen=cli('status');
  assert.deepEqual(chosen.selected.scheme.series,before.colors);
  assert.ok(fs.existsSync(path.join(dir,chosen.output,'figure.pptx')));
});
