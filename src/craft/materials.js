'use strict';
// Local, role-specific material retrieval. Only explicit choices are carried to the drawing.
const Pilot=require('../export/pilot'),V=globalThis.AtlasVectors,starters=globalThis.AtlasStarter.list;
const axes=['palette','icons','font'];
const isAsset=axis=>axes.includes(axis);
const identity=(axis,id)=>axis+'|'+id;
const family=v=>v.id.split('-')[0];
const presetTerms={'pal-field':['field','松绿'],'pal-press':['press','酒红'],'pal-studio':['studio','钴蓝']};
const fonts=starters.map(s=>({id:'font-'+s.id,font:s.font}));
const fallback=starters.map(s=>({id:'pal-'+s.id,tone:s.name,background:'#FFFFFF',text:'#182E32',accent:s.colors[0],series:s.colors}));
const checkId=id=>typeof id==='string'&&/^pal-[a-z0-9_-]{1,64}$/i.test(id);
const last=(votes,axis)=>new Map(votes.filter(v=>v.axis===axis).map(v=>[v.id,v.choice]));
const plus=(xs,f)=>xs.reduce((n,x)=>n+f(x),0);
const norm=s=>s.toLowerCase().trim();
const svg=body=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 380">'+body+'</svg>';
function specimen(axis,item){
  if(axis==='icons')return item.svg;
  if(axis==='font')return svg('<g text-anchor="middle" fill="#182E32" font-family="'+item.font+'">'+
    '<text x="380" y="127" font-size="74" font-weight="bold">Model overview</text>'+
    '<text x="380" y="223" font-size="46">Query   →   Retrieve   →   Rank</text>'+
    '<text x="380" y="310" font-size="43">Aa Bb  ·  0.25  ±  0.01</text></g>');
  const {background,text,accent,series}=item;
  const step=620/series.length;
  return svg('<rect width="760" height="380" fill="'+background+'"/>'+
    '<text x="70" y="74" fill="'+text+'" font-family="sans-serif" font-weight="bold" font-size="36">Series</text>'+
    '<path d="M70 303 H690" stroke="'+text+'" stroke-width="3"/>'+
    series.map((c,i)=>{
      const h=[106,166,126,198,89,135,100,154][i];
      return '<rect x="'+(70+(i+.16)*step)+'" y="'+(302-h)+'" width="'+step*.68+'" height="'+h+'" fill="'+c+'"/>'+
        '<text x="'+(70+(i+.5)*step)+'" y="340" text-anchor="middle" font-size="20" font-family="sans-serif" fill="'+text+'">'+String.fromCharCode(i+65)+'</text>';
    }).join('')+'<circle cx="662" cy="62" r="14" fill="'+accent+'"/>');
}
// OKLab. Compare complete sets in both directions, without averaging incompatible favourites.
const {oklab:lab}=require('../picker/recommend');
const dist=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
const nearest=(a,b)=>plus(a,c=>Math.min(...b.map(d=>dist(c,d))))/a.length;
const resemblance=(a,b)=>Math.exp(-22*(nearest(a,b)+nearest(b,a)));
function catalogue(items=fallback){
  if(!Array.isArray(items)||!items.length||items.length>1000)throw Error('需要 1–1000 套色板');
  const map=new Map(),points=new Map();
  for(const p of items){
    if(!checkId(p?.id)||map.has(p.id)||typeof p.tone!=='string'||!/^[\p{L}\d -]{1,24}$/u.test(p.tone)||
      p.role!==undefined&&!Pilot.roles.includes(p.role))throw Error('请检查色板 ID、用途和色调');
    map.set(p.id,{...Pilot.scheme(p),id:p.id,tone:p.tone,role:p.role});
    points.set(p.id,p.series.map(lab));
  }
  const native=V.items.filter(v=>v.nativeReady);
  const get=(axis,id)=>axis==='palette'?map.get(id):axis==='font'?fonts.find(v=>v.id===id):
    axis==='icons'&&V.get(id)?.nativeReady?V.get(id):undefined;
  function describe(axis,id){
    const item=get(axis,id);
    if(!item)return {id,axis,title:'素材已离线'};
    if(axis==='icons')return {id,axis,title:item.name,category:item.category};
    if(axis==='font')return {id,axis,title:item.font,font:item.font};
    return {id,axis,title:item.tone,tone:item.tone,role:item.role,...Pilot.scheme(item)};
  }
  function view(card){
    const {axis,id,reasons}=card,item=get(axis,id),data=describe(axis,id);
    const title=axis==='palette'?[data.role,data.title,'色板示意'].filter(Boolean).join(' · '):
      axis==='icons'?[data.category,data.title,id].filter(Boolean).join(' · '):data.title;
    return {axis,title,reason:reasons.join(' · '),colors:data.series||[],
      image:item?'data:image/svg+xml;base64,'+Buffer.from(specimen(axis,item)).toString('base64'):null};
  }
  function matches(term){
    const exact=V.get(norm(term));
    if(exact)return exact.nativeReady?[exact]:[];
    const direct=Pilot.match(term),hits=V.search(term,'',true);
    if(direct&&!hits.some(v=>v.id===direct))hits.unshift(V.get(direct));
    // “不可训练” also contains “训练”. Never swap the two meanings in an icon recommendation.
    if(direct==='lucide-snowflake')return hits.filter(v=>!/flame|fire|trainable|火焰/.test(v.id+' '+v.name));
    if(direct==='lucide-flame')return hits.filter(v=>!v.id.includes('train')&&!/snowflake|\bfreeze\b|frozen|冰|冻结|不可训练/.test(v.id+' '+v.name+' '+v.tags));
    return hits;
  }
  function iconFor(label,{votes,avoid,prefer}){
    const first=Pilot.suggestIcon(label,true);
    const choices=last(votes,'icons');
    if(!choices.size&&!avoid.length&&!prefer.length)return;
    const direct=Pilot.match(label);
    const candidates=matches(label);
    const allowed=new Set(candidates.filter(v=>{
      if(direct==='lucide-flame')return /flame|fire|火苗|火焰/.test(v.id+' '+v.name);
      if(direct==='lucide-snowflake')return /snowflake|frozen|ice|冻结/.test(v.id+' '+v.tags);
      return true;
    }).map(v=>v.id));
    const options=rank('icons',{votes,prefer,avoid,keywords:[label],limit:100,suggest:true})
      .filter(v=>allowed.has(v.id));
    const chosen=options.find(v=>choices.get(v.id)==='keep');
    if(chosen)return chosen.id;
    const blocked=avoid.includes(first)||first&&V.get(first)&&!options.some(v=>v.id===first);
    if(blocked)return options[0]?.id??null;
    if(options[0]?.reasons[0]==='符合指定偏好')return options[0].id;
  }
  function rank(axis,ctx){
    const {role,prefer=[],avoid=[],votes=[],keywords=[],recent=[],seen=new Set(),seeds=[],limit=1}=ctx;
    const choices=last(votes,axis),count=recent.filter(v=>v.axis===axis).length;
    const explore=count%5===4;
    const results=[];
    function add(item,score,reason,tags){
      if(seen.has(identity(axis,item.id)))return;
      const matchesTag=t=>tags.includes(norm(t));
      if(avoid.some(matchesTag))return;
      const boost=prefer.some(matchesTag);
      const old=choices.get(item.id);
      if(ctx.suggest&&old==='skip')return;
      if(!ctx.suggest&&old)score-=old==='skip'?20:10;
      if(ctx.suggest&&old==='keep')score+=10;
      if(boost)score+=2;
      const reasons=[old==='keep'?'同用途已选':old?'重看以前的素材':boost?'符合指定偏好':reason];
      results.push({id:item.id,axis,reasons,score});
    }
    if(axis==='palette'){
      const examples=[...votes].reverse().filter(v=>v.axis==='palette'&&points.has(v.id));
      const sample=choice=>[...new Set(examples.filter(v=>choices.get(v.id)===choice).map(v=>v.id))].slice(0,12).map(id=>points.get(id));
      const good=sample('keep'),bad=sample('skip');
      if(!good.length)good.push(...seeds.slice(0,8).filter(x=>x.length).map(xs=>xs.map(lab)));
      const shown=recent.filter(v=>v.axis===axis&&points.has(v.id)).slice(-5).map(v=>points.get(v.id));
      for(const p of map.values()){
        const similar=refs=>Math.max(0,...refs.map(x=>resemblance(points.get(p.id),x)));
        const score=(p.role===role?.42:0)+(keywords.includes(p.tone)?1:0)+
          (explore?0:similar(good))-.36*similar(bad)-(explore?1.1:.27)*similar(shown);
        add(p,score,explore?'尝试不同色系':good.length?'参考已选配色':p.role||'预设配色',[p.id,p.tone,p.background,p.text,...p.series,...(presetTerms[p.id]||[])].map(norm));
      }
    }else if(axis==='font'){
      const labels={field:'手写体',press:'衬线体',studio:'无衬线体'};
      for(const f of fonts)add(f,+(f.font===ctx.font),'字体样张',[labels[f.id.slice(5)],norm(f.font)]);
    }else{
      const hits=new Map();
      for(const term of keywords){
        const candidates=matches(term),direct=Pilot.match(term);
        candidates.forEach((v,i)=>{
          const weight=v.id===direct?1.6:norm(v.name)===norm(term)?1.5:1/(1+.1*i);
          if((hits.get(v.id)?.weight??0)<weight)hits.set(v.id,{weight,term});
        });
      }
      const known=[...choices].map(([id,v])=>[get('icons',id),v]).filter(([x])=>x).slice(-32);
      const previous=recent.filter(v=>v.axis===axis).slice(-3).map(v=>get(axis,v.id)).filter(Boolean);
      for(const item of keywords.length?[...hits.keys()].map(id=>get('icons',id)):native){
        const hit=hits.get(item.id);
        const affinity=plus(known,([k,v])=>(v==='keep'?1:-.35)*((family(k)===family(item)?.24:0)+(k.category===item.category?.12:0)));
        const penalty=plus(previous,k=>+(k.category===item.category)*.16+ +(family(k)===family(item))*.13);
        const score=(hit?.weight||0)+Math.tanh(affinity)-(explore?2:1)*penalty;
        add(item,score,hit?'匹配「'+hit.term+'」':known.length?'参考同用途图标选择':'浏览图标',
          [item.name,item.id,item.category,family(item),...item.tags.split(/\s+/)].map(norm));
      }
    }
    return results.sort((a,b)=>b.score-a.score).slice(0,limit).map(({score,...card})=>card);
  }
  function allowedScheme(scheme,p){
    if(!scheme)return false;
    const item=[...map.values()].find(s=>s.background===scheme.background&&s.text===scheme.text&&
      s.series.length===scheme.series.length&&s.series.every((c,i)=>c===scheme.series[i]));
    if(item&&last(p.votes,'palette').get(item.id)==='skip')return false;
    const tags=[item?.id,item?.tone,scheme.background,scheme.text,...scheme.series,...(presetTerms[item?.id]||[])].filter(Boolean).map(norm);
    return !p.avoid.some(t=>tags.includes(norm(t)));
  }
  return {rank,view,get,describe,iconFor,allowedScheme,counts:{palette:map.size,icons:native.length,font:fonts.length}};
}
module.exports={catalogue,axes,isAsset,identity,checkId};
