// Review and edit real scene nodes. No network, stored uploads, or remote execution.
(() => {
  'use strict';
  const $=id=>document.getElementById('sc-'+id);
  function init(root,{toast,download,go}){
    const S=AtlasScene,T=AtlasTeam;
    root.innerHTML='<div class="sc-toolbar"><div id="sc-tabs"></div><div class="sc-tools">'+
      '<input type="file" id="sc-load" accept=".json" hidden><button id="sc-open">打开图稿</button><button id="sc-new" class="primary">用模板新建</button></div></div>'+
      '<div class="sc-work"><div id="sc-board"><img id="sc-image" alt="图稿预览"></div>'+
      '<aside class="sc-side"><h2>编辑图层</h2><p id="sc-count"></p>'+
      '<label>文字图层<select id="sc-label"></select></label><label>内容<input id="sc-text" maxlength="600"></label>'+
      '<div class="sc-tools"><button id="sc-change">替换文字</button><button id="sc-undo">撤销</button></div>'+
      '<details id="sc-review"><summary id="sc-status">检查图稿</summary><div id="sc-notes"></div></details>'+
      '<input type="file" id="sc-style" accept=".json" hidden><button id="sc-import">应用我的快筛偏好</button>'+
      '<p id="sc-hint">导入快筛导出的偏好 JSON，按手选配色调整浅色填充。原图留在本机。</p>'+
      '<div class="sc-output"><button class="primary" id="sc-ppt">下载 PowerPoint</button>'+
      '<div class="sc-tools"><button id="sc-fig">Figma 图层</button><button id="sc-svg">SVG</button></div></div>'+
      '<p>Figma 图层文件需用项目包内的 figma 开发插件导入。</p></aside></div>'+
      '<div class="sc-foot"><strong id="sc-name"></strong><button id="sc-large">放大预览 ↗</button></div>';
    const tasks=[...AtlasExhibits,...T.examples];
    const names=[...AtlasExhibits.map(x=>x.label),'导航首图','记忆流程'];
    const states=tasks.map(task=>({scene:T.execute(task.plan),history:[],index:0}));
    let active=0,texts=[];
    const V=AtlasVariants;
    const controls=document.createElement('div');
    controls.className='sc-paintbox';
    controls.innerHTML='<div id="sc-palettes"></div><span>点文字修改，拖动图形移动整组</span>';
    root.querySelector('.sc-toolbar').after(controls);
    $('image').hidden=true;
    const stage=document.createElement('div');
    stage.id='sc-stage';
    $('board').append(stage);
    const group=document.createElement('div');
    group.innerHTML='<label>分组<select id="sc-group"></select></label>'+
      '<div id="sc-arrows" class="sc-tools"></div>';
    $('count').after(group);
    const current=state=>state.palette?.colors?V.recolor(state.scene,state.palette.colors):
      state.palette?V.apply(state.scene,state.palette):state.scene;
    const mine=document.createElement('div');
    mine.id='sc-mine';mine.hidden=true;
    controls.after(mine);
    for(const [symbol,dx,dy] of [['←',-8,0],['↑',0,-8],['↓',0,8],['→',8,0]]){
      const arrow=document.createElement('button');
      arrow.title='平移分组 '+symbol;arrow.textContent=symbol;
      arrow.onclick=()=>move(Number($('group').value),dx,dy);
      $('arrows').append(arrow);
    }
    function move(index,dx,dy){
      const state=states[active];
      try{
        const next=V.move(state.scene,index,dx,dy);
        edit(next,state.hint);
        selectGroup(index);
      }catch(e){draw(current(state));toast(e.message);}
    }
    function selectGroup(index){
      const svg=stage.firstElementChild;
      svg.querySelector('.sc-selection')?.remove();
      const el=svg.querySelector('[data-index="'+index+'"]');
      if(!el)return;
      const box=el.getBBox();
      const marker=document.createElementNS(svg.namespaceURI,'rect');
      const attrs={x:box.x-5,y:box.y-5,width:box.width+10,height:box.height+10,
        fill:'none',stroke:'#0079cd','stroke-width':1.5,'vector-effect':'non-scaling-stroke',
        'pointer-events':'none','stroke-dasharray':'5 4',class:'sc-selection'};
      for(const [key,value] of Object.entries(attrs))marker.setAttribute(key,String(value));
      el.append(marker);
      $('group').value=String(index);
      states[active].group=index;
    }
    $('group').onchange=()=>selectGroup(Number($('group').value));
    function draw(s){
      const state=states[active];
      // The only markup parsed here comes from our closed, validated primitive set.
      const svg=new DOMParser().parseFromString(S.svg(s),'image/svg+xml').documentElement;
      if(svg.localName!=='svg')throw Error('无法绘制此图');
      svg.setAttribute('aria-label',s.name);
      const layers=[...svg.children].filter(n=>n.hasAttribute('data-name'));
      const options=[];
      layers.forEach((el,i)=>{
        if(el.localName!=='g')return;
        el.dataset.index=i;
        options.push(new Option(s.nodes[i].name,i));
      });
      $('group').replaceChildren(...options);
      group.hidden=!options.length;
      if(state.group!==undefined)$('group').value=String(state.group);
      stage.replaceChildren(svg);
      const labels=[...svg.querySelectorAll('text')];
      labels.forEach((label,i)=>label.addEventListener('click',()=>{
        state.index=i;
        $('label').selectedIndex=i;
        $('text').value=texts[i].text;
        $('text').focus();$('text').select();
        svg.querySelector('.sc-selection')?.remove();
        svg.querySelector('.sc-picked')?.classList.remove('sc-picked');
        label.classList.add('sc-picked');
      }));
      let drag;
      svg.onpointerdown=e=>{
        if(e.button!==0||e.target.localName==='text'||drag)return;
        const el=e.target.closest('[data-index]');
        if(!el){svg.querySelector('.sc-selection')?.remove();return;}
        const index=Number(el.dataset.index);
        selectGroup(index);
        const scale=s.width/svg.getBoundingClientRect().width;
        drag={index,el,x:e.clientX,y:e.clientY,scale,pointer:e.pointerId,dx:0,dy:0};
        svg.setPointerCapture(e.pointerId);
      };
      svg.onpointermove=e=>{
        if(!drag||e.pointerId!==drag.pointer)return;
        drag.dx=Math.round((e.clientX-drag.x)*drag.scale);
        drag.dy=Math.round((e.clientY-drag.y)*drag.scale);
        drag.el.setAttribute('transform','translate('+drag.dx+' '+drag.dy+')');
      };
      svg.onpointerup=e=>{
        if(!drag||e.pointerId!==drag.pointer)return;
        const {index,el,dx,dy}=drag;
        drag=null;
        el.removeAttribute('transform');
        if(dx||dy)move(index,dx,dy);
      };
      svg.onpointercancel=()=>{if(drag)drag.el.removeAttribute('transform');drag=null;};
    }
    function paletteButton(name,colors,palette){
      const btn=document.createElement('button');
      btn.type='button';btn.dataset.palette=String(palette.key??palette);
      const icon=document.createElement('span');
      icon.className='sc-chips';
      for(const color of colors.slice(0,3)){
        const dot=document.createElement('i');
        dot.style.backgroundColor=color;
        icon.append(dot);
      }
      btn.append(icon,document.createTextNode(name));
      btn.onclick=()=>{
        const state=states[active];
        if(btn.getAttribute('aria-pressed')!=='true')edit(state.scene,state.hint,palette);
      };
      return btn;
    }
    function markPalette(){
      const palette=states[active].palette||0;
      for(const b of root.querySelectorAll('[data-palette]')){
        b.setAttribute('aria-pressed',String(b.dataset.palette===String(palette.key??palette)));
      }
    }
    V.names.forEach((name,index)=>$('palettes').append(paletteButton(name,V.swatches[index],index)));
    // Store the palette with the edit. New votes may change the buttons, never an open draft.
    function refresh(rows){
      const G=AtlasGroups;
      mine.replaceChildren('我的手选');
      const kept=rows.filter(r=>r.decision==='keep');
      for(const group of [...G.keys,'']){
        const selected=kept.filter(r=>G.assigned(r)===group);
        if(!selected.length)continue;
        const style=AtlasTaste.profile({rows:selected,votes:G.votes(selected)});
        const colors=V.personal(style.colors);
        if(!colors)continue;
        const name=(G.names[group]||'未分组')+' · '+style.kept;
        const key=name+'-'+colors.join('');
        const btn=paletteButton(name,colors,{name,key,colors});
        btn.dataset.collection=group||'other';
        btn.title='按本机手选的代表色调整明暗。缺失的冷色或暖色用默认色补足。';
        mine.append(btn);
      }
      mine.hidden=!mine.children.length;
      markPalette();
    }

    window.addEventListener('beforeunload',e=>{
      if(states.some(s=>s.dirty)){e.preventDefault();e.returnValue=true;}
    });
    function show(){
      const state=states[active],s=current(state);
      draw(s);
      markPalette();
      $('image').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(S.svg(s));
      $('image').alt=s.name;
      $('name').textContent=s.name;
      $('undo').disabled=!state.history.length;
      $('tabs').replaceChildren(...states.map((_,index)=>{
        const b=document.createElement('button');
        b.textContent=names[index];b.setAttribute('aria-pressed',String(active===index));
        b.onclick=()=>{active=index;show();};return b;
      }));
      let groups=0;
      texts=[];
      S.walk(s.nodes,n=>{if(n.type==='text')texts.push(n);if(n.type==='group')groups++;});
      $('count').textContent=groups+' 个分组 · '+texts.length+' 个文字层'+(state.dirty?' · 请保存图层 JSON':'');
      $('label').replaceChildren(...texts.map((n,i)=>new Option((i+1)+' · '+n.text,i)));
      $('label').selectedIndex=state.index;
      $('text').value=texts[state.index]?.text||'';
      $('change').disabled=$('text').disabled=$('label').disabled=!texts.length;
      $('hint').textContent=state.palette?.name?'已按手选换色 · '+state.palette.name+' 张。点「原色」还原。':
        state.hint||'导入偏好 JSON，调整浅色填充。';
      const issues=Object.values(T.reviews(s)).flat();
      $('status').textContent=issues.length?issues.length+' 条排版提示':'自动检查未发现问题';
      $('notes').replaceChildren(...(issues.length?issues.slice(0,12).map(i=>(i.layer||'图稿')+' · '+i.issue):
        ['已检查文字框、对比度和图层结构。请再核对箭头、原文和实际导出效果。']).map(v=>{
          const p=document.createElement('p');p.textContent=v;return p;
        }));
    }
    function edit(scene,hint,palette=states[active].palette||0){
      const state=states[active];
      state.history.push({scene:state.scene,hint:state.hint,palette:state.palette||0,dirty:!!state.dirty});
      state.palette=palette;state.dirty=true;
      if(state.history.length>20)state.history.shift();
      state.scene=scene;state.hint=hint;show();
    }
    $('label').onchange=()=>{
      states[active].index=$('label').selectedIndex;
      $('text').value=texts[$('label').selectedIndex].text;
    };
    $('change').onclick=()=>{
      const state=states[active],next=structuredClone(state.scene),value=$('text').value.trim();
      if(!value)return toast('请输入文字');
      let i=0;
      S.walk(next.nodes,n=>{if(n.type==='text'&&i++===state.index)n.text=value;});
      try{edit(S.validate(next),state.hint);}catch{toast('请检查输入文字');}
    };
    $('text').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('change').click();};
    $('undo').onclick=()=>{
      const state=states[active];
      if(state.history.length)Object.assign(state,state.history.pop());
      show();
    };
    $('new').onclick=()=>go('desk');
    $('open').onclick=()=>$('load').click();
    $('import').onclick=()=>$('style').click();
    for(const which of ['load','style'])$(which).onchange=async()=>{
      const file=$(which).files[0],target=active;
      $(which).value='';
      if(!file)return;
      try{
        if(file.size>16*1024*1024)throw Error('请选择小于 16 MB 的文件');
        const value=JSON.parse(await file.text());
        if(target!==active)return;
        if(which==='style'){
          const style=AtlasTaste.profile(value);
          if(!style.kept||!style.colors.length)throw Error('需要有手选配色的偏好文件');
          const old=current(states[active]),next=AtlasTaste.restyle(old,style);
          if(S.svg(next)===S.svg(old))throw Error('未找到可替换的浅色区域或配色相同');
          return edit(next,'已从 '+style.kept+' 张手选图提取配色。可撤销。',0);
        }
        const scene=Array.isArray(value)?null:value?.nodes?S.validate(value):value?.scene?S.validate(value.scene):
          value?.plan?T.execute(value.plan):AtlasTemplate.fromDesign(value);
        if(!scene)throw Error('每次请导入一张图');
        S.svg(scene);
        names.push('导入 '+(states.length-tasks.length+1));states.push({scene,history:[],index:0});
        active=states.length-1;show();
      }catch(e){toast('无法导入 · '+e.message);}
    };
    for(const key of ['ppt','fig','svg'])$(key).onclick=()=>{
      try{
        output(key,current(states[active]),download);
        if(key==='fig')states[active].dirty=false;
        toast(key==='ppt'?'已导出原生 PowerPoint 图层':key==='fig'?'已导出 Figma 图层 JSON':'已导出分层 SVG');
        if(states[active].scene.notices?.length)toast('分发时请附上第三方素材许可，见 licenses 目录');
        show();
      }
      catch(e){toast(e.message);}
    };
    $('large').onclick=()=>{
      document.querySelector('#lightbox img').src=$('image').src;
      document.getElementById('lightbox').showModal();
    };
    show();
    return {refresh};
  }
  function output(key,scene,download){
    const name='FigureAtlas-'+scene.name.replace(/[^\p{L}\p{N}-]+/gu,'-').slice(0,50);
    if(key==='svg')download(AtlasScene.svg(scene),name+'.svg','image/svg+xml');
    else if(key==='ppt')download(AtlasPPTX.encode(scene),name+'.pptx','application/vnd.openxmlformats-officedocument.presentationml.presentation');
    else download(JSON.stringify(scene),name+'.scene.json','application/json');
  }
  globalThis.AtlasShowcase={init,output};
})();
