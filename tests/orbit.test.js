'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {execFileSync}=require('node:child_process');
const {hero,scene}=require('../tools/orbit');
const T=require('../src/team');
test('the project illustration demonstrates a real one-property edit',()=>{
  const sample=require('../samples/orbit.json');
  assert.deepEqual(scene(),sample);
  const updated=JSON.parse(execFileSync(process.execPath,[
    require.resolve('../tools/edit.js'),require.resolve('../samples/orbit.json'),'Orbit','stroke','#E65D24'
  ]));
  assert.deepEqual(updated,scene('#E65D24'));
  const orbit=sample.nodes.find(g=>g.name==='Trajectory').children.find(n=>n.name==='Orbit');
  assert.equal(orbit.stroke,'#215CA0');
  const expected=scene();
  expected.nodes.find(g=>g.name==='Trajectory').children.find(n=>n.name==='Orbit').stroke='#E65D24';
  assert.deepEqual(updated,expected);
  for(const fig of [sample,updated,hero()])assert.deepEqual(T.reviews(fig),{layout:[],contrast:[],integrity:[]});
});
test('the front page artwork rebuilds from editable local scenes',()=>{
  const S=require('../src/scene'),fs=require('node:fs');
  const plate=require('../tools/plate')();
  assert.deepEqual(T.reviews(plate),{layout:[],contrast:[],integrity:[]});
  assert.doesNotMatch(S.svg(plate),/<image/);
  assert.ok(require('../src/pptx').encode(plate).length>10000);
  for(const [i,name] of ['navigation','route'].entries()){
    const example=T.execute(T.examples[i].plan);
    assert.equal(S.svg(example),fs.readFileSync(require.resolve('../media/'+name+'.svg'),'utf8'));
  }
});
