'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const Pilot=require('../src/export/pilot'),S=require('../src/craft/starter');
const {recommend,fromBrief,defaults,taskFor,readTask}=require('../src/picker/board-mix');
test('a single approved color changes the palette only, with no inferred fallback colors',()=>{
  const base=defaults('studio','方法');
  for(const {colors,id} of S.list){
    const p={rows:[{id:'1',colors:colors[0]}],votes:[{id:'1',choice:'keep'}]};
    assert.deepEqual(recommend(p,'方法',base),{...base,palette:id});
  }
  assert.equal(recommend(null,'方法',base),null);
  const rows=[{id:'1',font:'Unknown',layout:'?',visual:Array(32).fill(0)}];
  assert.equal(recommend({rows,votes:[{id:'1',choice:'keep'}]},'方法',base),null);
});
test('automatic board export can reproduce either preview without local profile notes',async()=>{
  const state={...fromBrief('Evidence QA: Query → Retrieve → Rerank → Answer','方法'),role:'方法',
    starter:'field',mix:{...defaults('field','方法'),font:'Georgia',icons:'studio'},privateNote:'secret'};
  state.steps[1].icon='lucide-flame';
  state.steps[1].detail='文章';
  const run=await Pilot.run(taskFor(state));
  for(const d of run.candidates){
    const task=taskFor(state,d.layout);
    assert.doesNotMatch(JSON.stringify(task),/secret/);
    const loaded=await readTask({...JSON.parse(JSON.stringify(task)),privateNote:'secret',preference:{rows:'untrusted'}});
    assert.deepEqual(taskFor(loaded),task);
    assert.equal(loaded.steps[0].icon,undefined);
    await assert.rejects(readTask({...task,mix:{font:'invalid'}}));
    await assert.rejects(readTask({...task,parallel:'false'}));
    await assert.rejects(readTask({...task,steps:['A','B',{label:'C',icon:'file:///example'}]}));
    const again=await Pilot.run(JSON.parse(JSON.stringify(task)));
    assert.deepEqual(again.candidates[0].scene,d.scene);
    assert.equal(again.story.steps[1].icon,'lucide-flame');
    assert.equal(again.story.steps[1].detail,'文章');
    assert.ok(again.style.title==='hide');
  }
  assert.equal(fromBrief('A single sentence','方法'),null);
});
