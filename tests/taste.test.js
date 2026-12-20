'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../src/team.js'),taste=require('../src/taste.js');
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
function kept(rows){
  return {rows,votes:rows.map(r=>({id:r.id,choice:'keep'}))};
}
test('groups similar hues, balances one-off colors and picks a real representative',()=>{
  const rows=Array.from({length:50},(_,i)=>({id:'p'+i,
    colors:'#2a'+(130+i).toString(16)+'ee #ef'+(105+i).toString(16)+'45'}));
  const result=taste.profile(kept(rows)).colors;
  assert.ok(result.some(c=>c.startsWith('#ef')));
  assert.ok(result.some(c=>c.startsWith('#2a')));
  assert.ok(result.length<=5);
  assert.ok(result.every(c=>rows.some(r=>r.colors.includes(c))));
  assert.deepEqual(taste.profile(kept(rows.reverse())).colors,result);
});
test('a repeated group of shades in one image is only one vote',()=>{
  const rows=[{id:'busy',colors:'#2061bc #2162bd #2162bc #2162bf #2162bd'},
    {id:'one',colors:'#ff8850'},{id:'two',colors:'#ff8a52'},{id:'three',colors:'#ff8850'}];
  const style=taste.profile(kept([...rows,rows[0]]));
  assert.equal(style.kept,4);
  assert.equal(style.colors[0],'#ff8850');
  assert.equal(style.colors.length,2);
});
test('a less frequent warm signal survives an eight-color limit',()=>{
  const cols='#0077f0 #00b7f0 #00eecc #00cc66 #008811 #4c7bcc #4636d8 #7934ca #aaaaaa #999999 #222222 #fafafa';
  const rows=[{id:'x',colors:cols},{id:'y',colors:cols},{id:'z',colors:'#dc502a'}];
  const colors=taste.profile(kept(rows)).colors;
  assert.equal(colors.length,8);
  assert.ok(colors.includes('#dc502a'));
});
test('personal color does not merge pastel category marks, full rings and legends',()=>{
  const {fromDesign}=require('../src/template');
  const D=globalThis.AtlasDesign;
  for(const type of ['pie','bar','ring','nested']){
    const scene=fromDesign({...D.initial(),type,colors:['#aedcfa','#b2ddfc','#ffdcbc','#ffecdd'],table:'A,0,2\nB,0,1\nC,1,2\nD,0,0'});
    const chart=d=>d.nodes.find(n=>n.name==='content');
    assert.deepEqual(chart(taste.restyle(scene,taste.profile(f))),chart(scene));
  }
});
test('a vivid equal red channel is not mistaken for grey in an imported palette',()=>{
  const c=globalThis.AtlasScene.canvas('warm');
  c.rect('highlight',0,0,80,80,'#ffcccc');
  const tint=col=>taste.restyle(c.scene,taste.profile(kept([{id:'sample',colors:col}]))).nodes[0].fill;
  assert.notEqual(tint('#ffff00'),tint('#ff00ff'));
  assert.equal(tint('#dddddd'),'#ffcccc');
  c.scene.nodes[0].fill='#ffffcc';
  assert.equal(tint('#ff0000 #0000ff'),tint('#ff0000'));
});
