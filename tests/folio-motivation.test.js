'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {validate,walk}=require('../src/scene');
const {reviews}=require('../src/team');
const build=require('../src/folios/motivation');
test('motivation cases use distinct tasks and non-text geometry with addressable layers',()=>{
  const entries=build(),graphics=new Set(),words=new Set(),families=new Set();
  assert.equal(entries.length,125);
  assert.equal(new Set(entries.map(e=>e.title)).size,125);
  assert.equal(new Set(entries.map(e=>e.brief)).size,125);
  for(const {title,topic,family,brief,scene} of entries){
    families.add(family);
    for(const field of [title,topic,family,brief])assert.ok(field?.trim());
    validate(scene);
    const labels=[],visual=[],names=new Set();
    walk(scene.nodes,n=>{
      assert.ok(!names.has(n.name),n.name);names.add(n.name);
      if(n.type==='text')labels.push(n.text);
      else if(n.type!=='group')visual.push([n.type,n.x,n.y,n.w,n.h,n.d]);
      if(n.type==='path'){
        const values=n.d.match(/-?\d+(?:\.\d+)?/g).map(Number);
        assert.ok(values.every((v,i)=>v>=0&&v<=(i%2?scene.height:scene.width)),title+' '+n.name);
      }else if(n.type!=='group')assert.ok(n.x>=0&&n.y>=0&&n.x+n.w<=scene.width&&n.y+n.h<=scene.height,title+' '+n.name);
    });
    assert.ok(labels.includes('Illustrative scenario'));
    assert.ok(names.size>=35);
    assert.deepEqual(reviews(scene),{layout:[],contrast:[],integrity:[]},title);
    graphics.add(JSON.stringify(visual));
    words.add(labels.slice(3).join('/'));
  }
  assert.equal(families.size,5);
  assert.equal(words.size,125);assert.equal(graphics.size,125);
});
