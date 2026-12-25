// A planner specifies intent. Executors never run model code or ingest image references.
(() => {
  'use strict';
  if(typeof module!=='undefined'){
    require('../craft/scene');require('../picker/taste');require('../craft/template');require('../craft/coast');
  }
  const S=globalThis.AtlasScene,C=globalThis.AtlasCoast;
  const clone=x=>JSON.parse(JSON.stringify(x));
  const examples=[
    'Show a survey boat discovering an island and taking a better route on the next crossing.',
    'Explain local sensing, persistence and replanning for the boat in a closed loop.',
  ].map((brief,kind)=>({brief,plan:{kind,title:C.names[kind],...(kind===0?{lines:['Can a boat','remember','the way?']}:{} )}}));
  const mandatory=['layout','contrast','integrity'];
  function execute(plan){
    if(plan.scene)return S.validate(clone(plan.scene));
    if(plan.design)return globalThis.AtlasTemplate.fromDesign(plan.design);
    if(![0,1].includes(plan.kind)||typeof plan.title!=='string'||
      (plan.kind===0&&(!Array.isArray(plan.lines)||plan.lines.length!==3||plan.lines.join(' ')!==plan.title)))throw Error('需要场景、图稿或完整的示范计划');
    return S.validate(C.paint(plan));
  }
  const width=n=>Array.from(n.text).reduce((v,c)=>v+(/[\u2e80-\uffff]/u.test(c)?1.02:/[ iI.,'|!]/.test(c)?.29:/[MW%m@]/.test(c)?.88:/[A-Z0-9]/.test(c)?.67:.54),0)*n.size;
  function luminance(hex){
    const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  }
  function ratio(a,b){
    const v=luminance(a),w=luminance(b);
    return (Math.max(v,w)+.05)/(Math.min(v,w)+.05);
  }
  function items(scene){
    const flat=[];
    S.walk(scene.nodes,n=>{if(n.type!=='group')flat.push(n);});
    return flat;
  }
  function reviews(scene,required=[]){
    const all=items(scene),texts=all.filter(n=>n.type==='text');
    const layout=[],contrast=[],integrity=[];
    const mark=(n,issue)=>({layer:n.name,issue});
    let background=[];
    for(const [index,n] of all.entries()){
      if(n.type==='rect'&&n.fill&&n.fill!=='none')background.push(n);
      if(n.type!=='text')continue;
      if(n.x<-.1||n.y<-.1||n.x+n.w>scene.width+.1||n.y+n.h>scene.height+.1)layout.push(mark(n,'文字框超出画布'));
      if(width(n)>n.w*1.04||n.size>n.h)layout.push(mark(n,'文字可能溢出'));
      if(n.size<scene.width/105)layout.push(mark(n,'小字号，建议在投稿尺寸复核'));
      const x=n.x+n.w/2,y=n.y+n.h/2;
      const bg=background.findLast(r=>x>=r.x&&y>=r.y&&x<=r.x+r.w&&y<=r.y+r.h)?.fill||'#ffffff';
      if(!n.fill||n.fill==='none'||ratio(n.fill,bg)<3)contrast.push({...mark(n,'文字与背景对比不足'),index,bg});
    }
    for(let i=0;i<texts.length;i++)for(const b of texts.slice(0,i)){
      const a=texts[i];
      if(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>2&&
         Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>.22*Math.min(a.h,b.h))layout.push(mark(a,'文字框可能重叠 · '+b.name));
    }
    if(!texts.length)integrity.push({issue:'缺少可编辑文字'});
    if(!scene.nodes.some(n=>n.type==='group'))integrity.push({issue:'缺少语义分组'});
    const content=texts.map(n=>n.text).join('\n');
    for(const value of required){
      if(typeof value!=='string'||!value||!content.includes(value))integrity.push({issue:'缺少指定原文',value});
    }
    return {layout,contrast,integrity};
  }
  function repair(scene,report,locks){
    const next=clone(scene);
    for(const [index,n] of items(next).entries())if(n.type==='text'){
      const bg=report.contrast.find(x=>x.index===index)?.bg;
      if(bg&&!locks.includes('color'))n.fill=ratio('#122F42',bg)>ratio('#FFFFFF',bg)?'#122F42':'#FFFFFF';
      if(!locks.includes('size')&&width(n)>1.04*n.w)n.size=Math.max(Math.min(n.size,10),Math.floor(n.size*n.w/width(n)));
    }
    return next;
  }
  function summarize(scene){
    return items(scene).filter(n=>n.type==='text').map(n=>n.text);
  }
  // Every agent receives a private copy. Critics can advise but cannot edit or approve.
  async function run(request,agents={}){
    const {brief='',required=[],locks=[]}=request;
    if(typeof brief!=='string'||brief.length>6000||!Array.isArray(required)||required.length>100||
       !required.every(v=>typeof v==='string'&&v.trim()&&v.length<=600)||
       !Array.isArray(locks)||!locks.every(k=>['color','size'].includes(k)))throw Error('请检查任务、指定原文与锁定项');
    const style=request.preference?globalThis.AtlasTaste.profile(request.preference):null;
    let plan=request.plan;
    if(!plan&&request.design)plan={design:request.design};
    if(!plan&&agents.plan)plan=await agents.plan({brief,required:clone(required),style:clone(style)});
    if(!plan)throw Error('本地执行需要 plan 或 design。仅有文字时请配置规划智能体');
    let scene=execute(plan);
    if(style?.kept&&!locks.includes('color'))scene=globalThis.AtlasTaste.restyle(scene,style);
    const rounds=[],source=summarize(scene);
    for(let round=0;round<2;round++){
      const report=reviews(scene,required);
      const extra=await Promise.all(Object.entries(agents.critics||{}).map(async ([name,agent])=>{
        const reply=await agent({brief,scene:clone(scene),required:clone(required),round});
        if(!Array.isArray(reply)||reply.length>100||reply.some(x=>typeof x?.issue!=='string'))throw Error('评审格式错误 · '+name);
        return {name,issues:reply};
      }));
      rounds.push({round,report,extra});
      if(round===1||(!mandatory.some(k=>report[k].length)&&extra.every(x=>!x.issues.length)))break;
      let next=repair(scene,report,locks);
      // External revision is optional. Only named text colors and sizes are mutable here.
      if(agents.revise){
        const patches=await agents.revise({brief,scene:clone(next),feedback:clone(rounds.at(-1)),locks:clone(locks)});
        if(!Array.isArray(patches)||patches.length>100)throw Error('修改列表无效');
        for(const p of patches){
          const hits=items(next).filter(n=>n.type==='text'&&n.name===p.layer);
          if(hits.length!==1)continue;
          if(!locks.includes('color')&&typeof p.fill==='string'&&/^#[a-fA-F0-9]{6}$/.test(p.fill))hits[0].fill=p.fill;
          if(!locks.includes('size')&&Number.isFinite(p.size)&&p.size>=8&&p.size<=hits[0].h)hits[0].size=p.size;
        }
      }
      if(JSON.stringify(next)===JSON.stringify(scene))break;
      if(JSON.stringify(summarize(next))!==JSON.stringify(source))throw Error('文字发生了变化');
      scene=S.validate(next);
    }
    const last=rounds.at(-1);
    const issues=mandatory.reduce((s,k)=>s+last.report[k].length,0)+last.extra.reduce((s,a)=>s+a.issues.length,0);
    return {scene,rounds,issues,approval:'pending',planner:request.plan||request.design?'supplied':'agent'};
  }
  globalThis.AtlasTeam={examples,execute,run,reviews};
  if(typeof module!=='undefined')module.exports=globalThis.AtlasTeam;
})();
