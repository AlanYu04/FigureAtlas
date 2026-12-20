'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),http=require('node:http');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {once}=require('node:events');
const script=require.resolve('../tools/board');
const selection={version:1,confirmed:true,kind:'figureatlas-selection',purpose:'宣传首图',brief:'蜜蜂授粉',notes:'不加说明',
  items:[{id:'🐝',title:'小蜜蜂',kind:'elements',aspects:['整图'],note:'加图例',suggestion:'手绘',rank:1}]};

async function board(t,stdin=false){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-board-'));
  const file=path.join(root,'board.html'),dir=path.join(root,'choices');
  fs.writeFileSync(file,'<!DOCTYPE html><title>测试</title>');
  const child=spawn(process.execPath,[stdin?'-':script,file,dir],{cwd:root});
  if(stdin==='bundled'){
    const author=fs.readFileSync(require.resolve('../src/author'),'utf8');
    child.stdin.end(author+'\n;\n'+fs.readFileSync(script,'utf8').replace(/^#![^\n]*/,''));
  }else if(stdin)child.stdin.end(fs.readFileSync(script));
  t.after(async()=>{
    if(child.exitCode===null&&child.signalCode===null){
      const closed=once(child,'close');child.kill();await closed;
    }
    fs.rmSync(root,{recursive:true,force:true});
  });
  const url=await Promise.race([once(child.stdout,'data').then(([chunk])=>String(chunk).trim()),
    once(child,'exit').then(()=>{throw Error('Board failed to start');})]);
  assert.match(url,/^http:\/\/127\.0\.0\.1:\d+\/$/);
  const origin=new URL(url).origin;
  const send=(body,headers={})=>fetch(url+'selection',{method:'POST',headers:{
    origin,'content-type':'application/json; charset=utf-8',...headers},body:JSON.stringify(body)});
  return {url,dir,send,latest:path.join(dir,'selection.json')};
}

test('only the chosen HTML and confirmed JSON are served; snapshots survive edits',async t=>{
  const {url,send,dir,latest}=await board(t,true);
  const [fromChat]=await once(http.get(url,{headers:{'sec-fetch-site':'cross-site','sec-fetch-mode':'navigate','sec-fetch-dest':'document'}}),'response');
  fromChat.resume();
  assert.equal(fromChat.statusCode,200);
  const page=await fetch(url);
  assert.match(await page.text(),/测试/);
  assert.equal(page.headers.get('access-control-allow-origin'),null);
  assert.equal(await (await fetch(url+'selection')).json(),null);
  assert.equal((await send({...selection,confirmed:undefined})).status,400);
  const mixed={...selection.items[0],aspects:['整图','配色']};
  assert.equal((await send({...selection,items:[mixed]})).status,400);
  const first=await (await send(selection)).json();
  require('node:child_process').execFileSync(process.execPath,[require.resolve('../tools/brief'),latest,path.join(dir,'handoff')]);
  assert.equal(first.ok,true);
  const changed={...selection,brief:'改图'};
  const second=await (await send(changed)).json();
  assert.notEqual(first.snapshot,second.snapshot);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,first.snapshot))),selection);
  assert.deepEqual(JSON.parse(fs.readFileSync(latest)),changed);
  assert.deepEqual(await (await fetch(url+'selection')).json(),changed);
  for(const name of ['board.html','selection.json','selection?q=x',first.snapshot])assert.equal((await fetch(url+name)).status,404);
});

test('foreign hosts, cross-site writes, oversized bodies and non-selection data are refused',async t=>{
  const {url,send,latest}=await board(t);
  const req=http.get(url,{headers:{Host:'attacker.invalid'}});
  const [res]=await once(req,'response');res.resume();
  assert.equal(res.statusCode,403);
  for(const headers of [{origin:'null'},{origin:'https://evil.test'},{'sec-fetch-site':'cross-site'}]){
    assert.equal((await send(selection,headers)).status,403);
  }
  assert.equal((await send(selection,{'content-type':'text/plain'})).status,415);
  assert.equal((await send({...selection,notes:'x'.repeat(2097152)})).status,413);
  for(const data of [null,{}, {...selection,kind:'wrong'},{...selection,confirmed:false},
    {...selection,items:[]},{...selection,items:[...selection.items,...selection.items]},
    {...selection,items:[{...selection.items[0],aspects:[]}]}, {...selection,items:[{}]},
    {...selection,extra:'data:image/png;base64,AA=='},{...selection,extra:{image:'png'}}]){
    assert.equal((await send(data)).status,400);
  }
  assert.ok(!fs.existsSync(latest));
});

test('a replaced selection file cannot leak or overwrite other files',async t=>{
  const {url,send,dir,latest}=await board(t);
  const file=path.join(dir,'other');
  fs.writeFileSync(file,'unrelated');
  fs.symlinkSync(file,latest);
  assert.ok(!(await fetch(url+'selection')).ok);
  assert.ok(!(await send(selection)).ok);
  assert.equal(fs.readFileSync(file,'utf8'),'unrelated');
  fs.unlinkSync(latest);
  fs.writeFileSync(latest,'not an atlas selection');
  assert.ok(!(await send(selection)).ok);
  assert.equal(fs.readFileSync(latest,'utf8'),'not an atlas selection');
});

const profile={version:1,kind:'figureatlas-profile',revision:0,roles:{
  '宣传首图':{enabled:true,preferences:'手写标题',avoid:'',workflow:'',topics:[],rows:[]}
}};
function profileClient(url){
  const origin=new URL(url).origin;
  const read=()=>fetch(url+'profile',{headers:{'sec-fetch-site':'same-origin'}});
  const save=(data,headers={})=>fetch(url+'profile',{method:'POST',headers:{
    origin,'content-type':'application/json',...headers},body:JSON.stringify(data)});
  return {read,save};
}
test('profile updates are revision checked, clearable and independent of confirmed selections',async t=>{
  const {url,dir,send}=await board(t,'bundled');
  const {read,save}=profileClient(url);
  assert.equal(await (await read()).json(),null);
  const updates=await Promise.all([save(profile),save(profile)]);
  assert.deepEqual(updates.map(r=>r.status).sort(),[200,409]);
  assert.deepEqual(await updates.find(r=>r.ok).json(),{ok:true,revision:1});
  assert.deepEqual(await (await read()).json(),{...profile,revision:1});
  assert.deepEqual(fs.readdirSync(dir),['profile.json']);
  assert.equal(fs.statSync(path.join(dir,'profile.json')).mode&0o077,0);
  assert.equal(await (await fetch(url+'selection')).json(),null);
  assert.equal((await send(selection)).status,200);
  const cleared={...profile,revision:1,roles:{}};
  assert.deepEqual(await (await save(cleared)).json(),{ok:true,revision:2});
  assert.deepEqual(await (await read()).json(),{...cleared,revision:2});
  assert.equal((await save(profile)).status,409);
  assert.deepEqual(fs.readdirSync(dir).filter(n=>n.includes('profile')),['profile.json']);
  assert.deepEqual(await (await fetch(url+'selection')).json(),selection);
});
test('profiles require same-origin access and reject images, unrelated records and redirected files',async t=>{
  const {url,dir}=await board(t);
  const {read,save}=profileClient(url);
  assert.equal((await fetch(url+'profile')).status,403);
  assert.equal((await fetch(url+'profile',{headers:{origin:'https://example.com'}})).status,403);
  assert.equal((await save(profile,{origin:'null'})).status,403);
  assert.equal((await save(profile,{'sec-fetch-site':'cross-site'})).status,403);
  assert.equal((await save({...profile,extra:'x'.repeat(2097152)})).status,413);
  const image=structuredClone(profile);
  image.roles['宣传首图'].preferences='data:image/png;base64,AA==';
  for(const data of [null,selection,image,{...profile,revision:-1},{...profile,roles:{other:{}}}]){
    assert.equal((await save(data)).status,400);
  }
  assert.equal(await (await read()).json(),null);
  const file=path.join(dir,'outside'),latest=path.join(dir,'profile.json');
  fs.writeFileSync(file,JSON.stringify(profile));
  fs.symlinkSync(file,latest);
  assert.equal((await read()).status,500);
  assert.equal((await save(profile)).status,500);
  assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),profile);
  fs.unlinkSync(latest);
  fs.writeFileSync(latest,'unrelated');
  assert.equal((await save(profile)).status,500);
  assert.equal(fs.readFileSync(latest,'utf8'),'unrelated');
});
