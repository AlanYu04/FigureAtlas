'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../src/scene'),T=require('../src/team');
const scene=JSON.parse(require('node:child_process').execFileSync(process.execPath,[require.resolve('../tools/coastal-map')],{encoding:'utf8'}));
test('coastal map has two independently editable routes with shared endpoints',()=>{
  S.validate(scene);
  assert.equal(scene.font,'Chalkboard SE');
  const nodes=[];
  S.walk(scene.nodes,n=>nodes.push(n));
  const [upper,lower]=['Upper route','Lower route'].map(name=>{
    const found=nodes.filter(n=>n.name===name);
    assert.equal(found.length,1);
    assert.equal(found[0].type,'path');
    return found[0];
  });
  assert.equal(upper.dash,true);
  assert.equal(lower.dash,false);
  assert.notEqual(upper.stroke,lower.stroke);
  const ends=n=>n.d.split(' ').slice(0,3).concat(n.d.split(' ').slice(-2));
  assert.deepEqual(ends(upper),ends(lower));
  for(const key of ['Sailboat','Island','Lighthouse'])assert.ok(nodes.some(n=>n.name===key&&n.type==='group'));
  assert.deepEqual(T.reviews(scene),{layout:[],contrast:[],integrity:[]});
});

test('the homepage example recolors the upper route and arrowhead only',()=>{
  const {execFileSync}=require('node:child_process');
  const edit=require.resolve('../tools/edit');
  const original=require('../samples/coast.json');
  assert.deepEqual(original,scene);
  const input=execFileSync(process.execPath,[edit,require.resolve('../samples/coast.json'),'Upper route','stroke','#7650B2']);
  const updated=JSON.parse(execFileSync(process.execPath,[edit,'-','North arrowhead','fill','#7650B2'],{input}));
  const expected=structuredClone(original);
  S.walk(expected.nodes,n=>{
    if(n.name==='Upper route')n.stroke='#7650B2';
    if(n.name==='North arrowhead')n.fill='#7650B2';
  });
  assert.deepEqual(updated,expected);
  assert.deepEqual(T.reviews(updated),{layout:[],contrast:[],integrity:[]});
});
