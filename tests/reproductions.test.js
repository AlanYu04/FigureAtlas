'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events');
const {load,feedback}=require('../tools/reproductions');
const cli=require.resolve('../tools/reproductions');
function fixture(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-reproductions-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const items=['abc.1','d-2'].map(id=>({id,title:'</script><script>bad()</script>$&',number:2,
    source:'https://example.org/paper',fonts:['A'],privateField:'private-field'}));
  const write=()=>fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify({version:1,items}));
  write();
  fs.mkdirSync(path.join(root,'files'));
  for(const {id} of items){
    fs.writeFileSync(path.join(root,'files',id+'.svg'),'<svg><script>bad()</script></svg>');
    fs.writeFileSync(path.join(root,'files',id+'.webp'),'sample');
  }
  return {root,target:path.join(root,'state'),items,write};
}

test('offline package uses relative images and escapes metadata without writing feedback',t=>{
  const {root,target,items,write}=fixture(t);
  execFileSync(process.execPath,[cli,root,'--offline']);
  const page=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert(!fs.existsSync(target));
  assert(!page.includes('private-field')&&!page.includes('<script>bad()')&&!page.includes('data:image'));
  const {offline,deck}=JSON.parse(page.match(/id="package">(.*?)<\/script>/s)[1]);
  assert(offline);
  assert.equal(deck[0].title,items[0].title);
  assert(page.includes("'files/'+id+'.svg'"));
  for(const changes of [{id:'../abc'},{id:'d-2'},{id:'D-2'},{frame:[0,0,1,2]},{frame:[1,1,0,0]},{frame:[0,0,'1',1]},{source:'javascript:bad()'}]){
    const original=items[0];
    items[0]={...original,...changes};
    write();
    assert.throws(()=>load(root));
    items[0]=original;
  }
  write();
  const file=path.join(root,'files/abc.1.webp');
  fs.unlinkSync(file);
  fs.symlinkSync(path.join(root,'manifest.json'),file);
  assert.throws(()=>load(root));
});

test('local same-origin review, no implicit votes, arbitrary order, conflict, undo and resume',{timeout:15000},async t=>{
  const {root,target}=fixture(t);
  const child=spawn(process.execPath,[cli,root,target,'0']);
  t.after(()=>child.kill());
  const url=String((await once(child.stdout,'data'))[0]).trim();
  const headers={origin:new URL(url).origin,'Content-Type':'application/json'};
  const read=async route=>(await fetch(url+route,{headers})).json();
  const {batch,choices}=await read('reproductions');
  assert.deepEqual(choices,[]);
  assert.equal((await fetch(url+'images/abc.1')).status,403);
  assert.equal((await fetch(url+'files/abc.1.svg',{headers})).status,404);
  const [copy,original]=await read('images/abc.1');
  assert.match(copy,/^data:image\/svg\+xml;base64,[a-zA-Z0-9+/=]+$/);
  assert.match(original,/^data:image\/webp;base64,/);
  const file=path.join(target,'reproductions.json');
  assert(!fs.existsSync(file));
  const post=async(revision,action,id='d-2',extra={})=>(await fetch(url+'reproductions',{
    method:'POST',headers:{...headers,...extra},body:JSON.stringify({revision,action,id,batch})
  })).status;
  assert.equal(await post(0,'keep','d-2',{origin:'https://example.org'}),403);
  assert.equal(await post(0,'keep','missing'),400);
  assert.equal(await post(0,'bogus'),400);
  assert.equal(await post(0,'undo'),400);
  assert.equal(await post(0,'keep'),200);
  assert.equal(await post(0,'revise'),409);
  assert.equal(await post(1,'revise','abc.1'),200);
  assert.equal(await post(2,'skip'),200);
  assert.equal(await post(3,'undo'),200);
  assert.equal(fs.statSync(file).mode&0o077,0);
  assert.deepEqual(feedback(target,load(root)).read().choices,[{id:'d-2',action:'keep'},{id:'abc.1',action:'revise'}]);
  fs.writeFileSync(path.join(root,'files/abc.1.svg'),'changed');
  assert.equal((await fetch(url+'images/abc.1',{headers})).status,500);
  assert.throws(()=>feedback(target,load(root)));
});
