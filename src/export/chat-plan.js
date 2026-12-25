// Chat turns produce pending, ordinary drawing tasks. Only the caller may record a choice.
(()=>{
  'use strict';
  if(typeof module!=='undefined'){
    require('./pilot');require('../picker/board-mix');require('./feedback');
  }
  const {AtlasPilot:Pilot,AtlasBoardMix:Mix,AtlasFeedback:Feedback,AtlasStarter:Starter}=globalThis;
  const example='想画一张多智能体审稿图，两版草稿同时交给内容、构图和风格评审，最后由作者定稿。';
  const review=()=>({title:'多智能体审稿',parallel:true,steps:[
    {label:'两版草稿',detail:'同一提纲，两种排版',icon:'atlas-outline'},
    {label:'内容评审',detail:'核对关键词',icon:'atlas-planner'},
    {label:'构图评审',detail:'检查阅读顺序',icon:'atlas-layers'},
    {label:'风格评审',detail:'对照已选参考',icon:'atlas-picks'},
    {label:'作者定稿',detail:'选择一版继续改',icon:'atlas-author'}
  ]});
  function roleFor(message){
    if(/宣传|首图|封面|teaser/i.test(message))return '宣传首图';
    if(/动机|motivation/i.test(message))return '动机';
    if(/实验图|实验结果|experiments?/i.test(message))return '实验';
    return '方法';
  }
  const hint='请说出图里的 3–5 个步骤，例如“先提问，再检索，最后回答”。';
  const rename=/^(?:请|帮我|请帮我)?(?:只)?(?:把|将)\s*[“「"]?(.+?)[”」"]?\s*(?:改成|改为|换成|换为)\s*[“「"]?(.+?)[”」"]?[。！!]?$/;
  const more=/^(?:请)?(?:再来|换|再换)(?:一)?批[。！!]?$/;
  const isMore=message=>typeof message==='string'&&more.test(message.trim());
  const clauses=text=>text.split(/[，,。；;！!\n]/).map(s=>s.trim()).filter(Boolean);
  const axes={layout:/布局|排版|构图/,palette:/颜色|配色|色板/,icons:/图标|插画/i,
    font:/字体/,density:/字号|留白|密度/,title:/图名|标题/};
  function named(s){
    const match=rename.exec(s);
    if(match&&!Object.values(axes).some(re=>match[1].trim().match(re)?.[0]===match[1].trim()))return match;
  }
  const opener=/^(?:我想(?:让你)?|我要|麻烦|请)?(?:帮我|给我)?(?:画|做|绘制|生成)(?:一?[张个幅]|(?=[^，。:：→\n]{0,25}图))/;
  const arrows=/→|->|=>/;
  const ordered=/(?:^|[：:，,。])\s*先(?!验|进|天|知|锋).+(?:然后|再|最后|接着|[，,])/;
  function pinned(message,start){
    const locks={...instruction(message),...Feedback.suggest(message,start)};
    for(const part of clauses(message)){
      if(!/不变|别动|不动|保留|保持|照旧|维持|原样/.test(part))continue;
      for(const [k,re] of Object.entries(axes))if(re.test(part))locks[k]=start[k];
    }
    return locks;
  }
  function instruction(s){
    // Probe two different defaults so even an explicit request equal to the first one is locked.
    const other={...Mix.defaults('studio','宣传首图'),density:'regular'};
    return {...Feedback.suggest(s,other),...Feedback.suggest(s,Mix.defaults('field','方法'))};
  }
  function operations(text){
    // Feedback.suggest deliberately recognises fragments. A turn can stay local only
    // if ALL clauses are covered, otherwise let the model handle the whole request.
    const edits=[],style=[];
    const sentences=text.replace(/(?:并且?|同时|然后|顺便|还要|另外|以及|、)(?=新增|增|添|改|删|补|换|把|将|去|插|加|调整)/g,'，');
    for(const part of clauses(sentences)){
      const edit=named(part);
      if(edit){edits.push(edit);continue;}
      const rest=part
        .replace(/布局|排版|构图|横排|横向|折返|弧线|弧形|图名|标题|配色|色板|颜色|松绿|酒红|钴蓝/g,'')
        .replace(/图标|圆章|轴测|底座|描边插画|字体|字号|手写体|Georgia|Arial|Chalkboard(?: SE)?|密度|紧凑|舒展|留白/gi,'')
        .replace(/保持|保留|原样|别动|不动|不变|照旧|改为|换为|换成|改成|去掉|隐藏|恢复|移除|删掉|显示|加上|一下|一个|一种|一套|稍微|有点|帮我|需要/g,'')
        .replace(/[还也可以再在请换个改用把将了都和、太小大低高空挤多字别不要加放写只一\s]/g,'');
      if(rest||(!Object.keys(instruction(part)).length&&!/保持|保留|原样|别动|不动|不变|照旧|不要改/.test(part)))return null;
      style.push(part);
    }
    const feedback=style.join('，');
    return edits.length||Object.keys(instruction(feedback)).length?{edits,feedback}:null;
  }
  function newDrawing(s){
    return s===example||opener.test(s)||arrows.test(s)||ordered.test(s);
  }
  function isEdit(message){
    if(typeof message!=='string')return false;
    const s=message.trim();
    return isMore(s)||!newDrawing(s)&&!!operations(s);
  }
  function clean(value,max){
    if(typeof value!=='string'||!value.trim()||value.length>max||!value.isWellFormed()||
      /[\x00-\x1f\u2028-\u202e\u2066-\u2069]|(?:https?|ftp|javascript|file)\s*:|\bdata\s*:\s*[\w.+-]+\/|www\.|<[/!a-z]/i.test(value))
      throw Error('请使用简短的纯文字，省去网址和代码。');
    return value.trim();
  }
  function story(input,remote=false,previous=[]){
    if(!Array.isArray(input?.steps)||input.steps.length>5||typeof input.parallel!=='boolean')throw Error(hint);
    const steps=[];
    for(const item of input.steps){
      const label=clean(item?.label,34),detail=item.detail==null||item.detail===''?'':clean(item.detail,24);
      // Repeated steps can be intentional. Reuse an author-specified icon only for a
      // unique label on both sides, never by the position of a model's new step.
      const same=previous.filter(s=>s.label===label);
      const kept=same.length===1&&input.steps.filter(s=>typeof s?.label==='string'&&s.label.trim()===label).length===1
        ?same[0].icon:undefined;
      const requested=remote?kept:item.icon;
      const icon=requested===null?null:requested||Pilot.suggestIcon(label,true);
      if(icon&&!globalThis.AtlasStarterIcons.has(icon)&&!globalThis.AtlasVectors.get(icon)?.nativeReady)
        throw Error('请使用本地图标。');
      steps.push({label,...(detail?{detail}:{}),...(icon!==undefined?{icon}:{})});
    }
    if(steps.length<(input.parallel?4:3))throw Error(hint);
    return {title:clean(input.title,60),parallel:input.parallel,steps};
  }
  function local(message,role){
    if(message===example)return review();
    const text=message.replace(opener,'').replace(/^([^，,。:：→\n]{0,25}图)[，,。]\s*/,'$1：');
    const parts=clauses(text).filter(s=>arrows.test(s)||!Object.keys(instruction(s)).length);
    let brief=parts.join('→');
    // Explicit arrow-separated labels win over conversational words like “再训练”.
    if(!arrows.test(text)&&ordered.test(text))brief=brief.replace(/(^|[：:→])首先/g,'$1')
      .replace(/(^|[：:→])先(?!验|进|天|知|锋)/g,'$1')
      .replace(/接着|然后|最后|之后再|再(?=[\u4e00-\u9fff])/g,'→');
    const {title,steps}=Pilot.parse(brief,role);
    const parallel=steps.length===3&&/^(?:同时|并行|分别)/.test(steps[1]);
    const labels=parallel?[steps[0],...steps[1].replace(/^(?:同时|并行|分别)/,'').split(/[、和与]/),steps[2]]
      :steps.flatMap(s=>s.split('、'));
    return story({title,parallel,steps:labels.map(label=>({label}))});
  }
  function revise(base,{edits,feedback}){
    const task={...base,...story(base),mix:Starter.validateMix(base.mix)};
    for(const [,from,to] of edits){
      const matches=task.steps.filter(step=>step.label===from.trim());
      if(matches.length!==1)throw Error('请告诉我图里要改的完整步骤名。');
      if(from.trim()===to.trim())throw Error('这一步已经是这个名字了。');
      matches[0].label=clean(to,34);
    }
    const patch=Feedback.suggest(feedback,task.mix);
    if(!edits.length&&!Object.keys(patch).length)throw Error('这版没有变化。可以说“换个排版”或“把检索改成召回”。');
    return Mix.taskFor({...task,mix:{...task.mix,...patch}});
  }
  function variants(task,locked,exclude,offset){
    const {mix}=task,seen=new Set(exclude?[JSON.stringify(mix)]:[]),result=[];
    const ids=Starter.list.map(p=>p.id),fonts=Starter.list.map(p=>p.font);
    const rotate=(arr,v,k)=>arr[(arr.indexOf(v)+k)%arr.length];
    // Three distinct geometries come first. Interleave colour and icon treatments across batches.
    for(let i=0;i<18;i++){
      const theme=(i+Math.floor(i/3))%3;
      const variant={...mix,layout:rotate(Starter.list[0].layouts,mix.layout,i),
        palette:rotate(ids,mix.palette,theme),font:rotate(fonts,mix.font,theme),
        icons:rotate(ids,mix.icons,theme+Math.floor(i/9)),...locked};
      const key=JSON.stringify(variant);
      if(seen.has(key))continue;
      seen.add(key);
      result.push(Mix.taskFor({...task,mix:variant}));
    }
    return result.slice(offset,offset+6);
  }
  function plan({message,base,outline,preference,offset=0,locks={}}){
    if(typeof message!=='string'||!message.trim()||message.length>2000||!Number.isSafeInteger(offset)||offset<0)throw Error(hint);
    message=message.trim();
    if(base&&!outline){
      if(isMore(message))return variants({...base,...story(base),mix:Starter.validateMix(base.mix)},
        Starter.validateMix(locks),true,offset);
      if(!newDrawing(message)){
        const edit=operations(message);
        if(!edit)throw Error('这句话里有本地无法处理的改动。可以让对话助手改稿，或直接说“换个排版”“把检索改成召回”。');
        return offset?[]:[revise(base,edit)];
      }
    }
    const role=base&&outline?base.role:roleFor(message);
    const drawing=outline?story(outline,true,base?.steps):local(message,role);
    if(outline){
      const numbers=s=>s.match(/[-−+]?\d+(?:\.\d+)?%?/g)||[];
      const content=t=>[t.title,...t.steps.flatMap(s=>[s.label,s.detail])].join(' ');
      const given=new Set(numbers(message+' '+(base?content(base):'')));
      if(numbers(content(drawing)).some(x=>!given.has(x)))throw Error('草稿里出现了你没提到的数值，请核对。');
    }
    const starter=base&&outline?base.starter:'field';
    const defaults=Mix.defaults(starter,role);
    const start=base&&outline?Starter.validateMix(base.mix):Mix.recommend(preference,role,defaults)||defaults;
    const locked=pinned(message,start);
    const task={role,starter,...drawing,mix:{...start,...locked}};
    return variants(task,locked,false,offset);
  }
  const api={example,plan,isEdit,roleFor,pinned,isMore};
  globalThis.AtlasChatPlan=api;
  if(typeof module!=='undefined')module.exports=api;
})();
