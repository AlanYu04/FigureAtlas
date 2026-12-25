'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const T=require('../src/export/team'), S=require('../src/craft/scene');
test('text-only series compiles to editable, named layers with repeatable geometry',async()=>{
  for(const task of T.examples){
    const result=await T.run(task);
    assert.equal(result.approval,'pending');
    assert.match(S.svg(result.scene),/<text /);
    assert.doesNotMatch(S.svg(result.scene),/<image/);
    assert.deepEqual(result.scene,(await T.run(task)).scene);
  }
});
test('independent reviews cannot mutate claims, locked colors or human approval',async()=>{
  const c=S.canvas('test');c.group('title',()=>c.text('data','32 maps',10,10,260,30,'#eeeeee'));
  const agents={plan:()=>({scene:c.scene}),critics:{
    one:({scene})=>{scene.nodes=[];return [{issue:'too light'}];},
    two:({scene})=>{assert.equal(scene.nodes.length,1);return [];}
  },revise:()=>[{layer:'data',text:'fabricated',fill:'#000000',size:29}]};
  const r=await T.run({brief:'text only',required:['32 maps','missing'],locks:['color']},agents);
  assert.equal(r.planner,'agent');assert.equal(r.rounds.length,2);
  const t=r.scene.nodes[0].children[0];
  assert.equal(t.fill,'#eeeeee');assert.equal(t.text,'32 maps');
  assert.equal(r.rounds[1].report.integrity.length,1);
  assert.equal(r.approval,'pending');
  const repaired=await T.run({plan:{scene:c.scene}});
  assert.equal(repaired.rounds.at(-1).report.contrast.length,0);
});
test('no arbitrary SVG, image or markup injection',async()=>{
  const c=S.canvas('ok');
  c.text('x','</text><script>',20,30,128,15,'#114466');
  assert.doesNotMatch(S.svg(c.scene),/<script/);
  c.scene.nodes.push({type:'image',name:'external'});
  assert.throws(()=>T.execute({scene:c.scene}));
  await assert.rejects(T.run({brief:'No planner'}));
});
test('repairs distinguish duplicate label names and leave unfit text flagged and editable',async()=>{
  const c=S.canvas('test');
  c.group('base',()=>{
    c.text('title','A'.repeat(120),5,5,30,20,'#eeeeee');
    c.rect('dark',0,65,300,80,'#101010');
    c.text('title','Dark background',9,72,237,18,'#ffffff');
  });
  const out=await T.run({plan:{scene:c.scene}});
  assert.equal(out.scene.nodes[0].children.at(-1).fill,'#ffffff');
  assert.ok(out.rounds.at(-1).report.layout.length);
  assert.ok(require('../src/export/pptx').encode(out.scene).length);
});
test('unparseable coordinates fail before export',()=>{
  for(const d of ['M .5 2 L 3 4','M 5 2 L 3 4 -']){
    const c=S.canvas('bad geometry');c.path('fault',d);
    assert.throws(()=>S.validate(c.scene));
  }
});
test('unrelated metadata and invalid text are blocked before model review or download',async()=>{
  const c=S.canvas('local');
  c.text('data','text',5,5,40,15,'#111111');
  await assert.rejects(T.run({brief:'ok',required:[{private:true}]},{plan:()=>{throw Error('unexpected');}}),/请检查/);
  assert.throws(()=>S.validate({...c.scene,privateInfo:'omit'}));
  assert.throws(()=>S.validate({...c.scene,notices:[{note:1}]}));
  assert.throws(()=>S.validate({...c.scene,name:'\ud800'}));
  c.scene.nodes[0].meta={};
  assert.throws(()=>S.validate(c.scene));
});
test('multiline attribution must remain valid XML in exported and imported scenes',()=>{
  const scene=T.execute(T.examples[0].plan);
  scene.notices=['Author & Team\n\tLicense <permitted>'];
  assert.match(S.svg(scene),/<metadata>Author &amp; Team\n\tLicense &lt;permitted&gt;<\/metadata>/);
  for(const ch of ['\0','\x08','\x0b','\x0c','\x1f','\ufffe','\uffff','\ud800']){
    assert.throws(()=>S.validate({...scene,notices:['License'+ch]}),/notices/);
  }
});
