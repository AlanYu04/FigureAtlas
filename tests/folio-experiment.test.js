'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const S=require('../src/scene'),{reviews}=require('../src/team');
const build=require('../src/folios/experiment');

test('experimental folios have distinct data geometry, editable layers and visible synthetic labels',()=>{
  const all=build(),geometry=new Set(),titles=new Set();
  assert.equal(all.length,125);
  assert.equal(new Set(all.map(f=>f.topic)).size,25);
  assert.equal(new Set(all.map(f=>f.family)).size,10);
  for(const {scene,title,brief} of all){
    titles.add(title);
    assert.ok(brief.length>20);
    S.validate(scene);
    assert.deepEqual(reviews(scene,['Synthetic data']),{layout:[],contrast:[],integrity:[]},title);
    const names=new Set(),shapes=[];
    S.walk(scene.nodes,n=>{
      assert.ok(!names.has(n.name),n.name);
      names.add(n.name);
      if(n.type!=='text'&&n.type!=='group')shapes.push([n.type,n.x,n.y,n.w,n.h,n.d]);
      if(n.x!=null)assert.ok(n.x>=0&&n.y>=0&&n.x+n.w<=scene.width&&n.y+n.h<=scene.height,n.name);
    });
    geometry.add(JSON.stringify(shapes));
  }
  assert.equal(geometry.size,125);
  assert.equal(titles.size,125);
});
