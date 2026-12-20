'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
function fixture(t){
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-create-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  const run=(args,input)=>spawnSync(process.execPath,[require.resolve('../tools/create'),...args],
    {cwd,input,encoding:'utf8',env:{...process.env,ATLAS_CHAT_URL:'',ATLAS_MODEL:''}});
  const ok=(args,input)=>{const r=run(args,input);assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout);};
  const fail=(args,input)=>{const r=run(args,input);assert.equal(r.status,1);assert.equal(r.stdout,'');};
  const read=f=>fs.readFileSync(path.join(cwd,f),'utf8');
  return {cwd,ok,fail,read,json:f=>JSON.parse(read(f)),write:(f,v)=>fs.writeFileSync(path.join(cwd,f),v)};
}
const brief='Survey: Read the map → Sail by boat → Record the forest';
test('generate A/B, inspect private trace, consciously remember B and reuse its layout',t=>{
  const {cwd,ok,fail,read,json,write}=fixture(t);
  write('brief.txt',brief);
  write('taste.json',JSON.stringify({rows:[{role:'方法',id:'hiddenID',layout:'分阶段',title:'hiddenTitle'}],
    votes:[{id:'hiddenID',choice:'keep'}]}));
  ok(['brief.txt','first','--preference','taste.json']);
  const trace=json('first/run.json');
  assert.equal(trace.approval,'pending');
  assert.equal(trace.style.kept,1);
  assert.equal(trace.reviews.length,3);
  assert.equal(trace.selected,['A','B'][trace.index]);
  assert.doesNotMatch(read('first/run.json'),/Survey|hiddenTitle|hiddenID|votes|brief/);
  for(const id of ['A','B']){
    for(const file of ['figure.pptx','figure.svg','figure.scene.json','proposal.json','review.json']){
      assert.doesNotMatch(read('first/'+id+'/'+file),/hiddenTitle|hiddenID/);
    }
    assert.equal(read('first/'+id+'/figure.pptx').slice(0,2),'PK');
    assert.ok(read('first/index.html').includes(id+'/figure.svg'));
  }
  assert.equal(fs.readdirSync(path.join(cwd,'first')).length,5);
  fail(['brief.txt','first']);
  ok(['accept','first/B','chosen.json']);
  fail(['accept','first/A','chosen.json']);
  const layout=json('first/B/proposal.json').layout;
  assert.equal(json('chosen.json').entries[0].layout,layout);
  ok(['-','again','--memory','chosen.json'],JSON.stringify({brief,models:true}));
  assert.equal(json('again/run.json').mode,'offline');
  assert.equal(json('again/A/proposal.json').layout,layout);
  ok(['accept','again/A','next.json','--memory','chosen.json']);
  assert.equal(json('next.json').entries.length,2);
  ok(['-','example','--reference','first/B/figure.scene.json'],brief);
  assert.equal(json('example/A/proposal.json').layout,layout);
});
test('escape story text and reject invalid requests without leaving a destination',t=>{
  const {cwd,ok,fail,read,write}=fixture(t);
  const data=JSON.stringify({title:'<script>alert(1)</script>',steps:['Observe','Draw','Check']});
  ok(['-','ok'],data);
  assert.match(read('ok/index.html'),/&lt;script&gt;/);
  assert.doesNotMatch(read('ok/index.html'),/<script/i);
  for(const args of [['--whatever'],['--memory'],['--models','--models'],['--models']])fail(['-','bad',...args],data);
  for(const input of ['{','[]','{}',Buffer.from([255]),'x'.repeat(6001)])fail(['-','bad'],input);
  write('bad.json','plain: see → read → draw');
  fail(['bad.json','bad']);
  fail(['accept','ok/A','bad','--models']);
  assert.equal(fs.existsSync(path.join(cwd,'bad')),false);
});
