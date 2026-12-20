'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const S=require('../src/scene');
const Team=require('../src/team');
const V=require('../src/variations');
const scenes=[...Team.examples,require('../samples/orchestra.json'),require('../samples/recall.json')].map(r=>Team.execute(r.plan));
const geometry=scene=>JSON.stringify(scene,(k,v)=>['fill','stroke'].includes(k)?undefined:v);

test('every palette changes only paint, keeping four examples legible and editable',()=>{
  assert.equal(globalThis.AtlasVariants,V);
  assert.equal(V.names[0],'原色');
  assert.equal(V.names.length,V.swatches.length);
  for(const row of V.swatches){
    assert.equal(row.length,3);
    row.forEach(c=>assert.match(c,/^#[\da-f]{6}$/i));
  }
  for(const scene of scenes){
    const snapshot=JSON.stringify(scene);
    const versions=V.names.map((_,i)=>V.apply(scene,i));
    assert.equal(new Set(versions.map(S.svg)).size,V.names.length);
    assert.deepEqual(versions[0],scene);
    assert.notEqual(versions[0].nodes[1].children,scene.nodes[1].children);
    for(const updated of versions){
      assert.equal(geometry(scene),geometry(updated));
      assert.ok(updated.nodes[0].fill.toUpperCase()==='#FFFFFF'||scene.nodes[0].fill==='#FFFCF5');
      assert.deepEqual(Team.reviews(updated).contrast,[]);
    }
    assert.equal(JSON.stringify(scene),snapshot);
  }
});

test('retains red apple identity and distinguishes left and right cues',()=>{
  const base=scenes.at(-1);
  for(let i=1;i<V.names.length;i++){
    const fields={};
    S.walk(V.apply(base,i).nodes,n=>{fields[n.name]=n.fill;});
    assert.equal(fields.Fruit,'#F65A47');
    assert.notEqual(fields['History A'],fields['History B']);
  }
});

function sample(){
  const c=S.canvas('Nested',100,80);
  c.rect('Page',0,0,100,80,'#FFFFFF');
  c.group('Outer',()=>{
    c.group('Inner',()=>{
      c.path('Curves','M10,10 Q 20 10 30 35 C40 55 60 10 70 40 L80 50 Z','#1B64A7');
      c.text('Caption','Move me',10,20,65,16,'#112233');
      c.oval('Circle',40,20,4,4,'#FF5533');
    });
  });
  return c.scene;
}
test('moves nested groups and all path controls exactly once, bounds are atomic',()=>{
  const scene=sample();
  const updated=V.move(scene,1,8,-3);
  const [curve,caption,circle]=updated.nodes[1].children[0].children;
  assert.deepEqual(curve.d.match(/-?\d+(?:\.\d+)?/g).map(Number),[18,7,28,7,38,32,48,52,68,7,78,37,88,47]);
  assert.deepEqual([caption.x,caption.y,circle.x,circle.y],[18,17,44,13]);
  assert.deepEqual(updated.nodes[0],scene.nodes[0]);
  assert.deepEqual(scene,sample());
  assert.throws(()=>V.move(scene,1,0,-12));
  assert.throws(()=>V.move(scene,1,25,0));
  assert.throws(()=>V.move(scene,0,1,1));
  assert.throws(()=>V.move(scene,1,NaN,0));
  assert.throws(()=>V.apply(scene,-1));
});

test('an edge-aligned chart can slide left without moving its border past the canvas',()=>{
  const scene=scenes[0];
  const i=scene.nodes.findIndex(n=>n.name==='Chart of the crossing');
  assert.ok(V.move(scene,i,-8,0));
  assert.throws(()=>V.move(scene,i,8,0));
  assert.throws(()=>V.move(scene,i,0,-1));
});

test('compact paths remain separate when translated coordinates change sign',()=>{
  const c=S.canvas('Compact points',100,100);
  c.group('Strokes',()=>c.path('Edge','M2 10L3 6Q5 7 10 7Z','none','#123456',2));
  assert.equal(V.move(c.scene,0,1,0).nodes[0].children[0].d,'M 3 10 L 4 6 Q 6 7 11 7 Z');
  assert.throws(()=>V.move(c.scene,0,-2,0));
});

test('four chart categories remain distinct and match bars, split series and full-circle strokes',()=>{
  const {fromDesign}=require('../src/template');
  const D=globalThis.AtlasDesign;
  const groups=scene=>scene.nodes.find(n=>n.name==='content').children;
  const chart=(type,table)=>fromDesign({...D.initial(),colors:D.schemes['蓝阶'],type,table});
  const all='A,2,3\nB,4,1\nC,1,2\nD,3,2';
  const sparse='A,0,3\nB,4,0\nC,0,1\nD,2,0';
  const full='A,0,0\nB,0,2\nC,0,0\nD,1,0';
  for(let i=0;i<V.names.length;i++){
    const bars=groups(V.apply(chart('bar',all),i)).slice(1).map(g=>g.children[0].fill);
    assert.equal(new Set(bars).size,4);
    for(const table of [all,sparse,full]){
      const barGroups=groups(V.apply(chart('bar',table),i)).slice(1);
      barGroups.forEach((g,j)=>{
        const rect=g.children.find(n=>n.type==='rect');
        if(rect)assert.equal(rect.fill,bars[j]);
      });
      for(const type of ['pie','ring','nested']){
        const source=chart(type,table);
        const version=V.apply(source,i);
        if(!i)assert.deepEqual(source,version);
        assert.equal(geometry(source),geometry(version));
        const layers=groups(version);
        const legend=layers.at(-1).children.filter(n=>n.type==='rect').map(n=>n.fill);
        assert.deepEqual(legend,bars);
        for(const series of layers.slice(0,-1))for(const n of series.children){
          const cat=Number(n.name.at(-1));
          assert.equal(n.fill==='none'?n.stroke:n.fill,legend[cat]);
          if(n.type==='path')assert.equal(n.stroke,'#ffffff');
        }
      }
    }
  }
});

test('hand-picked colors drive the whole scene without changing data, text or the original',()=>{
  for(const colors of [['#e5effc','#137bcc','#e58355'],['#f7cccc','#daf5e0'],['#aa1502'],['#40ffff','#ff99ff']]){
    const palette=V.personal(colors);
    assert.equal(new Set(palette.slice(1,5)).size,4);
    for(const base of scenes){
      const before=JSON.stringify(base);
      const changed=V.recolor(base,palette);
      assert.equal(geometry(changed),geometry(base));
      assert.notEqual(S.svg(changed),S.svg(base));
      assert.deepEqual(Team.reviews(changed).contrast,[]);
      assert.equal(JSON.stringify(base),before);
    }
  }
  assert.notDeepEqual(V.personal(['#4210CC']),V.personal(['#35E9AB']));
  assert.notDeepEqual(V.personal(['#ffff00']),V.personal(['#ff00ff']));
  assert.equal(V.personal(['#ffffff','#CCCCCC']),null);
  assert.equal(V.personal(['not a color']),null);
  assert.throws(()=>V.recolor(scenes[0],['#AA0000']));
});
