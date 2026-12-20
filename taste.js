// Only aggregate measurements cross the planner boundary. Project titles and files stay local.
(() => {
  'use strict';
  const hex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
  function median(values){
    const n=values.length;
    if(!n)return null;
    values.sort((a,b)=>a-b);
    return +((values[(n-1)>>1]+values[n>>1])/2).toFixed(3);
  }
  // Keep the same warm/cool test when learning and applying a palette.
  const family=([r,g,b])=>Math.max(r,g,b)-Math.min(r,g,b)<=12?'neutral':
    r>=Math.max(g,b)-12?'warm':'cool';
  function bucket(rgb){
    const [r,g,b]=rgb,hi=Math.max(...rgb),d=hi-Math.min(...rgb);
    if(d<=12)return 'grey-'+Math.floor(hi/64);
    const h=hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d;
    return family(rgb)+'-'+((Math.round(h*2)+12)%12);
  }
  function recordColors(groups,raw){
    const local=new Map();
    for(const col of new Set(String(raw||'').toLowerCase().split(/[\s,、]+/).filter(hex))){
      const channels=rgb(col),key=bucket(channels);
      if(!groups.has(key))groups.set(key,{count:0,values:new Map(),sum:[0,0,0]});
      const g=groups.get(key);
      if(!local.has(key))local.set(key,[]);
      local.get(key).push(channels);
      g.values.set(col,(g.values.get(col)||0)+1);
    }
    for(const [key,values] of local){
      const g=groups.get(key);
      g.count++;
      for(let i=0;i<3;i++)g.sum[i]+=Math.round(values.reduce((s,v)=>s+v[i],0)/values.length);
    }
  }
  function palette(groups){
    const ranked=Array.from(groups.values(),g=>{
      // Prefer an often repeated swatch. Break ties by distance to the hue
      // cluster's center, retaining an observed RGB rather than an invented mean.
      const distance=c=>rgb(c).reduce((sum,v,i)=>sum+(v-g.sum[i]/g.count)**2,0);
      const [value]=[...g.values.keys()].sort((a,b)=>
        g.values.get(b)-g.values.get(a)||distance(a)-distance(b)||a.localeCompare(b));
      return {value,count:g.count,family:family(rgb(value))};
    }).sort((a,b)=>b.count-a.count||a.value.localeCompare(b.value));
    const selected=new Set();
    for(const tone of ['warm','cool']){
      const first=ranked.find(g=>g.family===tone);
      if(first)selected.add(first);
    }
    for(const g of ranked){
      if(selected.size===8)break;
      selected.add(g);
    }
    return ranked.filter(g=>selected.has(g)).map(g=>g.value);
  }
  function profile(input){
    const {rows=[],votes=[]}=input;
    if(!Array.isArray(rows)||!Array.isArray(votes))throw Error('请加载快筛导出的偏好 JSON');
    const accepted=new Map(votes.map(v=>[v.id,v.choice]));
    const seen=new Set(),ratios=[],light=[],colors=new Map(),counts=new Map();
    for(const r of rows){
      if(!r?.id||seen.has(r.id)||accepted.get(r.id)!=='keep')continue;
      seen.add(r.id);
      if(r.width>0&&r.height>0&&Number.isFinite(r.width/r.height))ratios.push(r.width/r.height);
      if(Number.isFinite(r.whitespace)&&r.whitespace>=0&&r.whitespace<=1)light.push(r.whitespace);
      for(const tag of ['对照','分阶段','循环','矩阵','层级','并行分支']){
        if(String(r.layout||'').includes(tag))counts.set(tag,1+(counts.get(tag)||0));
      }
      recordColors(colors,r.colors);
    }
    const ordered=m=>Array.from(m).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
    return {kept:seen.size,aspect:median(ratios),whitespace:median(light),
      layout:ordered(counts)[0]?.[0]||null,colors:palette(colors)};
  }
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const color=values=>'#'+values.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
  function restyle(scene,style){
    const copy=JSON.parse(JSON.stringify(scene));
    const S=globalThis.AtlasScene;
    S.validate(copy);
    const palette=style.colors.filter(hex).map(rgb);
    // Preserve the warm/cool encoding, meaningful foreground contrast and text.
    const warm=palette.find(c=>family(c)==='warm');
    const cool=palette.find(c=>family(c)==='cool');
    const mix=style.whitespace>.6?.62:.44;
    // Pastel chart marks are category identifiers, not background tints.
    const protectedNodes=new Set();
    for(const group of copy.nodes){
      if(group.type!=='group'||group.name!=='content')continue;
      const marks=group.children.filter(n=>n.type==='group'&&/^(?:bar-[0-3]|series-[12]|legend)$/.test(n.name));
      S.walk(marks,n=>protectedNodes.add(n));
    }
    S.walk(copy.nodes,node=>{
      if(protectedNodes.has(node))return;
      if(node.type==='text'||!hex(node.fill))return;
      const px=rgb(node.fill);
      if(Math.min(...px)<140||Math.max(...px)-Math.min(...px)<11)return;
      const tone=family(px);
      const next=tone==='warm'?warm:tone==='cool'?cool:null;
      if(!next)return;
      node.fill=color(next.map(v=>255*mix+(1-mix)*v));
    });
    return copy;
  }
  const api={profile,restyle};
  globalThis.AtlasTaste=api;
  if(typeof module!=='undefined')module.exports=api;
})();
