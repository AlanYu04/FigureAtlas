'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {draw}=require('../src/export/compose'),Scene=require('../src/craft/scene'),Team=require('../src/export/team');
const starter=require('../src/craft/starter'),PPTX=require('../src/export/pptx');
const steps=['Query','Retrieve','Rerank','Answer','Review'].map((label,i)=>({
  label,icon:'atlas-'+label.toLowerCase(),detail:['User question','检索候选文档','Order by relevance','Cite evidence','Check sources'][i]
}));
const story={title:'Evidence QA',steps};
function layers(scene){
  const map=new Map();
  Scene.walk(scene.nodes,n=>{assert.ok(!map.has(n.name),n.name);map.set(n.name,n);});
  return map;
}
test('mixed composition separates the frame and ink and preserves editable content',()=>{
  const cfg=starter.settings({},'field',{icons:'studio',palette:'press',title:'hide',density:'compact'});
  const s=draw(story,cfg),nodes=layers(s);
  assert.equal(s.name,story.title);
  assert.ok(!nodes.has('Title')&&!nodes.has('Printer mark'));
  assert.equal(nodes.get('Label 1').fill,'#362631');
  assert.ok(nodes.has('Deck 1'));
  assert.ok(nodes.get('Icon 1 · atlas-query').children.some(n=>n.fill==='#305244'));
  assert.equal(nodes.get('Message 3').text,steps[2].detail);
  assert.ok(PPTX.encode(s).length>10000);
  assert.throws(()=>draw({...story,steps:[...steps.slice(1),{label:'Step',detail:'字'.repeat(25)}]}));
});
test('mixed flow, arc and fold keep distinct heights at each step count and fit both captions',()=>{
  for(const count of [3,4,5])for(const frame of starter.list)for(const title of ['show','hide']){
    const input={...story,steps:steps.slice(0,count)};
    for(const layout of ['flow','arc','fold']){
      const cfg={...starter.apply({},frame.id),density:'compact',title,aspect:2.25};
      const s=draw(input,cfg,layout),nodes=layers(s);
      const labels=input.steps.flatMap(n=>[n.label,n.detail]);
      assert.deepEqual(Team.reviews(s,labels),{layout:[],contrast:[],integrity:[]});
      assert.equal(nodes.has('Title'),title==='show');
      const heights=input.steps.map((_,i)=>nodes.get('Label '+(i+1)).y);
      if(layout==='flow')assert.equal(new Set(heights).size,1);
      if(layout==='arc')assert.ok(heights[0]-Math.min(...heights)>s.height*.15);
      if(layout==='fold')assert.ok(heights.every((y,i)=>i%2?y>s.height*.6:y<s.height*.4));
      assert.ok(s.height<=draw(input,{...cfg,density:'regular'},layout).height);
    }
  }
});
test('partial font overrides preserve recognised inks, and compact defaults keep their own frames',()=>{
  const base=starter.list.find(item=>item.id==='press');
  const cfg={font:base.font,colors:base.colors};
  const raw={title:story.title,steps:steps.map(({label,icon})=>({label,icon}))};
  const regular=draw(raw,cfg);
  const restyled=draw(raw,starter.settings(cfg,undefined,{font:'Arial'}));
  assert.deepEqual(regular.nodes,restyled.nodes);
  for(const layout of ['flow','arc','fold']){
    const scene=draw(story,{density:'compact',title:'hide',...cfg},layout);
    const nodes=layers(scene);
    assert.ok(nodes.has('Wash 1')&&nodes.has('Index 1'));
    assert.ok(!nodes.has('Title')&&!nodes.has('Printer mark'));
    assert.deepEqual(Team.reviews(scene),{layout:[],contrast:[],integrity:[]});
  }
});
