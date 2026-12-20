'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../team.js'),taste=require('../taste.js');
const f={rows:[{id:'a',title:'private-title',colors:'#ff9876 #4794c2',layout:'对照',width:20,height:10,whitespace:.61},
  {id:'b',colors:'#112233'},{id:'c',auto:true,colors:'#00ff00'}],
  votes:[{id:'a',choice:'keep'},{id:'b',choice:'skip'}]};
test('only typed aggregate style crosses planning boundary, never a private row',async()=>{
  let seen;
  const original=T.execute(T.examples[1].plan);
  const out=await T.run({brief:'Plan one figure',preference:f},{plan:args=>{seen=args;return {scene:original};}});
  assert.deepEqual(seen.style,taste.profile(f));
  assert.equal(seen.style.aspect,2);assert.equal(seen.style.layout,'对照');
  assert.deepEqual(seen.style.colors,['#4794c2','#ff9876']);
  assert.doesNotMatch(JSON.stringify(seen),/private-title/);
  assert.notDeepEqual(out.scene,original);
  assert.deepEqual((await T.run({plan:{scene:original},preference:f,locks:['color']})).scene,original);
  assert.equal(taste.profile({...f,votes:[...f.votes,{id:'a',choice:'skip'}]}).kept,0);
});
test('portable features include numeric measurements without image content or metadata',()=>{
  const api=require('../atlas');
  const features=api.portable(f.rows,f.votes);
  assert.equal(taste.profile(features).aspect,2);
  assert.equal(taste.profile(features).whitespace,.61);
  assert.doesNotMatch(JSON.stringify(features),/private-title/);
});
