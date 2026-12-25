'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const S=require('../src/craft/scene.js');
const {anonymize,diff,edit}=require('../src/export/layer-edit.js');

function fixture(){
  const c=S.canvas('Original');
  c.scene.notices=['Keep attribution'];
  c.group('Team',()=>{
    c.text('Agent','First',50,60,100,16,'#000000');
    c.text('Agent','Second',50,90,100,16,'#000000');
    c.rect('Box',20,30,100,40,'#123456');
  });
  return c.scene;
}

test('synthetic IDs hide layer names, keep the original intact and persist through an edit',()=>{
  const scene=fixture(),clean=anonymize(scene),names=[];
  assert.deepEqual(scene,fixture());
  assert.deepEqual(clean,anonymize(scene));
  S.walk(clean.nodes,n=>names.push(n.name));
  assert.deepEqual(names,['layer-1','layer-2','layer-3','layer-4']);
  assert.equal(clean.name,'scene');
  assert.deepEqual(clean.notices,scene.notices);
  assert.throws(()=>edit(scene,'Agent','text','New'),/唯一/);
  assert.throws(()=>edit(clean,'layer-2','text','bad\ntext'),/text/);
  const updated=edit(clean,'layer-3','text','New');
  assert.deepEqual(diff(clean,updated),{count:1,changes:[
    {op:'set',path:[0,1],name:'layer-3',key:'text',before:'Second',after:'New'}
  ]});
  assert.deepEqual(clean,anonymize(scene));
});

test('duplicate siblings, reorders and insertions are distinct from changes to attributes',()=>{
  const a=fixture(),b=fixture(),children=b.nodes[0].children;
  assert.deepEqual(diff(a,b),{count:0,changes:[]});
  children.splice(0,0,{...children[0],text:'New'});
  assert.deepEqual(diff(a,b).changes,[{op:'add',name:'Agent',path:[0,0]}]);
  assert.deepEqual(diff(b,a).changes,[{op:'remove',name:'Agent',path:[0,0]}]);
  children.shift();
  [children[0],children[1]]=[children[1],children[0]];
  assert.deepEqual(diff(a,b).changes,[
    {op:'move',name:'Agent',path:[0,0],from:[0,1]},
    {op:'move',name:'Agent',path:[0,1],from:[0,0]}
  ]);
  b.width+=100;
  children[0].x=99;
  children[2].fill='#AABBCC';
  const d=diff(a,b);
  assert.equal(d.count,5);
  assert.deepEqual(d.changes.filter(c=>c.op==='set'),[
    {op:'set',path:[],name:'Original',key:'width',before:a.width,after:b.width},
    {op:'set',path:[0,0],name:'Agent',key:'x',before:50,after:99},
    {op:'set',path:[0,2],name:'Box',key:'fill',before:'#123456',after:'#AABBCC'}
  ]);
});

test('masked text recovery restores the full sample scene without changing any other layer',()=>{
  const base=anonymize(require('../samples/orbit.json'));
  const labels=[];
  S.walk(base.nodes,n=>{if(n.type==='text')labels.push(n);});
  assert.ok(labels.length);
  for(const label of labels){
    const masked=edit(base,label.name,'text','?');
    assert.equal(diff(base,masked).count,1);
    assert.deepEqual(edit(masked,label.name,'text',label.text),base);
  }
});
