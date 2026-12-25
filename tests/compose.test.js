'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {draw}=require('../src/export/compose'),S=require('../src/craft/scene'),T=require('../src/export/team'),P=require('../src/export/pptx');
const steps=[
  ['Flowering','fluent-sunflower'],['Pollination','fluent-honeybee'],['种子成熟','lucide-sprout'],
  ['New plant','fluent-seedling'],['Flower < & >','fluent-tulip']
].map(([label,icon])=>({label,icon}));
const story={title:'A season in the meadow',steps};
for(const layout of ['flow','arc','fold']){
  test(layout+' keeps each step and illustration editable, retains notices and fits labels',()=>{
    for(const count of [3,4,5]){
      const input={...story,steps:steps.slice(0,count)};
      const a=draw(input,{colors:['#FF7733','#1188AA'],font:'Georgia',whitespace:.7,aspect:2},layout);
      assert.deepEqual(T.reviews(a,[input.title,...input.steps.map(s=>s.label)]),{layout:[],contrast:[],integrity:[]});
      assert.equal(a.notices.length,2);
      assert.equal(a.font,'Georgia');
      assert.equal(a.nodes.filter(n=>/^Step /.test(n.name)).length,count);
      const names=new Set();
      S.walk(a.nodes,n=>{assert.ok(!names.has(n.name),n.name);names.add(n.name);});
      assert.ok(names.has('Icon 2 · fluent-honeybee'));
      assert.ok(names.has('Label 3'));
      const svg=S.svg(a);
      assert.doesNotMatch(svg,/<image/);
      assert.match(svg,/Copyright/);
      assert.ok(P.encode(a).length>10000);
    }
  });
}
test('style affects geometry and color, and invalid icon data cannot supply SVG',()=>{
  const a=draw(story),b=draw(story,{colors:['#11ABCD'],aspect:1.5,whitespace:.2});
  assert.notEqual(a.height,b.height);
  assert.ok(S.svg(b).includes('#11ABCD'));
  assert.throws(()=>draw({...story,steps:[...steps.slice(0,2),{label:'hello',icon:'<svg/>'}]}));
  assert.throws(()=>draw(story,{},'unknown'));
  assert.throws(()=>draw({title:'abc',steps:[]}));
});
