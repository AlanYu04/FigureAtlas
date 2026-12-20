(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const el=(name,content='')=>Object.assign(document.createElement(name),{textContent:content});
  const hosted=location.origin.startsWith('http://127.0.0.1:')&&location.pathname==='/';
  const {types,start}=AtlasReview;
  const icons={
    架构:'M8 3h8v6H8zM12 9v4M5 17v-4h14v4M2 17h6v5H2zM16 17h6v5h-6z',
    角色:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
    图标:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM21 17.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
    图形:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    配色:'M15 21H8a5 5 0 0 1-5-5V3h7v13a3.5 3.5 0 1 1-7 0M10 10l7-7 5 5-12 12M15 15h7v6h-7'
  };
  const groupLabel={架构:'架构',角色:'人物与智能体',图标:'功能图标',图形:'层次与连线',配色:'配色'};
  const isIcon=r=>r.group==='角色'||r.group==='图标';
  const decisions=()=>queue.progress();
  let pack,queue,key,ready=false,busy=false,writeable=true;
  function persist(){
    if(writeable){
      try{
        localStorage.setItem(key,JSON.stringify({...queue.draft(),notes:$('notes').value}));
      }catch{writeable=false;}
    }
    $('status').textContent=writeable?'本机草稿':'仅本页暂存';
  }
  function showDialog(id){
    cancelDrag();
    $(id).showModal();
  }
  const active=()=>!!(queue?.current()&&ready&&!busy&&!document.querySelector('dialog[open]'));
  const cancelDrag=AtlasBoardGestures.bind($('surface'),{active,vote});
  function vote(action){
    if(!active())return;
    queue.vote(action,$('scope').value);
    render();
  }
  function move(index){
    queue.move(index);
    render();
  }
  function groupBatches(group){
    return queue.batches.map((b,i)=>b[0].group===group?i:-1).filter(i=>i>=0);
  }
  function renderGroups(group){
    const {total,seen,kept}=decisions();
    $('seen').textContent=seen+' / '+total;
    $('progress').max=total;
    $('progress').value=seen;
    $('list').textContent='复核清单 · '+kept;
    $('list').disabled=!kept;
    $('check').disabled=!kept;
    $('history').disabled=seen===kept;
    $('groups').replaceChildren();
    for(const name of Object.keys(types)){
      const rows=pack.rows.filter(r=>r.group===name);
      if(!rows.length)continue;
      const counts=queue.progress(rows);
      const button=el('button'),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      const path=document.createElementNS(svg.namespaceURI,'path');
      svg.setAttribute('viewBox','0 0 24 24');
      path.setAttribute('d',icons[name]);
      path.setAttribute('fill','none');
      path.setAttribute('stroke','currentColor');
      path.setAttribute('stroke-width','1.8');
      path.setAttribute('stroke-linejoin','round');
      svg.append(path);
      button.append(svg,el('span',matchMedia('(max-width:890px)').matches?name:groupLabel[name]),el('small',counts.seen+'/'+rows.length));
      button.setAttribute('aria-pressed',String(name===group));
      button.onclick=()=>{
        const indexes=groupBatches(name);
        move(indexes.find(hasPending)??indexes[0]);
      };
      $('groups').append(button);
    }
    const ids=groupBatches(group);
    $('batch').replaceChildren();
    ids.forEach((i,n)=>{
      const b=queue.batches[i],counts=queue.progress(b);
      const tags=new Set(b.map(r=>r.tag));
      const label=tags.size===1&&b[0].tag?b[0].tag:'第 '+(n+1)+' 组';
      $('batch').add(new Option(label+' · '+counts.seen+'/'+b.length,i));
    });
    $('batch').value=String(queue.index);
    $('next').disabled=ids.length<2;
    $('next').onclick=()=>move(ids[(ids.indexOf(queue.index)+1)%ids.length]);
  }
  function hasPending(i){
    return queue.batches[i].some(r=>!queue.answer(r.id));
  }
  function nextBatch(){
    const n=queue.batches.length;
    for(let step=1;step<=n;step++){
      const i=(queue.index+step)%n;
      if(hasPending(i))return i;
    }
  }
  function palette(row,mini=false){
    const strip=el('div');
    strip.className=mini?'mini':'swatches';
    for(const c of row.colors){
      const swatch=el('i');
      swatch.style.backgroundColor=c;
      if(mini)strip.append(swatch);
      else{
        const box=el('div');
        box.append(swatch,el('code',c));
        strip.append(box);
      }
    }
    return strip;
  }
  function image(row,size){
    const img=el('img');
    img.alt=row.title;
    img.draggable=false;
    img.src=row.image;
    if(size)img.width=img.height=size;
    else if(isIcon(row))img.className='icon';
    else if(row.group==='图形')img.className='pattern';
    return img;
  }
  function sample(row){
    const strip=el('div');
    strip.className='icon-sample';
    for(const size of [16,24,32]){
      const f=el('figure');
      f.append(image(row,size),el('figcaption',size+' px'));
      strip.append(f);
    }
    const context=el('div');
    context.className='in-context';
    context.append(image(row,20),el('span',row.group==='角色'?row.figure||'作者':row.title));
    strip.append(context);
    const display=el('div');
    display.className='inspect';
    display.append(image(row,84),strip);
    return display;
  }
  function zoom(){
    if(!active()||queue.current().group==='配色')return;
    const row=queue.current();
    $('large').querySelector('b').textContent=row.title;
    $('detail').replaceChildren(image(row));
    showDialog('large');
    $('detail').scrollTop=$('detail').scrollLeft=0;
  }
  let generation=0;
  async function render(){
    cancelDrag();
    const marker=++generation;
    ready=false;
    const row=queue.current(),b=queue.batches[queue.index],group=b[0].group;
    persist();
    renderGroups(group);
    $('heading').textContent=group+' · '+queue.progress(b).kept+' 已选';
    $('undo').disabled=!decisions().seen;
    $('keep').disabled=$('skip').disabled=$('zoom').disabled=true;
    $('info').hidden=$('surface').hidden=$('scopeLabel').hidden=!row;
    $('finish').hidden=!!row;
    $('art').replaceChildren();
    if(!row){
      const next=nextBatch();
      $('finish').querySelector('h2').textContent=next===undefined?'本轮已看完':'这组看完了';
      $('finish').querySelector('p').textContent='本组保留 '+queue.progress(b).kept+' 项，累计保留 '+decisions().kept+' 项。';
      $('continue').hidden=next===undefined;
      if(next!==undefined){
        $('continue').textContent='下一组 · '+queue.batches[next][0].group;
        $('continue').onclick=()=>move(next);
      }
      return;
    }
    $('scope').replaceChildren(...types[group].aspects.map(a=>new Option(a,a)));
    $('name').textContent=row.title;
    $('tag').textContent=row.tag||group;
    $('hint').textContent=row.note||'';
    $('origin').textContent=[row.figure,row.source].filter(Boolean).join(' · ');
    $('origin').title=$('origin').textContent;
    $('source').hidden=!row.url;
    $('source').href=row.url||'';
    $('source').textContent=group==='架构'?'论文原文 ↗':'来源 ↗';
    $('art').append(group==='配色'?palette(row):isIcon(row)?sample(row):image(row));
    try{
      await Promise.all([...$('art').querySelectorAll('img')].map(img=>img.decode()));
    }catch{
      if(marker===generation){
        $('art').replaceChildren(el('p','图片无法显示，请检查来源。可跳过或换组。'));
        $('skip').disabled=false;
      }
      return;
    }
    if(marker!==generation)return;
    ready=true;
    $('keep').disabled=$('skip').disabled=false;
    $('zoom').disabled=group==='配色';
  }
  function review(skipped=false){
    const rows=pack.rows.filter(r=>{
      const answer=queue.answer(r.id);
      return answer&&(answer==='skip')===skipped;
    });
    $('review').querySelector('h2').textContent=(skipped?'已跳过':'待确认')+' · '+rows.length;
    $('handoff').hidden=skipped;
    $('task').hidden=skipped;
    $('task').textContent='本次任务　'+pack.brief;
    $('saveState').textContent=hosted?'确认后保存到本机专用目录':'确认后下载 JSON 文件';
    $('save').disabled=false;
    $('save').textContent=hosted?'确认并保存':'确认并下载';
    $('summary').textContent=skipped?'跳过的素材不会进入参考清单。':
      '只交付下列范围。另有 '+(pack.rows.length-decisions().seen)+' 项未审核。只保存所选条目的文字、来源、指定范围和选中的色值，不含原图。';
    $('items').replaceChildren();
    for(const r of rows){
      const line=el('div'),description=el('div'),button=el('button','重新看');
      line.className='item';
      description.append(el('strong',r.title),el('small',r.group+' · '+(skipped?'已跳过':'只取'+queue.answer(r.id))));
      button.onclick=()=>{
        if(busy)return;
        $('review').close();
        queue.reopen(r.id);
        render();
      };
      line.append(r.group==='配色'?palette(r,true):image(r),description,button);
      $('items').append(line);
    }
    showDialog('review');
    $('items').scrollTop=0;
  }
  async function confirm(){
    if(busy||!$('review').open||$('handoff').hidden||!decisions().kept)return;
    busy=true;
    $('notes').readOnly=true;
    $('save').disabled=true;
    try{
      const json=JSON.stringify(queue.selection($('notes').value));
      if(hosted){
        const res=await fetch('/selection',{method:'POST',headers:{'Content-Type':'application/json'},body:json});
        if(!res.ok||!(await res.json()).ok)throw Error();
      }else{
        const link=el('a');
        link.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
        link.download='FigureAtlas-selection.json';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      }
      $('status').textContent='已确认 '+decisions().kept+' 项';
      $('saveState').textContent=hosted?'参考清单已保存。修改选择后需重新确认。':'已请求下载清单。';
    }catch{
      $('saveState').textContent='未能保存。请检查本机服务和备注，草稿仍保留。';
      $('save').disabled=false;
    }finally{busy=false;$('notes').readOnly=false;}
  }
  function undo(){
    queue.undo();
    render();
  }
  for(const button of document.querySelectorAll('[data-close]'))button.onclick=()=>{
    if(!busy)button.closest('dialog').close();
  };
  $('review').oncancel=e=>{if(busy)e.preventDefault();};
  $('keep').onclick=()=>vote('keep');
  $('skip').onclick=()=>{
    if(ready)vote('skip');
    else if(!$('skip').disabled){queue.vote('skip');render();}
  };
  $('undo').onclick=undo;
  $('list').onclick=$('check').onclick=()=>review();
  $('history').onclick=()=>review(true);
  $('batch').onchange=()=>{move(Number($('batch').value));$('batch').blur();};
  $('scope').onchange=()=>$('scope').blur();
  $('zoom').onclick=zoom;
  $('notes').oninput=()=>{
    persist();
    $('save').disabled=false;
    $('saveState').textContent='备注已改，待确认';
  };
  $('save').onclick=confirm;
  document.addEventListener('keydown',e=>{
    if(e.repeat&&e.key==='Enter'&&e.target.matches('button')){e.preventDefault();return;}
    if(!queue||busy||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target.matches('select,textarea,input'))return;
    const modal=document.querySelector('dialog[open]');
    if(modal&&!(modal===$('large')&&e.key===' '))return;
    if(!['ArrowLeft','ArrowRight',' ','z','Z'].includes(e.key))return;
    e.preventDefault();
    if(e.repeat)return;
    if(e.key===' ')return modal?modal.close():zoom();
    if(e.key.toLowerCase()==='z')return undo();
    vote(e.key==='ArrowLeft'?'keep':'skip');
  });
  async function load(input){
    $('open').disabled=true;
    try{
      const parsed=JSON.parse(input);
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(parsed)));
      key='figureatlas-review-v1-'+Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
      let saved;
      try{saved=JSON.parse(localStorage.getItem(key));}catch{writeable=false;}
      pack=parsed;
      try{queue=start(pack,saved||undefined);}
      catch{
        if(!saved)throw Error();
        writeable=false;
        saved=null;
        queue=start(pack);
      }
      if(typeof saved?.notes==='string')$('notes').value=saved.notes.slice(0,1500);
      $('empty').hidden=true;
      document.querySelector('main').hidden=false;
      await render();
    }catch{
      $('intro').textContent='无法读取候选。请检查分组、编号、来源和图片格式，用本机服务或新版浏览器打开。';
      $('open').disabled=false;
    }
  }
  $('open').onchange=async()=>{
    const file=$('open').files[0];
    if(!file||file.size>80*1024**2){$('intro').textContent='请选择不超过 80 MiB 的候选文件。';return;}
    await load(await file.text());
  };
  const initial=$('review-data').textContent;
  if(initial!=='null')load(initial);
})();
