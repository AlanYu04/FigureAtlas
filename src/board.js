(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const data=JSON.parse($('board-data').textContent)||{};
  const hosted=location.hostname==='127.0.0.1'&&location.pathname==='/'&&location.protocol==='http:';
  const key='figureatlas-board-v1-'+location.pathname+'-'+(data.personal?'private':'public');
  const entries=new Map(),selected=new Map(),history=[];
  const assets={team:'media/figureatlas-team.png',map:'samples/coast.svg',atlas:'media/atlas.png',orbit:'media/figureatlas.png',...data.assets};
  const elements=[
    ['cast','三位合作者','小熊构思，松鼠执笔，翠鸟审稿。让每个角色有实际动作。','team','角色','16% 69%'],
    ['choice','让作者决定构图','把分歧最大的两张草图并排，标记作者留下的那张。','team','构图','56% 9%'],
    ['layers','拆开看图层','把文字、路径、底图分开悬起，让读者看见能改什么。','team','内容','48% 80%'],
    ['critique','审稿后退回修改','放大一处箭头错误，让反馈线沿着具体改动返回绘图者。','team','反馈','72% 82%'],
    ['compare','保留原稿，只改一处','用相同位置、相同尺度对比改前与改后，标出变动的对象。','orbit','叙事'],
    ['result','交付一张完整海图','船、岛、灯塔和两条航线同时出现，原稿可分层打开。','map','主体'],
    ['route','两条路径共用起终点','用实线和虚线区分路线，颜色只起辅助作用。','map','线条'],
    ['space','轨道与星环','大面积留白，把视线引向剖开的星环和层次。','atlas','留白'],
    ['picks','作者手选的参考','用几张叠放的手稿提示作者的选择如何进入下一张图。','team','内容','1% 76%'],
    ['type','手写标题与注释','只让标题带手绘感，细小标签使用易读的无衬线字体。','team','字体','0% 0%']
  ];
  const defaultAspects={papers:['构图','叙事','角色','配色','标注','反馈'],mine:['构图','配色','字体','线条','留白','叙事'],
    style:['配色','线条','构图','叙事','留白','主体'],elements:['主体','角色','构图','线条','配色','内容'],custom:['内容','构图','配色','线条','角色','字体']};
  const add=x=>entries.set(x.id,{...x,options:[...new Set([x.focus||defaultAspects[x.kind][0],...defaultAspects[x.kind]]),...(x.kind==='custom'?[]:['整图'])]});
  for(const [id,title,suggestion,pic,focus,crop] of elements)add({id,kind:'elements',title,suggestion,image:assets[pic],focus,crop,
    subtitle:'画面元素 · '+focus,colors:pic==='map'?['#008579','#EE7525']:['#17382d','#c46936','#2a779e'],
    layout:pic==='orbit'?'对照':'',font:id==='type'?'Chalkboard SE':''});
  for(const x of data.rows||[])add(x);
  const groups={top:'推荐',papers:'论文原图',elements:'画面元素',style:'画风',mine:'我的手选',custom:'补充',selected:'已选'};
  const suggestions=[...new Set([...(data.picks||[]),...elements.map(x=>x[0])])].filter(id=>entries.has(id));
  let tab='top',limit=16,current=[],zoomId,timer;
  const hints={
    '多智能体协作':/多智能体|智能体协作|分工|协同|合作|多角色|multi[ -]?agent|team/i,
    '场景与角色':/卡通|角色|拟人|人物|故事|动物|情境|场景|漫画|character|scene/i,
    '风格记忆':/风格|学习|记忆|偏好|个性|手选|memory|personal|style/i,
    '自我进化':/进化|迭代|训练|强化|纠错|反思|优化|演化|rl\b|learn|improve/i,
    '人机反馈':/反馈|交互|人工|用户|作者|人机|人类|修改|改图|反馈|human|feedback/i,
    '规划与执行':/规划|控制|大脑|小脑|执行|决策|推理|plan|reason/i,
    '工具调用':/工具|调用|浏览器|代码|操作|环境|tool|gui|coding/i,
    '绘图与排版':/科研|绘图|论文|生成|海报|创作|排版|画图|design|drawing|illustration/i,
    '图层编辑':/分层|图层|编辑|原生|矢量|拆解|svg|ppt|figma|edit/i
  };
  const artTopics={cast:['场景与角色','多智能体协作'],choice:['人机反馈','规划与执行'],layers:['图层编辑'],critique:['人机反馈','自我进化'],
    compare:['人机反馈','图层编辑'],result:['绘图与排版','图层编辑'],route:['规划与执行'],space:['绘图与排版'],picks:['风格记忆'],type:['绘图与排版'],
    night:['场景与角色','多智能体协作'],river:['场景与角色','绘图与排版'],team:['多智能体协作','人机反馈'],field:['场景与角色','绘图与排版']};
  const topics=x=>x.topics||artTopics[x.id]||[];
  const scope=()=>['top','papers'].includes(tab);
  let topic='',offset=0,wall=false;
  function filterTopics(){
    const el=$('topics');el.replaceChildren();
    if(!scope())return;
    const all=category(tab);
    for(const t of ['',...Object.keys(hints)]){
      const n=t?all.filter(x=>topics(x).includes(t)).length:all.length;
      if(!n)continue;
      const b=button(t||'全部主题',()=>{topic=t;limit=16;offset=0;render();});
      b.setAttribute('aria-pressed',String(topic===t));
      b.append(make('small',n));el.append(b);
    }
  }
  function relevant(x,queryTerms){
    if(!queryTerms.length)return 0;
    const tags=topics(x);
    return queryTerms.reduce((n,t)=>n+(tags[0]===t?3:tags.includes(t)?1:0),0);
  }
  function make(tag,text,cls){
    const n=document.createElement(tag);
    if(text!==undefined)n.textContent=text;
    if(cls)n.className=cls;
    return n;
  }
  const button=(text,action,cls)=>{const b=make('button',text,cls);b.onclick=action;return b;};
  function safeLink(url){
    try{const u=new URL(url);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href;}catch{}
    return '';
  }
  function notice(s){
    const n=$('notice');n.textContent=s;n.hidden=false;clearTimeout(timer);timer=setTimeout(()=>{n.hidden=true;},4900);
  }
  function payload(confirmed=false){
    return {version:1,kind:'figureatlas-selection',confirmed,purpose:$('purpose').value,brief:$('brief').value,notes:$('notes').value,
      items:[...selected].map(([id,v])=>{
        const r=entries.get(id);
        const out={id,title:r.title,kind:r.kind,subtitle:r.subtitle||'',suggestion:r.suggestion||'',url:safeLink(r.url),aspects:v.aspects,note:v.note};
        const include=a=>v.aspects.includes('整图')||v.aspects.includes(a);
        if(include('配色'))out.colors=r.colors||[];
        if(include('构图')){out.layout=r.layout||'';if(r.visual)out.visual=r.visual;}
        if(include('字体'))out.font=r.font||'';
        return out;
      })};
  }
  function load(s){
    if(!s||s.version!==1||s.kind!=='figureatlas-selection'||!Array.isArray(s.items)||s.items.length>1000||
      ![s.brief,s.notes,s.purpose].every(v=>typeof v==='string'&&v.length<=1500))throw Error();
    const tmp=new Map(),extra=[];
    for(const i of s.items){
      if(!Array.isArray(i.aspects)||!i.aspects.length||typeof i.note!=='string'||i.note.length>480||tmp.has(i.id))throw Error();
      let opts=entries.get(i.id)?.options;
      if(i.kind==='custom'&&typeof i.id==='string'&&/^custom-[\w-]+$/.test(i.id)&&typeof i.title==='string'&&i.title.trim()){
        extra.push({id:i.id,kind:i.kind,title:i.title.slice(0,200),suggestion:'作者补充',url:safeLink(i.url)});
        opts=defaultAspects.custom;
      }
      if(!opts||(i.aspects.length>1&&i.aspects.includes('整图'))||!i.aspects.every(a=>opts.includes(a)))throw Error();
      tmp.set(i.id,{aspects:i.aspects,note:i.note});
    }
    selected.clear();extra.forEach(add);for(const [k,v] of tmp)selected.set(k,v);
    $('purpose').value=s.purpose;$('brief').value=s.brief;$('notes').value=s.notes;
    if(!$('purpose').value)$('purpose').selectedIndex=0;
  }
  function persist(done=false){
    try{
      localStorage.setItem(key,JSON.stringify(payload(done)));
      $('state').textContent=done?'清单已确认':'草稿已存本机';
    }catch{$('state').textContent='无法暂存，请导出清单';}
  }
  function snapshot(){
    history.push(JSON.stringify(payload()));
    if(history.length>30)history.shift();
  }
  function category(k){
    if(k==='top')return suggestions.map(id=>entries.get(id));
    if(k==='selected')return [...selected.keys()].map(id=>entries.get(id));
    return [...entries.values()].filter(x=>x.kind===k);
  }
  function switchTab(k){
    tab=k;limit=16;topic='';offset=0;$('q').value='';$('group').value='';render();
    window.scrollTo(0,0);
  }
  function controls(){
    const scroll=$('tabs').scrollLeft;
    $('tabs').replaceChildren();
    for(const [k,v] of Object.entries(groups)){
      const n=category(k).length;
      if(!n&&k!=='selected')continue;
      const b=button(v,()=>switchTab(k));
      b.dataset.kind=k;b.append(make('small',n));b.setAttribute('aria-pressed',String(tab===k));$('tabs').append(b);
    }
    $('tabs').scrollLeft=scroll;
    $('group').hidden=tab!=='mine';
    filterTopics();
    $('count').textContent='已选 '+selected.size+' 项';
    $('done').textContent='确认选材 · '+selected.size;
    $('done').disabled=$('json').disabled=!selected.size;
    $('undo').disabled=!history.length;
    $('list').replaceChildren();
    if(!selected.size)$('list').textContent='在表格里挑选素材，或添加自己的想法。';
    for(const [id,v] of selected){
      const x=entries.get(id),row=make('div',undefined,'picked');
      const b=button(x.title+' '+(x.subtitle||'').split(' · ')[0]+' · '+v.aspects.join('、'),()=>enlarge(id),'link');
      b.title=b.textContent;
      const remove=button('×',()=>toggle(id),'link');remove.setAttribute('aria-label','移除 '+x.title);
      row.append(b,remove);$('list').append(row);
    }
  }
  function toggle(id,aspect){
    snapshot();
    const x=entries.get(id),old=selected.get(id),next=new Set(old?.aspects||[]);
    if(aspect){
      if(next.has(aspect))next.delete(aspect);
      else{
        if(aspect==='整图')next.clear();else next.delete('整图');
        next.add(aspect);
      }
    }
    else if(old)next.clear();else next.add(x.options[0]);
    if(next.size)selected.set(id,{aspects:[...next],note:old?.note||''});else selected.delete(id);
    persist();
    const r=document.getElementById('r-'+id);
    if(tab==='selected')render();
    else{if(r)r.replaceWith(row(x));controls();}
    $('zpick').textContent=selected.has(id)?'取消选择':'选这张';
  }
  function showImage(x,thumb){
    const img=make('img');img.alt=x.title;
    if(thumb)img.loading='lazy';
    img.src=x.image;
    if(x.crop&&thumb){img.style.objectFit='cover';img.style.transform='scale(2.65)';img.style.transformOrigin=x.crop;}
    return img;
  }
  function row(x){
    const choice=selected.get(x.id),r=make('div',undefined,'row'+(choice?' chosen':''));
    r.id='r-'+x.id;
    const check=make('input');check.type='checkbox';check.checked=!!choice;check.setAttribute('aria-label','选择 '+x.title);check.onchange=()=>toggle(x.id);
    const preview=button('',()=>enlarge(x.id),'preview');
    preview.setAttribute('aria-label','放大 '+x.title);
    if(x.image)preview.append(showImage(x,true));else preview.textContent='自选素材';
    const info=make('div',undefined,'info'),name=make('b',x.title);
    if(topics(x).length)info.append(make('span',topics(x)[0]+(x.origin?'　·　'+x.origin:x.kind==='mine'?'　·　你的手选':''),'tag'));
    name.title=x.title;name.onclick=()=>enlarge(x.id);info.append(name);
    const sub=make('small',x.subtitle||groups[x.kind]);
    if(safeLink(x.url)){
      const a=make('a','原文 ↗');a.href=safeLink(x.url);a.target='_blank';a.rel='noreferrer noopener';sub.append(a);
    }
    info.append(sub,make('p',x.suggestion));
    const opts=make('div',undefined,'aspects');
    for(const s of x.options){
      const b=button(s,()=>toggle(x.id,s));
      if(s===x.options[0]){b.className='suggest';b.title='推荐借鉴这一项';}
      b.setAttribute('aria-pressed',String(choice?.aspects.includes(s)===true));opts.append(b);
    }
    if(choice){
      const note=make('input');note.value=choice.note;note.maxLength=480;note.placeholder='补充一句要求…';
      note.setAttribute('aria-label','备注 '+x.title);note.oninput=()=>{choice.note=note.value;persist();};opts.append(note);
    }
    r.append(check,preview,info,opts);return r;
  }
  const author=AtlasBoardProfile.bind({hosted,key,names:Object.keys(hints),topics,
    getItems:()=>payload().items.map(i=>({...i,topics:topics(entries.get(i.id))})),
    onChange:message=>{
      if($('quick').hidden)render();else reloadQuick(filter.value,pending[0]?.id,true);
      notice(message);
    }
  });
  function rank(items,byBrief){
    const custom=byBrief&&$('brief').value.trim()!==$('brief').defaultValue.trim();
    const terms=custom?Object.keys(hints).filter(t=>hints[t].test($('brief').value)):[];
    const scores=author.scores(items);
    const value=x=>scores.get(x.id)?.score||0;
    items.sort((a,b)=>relevant(b,terms)-relevant(a,terms)||value(b)-value(a));
    return scores;
  }
  function render(){
    controls();
    const query=$('q').value.trim().toLowerCase(),filter=$('group').value;
    current=category(tab).filter(x=>(!topic||topics(x).includes(topic))&&(!filter||x.group===filter)&&[x.title,x.subtitle,x.suggestion,...topics(x),...x.options].join(' ').toLowerCase().includes(query));
    author.badge();
    if(tab!=='selected'&&tab!=='custom')rank(current,scope()&&!topic);
    if(offset&&current.length){offset%=current.length;current=current.slice(offset).concat(current.slice(0,offset));}
    $('mix').hidden=current.length<5;
    $('view').textContent=wall?'表格':'看大图';$('view').setAttribute('aria-pressed',String(wall));
    $('rows').replaceChildren(...current.slice(0,limit).map(row));
    if(!current.length)$('rows').append(make('p',tab==='selected'?'还没有选材。':'没有匹配项，请换个关键词。','empty'));
    $('found').textContent=current.length+' 项';
    $('more').hidden=current.length<=limit;
  }
  function enlarge(id){
    if(!id)return;
    zoomId=id;
    const x=entries.get(id),pos=current.indexOf(x);
    $('ztitle').textContent=x.title+'　'+(x.subtitle||'');
    $('large').replaceChildren();
    if(x.image)$('large').append(showImage(x,false));
    $('zdesc').textContent=(x.suggestion||'')+'　'+(selected.has(id)?'已选 '+selected.get(id).aspects.join('、'):'勾选将采用「'+x.options[0]+'」，可回到表格调整。');
    $('zpick').textContent=selected.has(id)?'取消选择':'选这张';
    $('prev').disabled=pos<=0;$('next').disabled=pos<0||pos+1>=current.length;
    if(!$('zoom').open)$('zoom').showModal();
  }
  function download(confirmed){
    const a=make('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(payload(confirmed),null,2)],{type:'application/json'}));
    a.download=confirmed?'FigureAtlas-selection.json':'FigureAtlas-draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }
  $('zoom').onkeydown=e=>{
    if(['ArrowRight','ArrowLeft',' '].includes(e.key)){
      e.preventDefault();if(!e.repeat)$(e.key===' '?'zpick':e.key==='ArrowLeft'?'prev':'next').click();
    }
  };
  $('prev').onclick=()=>enlarge(current[current.indexOf(entries.get(zoomId))-1]?.id);
  $('next').onclick=()=>enlarge(current[current.indexOf(entries.get(zoomId))+1]?.id);
  $('zpick').onclick=()=>{toggle(zoomId);if(tab==='selected')$('zoom').close();else enlarge(zoomId);};
  $('view').onclick=()=>{wall=!wall;document.querySelector('.sheet').classList.toggle('wall',wall);render();};
  $('mix').onclick=()=>{offset+=Math.min(8,Math.ceil(current.length/2));limit=16;render();};
  $('purpose').onchange=$('brief').onchange=()=>{offset=0;render();};
  $('more').onclick=()=>{limit+=16;render();};
  $('only').onclick=()=>switchTab('selected');
  $('q').oninput=$('group').onchange=()=>{limit=16;offset=0;render();};
  for(const id of ['notes','brief','purpose'])$(id).oninput=()=>persist();
  for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
  $('undo').onclick=()=>{if(history.length){const old=JSON.parse(history.pop());load({...old,brief:$('brief').value,notes:$('notes').value,purpose:$('purpose').value});persist();render();}};
  $('add').onclick=()=>$('custom').showModal();
  $('insert').onclick=()=>{
    const title=$('ctitle').value.trim(),url=$('curl').value.trim();
    if(!title||url&&!safeLink(url))return alert('请填写名称，链接需要使用 HTTPS。');
    snapshot();const id='custom-'+crypto.randomUUID();
    add({id,title,url,kind:'custom',suggestion:'作者补充'});
    selected.set(id,{aspects:['内容'],note:$('cnote').value});
    for(const k of ['ctitle','curl','cnote'])$(k).value='';
    $('custom').close();persist();switchTab('selected');
  };
  $('restore').onclick=()=>$('load').click();
  $('load').onchange=async()=>{
    const f=$('load').files[0];$('load').value='';
    if(!f)return;
    try{
      if(f.size>2097152)throw Error();
      const input=JSON.parse(await f.text());
      snapshot();load(input);persist();switchTab('selected');
    }catch{notice('清单不匹配，请使用同一工作台的 JSON。');}
  };
  $('json').onclick=()=>download(false);
  $('privacy').textContent=hosted?'草稿只存在此浏览器。确认后写入本机清单，保留之前确认过的版本。':'本地暂存。确认后下载 JSON，清单不含图片。';
  $('done').onclick=()=>{
    $('summary').replaceChildren(...payload().items.map(i=>make('p',i.title+' '+(i.subtitle||'')+'　/　'+i.aspects.join('、')+(i.note?'　·　'+i.note:''))));
    $('confirmText').textContent=$('purpose').value+'　·　'+$('brief').value+($('notes').value?'　/　'+$('notes').value:'');
    $('explain').textContent='只参考以上范围，未选入的图不参与。'+(hosted?'确认后会保存到这台电脑。':'确认后将清单下载到本机。')+' 不会自动发布。';
    $('save').textContent=hosted?'确认并保存':'确认并下载';
    $('confirm').showModal();
  };
  $('save').onclick=async()=>{
    $('save').disabled=true;
    try{
      if(hosted){
        const res=await fetch('/selection',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload(true))});
        if(!res.ok||!(await res.json()).ok)throw Error();
      }else download(true);
      persist(true);$('confirm').close();notice(hosted?'已保存到本机。回到对话告诉我「选好了」即可。':'清单已下载。把 FigureAtlas-selection.json 交给绘图智能体。');
    }catch{$('explain').textContent='本机保存失败，草稿仍在。请重试，或返回后导出草稿。';}
    finally{$('save').disabled=false;}
  };
  // A skip belongs only to this browser. A keep uses the same draft as the table.
  const fastKey=key+'-quick',skipped=new Set(),actions=[];
  const source=$('q-source'),filter=$('q-topic');
  let pool=[],pending=[],ready=false;
  const canVote=()=>ready&&!$('quick').hidden&&pending.length>0&&!document.querySelector('dialog[open]');
  const resetDrag=AtlasBoardGestures.bind($('q-surface'),{active:canVote,vote});
  function saveProgress(){
    try{
      localStorage.setItem(fastKey,JSON.stringify({source:source.value,topic:filter.value,head:pending[0]?.id,skipped:[...skipped],revision:author.revision(),role:$('purpose').value}));
    }catch{$('state').textContent='进度无法暂存';}
  }
  function initQuick(){
    let progress;
    try{progress=JSON.parse(localStorage.getItem(fastKey));}catch{}
    if(Array.isArray(progress?.skipped)){
      for(const id of progress.skipped)if(entries.has(id)&&!selected.has(id))skipped.add(id);
    }
    for(const k of ['top','mine','papers','style','elements']){
      if(category(k).length)source.add(new Option(groups[k],k));
    }
    if([...source.options].some(o=>o.value===progress?.source))source.value=progress.source;
    ready=true;
    reloadQuick(progress?.topic,progress?.head,progress?.revision!==author.revision()||progress?.role!==$('purpose').value);
  }
  let quickScores=new Map();
  function reloadQuick(topicName,head,rerank=false){
    const all=category(source.value);
    const mine=source.value==='mine';
    const matches=(x,t)=>mine?x.group===t:topics(x).includes(t);
    const names=mine?[...new Set(all.map(x=>x.group).filter(Boolean))]:
      [...new Set([...Object.keys(hints),...all.flatMap(topics)])];
    filter.replaceChildren(new Option(mine?'全部用途':'全部主题',''));
    for(const t of names){
      if(!all.some(x=>matches(x,t)))continue;
      filter.add(new Option(t,t));
      if(t===topicName)filter.value=t;
    }
    filter.hidden=filter.options.length<2;
    pool=all.filter(x=>!filter.value||matches(x,filter.value));
    quickScores=rank(pool,!filter.value&&['top','papers'].includes(source.value));
    for(const id of selected.keys())skipped.delete(id);
    pending=pool.filter(x=>!selected.has(x.id)&&!skipped.has(x.id));
    const index=pending.findIndex(x=>x.id===head);
    if(index>0&&rerank)pending.unshift(...pending.splice(index,1));
    else if(index>0)pending.push(...pending.splice(0,index));
    actions.length=0;
    displayQuick();
  }
  // Frames are percentages of the bundled artwork, in left/top/width/height order.
  // Keep the complete composition available in the zoom dialog.
  const frames={
    choice:[34,0,33,50],layers:[35,52,20,38],critique:[53,56,19,42],
    picks:[0,55,22,34],type:[0,0,31,22],route:[13,6,74,85]
  };
  function showCard(x){
    const image=showImage(x,false);
    image.draggable=false;
    if(x.kind!=='elements'||!Object.hasOwn(frames,x.id))return image;
    const [left,top,w,h]=frames[x.id];
    const ratio=w/h*(x.id==='route'?1.75:2);
    const frame=make('div',undefined,'q-detail');
    frame.style.aspectRatio=String(ratio);
    frame.style.width='min(100%, '+ratio*100+'cqh)';
    image.style.width=10000/w+'%';
    image.style.left=-left*100/w+'%';
    image.style.top=-top*100/h+'%';
    frame.append(image);
    return frame;
  }
  function displayQuick(){
    resetDrag();
    const x=pending[0],seen=pool.length-pending.length;
    $('q-count').textContent='看过 '+seen+' / '+pool.length;
    $('q-progress').max=pool.length||1;
    $('q-progress').value=seen;
    $('q-review').textContent='已选 '+selected.size;
    $('done').textContent='确认选材 · '+selected.size;
    $('done').disabled=!selected.size;
    $('q-undo').disabled=!actions.length;
    $('q-batch').disabled=pending.length<2;
    $('q-keep').disabled=$('q-skip').disabled=$('q-zoom').disabled=!x;
    $('q-surface').hidden=$('q-caption').hidden=!x;
    $('q-finished').hidden=!!x;
    $('q-art').replaceChildren();
    if(x){
      $('q-art').append(showCard(x));
      $('q-label').textContent=$('q-label').title=x.title;
      const reason=quickScores.get(x.id)?.reason;
      $('q-subtitle').textContent=$('q-subtitle').title=[reason||topics(x)[0],x.subtitle||groups[x.kind]].filter(Boolean).join('　·　');
      $('q-suggest').textContent=x.suggestion||'';
      const url=safeLink(x.url);
      const link=$('q-url').cloneNode(true);
      link.hidden=!url;
      if(url)link.href=url;else link.removeAttribute('href');
      $('q-url').replaceWith(link);
    }else{
      const n=pool.filter(x=>skipped.has(x.id)).length;
      $('q-summary').textContent='这组已选 '+(pool.length-n)+' 张，跳过 '+n+' 张。可以切换来源或主题继续。';
      $('q-again').disabled=!n;
    }
    saveProgress();
  }
  function remember(type){
    actions.push({type,order:pending.slice()});
    if(actions.length>100)actions.shift();
  }
  function vote(type){
    if(!canVote())return;
    remember(type);
    const {id}=pending.shift();
    if(type==='keep'){
      history.length=0;
      selected.set(id,{aspects:['整图'],note:''});
      persist();
    }else skipped.add(id);
    displayQuick();
  }
  $('q-batch').onclick=()=>{
    if(!canVote()||pending.length<2)return;
    remember('move');
    pending.push(...pending.splice(0,Math.min(8,Math.ceil(pending.length/2))));
    displayQuick();
  };
  $('q-undo').onclick=()=>{
    const last=actions.pop();
    if(!last)return;
    pending=last.order;
    const {id}=pending[0];
    if(last.type==='keep'){selected.delete(id);persist();}
    if(last.type==='skip')skipped.delete(id);
    displayQuick();
  };
  $('q-keep').onclick=()=>vote('keep');
  $('q-skip').onclick=()=>vote('skip');
  $('q-again').onclick=()=>{
    for(const x of pool)skipped.delete(x.id);
    reloadQuick(filter.value);
  };
  source.onchange=()=>{source.blur();reloadQuick();};
  filter.onchange=()=>{filter.blur();reloadQuick(filter.value);};
  $('q-zoom').onclick=()=>{
    if(!canVote())return;
    resetDrag();
    $('q-heading').textContent=pending[0].title;
    $('q-scroll').replaceChildren(showImage(pending[0],false));
    $('q-dialog').showModal();
    $('q-scroll').scrollTo(0,0);
  };
  $('q-dialog').onclose=()=>$('q-scroll').replaceChildren();
  const ordering=()=>JSON.stringify([$('purpose').value,$('brief').value,author.revision()]);
  let beforeTable;
  function mode(fast,review=false){
    if(!ready||(!review&&fast===document.body.classList.contains('fast')))return;
    resetDrag();
    document.body.classList.toggle('fast',fast);
    $('quick').hidden=!fast;
    $('catalog-view').hidden=fast;
    $('single').setAttribute('aria-pressed',String(fast));
    $('table').setAttribute('aria-pressed',String(!fast));
    if(fast){
      reloadQuick(filter.value,pending[0]?.id,beforeTable!==ordering());
      $('rows').replaceChildren();
      $('list').replaceChildren();
    }else{
      beforeTable=ordering();
      switchTab(review?'selected':source.value);
    }
    window.scrollTo(0,0);
  }
  $('q-review').onclick=$('q-list').onclick=()=>mode(false,true);
  $('table').onclick=()=>mode(false);
  $('single').onclick=()=>mode(true);
  document.addEventListener('keydown',e=>{
    if(!ready||$('quick').hidden||e.isComposing||e.altKey||e.shiftKey||
      document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable]'))return;
    const undo=e.key.toLowerCase()==='z';
    if(!undo&&(e.ctrlKey||e.metaKey))return;
    const id=undo?'q-undo':{ArrowLeft:'q-keep',ArrowRight:'q-skip',' ':'q-zoom'}[e.key];
    if(typeof id!=='string')return;
    e.preventDefault();
    if(!e.repeat)$(id).click();
  });
  async function init(){
    try{
      const saved=localStorage.getItem(key);
      const local=saved?JSON.parse(saved):null;
      const draft=hosted&&(!local||local.confirmed)?(await (await fetch('/selection')).json())??local:local;
      if(draft)load(draft);
      $('state').textContent=draft?.confirmed?'清单已确认':draft?'已恢复草稿':data.personal?'私有 · 仅本机':'仅本机';
    }catch{notice('暂未恢复上次的清单，可从 JSON 导入。');}
    await author.load();
    initQuick();
    AtlasBoardStarters.bind(author,assets,key);
  }
  init();
})();
