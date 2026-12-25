// The conversation stays in the author's agent. This page sends a decision and its revision only.
(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const art=$('art'),viewer=$('viewer'),surface=$('surface');
  const sections=$('sections');
  let current,reading=false,writing=false,blocked=false,ready=false;
  const voting=()=>['references','drafts'].includes(current?.phase);
  const active=()=>voting()&&ready&&!writing&&!blocked&&!viewer.open;
  const reset=AtlasBoardGestures.bind(surface,{active,vote:submit});

  function sync(){
    const busy=writing||blocked;
    $('keep').disabled=$('skip').disabled=!active();
    $('more').disabled=$('undo').disabled=$('finish').disabled=busy;
    sections.disabled=busy;
    $('zoom').disabled=!ready||writing;
    surface.toggleAttribute('data-vote',active());
    surface.setAttribute('aria-busy',String(writing||(!art.hidden&&!ready)));
  }

  function message(text='',error=false){
    const status=$('status');
    delete status.dataset.retry;
    status.textContent=text;
    status.toggleAttribute('data-error',error);
    $('reload').hidden=!error;
  }

  // A recommendation alone says nothing about whether a preview loaded.
  // Display notifications have no effect on selection state or keyboard input.
  function display(){
    if(!current?.recording||!ready||document.hidden||!voting()||current.reported)return;
    const visible=current;
    visible.reported=true;
    fetch('/pick',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:'display',revision:visible.revision,recording:true}),signal:AbortSignal.timeout(5000)})
      .then(r=>{if(!r.ok)visible.reported=false;}).catch(()=>{visible.reported=false;});
  }

  function unavailable(){
    if(current.phase!=='references'){message('图稿加载失败，请刷新后重试。',true);return;}
    current.unavailable=true;
    $('more').hidden=false;$('more').textContent='略过坏图';
    $('zoom').hidden=true;
    message('这张预览不可用，可以略过，不计入偏好。');
    sync();
  }
  function show(next){
    reset();
    current=next;
    $('recording').hidden=!next.recording;
    ready=false;
    const {phase,axis,index,total,title,reason,image,colors,canMore,canUndo,kept}=next;
    const names={style:'画风',colors:'配色',layout:'构图',palette:'色板',icons:'图标',font:'字体'};
    const ref=phase==='references',palette=ref&&['colors','palette'].includes(axis),draft=phase==='drafts';
    const guided=Array.isArray(next.sections)&&next.sections.length>0;
    if(guided)Object.assign(names,{task:'任务表达',colors:'原图配色',palette:'成套色板'});
    const label=ref?names[axis]||axis:'这张';
    sections.hidden=!ref||!guided;
    sections.replaceChildren();
    if(!sections.hidden){
      for(const item of next.sections){
        const option=new Option((names[item.axis]||item.axis)+'　已看 '+item.seen+'/'+item.total+'　留 '+item.kept,item.axis);
        option.disabled=item.seen>=item.total;
        sections.add(option);
      }
      sections.value=axis;
    }
    const headings={
      saved:guided?'本次筛选已保存':'偏好已保存',references:'这张只看'+label+(guided&&next.theme?' · '+next.theme:''),drafts:'挑一张草稿',chosen:'已选定',idle:'等待助手发来候选',exhausted:'这批看完了'
    };
    $('heading').textContent=headings[phase];
    $('index').textContent=voting()?index+' / '+total:'';
    $('kept').textContent=ref?'已选 '+kept+' 张':'';
    $('progress').setAttribute('aria-label',ref&&guided?'本类进度':'本轮进度');
    $('progress').hidden=!voting();
    if(voting()){$('progress').max=total;$('progress').value=index;}
    $('title').textContent=title||'';
    $('title').title=title||'';
    $('reason').textContent=reason||'';
    // Reference images are judged on the picture alone: no paper title or caption text.
    $('caption').hidden=ref||(!title&&!reason);

    const swatches=palette&&Array.isArray(colors)?colors.filter(c=>/^#[0-9a-f]{6}$/i.test(c)):[];
    $('palette').replaceChildren(...swatches.map(color=>{
      const chip=document.createElement('span');
      chip.style.backgroundColor=color;
      chip.setAttribute('aria-label',color);chip.title=color;
      return chip;
    }));
    $('palette').hidden=!swatches.length;

    $('finish').hidden=!ref;
    $('finish').textContent=next.learn?'结束筛选':'先看草稿';
    $('undo').hidden=!canUndo;
    $('keep').hidden=$('skip').hidden=!voting();
    $('keep-label').textContent='选'+label;
    $('left').textContent='← 选'+label;
    $('more').hidden=!canMore||!(ref||draft||phase==='exhausted'||phase==='saved');
    $('more').textContent=phase==='saved'?'继续选':ref?'再选几张':'换一批';
    $('actions').hidden=!voting()&&$('more').hidden;
    $('actions').classList.toggle('single',!voting());
    const instructions={
      saved:guided?'选择仅用于本次任务。回到原对话说「选好了」，即可查看小结。':'你的选择已保存。随时可以回到原对话补充偏好。',
      idle:'在原对话里告诉助手想画什么，候选会自动出现在这里。',
      references:guided?'← 留下　→ 跳过　Z 撤销　空格放大或收起　·　换类不计票，进度自动保存':'点图片左右两侧、左右滑动或按方向键。按 Z 撤销。',
      drafts:'向左选定并导出，向右看下一张。',
      chosen:'图稿已导出。想继续改，直接在原对话里告诉助手。',
      exhausted:'没有选定草稿。可以撤销上次选择，或回到对话说说想改哪里。'
    };
    message(instructions[phase]);
    const visible=typeof image==='string'&&/^data:image\/(?:png|jpeg|webp|svg\+xml)[;,]/i.test(image);
    const icon=guided&&ref&&axis==='icons'&&visible;
    surface.toggleAttribute('data-icon-proof',icon);
    viewer.toggleAttribute('data-icon-proof',icon);
    $('icon-proof').hidden=!icon;
    if(icon)$('icon-small').src=image;
    else $('icon-small').removeAttribute('src');
    $('zoom').hidden=art.hidden=!visible;
    $('blank').hidden=visible;
    $('blank').textContent=voting()?'这张图暂时无法显示。':phase==='idle'?'收到候选后会自动更新。':phase==='exhausted'?'可以回到对话继续调整。':'图稿已导出。';
    if(phase==='saved'){
      $('blank').textContent='已看 '+total+' 张，留下 '+kept+' 张';
      $('caption').hidden=false;
      $('title').textContent=Object.entries(next.counts||{}).map(([key,n])=>(names[key]||key)+' '+n).join('　·　');
    }
    if(voting()&&!visible)unavailable();
    if(visible){
      art.alt=title||headings[phase];
      art.src=image;
      art.decode().then(()=>{
        if(current!==next)return;
        ready=true;sync();display();
      }).catch(()=>{
        if(current!==next)return;
        unavailable();
      });
    }else art.removeAttribute('src');
    sync();
  }

  async function refresh(){
    if(document.hidden||viewer.open||reading||writing||blocked)return;
    reading=true;
    const previous=current;
    try{
      const response=await fetch('/pick'+(current?'?revision='+current.revision:''),{signal:AbortSignal.timeout(10000)});
      if(!response.ok)throw Error();
      const next=await response.json();
      if(previous!==current||writing||blocked||viewer.open)return;
      if(!next.unchanged)show(next);
      else if(!!next.recording!==!!current?.recording){
        current=null;ready=false;sync();
      }else if($('status').dataset.retry)message('连接已恢复。');
    }catch{
      if(previous===current&&!writing&&!blocked){
        message('暂时连不上本机，正在重试。',true);
        $('status').dataset.retry='true';
      }
    }finally{reading=false;}
  }

  async function submit(action){
    if(!current||writing||blocked||viewer.open||$(action).hidden||$(action).disabled)return;
    if(action==='sections'){
      const item=current.sections.find(row=>row.axis===sections.value);
      if(!item||item.axis===current.axis||item.seen>=item.total){sections.value=current.axis;return;}
      action='focus-'+item.axis;
    }
    const {revision}=current;
    if(action==='more'&&current.unavailable)action='unavailable';
    writing=true;reset();sync();
    try{
      const response=await fetch('/pick',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({revision,action,recording:current.recording}),signal:AbortSignal.timeout(20000)});
      if(response.status===400){
        const {error}=await response.json();
        message(error||'未保存本次操作，请刷新核对。',true);
        if(current.axis)sections.value=current.axis;
        return;
      }
      if(!response.ok)throw Object.assign(Error(),{status:response.status});
      const next=await response.json();
      if(!Number.isSafeInteger(next.revision)||next.revision<=revision)throw Error();
      show(next);
    }catch(error){
      // A lost response may already have been committed. Never replay it on the next image.
      blocked=true;
      message(error.status===409?'另一处已经更新了候选。请刷新再选。':'无法确认这次操作是否保存，请刷新核对。',true);
    }finally{writing=false;sync();}
  }

  for(const id of ['keep','skip','undo','finish','more'])$(id).onclick=()=>submit(id);
  sections.onchange=()=>{sections.blur();submit('sections');};
  $('reload').onclick=()=>location.reload();
  $('zoom').onclick=()=>{
    $('zoom-title').textContent=current?.phase==='references'?'':art.alt;
    $('detail').src=art.src;
    $('detail').alt=art.alt;
    viewer.showModal();
    $('scroll').scrollTo(0,0);
  };
  $('close').onclick=()=>viewer.close();
  viewer.onclose=()=>{$('detail').removeAttribute('src');refresh();};
  document.addEventListener('keydown',e=>{
    if(e.isComposing||e.target===sections||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
    if(e.key===' '){
      e.preventDefault();
      if(!e.repeat){if(viewer.open)viewer.close();else if(!$('zoom').hidden&&ready)$('zoom').click();}
      return;
    }
    if(viewer.open)return;
    const action={ArrowLeft:'keep',ArrowRight:'skip',z:'undo',Z:'undo'}[e.key];
    if(typeof action!=='string')return;
    e.preventDefault();if(!e.repeat)submit(action);
  });
  document.addEventListener('visibilitychange',()=>{display();refresh();});
  refresh();setInterval(refresh,2000);
})();
