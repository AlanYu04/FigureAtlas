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
      for(const col of new Set(String(r.colors||'').toLowerCase().split(/[\s,、]+/).filter(hex)))
        colors.set(col,1+(colors.get(col)||0));
    }
    const ordered=m=>Array.from(m).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
    return {kept:seen.size,aspect:median(ratios),whitespace:median(light),
      layout:ordered(counts)[0]?.[0]||null,colors:ordered(colors).slice(0,8).map(a=>a[0])};
  }
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const color=values=>'#'+values.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
  function restyle(scene,style){
    const copy=JSON.parse(JSON.stringify(scene));
    const S=globalThis.AtlasScene;
    S.validate(copy);
    const palette=style.colors.filter(hex).map(rgb);
    // Preserve the warm/cool encoding, meaningful foreground contrast and text.
    const warm=palette.find(([r,g,b])=>r>Math.max(b,g)+12);
    const cool=palette.find(([r,g,b])=>Math.max(b,g)>r+12);
    const mix=style.whitespace>.6?.62:.44;
    S.walk(copy.nodes,node=>{
      if(node.type==='text'||!hex(node.fill))return;
      const px=rgb(node.fill);
      if(Math.min(...px)<140||Math.max(...px)-Math.min(...px)<11)return;
      const [r,g,b]=px;
      const next=r>Math.max(g,b)?warm:cool;
      if(!next)return;
      node.fill=color(next.map(v=>255*mix+(1-mix)*v));
    });
    return copy;
  }
  const api={profile,restyle};
  globalThis.AtlasTaste=api;
  if(typeof module!=='undefined')module.exports=api;
})();
