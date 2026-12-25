// The offline player and the collector render exactly the same native layers.
(()=>{
'use strict';
const S=typeof module==='undefined'?globalThis.AtlasScene:require('./scene');
const styles={
  a:['inline','#134E63','#E3F3F4'], b:['inline','#863C26','#FFF1DB'],
  c:['inset','#234879','#EAF1FA'], d:['inset','#763F56','#FAE9EB'],
  e:['fold','#145D50','#E4F3E9'], f:['fold','#844019','#FFEDD7']
};
// Work in the native scene format, keeping every source node individually editable.
function panel(scene,id,offsetX,offsetY,scale){
  const nodes=structuredClone(scene.nodes),r=n=>Math.round(n*1000)/1000;
  S.walk(nodes,n=>{
    n.name=id+' / '+n.name;
    if(n.type==='group')return;
    if(n.type==='path'){
      let ix=0;
      n.d=n.d.replace(/-?\d+(?:\.\d+)?/g,v=>r(Number(v)*scale+(ix++%2?offsetY:offsetX)));
    }else{
      n.x=r(n.x*scale+offsetX);
      n.y=r(n.y*scale+offsetY);
      for(const k of ['w','h','r','size'])if(n[k]!=null)n[k]=r(n[k]*scale);
    }
    n.sw=r((n.sw??1)*scale);
  });
  return {type:'group',name:id,children:nodes};
}
function compose(group,plan,cues,revision,scaleOverride){
  const c=S.canvas(plan.title,1200,100),scene=c.scene;
  const rows=[...plan.order].map(k=>group[k-1]);
  const [mode,ink,wash]=styles[revision?.style||'a'];
  const revised=Boolean(revision);
  const headline=Math.min(43,Math.floor(1110/(plan.title.length*.81)));
  const dark='#162F3C';
  c.group('Editorial heading',()=>{
    c.rect('Masthead',0,0,1200,92,revised?wash:'#F2F5F6');
    c.text('Story',plan.title,40,46-headline*.61,1120,headline,dark,true,mode==='inset'?'center':'left');
  });
  let y=92;
  for(const [i,{scene:source,meta}] of rows.entries()){
    const id=meta.id,main=revision?.primary===id;
    const scale=!revised||main?1:(scaleOverride??secondaryScale(mode));
    const dx=mode==='fold'&&!main?(i%2===0?0:1200*(1-scale)):600*(1-scale);
    const cue=cues?.[i];
    if(cue&&(!revised||main)){
      c.group('Focus '+id,()=>{
        c.rect('Focus band '+id,0,y,1200,58,ink);
        c.text('Section '+id,meta.family.replaceAll('-',' '),36,y+14,345,22,'#FFFFFF',true);
        const size=Math.min(25,Math.floor(750/(cue.text.length*.83)));
        c.text('Reading cue '+id,cue.text,392,y+29-size*.61,770,size,'#FFFFFF',true,'right');
      });
      y+=58;
    }
    if(!main&&revised){
      c.rect('Margin '+id,0,y,1200,source.height*scale,'#F1F4F5');
      if(mode==='fold'){
        const x=i%2===0?946:18;
        c.text('Side label '+id,meta.family.replaceAll('-',' '),x,y+source.height*scale/2-14,235,17,ink,true,'center');
      }
    }
    scene.nodes.push(panel(source,id,dx,y,scale));
    y+=source.height*scale;
    if(i<rows.length-1){
      c.rect('Gutter '+id,0,y,1200,14,'#DAE2E4');
      y+=14;
    }
  }
  scene.height=y;
  const notices=rows.flatMap(r=>r.scene.notices||[]);
  if(notices.length)scene.notices=[...new Set(notices)];
  S.validate(scene);
  return scene;
}
function secondaryScale(mode){return mode==='inset'?.82:mode==='fold'?.78:.9;}
const api={styles,compose,secondaryScale};
if(typeof module!=='undefined')module.exports=api;
else globalThis.AtlasEditorialLayout=api;
})();
