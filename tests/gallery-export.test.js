'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs');
const T=require('../src/team.js'),S=require('../src/scene.js'),P=require('../src/pptx.js');
const {pad,tasks}=require('../tools/export-figures.js');
test('gallery downloads share semantic layers, native objects and the same scene as the preview',async()=>{
  const slides=[];
  for(const [i,[,req]] of tasks.entries()){
    const {scene,issues}=await T.run(req);
    assert.equal(issues,0);
    const svg=S.svg(scene);
    assert.doesNotMatch(svg,/<image|data:image/);
    if(i<2)assert.equal(svg,fs.readFileSync(require.resolve('../samples/'+['orchestra','recall'][i]+'.svg'),'utf8'));
    slides.push(pad(scene));
    assert.equal(scene.width,1600);
  }
  assert.ok(P.encode(slides).length>50000);
});
