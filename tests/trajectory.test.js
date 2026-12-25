'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const {open,sessionTrace,verify}=require('../src/trajectory');
const {randomUUID}=require('node:crypto');
const scene=require('../samples/orbit.json');
const tool=require.resolve('../tools/trajectory'),patch=require.resolve('../tools/edit');
function fixture(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-recorder-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const dir=path.join(root,'trace');
  const run=(script,args,input)=>spawnSync(process.execPath,[script,...args],{
    cwd:root,input:JSON.stringify(input),env:{...process.env,FIGUREATLAS_TRACE_DIR:dir},encoding:'utf8'});
  const read=(cmd,...args)=>{
    const result=run(tool,[cmd,dir,...args]);
    assert.equal(result.status,0,result.stderr);
    return JSON.parse(result.stdout);
  };
  return {root,dir,run,read};
}

test('CLI records successes, a failed action and independent branches without touching the original',t=>{
  const {dir,run,read}=fixture(t);
  const change=(input,name,value)=>run(patch,['-',name,'text',value],input);
  const v2=JSON.parse(change(scene,'Label','Version 2').stdout);
  assert.equal(change(v2,'Missing','invalid').status,1);
  const v3=JSON.parse(change(v2,'Label','Version 3').stdout);
  change(scene,'Label','Alternative');
  const trace=read('list');
  assert.equal(trace.length,4);
  assert.equal(trace[3].episode,trace[0].episode);
  assert.equal(trace[3].parent,null);
  assert.equal(fs.readFileSync(path.join(dir,'.gitignore'),'utf8'),'*\n');
  assert.equal(trace[1].failed,true);
  assert.equal(trace[1].scene,trace[0].scene);
  assert.equal(trace[2].parent,2);
  assert.deepEqual(read('scene','1','before'),scene);
  assert.deepEqual(read('scene','3'),v3);
  assert.equal(read('diff','1').changes[0].key,'text');
  assert.equal(read('diff','2').count,0);
  assert.equal(read('show','3').args.value,'Version 3');
  const result=read('verify');
  assert.equal(result.edits,4);
  assert.equal(result.errors,1);
  assert.equal(result.training,false);
  for(const f of fs.readdirSync(dir))assert.equal(fs.statSync(path.join(dir,f)).mode&0o077,0);
  assert.notEqual(run(tool,['scene',dir,'../1']).status,0);
  assert.notEqual(run(tool,['scene',dir,'1','__proto__']).status,0);
  fs.writeFileSync(path.join(dir,trace[0].scene+'.json'),'{}');
  assert.notEqual(run(tool,['verify',dir]).status,0);
});

test('publish after session commit is recoverable, and an abandoned operation stays invisible',async t=>{
  const {dir,root}=fixture(t);
  const initial={revision:0};
  const job={phase:'saved',task:{role:'方法'},learn:true};
  const attempt={revision:0,job};
  const writer=sessionTrace(dir,root,initial);
  writer.record({command:'learn',data:{}},initial,null,{next:attempt});
  writer.finish(false);
  assert.equal(open(dir).events.length,0);
  const next={revision:0,job};
  writer.record({command:'learn',data:{}},initial,null,{next});
  next.revision=1;
  sessionTrace(dir,root,next);
  sessionTrace(dir,root,next);
  assert.equal((await verify(open(dir))).events,1);
  assert.throws(()=>sessionTrace(dir,root,{...next,revision:2}));
  assert.throws(()=>sessionTrace(dir,dir,next));
});

test('refuse shared directories, symlinks, skipped events or a changed event',t=>{
  const {dir,root}=fixture(t);
  fs.mkdirSync(dir,{mode:0o700});
  fs.chmodSync(dir,0o755);
  assert.throws(()=>open(dir,'edit'));
  fs.chmodSync(dir,0o700);
  const link=path.join(root,'link');
  fs.symlinkSync(dir,link);
  assert.throws(()=>open(link,'edit'));
  const log=open(dir,'edit');
  log.append({actor:'a'});log.append({actor:'b'});
  const file=path.join(dir,'event-000000001.json'),backup=fs.readFileSync(file);
  fs.unlinkSync(file);
  assert.throws(()=>open(dir));
  fs.writeFileSync(file,backup,{mode:0o600});
  const target=path.join(dir,JSON.parse(backup).key+'.json');
  fs.writeFileSync(target,'{}');
  assert.throws(()=>open(dir));
});

test('recover a link published before process exit without trusting unrelated hard links',t=>{
  const {dir}=fixture(t);
  const log=open(dir,'edit');
  log.append({actor:'test'});
  const event=path.join(dir,'event-000000001.json');
  const tmp=path.join(dir,'.tmp-'+randomUUID());
  fs.linkSync(event,tmp);
  assert.equal(open(dir,'edit').events.length,1);
  assert.equal(fs.existsSync(tmp),false);
  fs.linkSync(event,path.join(dir,'other'));
  assert.throws(()=>open(dir,'edit'));
});

test('starting a trace on an existing task waits for a fresh task before recording',t=>{
  const {dir,root}=fixture(t);
  const old={revision:16,job:{phase:'chosen',output:'private',task:{role:'方法'},tasks:[{title:'secret'}],index:0}};
  const trace=sessionTrace(dir,root,old);
  assert.equal(trace.active,false);
  trace.record({command:'suggest',data:{}},old,{scene});
  trace.record({command:'learn',data:{}},old,{scene},{error:'invalid'});
  assert.equal(open(dir).events.length,0);
  const next={revision:16,job:{phase:'saved',learn:true,task:{role:'方法'}}};
  trace.record({command:'learn',data:{}},old,{scene},{next});
  trace.finish(true);
  assert.equal(trace.active,true);
  const log=open(dir);
  assert.equal(log.events.length,1);
  assert.deepEqual(log.events[0].before,{revision:16,phase:'unrecorded'});
  assert.equal(fs.readdirSync(dir).filter(n=>/^[0-9a-f]{64}\.json$/.test(n)).length,1);
});

test('detect loss of the latest event even when the remaining prefix is valid',t=>{
  const {dir}=fixture(t);
  const log=open(dir,'edit');
  log.append({actor:'a'});log.append({actor:'b'});
  fs.unlinkSync(path.join(dir,'event-000000002.json'));
  assert.throws(()=>open(dir));
});
