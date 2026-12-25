// Opt-in starting points. Author picks and accepted history stay in the caller's profile.
(()=>{
  'use strict';
  if(typeof module!=='undefined')require('./scene');
  const list=Object.freeze([
    {id:'field',name:'自然图谱',font:'Chalkboard SE',colors:['#075F5B','#26558A','#AD4523','#F3B64A'],layouts:['arc','fold','flow']},
    {id:'press',name:'期刊版画',font:'Georgia',colors:['#67233C','#305244','#A46A29','#362631'],layouts:['flow','arc','fold']},
    {id:'studio',name:'工程轴测',font:'Arial',colors:['#17449F','#DB4E24','#087378','#202B44'],layouts:['fold','flow','arc']}
  ].map(item=>{
    Object.freeze(item.colors);
    Object.freeze(item.layouts);
    return Object.freeze(item);
  }));
  function apply(style,id){
    const preset=list.find(item=>item.id===id);
    if(!preset)throw Error('起始风格请选择 field、press 或 studio');
    const {font,colors,layouts}=preset;
    return {...style,starter:id,font,colors:[...colors],layouts:[...layouts]};
  }
  const ids=list.map(p=>p.id);
  const choices={layout:list[0].layouts,palette:ids,icons:ids,
    get font(){return globalThis.AtlasScene?.fontNames||list.map(p=>p.font);},
    density:['compact','regular'],title:['show','hide']};
  function validateMix(value){
    if(!value||typeof value!=='object'||Array.isArray(value)||
      ![null,Object.prototype].includes(Object.getPrototypeOf(value)))throw Error('请检查画风选项');
    const mix={};
    for(const [key,item] of Object.entries(value)){
      if(!Object.hasOwn(choices,key)||!choices[key].includes(item))throw Error('请检查画风选项');
      mix[key]=item;
    }
    return mix;
  }
  function settings(style,starter,value){
    const base=starter===undefined?style:apply(style,starter);
    const mix=value===undefined?{}:validateMix(value);
    // A fresh whole preset takes precedence over previously accepted icon inks.
    if(starter!==undefined)delete base.palette;
    if(!Object.keys(mix).length)return base;
    const out={...base,mix};
    if(starter!==undefined)out.palette=starter;
    if(mix.layout)out.layouts=[mix.layout,...base.layouts.filter(id=>id!==mix.layout)];
    if(mix.palette){
      out.palette=mix.palette;
      out.colors=[...list.find(item=>item.id===mix.palette).colors];
    }
    if(mix.icons){
      out.starter=mix.icons;
      // Icon geometry must not recolour the original illustration.
      out.palette??=list.find(p=>p.colors.slice(0,3).every((c,i)=>c===out.colors[i]?.toUpperCase()))?.id||'field';
    }
    if(mix.font)out.font=mix.font;
    if(mix.density)out.density=mix.density;
    if(mix.title)out.title=mix.title;
    return out;
  }
  globalThis.AtlasStarter={list,apply,settings,validateMix};
  if(typeof module!=='undefined')module.exports=globalThis.AtlasStarter;
})();
