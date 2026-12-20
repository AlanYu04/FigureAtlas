'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const profile={version:1,kind:'figureatlas-profile',revision:1,roles:{
  '宣传首图':{enabled:true,preferences:'使用手绘感',avoid:'避免拥挤',workflow:'privateWorkflow',topics:['人机反馈'],
    rows:[{id:'ref-private',choice:'keep',layout:'对照',colors:'#123456 #888888',topics:[]}]}
}};
const task={role:'宣传首图',steps:['Observe','Draw','Check']};
const flag=['--profile','profile.json'];
function setup(t){
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-profile-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  const write=(file,v)=>fs.writeFileSync(path.join(cwd,file),JSON.stringify(v));
  write('profile.json',profile);
  const run=(dest,args=flag,input=task)=>spawnSync(process.execPath,[require.resolve('../tools/create'),'-',dest,...args],
    {cwd,input:JSON.stringify(input),encoding:'utf8',env:{...process.env,ATLAS_CHAT_URL:'',ATLAS_MODEL:''}});
  const ok=(...args)=>{const r=run(...args);assert.equal(r.status,0,r.stderr);};
  const read=file=>fs.readFileSync(path.join(cwd,file),'utf8');
  return {write,run,ok,read,exists:file=>fs.existsSync(path.join(cwd,file)),style:d=>JSON.parse(read(d+'/run.json')).style};
}
test('offline profiles use only the enabled role and separate personal guidance from output',t=>{
  const {ok,style,read}=setup(t);
  ok('draft');
  assert.equal(style('draft').kept,1);
  assert.equal(style('draft').layouts[0],'fold');
  const notes=read('draft/author-notes.txt');
  for(const value of ['使用手绘感','避免拥挤','人机反馈'])assert.ok(notes.includes(value));
  assert.doesNotMatch(notes,/privateWorkflow|ref-private/);
  for(const file of ['index.html','run.json','A/figure.svg','B/figure.scene.json'])
    assert.doesNotMatch(read('draft/'+file),/privateWorkflow|ref-private|使用手绘感|避免拥挤|人机反馈/);
});
test('input and command line preferences take precedence over profile measurements',t=>{
  const {ok,style,write}=setup(t);
  const preference={rows:[{id:'a',layout:'循环'}],votes:[{id:'a',choice:'keep'}]};
  write('preferred.json',preference);
  ok('specified',[...flag,'--preference','preferred.json']);
  ok('inline',flag,{...task,preference});
  for(const dir of ['specified','inline'])assert.equal(style(dir).layouts[0],'arc');
});
test('profiles never activate implicitly or for other roles, disabled roles, or model runs',t=>{
  const {ok,run,style,write,exists}=setup(t);
  ok('implicit',[],{...task,profile:'profile.json'});
  ok('other',flag,{steps:task.steps});
  const disabled=structuredClone(profile);
  disabled.roles['宣传首图'].enabled=false;
  write('profile.json',disabled);
  ok('off');
  for(const dir of ['implicit','other','off']){
    assert.equal(style(dir).kept,0);
    assert.equal(exists(dir+'/author-notes.txt'),false);
  }
  const denied=run('remote',['--models',...flag]);
  assert.equal(denied.status,1);
  assert.match(denied.stderr,/--profile/);
  assert.equal(exists('remote'),false);
  write('profile.json',{...profile,version:99});
  assert.equal(run('bad').status,1);
  assert.equal(exists('bad'),false);
});
