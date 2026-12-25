'use strict';
// Build private two-panel counterfactuals. Never append programmatic alternatives to model logs.
const fs=require('node:fs'),path=require('node:path');
const {S,hash,check,styles}=require('../src/editorial');
const {compose,secondaryScale}=require('../src/editorial-layout');
const {reviews}=require('../src/team');
const axes=['强调色','次图大小与留白','主图与重点提示'];
function matched(groups,rows,count){
  const topics=new Map(),roles=['method','motivation','teaser','experiment'];
  for(const e of rows){
    if(e.sources.length!==2)continue;
    if(!topics.has(e.group))topics.set(e.group,[]);
    topics.get(e.group).push(e);
  }
  const queues=roles.map(role=>[...topics.values()].filter(list=>list[0].role===role));
  const deck=[],images=new Map();
  let teacherLeft=0;
  while(deck.length<count){
    check(queues.some(q=>q.length),'Not enough reviewed topics');
    for(const q of queues){
      if(!q.length||deck.length>=count)continue;
      const list=q.shift(),i=deck.length;
      const e=list[parseInt(hash(list[0].group).slice(0,5),16)%list.length];
      const group=groups[e.group],axis=axes[i%axes.length];
      const [plan,cues,proof]=e.steps.map(s=>s.action);
      const original=compose(group,plan,cues,proof);
      check(hash(original)===e.steps[2].after&&e.sources.every(id=>group.some(g=>g.meta.id===id&&
        g.meta.split==='development'&&hash(g.scene)===g.meta.sceneHash)),'Unexpected source '+e.id);
      const alt={...proof};
      if(axis===axes[0])alt.style=({a:'b',b:'a',c:'d',d:'c',e:'f',f:'e'})[alt.style];
      const scale=axis===axes[1]?({inline:.76,inset:.94,fold:.70})[styles[proof.style][0]]:undefined;
      if(axis===axes[2])alt.primary=e.sources.find(id=>id!==proof.primary);
      const variation=compose(group,plan,cues,alt,scale);
      check(hash(original)!==hash(variation)&&!Object.values(reviews(variation)).flat().length,'Bad alternative');
      function variant(scene,action,source,override){
        const id=hash(scene);
        images.set(id,'data:image/svg+xml;base64,'+Buffer.from(S.svg(scene)).toString('base64'));
        const [layout,ink]=styles[action.style];
        return {id,source,primary:action.primary,layout,ink,scale:override??secondaryScale(layout)};
      }
      const a=variant(original,proof,'teacher'),b=variant(variation,alt,'controlled-change',scale);
      const flip=i%2===1?teacherLeft*2>i:parseInt(hash(e.id)[0],16)%2===0;
      if(!flip)teacherLeft++;
      deck.push({role:e.role,topic:e.topic,axis,episode:e.id,left:flip?b:a,right:flip?a:b});
    }
  }
  return {deck,images};
}
function readMatched(dir,count){
  const read=name=>fs.readFileSync(path.join(dir,name),'utf8');
  const rows=read('episodes.jsonl').trim().split('\n').map(x=>JSON.parse(x));
  check(hash(rows)===JSON.parse(read('run.json')).episodesHash,'Editorial log mismatch');
  return matched(JSON.parse(read('panels.json')),rows,count);
}
module.exports={matched,readMatched};
