'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {learn,remember}=require('../src/picker/memory');
const role='方法';
const story={title:'Secret draft',steps:[{label:'Inspect pollen',icon:'fluent-bear'},
  {label:'训练机器人',icon:'fluent-robot'},{label:'Teacher feedback',icon:'fluent-teacher'}]};
const style={font:'Georgia',colors:['#165285','#c93526','#198461'],whitespace:.7,aspect:2};
const accept=(memory,options={})=>remember(memory,{role,story,style,layout:'arc',...options});

test('portable selections use manual role before source role, count final votes and discount rejected layouts',()=>{
  const preference={rows:[
    {id:'a',role,layout:'分阶段',colors:'#26a055',width:220,height:100,whitespace:.83,font:'手写'},
    {id:'b',role,layout:'循环',colors:'#1858bc'},
    {id:'c',role,layout:'分阶段',colors:'#26a055'},
    {id:'d',role:'动机',layout:'矩阵',colors:'#abcdef'},
    {id:'e',role,layout:'分阶段',auto:true}
  ],votes:['a','b','c','d','e','c'].map((id,i)=>({id,choice:i===5?'skip':'keep'}))};
  const x=learn({role,preference});
  assert.deepEqual([x.kept,x.skipped,x.layouts[0],x.colors[0],x.font,x.aspect,x.whitespace],
    [2,1,'arc','#1858bc','Chalkboard SE',2.2,.83]);
  assert.equal(learn({role,preference:{...preference,collection:'动机'}}).kept,0);
  assert.equal(learn({role:'宣传首图',preference:{...preference,collection:'宣传首图'}}).kept,3);
});
test('local memory reuses concepts across related briefs without emitting earlier wording',()=>{
  const memory=accept();
  const steps=[{label:'Collect pollen'},{label:'机器人分析'},{label:'A new question'}];
  const result=learn({role,memory:JSON.parse(JSON.stringify(memory)),steps});
  assert.deepEqual(result.icons,['fluent-bear','fluent-robot',null]);
  assert.doesNotMatch(JSON.stringify(result),/draft|pollen|训练|teacher feedback/i);
  assert.equal(result.layouts[0],'arc');
  assert.equal(result.font,'Georgia');
  assert.equal(learn({role:'动机',memory,steps}).examples,0);
  assert.deepEqual(learn({role:'动机',memory,steps}).icons,[null,null,null]);
  const chosen=accept(memory,{layout:'fold'});
  assert.equal(learn({role,memory:chosen}).layouts[0],'fold');
  assert.equal(learn({role,memory}).layouts[0],'arc');
});
test('reference and accepted edits supply actual scene geometry, font, colors, concepts',()=>{
  const c=AtlasScene.canvas('Confidential',1400,800);
  c.scene.font='Chalkboard SE';
  [240,530,240].forEach((y,i)=>c.group('Step '+(i+1),()=>{
    c.text('Label '+(i+1),i===0?'Collect nectar':story.steps[i].label,80+400*i,y,280,28,'#223640');
    c.oval('Accent '+(i+1),90+400*i,y-70,15,15,'#be4d2c');
  }));
  const styleFromScene=learn({role,reference:c.scene});
  assert.deepEqual([styleFromScene.colors[0],styleFromScene.font,styleFromScene.aspect,styleFromScene.layouts[0]],
    ['#be4d2c','Chalkboard SE',1.75,'arc']);
  const result=learn({role,memory:accept(null,{scene:c.scene}),steps:[{label:'Nectar analysis'},{label:'Collect pollen'}]});
  assert.equal(result.icons[0],'fluent-bear');
  assert.equal(result.font,'Chalkboard SE');
  assert.equal(result.colors[0],'#be4d2c');
});
test('invalid memory and injected icon names are rejected and history is bounded',()=>{
  let memory=null;
  for(let i=0;i<40;i++)memory=accept(memory);
  assert.ok(memory.entries.length<=32);
  assert.throws(()=>learn({memory:{version:1,entries:[{}]}}));
  assert.throws(()=>learn({reference:{nodes:[]}}));
  assert.throws(()=>accept(null,{layout:'__proto__'}));
  assert.throws(()=>accept(null,{story:{steps:[{label:'x',icon:'../../private'},...story.steps.slice(1)]}}));
  assert.throws(()=>learn({preference:{rows:[],votes:'bad'}}));
});
test('reuse layout and known motifs from a reference even when one subject had no icon',()=>{
  const mixed={...story,steps:[story.steps[0],{label:'Unknown concept'},story.steps[2]]};
  const compose=require('../src/export/compose');
  for(const layout of ['flow','fold','arc']){
    const reference=compose.draw(mixed,style,layout);
    const memory=accept(null,{story:mixed,scene:reference,layout});
    const steps=[{label:'Pollen grains'},{label:'Unknown concept'}];
    for(const args of [{reference},{memory}]){
      const next=learn({role,...args,steps});
      assert.deepEqual(next.icons,['fluent-bear',null]);
      assert.equal(next.layouts[0],layout);
    }
  }
});
test('a generic action alone does not transfer an unrelated subject icon',()=>{
  const steps=[{label:'Inspect satellites'},{label:'训练新模型'}];
  const next=learn({role,memory:accept(),steps});
  assert.deepEqual(next.icons,[null,null]);
});

test('explicitly selected dimensions take priority over prior work, leaving other choices intact',()=>{
  const memory=accept();
  const data={id:'r1',layout:'矩阵',colors:'#00fffa #fe03ab #edfc00'};
  const preference={scope:'selection',rows:[data],votes:[{id:'r1',choice:'keep'}]};
  const draft=learn({role,preference,memory});
  assert.equal(draft.layouts[0],'fold');
  assert.deepEqual(new Set(draft.colors.slice(0,3)),new Set(data.colors.split(' ')));
  assert.equal(draft.font,'Georgia');
  preference.rows=[{id:'r1',font:'Chalkboard SE'}];
  const fontOnly=learn({role,preference,memory});
  assert.equal(fontOnly.font,'Chalkboard SE');
  assert.equal(fontOnly.layouts[0],'arc');
  assert.deepEqual(fontOnly.colors.slice(0,3),style.colors);
});
