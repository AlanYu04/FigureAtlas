// Offline by default. No files, service credentials or reference pixels enter the drawing plan.
(() => {
  'use strict';
  if(typeof module!=='undefined'){
    require('./team');require('./memory');require('./compose');require('./starter');
  }
  const S=globalThis.AtlasScene,M=globalThis.AtlasMemory,V=globalThis.AtlasVectors;
  const roles=['方法','动机','宣传首图','实验'];
  const names={flow:'横向展开',arc:'弧线构图',fold:'折返构图'};
  const branchNames={flow:'横向并行',arc:'弧线并行',fold:'纵向并行'};
  const check=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n&&s.isWellFormed()&&!/[\x00-\x1f]/.test(s);
  const words={
    satellite:'卫星|satellites?', 'world-map':'地图|制图|海图|maps?|mapping',sailboat:'帆船|乘船|行船|船舶|航行|boats?|sail(ing|boats?)?',
    'globe-showing-asia-australia':'地球|地表|planet|earth', compass:'导航|指南针|航向|compass|navigation',
    'deciduous-tree':'树林|森林|树木|forest|trees?',seedling:'幼苗|发芽|萌芽|种子|seedlings?|sprouts?',
    honeybee:'蜜蜂|传粉|bees?|honeybee',blossom:'开花|花朵|花瓣|flowers?|bloom',butterfly:'蝴蝶|蝶类|butterfl(y|ies)',
    bear:'熊|bears?',chipmunk:'松鼠|squirrels?',bird:'鸟|迁徙|birds?|kingfisher',telescope:'望远镜|望远镜观测|telescopes?',
    'magnifying-glass-tilted-right':'检索|搜寻|搜索|审查|评审|核对|检查|retrieve|search|review|inspect',
    'page-facing-up':'稿件|文档|论文|文本|paper|documents?|text',brain:'规划|构思|大脑|记忆|推理|plan|memory|reasoning',
    paintbrush:'作画|绘制|绘图|画笔|drawing|draw|paint',robot:'机器人|智能体|模型|robots?|agents?|models?',
    'lucide-snowflake':'冻结|冷冻|frozen|freeze','lucide-flame':'微调|解冻|训练|火焰|train(ing)?|finetune',
    'lucide-database':'数据|样本|databases?|data','lucide-chart-column':'图表|统计|charts?|plots?',
    'lucide-camera':'照片|摄像|拍摄|images?|camera','lucide-layers':'图层|分层|layers?'
  };
  const rules=Object.entries(words).map(([id,p])=>[id.startsWith('lucide-')?id:'fluent-'+id,
    new RegExp(p.replace(/^([^a-z]+)\|([a-z].*)$/, '$1|\\b(?:$2)\\b'),'i')]);
  // The known patterns above use only parenthesized alternatives for a handful of English plurals.
  function match(label){
    const direct=rules.find(([id,re])=>re.test(label)&&V.get(id)?.nativeReady);
    if(direct)return direct[0];
    const tokens=label.toLowerCase().match(/[a-z]{3,}/g)||[];
    const possible=V.items.filter(v=>v.nativeReady&&((v.name.length>=2&&label.includes(v.name))||
      tokens.includes(v.id.replace(/^[^-]+-/,''))));
    return possible.sort((a,b)=>b.name.length-a.name.length)[0]?.id;
  }
  function parse(brief,role){
    const heading=/^([^:：\n]{1,60})[:：]\s*(.+)$/s.exec(brief);
    const title=heading?.[1].trim()||role;
    const body=heading?.[2]||brief;
    const split=/→|->|=>|[\n;；。]+|\.(?=\s|$)/u;
    let steps=body.split(split).map(s=>s.trim()).filter(Boolean);
    if(steps.length<3)steps=steps.flatMap(s=>s.split(/，|,(?=\s)/)).map(s=>s.trim()).filter(Boolean);
    return {title,steps};
  }
  function normalize(raw){
    if(!check(raw?.title,60)||!Array.isArray(raw.steps)||raw.steps.length<3||raw.steps.length>5)
      throw Error('请写一个标题和 3–5 个步骤，用冒号分隔标题，用箭头或句号分隔步骤。');
    const steps=Array.from(raw.steps,s=>{
      const label=typeof s==='string'?s:s?.label;
      if(!check(label,34))throw Error('每一步需要 1–34 个字符，请简写长句。');
      if(s?.icon!=null&&!V.get(s.icon)?.nativeReady&&!globalThis.AtlasStarterIcons?.has(s.icon))throw Error('请选择支持原生图层的图标 ID');
      if(s?.detail!==undefined&&!check(s.detail,24))throw Error('步骤说明需要 1–24 个字符');
      return {label:label.trim(),...(s?.icon?{icon:s.icon}:{}),...(s?.detail?{detail:s.detail.trim()}:{})};
    });
    return {title:raw.title.trim(),steps};
  }
  function measure(c){
    let min=Infinity;
    S.walk(c.scene.nodes,n=>{if(n.type==='text')min=Math.min(min,n.size/c.scene.width);});
    return Math.round(min*1000);
  }
  function localReview(candidates){
    const [a,b]=candidates,layoutNames=a.story.parallel?branchNames:names;
    const readability=candidates.map(measure);
    const legible=readability[1]>readability[0]?1:0;
    const reviews=[
      {role:'fidelity',choice:a.issues===b.issues?null:+(b.issues<a.issues),
        reason:'逐项核对原文、图层与版面。两稿分别有 '+a.issues+'、'+b.issues+' 条待复查项。'},
      {role:'composition',choice:readability[0]===readability[1]?null:legible,
        reason:'缩至 1000 像素宽时，最小字号分别约 '+readability.join('、')+' 像素。'},
      {role:'taste',choice:0,reason:'当前构图排序优先采用'+layoutNames[a.layout]+'。'}
    ];
    const index=a.issues===b.issues?(readability[0]<12&&legible===1?1:0):+(b.issues<a.issues);
    return {index,reviews};
  }
  async function run(request,agents){
    const {role='方法',brief='',required=[],preference,reference,memory}=request;
    if(!roles.includes(role)||typeof brief!=='string'||brief.length>6000||!brief.isWellFormed()||
      !Array.isArray(required)||required.length>40||!required.every(v=>check(v,60)))
      throw Error('请检查用途、任务或必保留文字。');
    const learn=steps=>{
      const style=M.learn({role,preference,memory,reference,steps});
      return globalThis.AtlasStarter.settings(style,request.starter,request.mix);
    };
    const prior=learn();
    const task={brief,role,required,style:prior};
    const supplied=Array.isArray(request.steps);
    if(request.parallel!==undefined&&typeof request.parallel!=='boolean')throw Error('并行选项需要布尔值');
    if(request.parallel&&(!supplied||![4,5].includes(request.steps.length)))throw Error('并行构图需要明确提供 4–5 个步骤');
    const draft=supplied?{title:request.title||role,steps:request.steps}:agents?
      await agents.outline(structuredClone(task)):parse(brief.trim(),role);
    const story=normalize(draft);
    if(request.parallel)story.parallel=true;
    const lines=story.steps.flatMap(s=>s.detail?[s.label,s.detail]:[s.label]);
    const phrases=prior.title==='hide'?lines:[story.title,...lines];
    if(required.some(r=>!phrases.some(t=>t.includes(r))))throw Error('画面缺少指定原文，请检查 required、标题可见性和步骤。');
    if(agents&&!supplied){
      const numbers=s=>s.match(/[+-]?\d+(?:[.]\d+)?%?/g)||[];
      const allowed=new Set(numbers(brief+' '+required.join(' ')));
      if(numbers([story.title,...lines].join(' ')).some(n=>!allowed.has(n)))throw Error('模型引入了未提供的数值，请核对原文。');
    }
    const style=learn(story.steps);
    if(request.accents!==undefined){
      if(!Array.isArray(request.accents)||!request.accents.length||request.accents.length>8||
        !request.accents.every(c=>typeof c==='string'&&/^#[a-f\d]{6}$/i.test(c)))
        throw Error('强调色需要 1–8 个十六进制色值');
      style.colors=[...request.accents];
    }
    const sources=[];
    story.steps.forEach((s,i)=>{
      const known=style.icons[i];
      const suggested=(style.starter&&globalThis.AtlasStarterIcons?.match(s.label))||match(s.label);
      sources.push(supplied&&s.icon?'指定':known?'记忆':s.icon?'模型':suggested?'匹配':'抽象');
      const icon=(supplied&&s.icon)||known||s.icon||suggested;
      if(icon)s.icon=icon;
    });
    const candidates=await Promise.all(style.layouts.slice(0,2).map(async layout=>{
      const scene=globalThis.AtlasCompose.draw(story,style,layout);
      const result=await globalThis.AtlasTeam.run({plan:{scene},required:phrases});
      return {role,story,layout,style,scene:result.scene,issues:result.issues,rounds:result.rounds};
    }));
    const vote=agents?await agents.evaluate(structuredClone({...task,candidates})):localReview(candidates);
    if(![0,1].includes(vote.index)||!Array.isArray(vote.reviews))throw Error('评审结果不完整');
    const index=candidates[vote.index].issues>candidates[1-vote.index].issues?1-vote.index:vote.index;
    return {version:1,role,story,style,sources,mode:agents?'models':'offline',approval:'pending',
      candidates,index,reviews:vote.reviews};
  }
  const api={run,roles,names,branchNames,parse,match};
  globalThis.AtlasPilot=api;
  if(typeof module!=='undefined')module.exports=api;
})();
