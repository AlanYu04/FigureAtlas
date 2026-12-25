'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../src/scene'),team=require('../src/team'),P=require('../src/pptx');
const build=require('../src/folios/method');

test('method folios cover five stages per topic with editable, distinct geometry and labels',()=>{
  const rows=build(),families=new Set(),topics=new Set(),geometry=new Set(),content=new Set();
  assert.equal(rows.length,125);
  for(const {title,scene,topic,family,brief} of rows){
    assert.ok(brief.includes(topic));
    assert.equal(scene.name,title);
    S.validate(scene);
    assert.deepEqual(team.reviews(scene),{layout:[],contrast:[],integrity:[]},title);
    const names=new Set(),shapes=[],labels=[];
    S.walk(scene.nodes,n=>{
      assert.ok(!names.has(n.name),n.name);
      names.add(n.name);
      if(n.type==='text')labels.push(n.text);
      else if(n.type!=='group')shapes.push([n.type,n.d,n.x,n.y,n.w,n.h]);
    });
    assert.ok(scene.notices?.length);
    assert.ok(labels.length>=8);
    geometry.add(JSON.stringify(shapes));
    content.add(JSON.stringify(labels.slice(2)));
    if(!families.has(family))assert.equal(Buffer.from(P.encode(scene)).toString('ascii',0,2),'PK');
    topics.add(topic);families.add(family);
  }
  assert.equal(families.size,5);assert.equal(topics.size,25);
  assert.equal(geometry.size,125);assert.equal(content.size,125);
});
