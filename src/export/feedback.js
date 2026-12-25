// Local, reviewable suggestions. Never infer a change to the meaning of the diagram.
(()=>{
  'use strict';
  const axes={
    layout:/排版|布局|构图|弧[形线]|横向|横排|折返/,
    palette:/配色|色板|颜色|酒红|松绿|钴蓝/,
    icons:/图标|圆章|轴测|描边插画/,
    font:/字体|手写|Arial|Georgia|Chalkboard/i,
    density:/密度|紧凑|舒展|太挤|太空|留白|字号|字(?:体)?(?:太小|小了)/,
    title:/标题|图名/
  };
  const rules=[
    ['layout','flow',/横排|横向(?:布局|构图|排版)/],
    ['layout','arc',/弧[形线](?:布局|构图|排版)|(?:布局|构图|排版)(?:改成|换成|用)弧[形线]/],
    ['layout','fold',/折返(?:布局|构图|排版)|(?:布局|构图|排版)(?:改成|换成|用)折返/],
    ['palette','field',/松绿/],['palette','press',/酒红/],['palette','studio',/钴蓝/],
    ['icons','press',/圆章/],['icons','studio',/轴测底座|轴测图标/],['icons','field',/描边插画/],
    ['font','Arial',/\bArial\b/i],['font','Georgia',/\bGeorgia\b/i],['font','Chalkboard SE',/手写体|Chalkboard/i],
    ['density','compact',/紧凑|太空(?:了|$)|留白太多|密度(?:太|过)?低|字(?:号|体)?(?:太小|小了|有点小)/],
    ['density','regular',/舒展|太挤|留白多一点|密度(?:太|过)高/],
    ['title','hide',/(?:去掉|隐藏|删掉|移除)(?:大标题|标题|图名)/],
    ['title','show',/(?:显示|加上|恢复)(?:大标题|标题|图名)/]
  ];
  function suggest(text,current={}){
    if(typeof text!=='string'||!current)return {};
    const changes={},blocked=new Set();
    function propose(key,value){
      if(Object.hasOwn(changes,key)&&changes[key]!==value)blocked.add(key);
      changes[key]=value;
    }
    function rotate(key,ids){
      const index=ids.indexOf(current[key]);
      if(index>=0)propose(key,ids[(index+1)%ids.length]);
    }
    for(const part of text.slice(0,2000).split(/[\n，,。；;、！!？?]/)){
      const s=part.trim();
      if(/^(?:请)?(?:不要|不需要|别)(?:加|显示|放|写)?(?:大标题|标题|图名)(?:了)?$/.test(s)){
        propose('title','hide');
        continue;
      }
      if(/^(?:请)?(?:别用|不要用)手写体$/.test(s)){
        if(current.font==='Chalkboard SE')propose('font','Arial');
        continue;
      }
      if(/别|不|保留|保持|照旧|维持|原样|未必|拒绝|避免|禁止|还是|算了|过于|太丑|难看|太重|太严重|太强|[吗呢]$/.test(s)){
        for(const [key,pattern] of Object.entries(axes))if(pattern.test(s))blocked.add(key);
        continue;
      }
      if(/换(?:一?个|一种|一下)?(?:排版|布局|构图)|(?:排版|构图|布局)(?:也可以)?(?:在|再)?改一改/.test(s))rotate('layout',['flow','arc','fold']);
      if(/换(?:一?个|一种|一套|一下)?(?:配色|色板)/.test(s))rotate('palette',['field','press','studio']);
      for(const [key,value,pattern] of rules)if(pattern.test(s))propose(key,value);
    }
    return Object.fromEntries(Object.entries(changes).filter(([k,v])=>!blocked.has(k)&&v!==current[k]));
  }
  globalThis.AtlasFeedback={suggest};
  if(typeof module!=='undefined')module.exports=globalThis.AtlasFeedback;
})();
