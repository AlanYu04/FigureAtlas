'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const S=require('../src/craft/scene.js');
const tool=path.join(__dirname,'../tools/edit.js');

function fixture(t){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-edit-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  const file=path.join(tmp,'figure.json');
  const c=S.canvas('Sample');
  c.scene.font='Chalkboard SE';
  c.group('System',()=>{
    c.path('Trace','M 5 5 L 100 80','none','#233746',3);
    c.group('Label set',()=>c.text('Label','Initial',60,100,300,20,'#124281'));
  });
  const save=scene=>fs.writeFileSync(file,JSON.stringify(scene));
  save(c.scene);
  const run=(...args)=>spawnSync(process.execPath,[tool,file,...args],{cwd:tmp,encoding:'utf8'});
  const reject=(...args)=>{
    const r=run(...args);
    assert.equal(r.status,1);
    assert.equal(r.stdout,'');
    assert.ok(r.stderr.trim());
  };
  return {scene:c.scene,tmp,file,save,run,reject};
}

test('CLI changes one property in a validated copy, never touches input or interprets labels',t=>{
  const {scene,file,tmp,run}=fixture(t);
  for(const [name,prop,value] of [['Trace','stroke','#E65D24'],['Trace','fill','#AabbCC'],
    ['Label','text','<script>process.exit(7)</script> & 星']]){
    const result=run(name,prop,value);
    assert.equal(result.status,0,result.stderr);
    assert.equal(result.stderr,'');
    const expected=structuredClone(scene);
    S.walk(expected.nodes,n=>{if(n.name===name)n[prop]=value;});
    assert.deepEqual(S.validate(JSON.parse(result.stdout)),expected);
    assert.equal(fs.readFileSync(file,'utf8'),JSON.stringify(scene));
    assert.deepEqual(fs.readdirSync(tmp),['figure.json']);
  }
});

test('CLI rejects invalid values, unavailable properties and ambiguous layers before printing',t=>{
  const {scene,save,reject,file}=fixture(t);
  const valid=['Trace','stroke','#ABCDEF'];
  for(const args of [[],[...valid,'extra'],['System','fill','#123456'],['Missing','text','x'],
    ['Trace','text','x'],['Label','stroke','#123456'],['Trace','fill','none'],['Trace','fill','#fff'],
    ['Trace','fill','#00112233'],['Trace','__proto__','x'],['Label','text','bad\nlabel'],
    ['Label','text','x'.repeat(601)]])reject(...args);
  for(const bad of [{...scene,version:2},{plan:{scene}},[scene],{...scene,nodes:[...scene.nodes,...scene.nodes]}]){
    save(bad);reject(...valid);
  }
  fs.writeFileSync(file,'process.exit(7)');
  reject(...valid);
  fs.unlinkSync(file);
  reject(...valid);
});
