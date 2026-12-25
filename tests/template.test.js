'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const S=require('../src/craft/scene.js');
const pptx=require('../src/export/pptx.js');
const {fromDesign}=require('../src/craft/template.js');
const D=globalThis.AtlasDesign;
function all(scene,type){
  const list=[];
  S.walk(scene.nodes,node=>{if(node.type===type)list.push(node);});
  return list;
}
test('all design templates keep native labels, groups and editable shapes',()=>{
  for(const type of Object.keys(D.types)){
    const spec={...D.initial(),type,title:'示例 < & " >'};
    const scene=fromDesign(spec);
    assert.equal(scene,S.validate(scene));
    assert.deepEqual(scene.nodes.map(n=>n.name),['background','heading','content','annotation']);
    assert.equal(all(scene,'text')[0].text,spec.title);
    assert.equal(all(scene,'text').length,(D.draw(spec).match(/<text /g)||[]).length);
    assert.ok(!S.svg(scene).includes('<image'));
    assert.ok(pptx.encode(scene).length>1000);
  }
});
test('built-in icon transforms, path subcommands and stage background tint',()=>{
  for(const icon of Object.keys(D.glyphs))S.validate(fromDesign({...D.initial(),icon}));
  const scene=fromDesign(D.initial());
  const stage=all(scene,'group').find(n=>n.name==='stage-2');
  assert.equal(stage.children[0].fill,'#e4f1ef');
  const lens=all(scene,'ellipse')[0];
  assert.equal(lens.x,372+4.5*34/32);
  assert.equal(lens.sw,2*34/32);
  assert.match(all(scene,'path').at(-2).d,/^M 502 197 L 533 197 M 526 191 L 533 197 L 526 203$/);
});
test('zero bars are invisible, full rings and large sectors stay drawable',()=>{
  const s={...D.initial(),table:'A,0,2\nB,12,1'};
  S.validate(fromDesign({...s,type:'bar'}));
  const nested=fromDesign({...s,type:'nested'});
  assert.ok(all(nested,'ellipse').some(n=>n.name==='slice-1-1'&&n.sw===36));
  const a=all(nested,'path').find(n=>n.name==='slice-2-0');
  assert.match(a.d,/^M 197 114 C /);
  assert.ok(a.d.endsWith('Z'));
  assert.ok(!/[Aa]/.test(a.d));
});
test('bundled icons are vector layers with the original notice',()=>{
  for(const icon of ['fluent-bear','lucide-flame']){
    const scene=fromDesign({...D.initial(),icon});
    assert.ok(scene.notices[0].includes('Copyright'));
    assert.ok(all(scene,'path').length>3);
    assert.ok(pptx.encode(scene).length>1000);
  }
});
test('only the selected design is converted, raw SVG input is rejected',()=>{
  const spec=D.initial();
  assert.deepEqual(fromDesign({version:1,index:0,frames:[{spec},{spec:{}}]}),fromDesign(spec));
  assert.throws(()=>fromDesign('<svg/>'));
  assert.throws(()=>fromDesign({...spec,icon:'<image/>'}));
});
test('browser scripts export without a DOM or a node import',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  const ctx=vm.createContext({});
  for(const file of ['craft/design','craft/scene','craft/template']){
    vm.runInContext(fs.readFileSync(require.resolve('../src/'+file+'.js'),'utf8'),ctx);
  }
  const spec={...D.initial(),type:'failure',title:'</text><g>分组'};
  const result=ctx.AtlasTemplate.fromDesign(spec);
  assert.equal(all(result,'text')[0].text,spec.title);
  assert.deepEqual(JSON.parse(JSON.stringify(result)),fromDesign(spec));
});
test('unsupported opacity or evenodd clips retain an explicit SVG fallback',()=>{
  for(const item of globalThis.AtlasVectors.items.filter(i=>/ opacity=|fill-rule="evenodd"/.test(i.svg))){
    assert.throws(()=>fromDesign({...D.initial(),icon:item.id}),/SVG/);
  }
});
