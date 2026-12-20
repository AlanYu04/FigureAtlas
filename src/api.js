(() => {
  'use strict';
  const D=globalThis.AtlasDesign,P=globalThis.AtlasPreference,V=globalThis.AtlasVectors;
  const schema={
    catalog:'返回模板、字体、内置图标、色板与扩展素材分类',
    icons:'query、category、nativeOnly 可选，返回候选元数据与原生导出标记 nativeReady',
    icon:'id 必填，返回单个 SVG 字符串',
    sample:'从 rows 抽取最多 n 篇，默认 50',
    rank:'根据 rows 和 votes 计算偏好摘要与未投票论文排序',
    research:'在 rows 和 votes 中研究参考图。可指定 query、role，并提供 design 或 type、title',
    draw:'根据 design 返回分层 SVG 字符串',
    practice:'返回独立的练习图记录，可测试筛选与推荐'
  };
  const variations={
    teaser:['一份反馈能影响下一稿吗？','作者偏好','先锁定不能改的内容','确认后再跨稿复用'],
    why:['相同输入，为什么会有两种结果？','上下文相同','忽略关键条件','使用问题中的约束'],
    style:['怎样突出同一组证据？','同一套四色','方角 · 保留原序','圆角 · 调整色序'],
    evidence:['为什么需要人工审核？','自动选择有偏差','对照两组入选样本','让作者确认再复用'],
    failure:['一个遗漏如何传到最终答案？','查询某天的末班时间','检索时遗漏日期条件','按日期重新匹配证据'],
    method:['把研究问题变成可核对的答案','拆解问题','检索证据','核验与反馈'],
    bar:['四种任务的完成数'],pie:['反馈类型的组成'],ring:['审核记录的组成'],
    nested:['两组审核记录的分布'],rules:['比较方案的质量和成本'],matrix:['对比各方案的任务表现']
  };
  function example(type){
    if(!Object.hasOwn(D.types,type))throw Error('未知模板');
    const [title,...labels]=variations[type]||[D.types[type]];
    const spec={...D.initial(),type,title,note:'练习稿 · 示意内容和示例数值，请换成自己的数据'};
    if(labels.length)spec.stages=labels;
    if(D.isTable(type))spec.table='方案,完成率,审核次数\n初始方案,61%,41\n加入检索,72%,37\n加入核查,84%,32';
    return D.forExport(spec);
  }
  function practice(){
    const roles={teaser:'宣传首图',method:'方法',why:'动机',style:'动机',evidence:'动机',failure:'动机'};
    const rows=[],glyphs=Object.keys(D.glyphs);
    Object.entries(D.schemes).forEach(([name,colors],i)=>{
      Object.keys(D.types).forEach((type,j)=>{
        const design={...example(type),colors:colors.slice(),icon:glyphs[(i+j)%glyphs.length],
          font:['plain','yahei','glow','hand'][i%4]};
        rows.push({id:'practice-'+type+'-'+i,title:D.types[type]+' · '+name,
          role:roles[type]||'定量实验',layout:D.types[type],chart:D.isDiagram(type)?'':D.types[type],
          colors:colors.join(' '),tone:name,font:D.fontNames[design.font],design});
      });
    });
    return rows;
  }
  const unique=xs=>[...new Set(xs)];
  function collection(data){
    const {rows,votes=[]}=data;
    if(!Array.isArray(rows)||rows.length>50000||!Array.isArray(votes)||votes.length>rows.length)
      throw Error('需要 rows 数组和可选的 votes 数组，最多 50000 张图');
    if(rows.length*votes.length>10000000)throw Error('请将候选分批，单次候选数乘投票数不超过一千万');
    const ids=new Set(),seen=new Set();
    for(const r of rows){
      if(!r||typeof r.id!=='string'||!r.id.trim()||ids.has(r.id))throw Error('每行需提供唯一的字符串 id');
      ids.add(r.id);
      if(r.visual!==undefined&&(!Array.isArray(r.visual)||r.visual.length!==32||
          !r.visual.every(v=>Number.isFinite(v)&&v>=0&&v<=1)))throw Error('visual 必须是 32 个 0 到 1 之间的数');
    }
    for(const vote of votes){
      if(!vote||!ids.has(vote.id)||seen.has(vote.id)||!['keep','skip'].includes(vote.choice))
        throw Error('请检查重复、无效或无法匹配的投票');
      seen.add(vote.id);
    }
    return {rows,votes};
  }
  // Some CSV ids contain a document title or even a private URL. Never export those ids.
  function portable(rows,votes){
    const papers=new Map(),keys=new Map();
    const source=rows.map((r,i)=>{
      const key=P.paper(r);
      if(!papers.has(key))papers.set(key,'p'+papers.size);
      const row={id:'ref-'+(i+1),paperId:papers.get(key)};
      keys.set(r.id,row.id);
      for(const k of ['role','also','layout','chart','tone','colors','font','visual']){
        if(r[k]!==undefined)row[k]=r[k];
      }
      for(const k of ['width','height'])if(Number.isFinite(r[k])&&r[k]>0&&r[k]<=100000)row[k]=r[k];
      if(Number.isFinite(r.whitespace)&&r.whitespace>=0&&r.whitespace<=1)row.whitespace=r.whitespace;
      return row;
    });
    return {rows:source,votes:votes.map(v=>({id:keys.get(v.id),choice:v.choice}))};
  }
  function research(input){
    const {rows,votes}=collection(input);
    const profile=P.profile(rows,votes);
    const query=String(input.query||'').trim().toLowerCase().split(/\s+/).filter(Boolean);
    const role=input.role||'';
    const matches=rows.filter(r=>{
      const roles=[r.role,...String(r.also||'').split(/[、,，;；]/).map(s=>s.trim())];
      const haystack=[r.title,r.caption,...roles,r.layout,r.tone,r.chart,r.font].join(' ').toLowerCase();
      return (!role||roles.includes(role))&&query.every(q=>haystack.includes(q));
    });
    const byId=new Map(matches.map(r=>[r.id,r]));
    const cast=new Set(votes.map(v=>v.id));
    const ranked=P.rank(rows.filter(r=>byId.has(r.id)||cast.has(r.id)),votes);
    const kept=votes.filter(v=>v.choice==='keep'&&byId.has(v.id)).map(v=>({...v,reasons:['你在快筛中保留了这张图']}));
    const candidates=ranked.filter(r=>byId.has(r.id));
    const refs=[...kept.reverse(),...candidates];
    const chosen=[],used=new Set();
    if(input.design!==undefined)D.draw(D.readDesign(input.design));
    const preset=input.design!==undefined?D.forExport(input.design):example(input.type||'why');
    if(input.title&&input.design===undefined)preset.title=input.title;
    D.draw(D.readDesign(preset));
    // Keep compared designs identical apart from the palette. Never copy evidence text or numbers.
    function propose(colors,record,source){
      const palette=unique([...colors,...preset.colors].map(c=>c.toLowerCase())).slice(0,4);
      if(palette.length!==4)return;
      const design=D.forExport({...preset,colors:palette});
      const rendered=D.draw(design);
      if(used.has(rendered))return;
      used.add(rendered);
      chosen.push({design,reference:record?.id||null,source,colorsUsed:unique(colors).slice(0,4).length,
        reasons:record?.reasons||['内置色板，作为对照']});
    }
    for(const ref of refs){
      const row=byId.get(ref.id);
      const palette=String(row.colors||'').split(/\s+/).filter(D.color).map(c=>c.toLowerCase());
      if(palette.length)propose(palette,ref,ref.choice?'保留图':'待复核推荐');
      if(chosen.length===3)break;
    }
    for(const [label,palette] of Object.entries(D.schemes)){
      if(chosen.length===3)break;
      propose(palette,null,label);
    }
    return {profile,matched:matches.length,kept:kept.length,unseen:candidates.length,
      shortlist:candidates.slice(0,10),variants:chosen};
  }
  function run(input){
    const action=input?.action;
    switch(action){
      case 'catalog':return {version:1,actions:schema,types:D.types,schemes:D.schemes,fonts:D.fontNames,
        builtins:Object.keys(D.glyphs),vectors:V.items.length,categories:unique(V.items.map(x=>x.category))};
      case 'icons':
        if(input.nativeOnly!==undefined&&typeof input.nativeOnly!=='boolean')throw Error('nativeOnly 应为布尔值');
        return V.search(input.query||'',input.category||'',input.nativeOnly)
          .map(({id,name,category,tags,nativeReady})=>({id,name,category,tags,nativeReady}));
      case 'icon':{
        const asset=V.get(input.id);
        if(asset)return asset.svg;
        if(Object.hasOwn(D.glyphs,input.id))return D.iconSVG(input.id,'#173149');
        throw Error('图标不存在');
      }
      case 'practice':return {rows:practice(),votes:[]};
      case 'draw':return D.draw(D.readDesign(input.design));
      case 'sample':{
        const {rows,votes}=collection(input);
        const n=input.n??50;
        if(!Number.isInteger(n)||n<1||n>500)throw Error('n 必须是 1 至 500 的整数');
        const eligible=votes.length?new Set(P.rank(rows,votes).map(r=>r.id)):null;
        return P.sample(eligible?rows.filter(r=>eligible.has(r.id)):rows,n).map(r=>r.id);
      }
      case 'rank':{
        const {rows,votes}=collection(input);
        return {profile:P.profile(rows,votes),ranked:P.rank(rows,votes)};
      }
      case 'research':return research(input);
      default:throw Error('未知操作，请调用 catalog');
    }
  }
  globalThis.AtlasAPI={run,example,practice,portable};
  if(typeof module!=='undefined')module.exports=globalThis.AtlasAPI;
})();
