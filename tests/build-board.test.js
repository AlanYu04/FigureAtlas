'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
test('the standalone selection board embeds only explicitly requested references',t=>{
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-build-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  const run=(...args)=>spawnSync(process.execPath,[require.resolve('../tools/build-board'),...args],{cwd,encoding:'utf8',maxBuffer:8*1024**2});
  const row={id:'ref-123',title:'private</script>marker',kind:'mine',image:'data:image/png;base64,AAAA'};
  const write=x=>fs.writeFileSync(path.join(cwd,'data.json'),JSON.stringify(x));
  write([row]);
  const pub=run();
  assert.equal(pub.status,0);
  assert.doesNotMatch(pub.stdout,/private.*marker|<script src=|<link rel="stylesheet"/);
  const mixer=run('--mix');
  assert.equal(mixer.status,0);
  assert.match(mixer.stdout,/<body class="fast" data-start="mix">/);
  assert.match(mixer.stdout,/id="mx-feedback"/);
  assert.doesNotMatch(mixer.stdout,/<script src=|<link rel="stylesheet"/);
  const privateBoard=run('--catalog','data.json');
  assert.equal(privateBoard.status,0);
  assert.doesNotMatch(privateBoard.stdout,/private<\/script>marker/);
  assert.match(privateBoard.stdout,/private\\u003c\/script>marker/);
  write([{...row,recommend:false,visual:Array(32).fill(.4)}]);
  const page=run('--catalog','data.json').stdout;
  const data=JSON.parse(page.split('id="board-data" type="application/json">')[1].split('</script>')[0]);
  for(const {id} of require('../src/starter').list){
    const source=fs.readFileSync(require.resolve('../samples/styles/'+id+'.svg'));
    assert.equal(data.assets[id],'data:image/svg+xml;base64,'+source.toString('base64'));
  }
  assert.deepEqual(data.picks,[]);
  assert.equal(data.rows[0].visual.length,32);
  for(const input of [[{...row,id:['ref-A']}],[{...row,image:[row.image]}],[row,row],[{...row,image:'https://example.com/'}],[{...row,id:'cast'}]]){
    write(input);assert.notEqual(run('--catalog','data.json').status,0);
  }
});

test('starter previews use enabled, role-specific choices without updating the profile',()=>{
  const A=require('../src/author'),{list}=require('../src/starter');
  require('../src/board-starters');
  const {recommend}=globalThis.AtlasBoardStarters;
  const profile=A.empty();
  const artTopics={field:['场景与角色','绘图与排版']};
  const topics=x=>x.topics||artTopics[x.id]||[];
  const first=role=>list[recommend(list,items=>A.scores(profile,role,items,topics)).best].id;
  assert.equal(first('方法'),'field');
  const entry=profile.roles['方法']={...A.blank(),topics:['绘图与排版'],rows:A.capture([
    {id:'font',aspects:['字体'],font:'Georgia',colors:list[2].colors}
  ])};
  const before=structuredClone(profile);
  assert.equal(first('方法'),'press');
  assert.equal(first('实验'),'field');
  assert.deepEqual(profile,before);
  entry.rows=A.capture([{id:'color',aspects:['配色'],colors:list[2].colors,font:'Georgia'}]);
  assert.equal(first('方法'),'studio');
  entry.enabled=false;
  assert.equal(first('方法'),'field');
});
