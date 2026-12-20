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
      '<label>文字图层<select id="sc-label"></select></label><label>内容<input id="sc-text" maxlength="180"></label>'+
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
    window.addEventListener('beforeunload',e=>{
      if(states.some(s=>s.dirty)){e.preventDefault();e.returnValue=true;}
    });
    function show(){
      const state=states[active],s=state.scene;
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
      $('count').textContent=groups+' 个分组 · '+texts.length+' 个文字层'+(state.dirty?' · 请下载保存':'');
      $('label').replaceChildren(...texts.map((n,i)=>new Option((i+1)+' · '+n.text,i)));
      $('label').selectedIndex=state.index;
      $('text').value=texts[state.index]?.text||'';
      $('change').disabled=$('text').disabled=$('label').disabled=!texts.length;
      $('hint').textContent=state.hint||'从快筛导出的偏好 JSON 读取手选配色，只调整浅色填充。';
      const issues=Object.values(T.reviews(s)).flat();
      $('status').textContent=issues.length?issues.length+' 条排版提示':'自动检查未发现问题';
      $('notes').replaceChildren(...(issues.length?issues.slice(0,12).map(i=>(i.layer||'图稿')+' · '+i.issue):
        ['已检查文字框、对比度和图层结构。请再核对箭头、原文和实际导出效果。']).map(v=>{
          const p=document.createElement('p');p.textContent=v;return p;
        }));
    }
    function edit(scene,hint){
      const state=states[active];
      state.history.push({scene:state.scene,hint:state.hint,dirty:!!state.dirty});
      state.dirty=true;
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
          const old=states[active].scene,next=AtlasTaste.restyle(old,style);
          if(S.svg(next)===S.svg(old))throw Error('未找到可替换的浅色区域或配色相同');
          return edit(next,'已从 '+style.kept+' 张手选图提取配色。可撤销。');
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
        output(key,states[active].scene,download);
        states[active].dirty=false;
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
  }
  function output(key,scene,download){
    const name='FigureAtlas-'+scene.name.replace(/[^\p{L}\p{N}-]+/gu,'-').slice(0,50);
    if(key==='svg')download(AtlasScene.svg(scene),name+'.svg','image/svg+xml');
    else if(key==='ppt')download(AtlasPPTX.encode(scene),name+'.pptx','application/vnd.openxmlformats-officedocument.presentationml.presentation');
    else download(JSON.stringify(scene),name+'.scene.json','application/json');
  }
  globalThis.AtlasShowcase={init,output};
})();
