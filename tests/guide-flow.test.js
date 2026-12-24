'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {spawn,spawnSync}=require('node:child_process'),{once}=require('node:events');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const script=require.resolve('../tools/agent');
const axes=['task','layout','style','colors','palette','icons','font'];
const request={role:'方法',brief:'检索资料，比较两份答案并保存结果。',keywords:['检索'],
  operations:['检索','比较'],iconUses:['检索','保存']};

async function studio(t){
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-guide-'));
  const env={...process.env};
  for(const key of Object.keys(env))if(key.startsWith('FIGUREATLAS_')||key==='NODE_OPTIONS')delete env[key];
  let child,url,origin;
  async function stop(){
    if(child&&child.exitCode===null&&child.signalCode===null){
      const closed=once(child,'close');child.kill();await closed;
    }
  }
  t.after(async()=>{await stop();fs.rmSync(cwd,{recursive:true,force:true});});
  async function restart(){
    await stop();
    child=spawn(process.execPath,[script,'start',cwd,'0'],{cwd,env});
    url=await Promise.race([once(child.stdout,'data').then(([data])=>data.toString().trim()),
      once(child,'exit').then(()=>{throw Error('Guide failed to start');})]);
    assert.match(url,/^http:\/\/127\.0\.0\.1:\d+\/$/);
    origin=new URL(url).origin;
  }
  await restart();
  function cli(command,input,fail=false){
    const result=spawnSync(process.execPath,[script,command,url],{cwd,env,encoding:'utf8',
      input:JSON.stringify(input),timeout:15000});
    assert.equal(result.status,fail?1:0,result.stderr);
    if(!fail)return JSON.parse(result.stdout);
  }
  async function pick(card,action){
    const response=await fetch(url+'pick',{headers:{origin,'content-type':'application/json'},
      ...(action?{method:'POST',body:JSON.stringify({action,revision:card.revision})}:{})});
    const next=await response.json();
    assert.equal(response.status,200,next.error);
    if(action)assert.equal(next.revision,card.revision+1);
    return next;
  }
  return {cli,pick,restart};
}

test('guided decisions survive focus, restart and undo, and only the chosen revision can teach one aspect',async t=>{
  const {cli,pick,restart}=await studio(t);
  const start=cli('learn',request);
  assert.equal(start.phase,'references');
  assert.equal(start.axis,'task');
  cli('ask',{count:0,task:{role:'方法',title:'问答',steps:['提问','检索','回答']}},true);
  const first=await pick();
  assert.equal(first.axis,'task');
  assert.deepEqual(first.sections,start.sections);
  const second=await pick(first,'keep');
  assert.equal(second.axis,'task');
  assert.equal(second.index,2);
  const font=await pick(second,'focus-font');
  assert.equal(font.axis,'font');
  assert.deepEqual(font.sections,second.sections);
  await restart();
  const resumed=await pick();
  assert.equal(resumed.axis,'font');
  assert.equal(resumed.image,font.image);
  const restored=await pick(await pick(resumed,'keep'),'undo');
  assert.equal(restored.axis,'font');
  assert.equal(restored.image,font.image);
  const colors=await pick(restored,'focus-colors');
  assert.equal(colors.axis,'colors');
  const pending=await pick(colors,'keep');
  const saved=await pick(pending,'finish');
  assert.equal(saved.phase,'saved');
  await restart();
  const more=await pick(await pick(),'more');
  assert.equal(more.axis,'colors');
  assert.equal(more.image,pending.image);
  assert.equal(cli('finish').phase,'saved');
  const status=cli('status');
  assert.equal(status.seen,2);
  assert.deepEqual(status.picks.map(p=>p.axis),['task','colors']);
  assert.equal(status.output,undefined);
  const draft=cli('ask',{count:0,task:{role:'方法',title:'问答',steps:['提问','检索','回答']}});
  assert.equal(draft.phase,'drafts');
  cli('remember',{output:'draft-unselected',axes:['font']},true);
  assert.equal((await pick(draft,'keep')).phase,'chosen');
  const old=cli('status').output;
  const edit=cli('refine',{feedback:'把检索改成召回'});
  assert.equal(edit.phase,'drafts');
  assert.equal((await pick(edit,'keep')).phase,'chosen');
  const {output}=cli('status');
  assert.ok(old&&output&&old!==output);
  cli('remember',{output:old,axes:['font']},true);
  assert.deepEqual(cli('status').memory['方法']||{},{});
  cli('remember',{output,axes:['font']});
  await restart();
  assert.deepEqual(Object.keys(cli('status').memory['方法']),['font']);
});

test('offline guide exhausts each category in order with at least twenty distinct previews',async t=>{
  const {cli,pick}=await studio(t);
  cli('learn',request);
  let card=await pick();
  assert.deepEqual(card.sections.map(s=>s.axis),axes);
  for(const {axis,total,seen,kept} of card.sections){
    assert.ok(total>=20,axis);
    assert.equal(seen,0);assert.equal(kept,0);
    const images=new Set();
    for(let i=1;i<=total;i++){
      assert.equal(card.axis,axis);assert.equal(card.index,i);assert.equal(card.total,total);
      const [header,data]=card.image.split(',');
      const bytes=Buffer.from(data,'base64');
      assert.equal(bytes.toString('base64'),data);
      if(header==='data:image/png;base64')assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
      else{
        assert.equal(header,'data:image/svg+xml;base64');
        assert.match(bytes.toString(),/<svg\b[\s\S]+<\/svg>/);
      }
      images.add(data);
      card=await pick(card,'skip');
    }
    assert.equal(images.size,total,axis);
  }
  assert.equal(card.phase,'saved');
  assert.deepEqual(cli('status').picks,[]);
});
