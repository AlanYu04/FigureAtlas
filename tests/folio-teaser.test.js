'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {reviews}=require('../src/team'),S=require('../src/scene');
const build=require('../src/folios/teaser');
test('map questions have verified paths, explicit origins and editable answer keys',()=>{
  const all=build();
  assert.equal(all.length,125);
  assert.equal(new Set(all.map(f=>f.family)).size,5);
  for(const {title,scene} of all){
    assert.deepEqual(reviews(S.validate(scene)),{layout:[],contrast:[],integrity:[]},title);
    const layers=[];
    S.walk(scene.nodes,n=>layers.push(n));
    assert.equal(new Set(layers.map(n=>n.name)).size,layers.length);
    if(title.endsWith('Detour')){
      const path=layers.find(n=>n.name.endsWith('Route center'));
      const steps=path.d.split('L ').length-1;
      assert.ok(steps>8);
      assert.ok(layers.find(n=>n.name==='Path legend').text.startsWith(steps+' moves'));
    }
  }
});
