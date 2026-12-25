'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const S=require('../src/craft/scene'),T=require('../src/export/team'),C=require('../src/export/compose');
const P=require('../src/export/pptx'),Starter=require('../src/craft/starter'),Memory=require('../src/picker/memory');
const story={title:'Review',parallel:true,steps:[
  {label:'Drafts',detail:'Two summaries',icon:'atlas-outline'},
  {label:'Content',detail:'Required labels',icon:'atlas-planner'},
  {label:'Layout',detail:'Reading order',icon:'atlas-layers'},
  {label:'Style',detail:'Approved references',icon:'atlas-picks'},
  {label:'Author',detail:'Final decision',icon:'atlas-author'}
]};
test('parallel routes connect each reviewer to the source and sink, never to each other',async()=>{
  for(const layout of ['arc','flow','fold'])for(const starter of Starter.list)for(const count of [4,5]){
    const style={...Starter.apply(Memory.learn(),starter.id),density:'compact',palette:'press',title:'hide'};
    const input={...story,steps:[...story.steps.slice(0,count-1),story.steps.at(-1)]};
    const scene=C.draw(input,style,layout),names=[];
    S.walk(scene.nodes,n=>names.push(n.name));
    a.equal(new Set(names).size,names.length);
    a.equal(names.includes('Title'),false);
    a.equal(names.filter(k=>k.startsWith('Connector ')).length,2*(count-2));
    for(let i=2;i<count;i++){
      a.ok(names.includes('Connector 1 → '+i));
      a.ok(names.includes('Connector '+i+' → '+count));
    }
    const reviewed=await T.run({plan:{scene},required:input.steps.flatMap(s=>[s.label,s.detail])});
    a.equal(reviewed.issues,0,JSON.stringify(reviewed.rounds.at(-1).report));
    a.equal(Memory.remember(null,{scene,style,layout,story:input}).entries[0].pairs.length,count);
    a.ok(P.encode(scene).length>4000);
    a.doesNotMatch(S.svg(scene),/<image|<script|<foreignObject/);
  }
});
test('parallel drawing validates its shape and preserves the title by default',()=>{
  a.throws(()=>C.draw({...story,steps:story.steps.slice(0,3)},{},'arc'));
  a.match(S.svg(C.draw(story,{},'flow')),/data-name="Title"/);
});
