'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process'),{createHash}=require('node:crypto');
const {empty,session}=require('../src/picker/session');
const script=require.resolve('../tools/agent');
const key=rows=>createHash('sha256').update(JSON.stringify(rows.map(r=>[r.id,r.title]))).digest('hex');
function setup(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-migrate-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const [source,dest,old,next,images]=['original','new','old.json','next.json','images'].map(n=>path.join(root,n));
  for(const d of [source,dest,images])fs.mkdirSync(d,{mode:0o700});
  const rows=[{id:'a',title:'Alpha',colors:'#001122'},{id:'b',title:'Beta',colors:'#ffffff'}];
  const expanded=[{id:'c',title:'New'},rows[1],rows[0]];
  const app=session({rows}),state={...empty(),revision:5,libraryId:key(rows)};
  app.learn(state,{axes:['colors'],count:2});
  app.act(state,'keep');
  const save=(file,data)=>fs.writeFileSync(file,JSON.stringify(data));
  const file=path.join(source,'session.json'),output=path.join(dest,'session.json');
  save(file,state);save(old,rows);save(next,expanded);
  function run(ok=true){
    const p=spawnSync(process.execPath,[script,'migrate',source,dest,old,next,images],{encoding:'utf8',timeout:5000});
    assert.equal(p.status,ok?0:1,p.stderr||p.stdout);
    if(ok)return JSON.parse(fs.readFileSync(output,'utf8'));
  }
  return {source,dest,rows,expanded,app,state,run,save,file,output,old,next};
}

test('explicit migration keeps the exact vote history, current card, revision and undo stack',t=>{
  const {run,state,file,expanded}=setup(t);
  const copy=run();
  const persisted=JSON.parse(JSON.stringify(state));
  assert.deepEqual(copy,{...persisted,libraryId:key(expanded)});
  assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),persisted);
  session({rows:expanded}).act(copy,'undo');
  assert.equal(copy.job.votes.length,0);
  run(false);
});

test('reject replacement IDs, changed titles, wrong source order, unsafe states and occupied destinations',t=>{
  const {rows,expanded,save,file,state,old,next,output,run}=setup(t);
  for(const changed of [[rows[1]],[{...rows[0],title:'New'},rows[1]],rows]){
    save(next,changed);run(false);
  }
  save(next,expanded);
  save(old,rows.slice().reverse());run(false);
  save(old,rows);
  for(const invalid of [{...state,version:0},{...state,job:{}},{...state,profiles:null}]){
    save(file,invalid);run(false);
  }
  assert.ok(!fs.existsSync(output));
  save(file,state);save(output,'untouched');run(false);
  assert.equal(JSON.parse(fs.readFileSync(output,'utf8')),'untouched');
});

test('reordering alone is supported and the selected export is preserved without following links',async t=>{
  const {rows,state,app,source,dest,next,save,file,run}=setup(t);
  await app.ask(state,{task:{title:'Query',steps:['Query','Search','Read']},count:0});
  app.act(state,'keep');
  const name='draft-00000000-0000-0000-0000-000000000000';
  state.job.output=name;
  const draft=path.join(source,name);
  fs.mkdirSync(draft);save(file,state);save(next,rows.slice().reverse());
  for(const f of ['figure.svg','figure.pptx','figure.scene.json','task.json'])save(path.join(draft,f),f);
  const review=path.join(draft,'review.json');
  fs.symlinkSync(file,review);
  run(false);assert.deepEqual(fs.readdirSync(dest),[]);
  fs.unlinkSync(review);save(review,'review');
  const copy=run();
  assert.deepEqual(copy.profiles,JSON.parse(JSON.stringify(state.profiles)));
  assert.equal(fs.readFileSync(path.join(dest,name,'review.json'),'utf8'),'"review"');
});
