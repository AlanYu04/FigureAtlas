'use strict';
// One assignment per distinct source set. The coordinator never completes a missing action.
const {createHash}=require('node:crypto');
const S=require('./scene');
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const sets='12 13 14 15 23 24 25 34 35 45 123 124 125 134 135 145 234 235 245 345 1234 1235 1245 1345 2345'.split(' ');
function anchors(scene){
  const all=[];
  S.walk(scene.nodes,n=>{if(n.type==='text')all.push(n);});
  const valid=all.slice(2).filter(n=>n.text.trim().length>=3&&n.text.length<=52&&/[a-z]/i.test(n.text)&&
    !/^(yes|no|class|agrees\?|route by|illustrative|synthetic data)$/i.test(n.text));
  const candidates=[...new Map(valid.map(n=>[n.text,n])).values()];
  check(candidates.length>=2,'Not enough anchors '+scene.name);
  const count=Math.min(4,candidates.length);
  return Array.from({length:count},(_,i)=>candidates[Math.round((candidates.length-1)*i/(count-1))]);
}
function brief(group){
  return group.map(({meta:m,scene},i)=>({panel:i+1,source:m.id,sha256:m.sceneHash,
    family:m.family,summary:m.brief,examples:anchors(scene).map(t=>t.text)}));
}
const instructions=[
  'Arrange the specified panels into a reading sequence. Write one short English headline linking them. No invented results or claims.',
  'After assembly, pick one existing text layer per panel as the reading cue. Follow your chosen panel order.',
  'Revision request: reduce competing emphasis. Keep a single focal cue, preserve all panels and their wording, and choose a hierarchy for the final strip.'
];
function parsePlans(text){
  const bySet=new Map();
  for(const line of text.split('\n').map(x=>x.trim()).filter(Boolean)){
    const [order,...words]=line.split(/\s+/),title=words.join(' '),id=[...order].sort().join('');
    check(sets.includes(id)&&!bySet.has(id),'Unexpected set '+order);
    check(title.length>=6&&title.length<=58&&/[a-z]/i.test(title)&&!/[<>\x00-\x1f]/.test(title),'Check headline '+line);
    bySet.set(id,{order,title});
  }
  check(bySet.size===25,'Missing sets '+sets.filter(s=>!bySet.has(s)).join(' '));
  check(new Set([...bySet.values()].map(a=>a.title.toLowerCase())).size===25,'Repeated headline');
  return sets.map(k=>bySet.get(k));
}
module.exports={S,check,hash,sets,brief,anchors,instructions,parsePlans};

const {reviews}=require('./team');
const {styles,compose:render}=require('./editorial-layout');
function parseEdits(group,logs,data){
  const tokens=data.split(/\s+/);
  check(tokens.length===sets.length,'Expected 25 decisions, found '+tokens.length);
  return tokens.map((token,i)=>{
    const order=logs[0].actions[i].order;
    if(logs.length===1){
      check(/^[1-4]+$/.test(token)&&token.length===order.length,'Wrong cue count at '+sets[i]+' '+token);
      return [...order].map((key,j)=>{
        const {meta,scene}=group[key-1],node=anchors(scene)[Number(token[j])-1];
        check(node,'Unknown cue '+token+' for '+sets[i]+' panel '+key);
        return {source:meta.id,layer:node.name,text:node.text};
      });
    }
    check(/^[1-5][a-f]$/.test(token)&&order.includes(token[0]),'Unknown focus or layout at '+sets[i]+' '+token);
    return {primary:group[token[0]-1].meta.id,style:token[1]};
  });
}
function compose(group,plan,cues,revision){
  const scene=render(group,plan,cues,revision);
  const issues=Object.values(reviews(scene)).flat();
  check(!issues.length,'Editorial review failed '+plan.title+' '+JSON.stringify(issues.slice(0,2)));
  return scene;
}
function view(group,logs){
  const lines=[];
  if(logs.length===1){
    for(const [i,{scene,meta}] of group.entries())lines.push((i+1)+' '+meta.family+' '+anchors(scene).map((n,j)=>(j+1)+'='+n.text).join('|'));
  }
  for(const [i,plan] of logs[0].actions.entries()){
    const cues=logs[1]?.actions[i],s=compose(group,plan,cues);
    lines.push(plan.order+' '+plan.title+(cues?' / '+cues.map(c=>c.text).join('|'):'')+' ['+s.height+']');
  }
  return lines.join('\n');
}
Object.assign(module.exports,{compose,parseEdits,view,styles});
