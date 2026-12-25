// Author approvals are local. Only aggregate measurements and approved catalogue IDs leave learn().
(() => {
  'use strict';
  if(typeof module!=='undefined'){
    require('./groups');require('../craft/scene');require('./taste');require('../craft/vectors');require('../craft/starter-icons');require('../craft/starter');
  }
  const G=globalThis.AtlasGroups,S=globalThis.AtlasScene,V=globalThis.AtlasVectors;
  const fonts=['Arial','Georgia','Chalkboard SE'],layouts=['flow','arc','fold'];
  const defaults=['#267e78','#d65836','#42679a','#daa237','#8170a5'];
  const hex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
  const swatches=colors=>Array.from(new Set(colors.filter(hex).map(x=>x.toLowerCase()))).slice(0,8);
  const id=x=>typeof x==='string'&&(!!V.get(x)?.nativeReady||!!globalThis.AtlasStarterIcons?.has(x));
  const range=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
  const roles=Object.values(G.names);
  function check(ok){if(!ok)throw Error('请检查图稿、用途、快筛偏好或本地记忆格式');}
  function inspect(scene){
    S.validate(scene);
    const labels=[],icons=[],accents=[],colors=new Map(),centers=[];
    function paint(c){
      if(!hex(c))return;
      const rgb=c.slice(1).match(/../g).map(x=>parseInt(x,16));
      if(Math.max(...rgb)-Math.min(...rgb)>22&&Math.min(...rgb)<180)
        colors.set(c,1+(colors.get(c)||0));
    }
    let layout;
    S.walk(scene.nodes,n=>{
      const label=/^Label ([1-5])$/.exec(n.name),icon=/^Icon ([1-5]) · (.+)$/.exec(n.name);
      if(n.name==='Crease 1')layout='fold';
      if(n.name==='Orbit 1')layout='arc';
      if(n.name==='Ground 1')layout='flow';
      if(label&&n.type==='text')labels[label[1]-1]=n;
      if(icon&&id(icon[2]))icons[icon[1]-1]=icon[2];
      if(/^Accent [1-5]$/.test(n.name))accents.push(hex(n.fill)?n.fill:n.stroke);
      if(n.type==='text')centers.push(n);
      else{paint(n.fill);paint(n.stroke);}
    });
    const points=labels.length?labels.filter(Boolean):centers;
    if(!layout&&points.length>=3){
      const y=points.map(p=>p.y+p.h/2);
      const turn=points.some((p,i)=>i>0&&p.x+p.w/2<points[i-1].x+points[i-1].w/2-.08*scene.width);
      layout=turn?'fold':Math.max(...y)-Math.min(...y)>.1*scene.height?'arc':'flow';
    }
    const palette=Array.from(colors.keys()).sort((a,b)=>colors.get(b)-colors.get(a));
    const pairs=labels.flatMap((n,i)=>icons[i]?[{terms:words(n.text),icon:icons[i]}]:[]);
    return {pairs,labels,icons,layout,font:scene.font||'Arial',aspect:scene.width/scene.height,
      colors:swatches(accents.some(hex)?accents:palette)};
  }

  // Store limited word features locally, never paper titles, scene payloads or complete sentences.
  const ignore=new Set('the and with for from this then into that how what our through using after each over'.split(' '));
  const actions=new Set(('inspect collect compare record read draw take train review observe process run use '+
    'detect find measure count check analyze label classify 训练 比较 收集 检查 读取 识别 评估 分析 记录 生成 绘制 标记 观察').split(' '));
  function words(label){
    check(typeof label==='string'&&label.length<=600);
    const parts=label.normalize('NFKC').toLowerCase().match(/[a-z]{2,32}|\p{Script=Han}+/gu)||[];
    const terms=[];
    for(const part of parts){
      if(ignore.has(part)||parts.length>1&&actions.has(part))continue;
      if(/^[a-z]/.test(part))terms.push(part);
      else{
        const letters=Array.from(part);
        const start=letters.length>=4&&actions.has(letters[0]+letters[1])?3:1;
        for(let i=start;i<letters.length;i++)terms.push(letters[i-1]+letters[i]);
      }
    }
    return [...new Set(terms)].slice(0,24);
  }
  function entries(memory){
    if(memory==null)return [];
    check(memory.version===1&&Array.isArray(memory.entries)&&memory.entries.length<=32);
    return memory.entries.map(({role,layout,colors,font,aspect,whitespace,pairs,mix})=>{
      check(roles.includes(role)&&layouts.includes(layout)&&S.fontNames.includes(font)&&
        range(aspect,.001,2048)&&range(whitespace,0,1)&&Array.isArray(colors)&&colors.length<=8&&colors.every(hex)&&
        Array.isArray(pairs)&&pairs.length<=5);
      const choices=mix===undefined?{}:{mix:globalThis.AtlasStarter.validateMix(mix)};
      return {role,layout,colors:[...colors],font,aspect,whitespace,...choices,pairs:pairs.map(({terms,icon})=>{
        check(id(icon)&&Array.isArray(terms)&&terms.length<=24&&terms.every(t=>
          typeof t==='string'&&/^(?:[a-z]{2,32}|\p{Script=Han}{2})$/u.test(t)));
        return {terms:[...terms],icon};
      })};
    });
  }
  function remember(memory,{role='方法',story,layout,style={},scene}){
    const prior=entries(memory),ref=scene?inspect(scene):{};
    check(Array.isArray(story?.steps)&&story.steps.length>=3&&story.steps.length<=5);
    const pairs=story.steps.map(({label,icon},i)=>({
      terms:words(ref.labels?.[i]?.text??label),icon:ref.icons?.[i]??icon
    })).filter(p=>p.icon!=null);
    const row={role,layout:ref.layout||layout,pairs,colors:ref.colors?.length?ref.colors:style.colors||defaults,
      font:ref.font||style.font||fonts[0],aspect:ref.aspect??style.aspect??1.9,whitespace:style.whitespace??.58};
    // Keep accepted presentation choices only. Geometry and typography come from the edited scene.
    if(style.mix!==undefined)globalThis.AtlasStarter.validateMix(style.mix);
    if(style.palette||style.density||style.title){
      row.mix={};
      for(const key of ['palette','density','title'])if(style[key]!==undefined)row.mix[key]=style[key];
      if(style.starter!==undefined)row.mix.icons=style.starter;
    }
    return {version:1,entries:entries({version:1,entries:[row,...prior.slice(0,31)]})};
  }

  function preferredIcon(step,history){
    const tokens=words(step.label);
    const scores=new Map();
    for(const [i,item] of history.entries())for(const {terms,icon} of item.pairs){
      const common=terms.filter(t=>tokens.includes(t)).length;
      if(!common)continue;
      const similarity=common/(terms.length+tokens.length-common);
      if(similarity>=.2)scores.set(icon,(scores.get(icon)||0)+similarity*.68**i);
    }
    return [...scores.keys()].sort((a,b)=>scores.get(b)-scores.get(a))[0]||null;
  }
  function select(preference,role){
    if(!preference)return {keep:[],skip:[]};
    const {rows,votes,collection}=preference;
    check(Array.isArray(rows)&&Array.isArray(votes)&&rows.length<=50000&&votes.length<=100000);
    const choices=new Map(),keep=[],skip=[];
    for(const v of votes)if(v?.choice==='keep'||v?.choice==='skip')choices.set(v.id,v.choice);
    for(const row of rows){
      if(!row?.id||row.auto||!choices.has(row.id))continue;
      const key=G.assigned({collection:collection||row.collection,role:row.role});
      if(key&&G.names[key]!==role)continue;
      const decision=choices.get(row.id);
      choices.delete(row.id);
      (decision==='keep'?keep:skip).push(row);
    }
    return {keep,skip};
  }
  function vote(row){
    const tag=String(row.layout||'');
    if(/循环|环形|弧形|arc|cycle/i.test(tag))return 'arc';
    if(/矩阵|对照|并行|层级|对比|表格|fold/i.test(tag))return 'fold';
    if(/阶段|流程|流水|flow/i.test(tag))return 'flow';
    // Unlabelled references carry a 4x4 ink grid. Estimate the vertical
    // center of each column, with low weight for this weak silhouette signal.
    const v=row.visual;
    if(!Array.isArray(v)||v.length!==32||!v.every(n=>range(n,0,1)))return;
    const h=[0,1,2,3].map(x=>{
      const c=[v[x],v[x+4],v[x+8],v[x+12]],s=c.reduce((a,b)=>a+b);
      return s>.025?(c[1]+2*c[2]+3*c[3])/s:null;
    });
    if(h.includes(null))return;
    if(Math.abs(h[1]+h[2]-h[0]-h[3])>.55)return 'arc';
    if(v[0]+v[3]+v[12]+v[15]>1.5*(v[5]+v[6]+v[9]+v[10]))return 'fold';
    return 'flow';
  }
  function font(row){
    if(/手写|粉笔|print|chalkboard|hand|楷/i.test(row.font))return fonts[2];
    if(/arial|黑|sans|helvetica/i.test(row.font))return fonts[0];
    if(/georgia|times|serif|衬线|宋体/i.test(row.font))return fonts[1];
  }
  function learn({role='方法',preference,memory,reference,steps=[]}={}){
    check(roles.includes(role)&&Array.isArray(steps)&&steps.length<=5);
    const history=entries(memory).filter(item=>item.role===role);
    const latest=history[0],ref=reference?inspect(reference):{};
    const {keep,skip}=select(preference,role);
    const profile=globalThis.AtlasTaste.profile({rows:keep,votes:keep.map(r=>({id:r.id,choice:'keep'}))});
    const scores=new Map();
    for(const rows of [keep,skip])for(const row of rows){
      const weight=(rows===keep?1:-.75)/(rows.length+1);
      const record=(key,value)=>{if(key)scores.set(key,(scores.get(key)||0)+value);};
      record(vote(row),row.layout?weight:weight*.35);
      record(font(row),weight);
      for(const c of swatches(String(row.colors||'').split(/[\s,、]+/)))record(c,weight);
    }
    const rank=options=>[...options].sort((a,b)=>(scores.get(b)||0)-(scores.get(a)||0));
    const order=rank(layouts);
    const explicit=preference?.scope==='selection';
    const top=explicit&&keep.some(vote)?order[0]:ref.layout||latest?.layout||order[0];
    const priorColors=[...(ref.colors||[]),...(latest?.colors||[])];
    const colors=swatches(explicit&&profile.colors.length?rank(profile.colors):[...priorColors,...rank(profile.colors)]);
    if(colors.length<3)colors.push(...defaults.filter(c=>!colors.includes(c)).slice(0,3-colors.length));
    const concepts=ref.pairs?.length?[ref,...history]:history;
    const accepted=latest?.mix,render={};
    if(accepted?.icons)render.starter=accepted.icons;
    if(accepted?.palette)render.palette=accepted.palette;
    if(accepted?.density)render.density=accepted.density;
    if(accepted?.title)render.title=accepted.title;
    return {...render,colors,font:explicit&&keep.some(font)?rank(fonts)[0]:ref.font||latest?.font||rank(fonts)[0],
      aspect:ref.aspect??latest?.aspect??(range(profile.aspect,.1,10)?profile.aspect:1.9),
      whitespace:latest?.whitespace??profile.whitespace??.58,
      layouts:[top,...order.filter(l=>l!==top)],kept:keep.length,skipped:skip.length,
      examples:history.length,icons:steps.map(step=>preferredIcon(step,concepts))};
  }
  const api={learn,remember,layoutHint:vote,fontHint:font};
  globalThis.AtlasMemory=api;
  if(typeof module!=='undefined')module.exports=api;
})();
