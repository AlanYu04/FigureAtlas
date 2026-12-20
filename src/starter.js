// Opt-in starting points. Author picks and accepted history stay in the caller's profile.
(()=>{
  'use strict';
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
  globalThis.AtlasStarter={list,apply};
  if(typeof module!=='undefined')module.exports=globalThis.AtlasStarter;
})();
