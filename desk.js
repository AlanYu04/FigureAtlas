(() => {
  'use strict';
  const D=AtlasDesign;
  const $=id=>document.getElementById('d-'+id);
  const node=(tag,value='')=>{
    const item=document.createElement(tag);
    item.textContent=value;
    return item;
  };
  const uri=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  function init({namespace,download,toast,reviewTheme}){
    const key='figureatlas-design-02-'+namespace;
    const titles={
      method:['从问题到可验证的答案','每一步都保留可核对的证据'],
      teaser:['一张图介绍研究贡献','简述核心发现，并标明适用范围'],
      why:['同一输入，两个结果','比较两种处理方式，只强调关键差异'],
      style:['同一组颜色，为什么视觉重点不同？','示意 · 两种色序与形状，不表示实际偏好'],
      evidence:['为什么要改进证据检索？','示意 · 替换为真实案例与可复核的证据'],
      failure:['哪一步导致了误答？','示意 · 用同一输入说明失效和修正过程'],
      rules:['两个方案的指标对照','演示数据 · 请替换成自己的数值'],
      matrix:['两个方案的指标对照','演示数据 · 请替换成自己的数值'],
      bar:['不同结果的数量','演示数据 · 请替换成自己的数值'],
      pie:['结果构成','演示数据 · 同一总体的各部分'],
      ring:['结果构成','演示数据 · 同一总体的各部分'],
      nested:['两个方案的结果构成','演示数据 · 内外圈分别归一化为 100%']
    };
    const guides={
      method:'三个阶段从左往右读。每一步用简短的动作或模块命名。',
      teaser:'左侧放研究主体，右侧两项各写一个发现或贡献。',
      why:'固定左侧的输入，把基线和改进方法的结果分别写在右侧。',
      style:'固定同一主题，对比左方角和右圆角两种色序。可在「我的画风」中逐色调整。',
      evidence:'依次说明现有问题、可核对的证据和由此产生的需求。',
      failure:'保留同一输入，写明旧方案如何失效，再指出具体修正步骤。',
      rules:'适合论文中的精确数值对照。请在表头或行名标明单位，缺失数据写 —。',
      matrix:'颜色区分各列，深浅不表示数值高低。可用于方法比较或并列展示失败案例。',
      bar:'使用零起点，直接标注每个值。建议在标题或注释中注明量纲。',
      pie:'只用于同一整体的互斥分组。各扇区按输入值的占比绘制。',
      ring:'圆环表示整体的组成，类别与数值保留在右侧图例中。',
      nested:'两个独立分布使用相同的类别顺序。两圈各自归一化，不表示父子层级。'
    };
    const stageSamples={
      style:['同一套四色','方角 · 保留原序','圆角 · 调整色序'],
      evidence:['检索忽略时间条件','同一条证据被重复使用','按问题条件筛选证据'],
      failure:['查询末班车时间','误将首班时间当作答案','匹配末班字段后再作答']
    };
    const gridSample='指标,基线,改进方案\n准确率 ↑,81.2%,85.4%\n延迟 ↓,48 ms,32 ms\n参数量,12 M,12 M';
    const first=()=>({frames:[{spec:D.initial(),number:1,what:'初稿',at:Date.now()}],index:0,favorite:null});
    let history=first(),local=true,writable=true,svg='',draft,dirty=false;
    const current=()=>history.frames[history.index].spec;
    const redoPath=new Map();
    const previous=()=>history.frames.findIndex(f=>f.number===history.frames[history.index].parent);
    function following(){
      const here=history.frames[history.index].number;
      const recent=history.frames.findIndex(f=>f.parent===here && f.number===redoPath.get(here));
      return recent>=0?recent:history.frames.findLastIndex(f=>f.parent===here);
    }
    function store(){
      if(!writable)return;
      try{localStorage.setItem(key,JSON.stringify(history));local=true;}
      catch{local=false;}
    }
    try{
      const stored=JSON.parse(localStorage.getItem(key)||'null');
      if(stored){
        if(!Array.isArray(stored.frames)||stored.frames.length>80||!Number.isInteger(stored.index)||!stored.frames[stored.index])throw Error();
        let last=0;
        for(const frame of stored.frames){
          frame.spec=D.readDesign(frame.spec);
          if(typeof frame.alternateTable!=='string'||frame.alternateTable.length>250)delete frame.alternateTable;
          D.draw(frame.spec);
          if(frame.number===undefined && last)frame.parent=last;
          frame.number ??= last+1;
          if(!Number.isSafeInteger(frame.number)||frame.number<=last||!Number.isFinite(frame.at)||
            typeof frame.what!=='string')throw Error();
          last=frame.number;
        }
        if(stored.favorite)D.style(stored.favorite);
        history=stored;
      }
    }catch{local=writable=false;toast('旧记录无法加载，已保护原存档。本页修改请导出记录。');}
    const fields=[];
    function connect(input,k,i=null){
      const read=()=>i===null?draft[k]:draft[k][i];
      const write=v=>{if(i===null)draft[k]=v;else draft[k][i]=v;};
      input.oninput=()=>{
        write(input.value);
        dirty=true;
        preview();
      };
      input.onchange=()=>commit(({title:'修改标题',note:'修改注释',table:'更新数据',series:'调整图例',stages:'修改模块',colors:'调整颜色',font:'切换字体'})[k]);
      fields.push(()=>{input.value=read();});
    }
    for(const k of ['title','note','table','font'])connect($(k),k);
    const labels=[];
    for(const k of ['stages','series']){
      const n=k==='stages'?3:2;
      for(let i=0;i<n;i++){
        const label=node('label'),caption=node('span'),input=node('input');
        input.id='d-'+k+'-'+i;
        input.maxLength=n===3?14:7;
        if(n===3)labels.push(caption);else caption.textContent=['外圈','内圈'][i];
        label.append(caption,input);
        $(k).append(label);
        connect(input,k,i);
      }
    }
    function control(parent,name,key,handler){
      const button=node('button',name);
      button.value=key;
      button.onclick=handler;
      $(parent).append(button);
      return button;
    }
    function change(patch,what,replaceDesign=false){
      Object.assign(draft,patch);
      fields.forEach(update=>update());
      dirty=true;
      return commit(what,replaceDesign);
    }
    for(const [type,name] of Object.entries(D.types)){
      control('types',name,type,()=>{
        const patch={type}, old=titles[draft.type];
        const defaults=D.initial();
        if(D.isDiagram(type)){
          const examples=[defaults.stages,...Object.values(stageSamples)];
          if(draft.stages.every(v=>!v)||examples.some(items=>items.every((v,i)=>v===draft.stages[i])))
            patch.stages=[...(stageSamples[type]||defaults.stages)];
        }
        // Keep grid cells separate from chart numbers, including across diagram edits.
        if(D.isTable(type)!==D.isTable(draft.type))patch.table=history.frames[history.index].alternateTable||'';
        if(draft.title===old[0])patch.title=titles[type][0];
        if(draft.note===old[1])patch.note=titles[type][1];
        if(!D.isDiagram(type)&&!(patch.table??draft.table)){
          patch.table=D.isTable(type)?gridSample:defaults.table;
          patch.note=titles[type][1];
          toast('已填入示例数据，请替换后再使用。上一版可在修改记录中找回。');
        }
        change(patch,'切换为'+name);
      });
    }
    for(const [id,name] of Object.entries(D.fontNames))$('font').add(new Option(name,id));
    for(const [name,colors] of Object.entries(D.schemes)){
      const b=control('schemes',name,name,()=>change({colors:[...colors]},'套用'+name+'配色'));
      for(const paint of colors){
        const chip=node('i');
        chip.style.backgroundColor=paint;
        b.append(chip);
      }
    }
    for(let i=0;i<4;i++){
      const label=node('label'),input=node('input');
      input.type='color';
      input.setAttribute('aria-label','颜色 '+(i+1));
      input.id='d-color-'+i;
      connect(input,'colors',i);
      label.append(input,node('span'));
      $('paints').append(label);
    }
    for(const [id,[name]] of Object.entries(D.glyphs)){
      const button=control('icons',name,id,()=>change({icon:id},'选用图标 · '+name));
      const img=node('img');
      img.alt='';
      button.prepend(img);
    }
    const pick=(b,on)=>b.setAttribute('aria-pressed',String(on));
    function preview(){
      const {type,font,icon,colors}=draft;
      const diagram=D.isDiagram(type);
      $('data').hidden=diagram;
      $('stages').hidden=!diagram;
      $('series').hidden=type!=='nested';
      $('table').rows=D.isTable(type)?6:4;
      $('format').textContent=D.isTable(type)?'首行写三列表头，下方填 1 至 5 行内容，用逗号或制表符分隔。每格最多 12 个字符。':'每行填写类别、数值'+(type==='nested'?'、第二个数值':'，仅绘制第一列数值')+'。用逗号分隔，支持 2 至 4 行非负数。';
      $('guide').textContent=guides[type];
      $('heading').textContent=D.types[type]+' · 800 × 400';
      $('fontnote').textContent=(font==='hand'?'仅图下注释采用手写体，标签保持无衬线。':'')+'调用设备字体，缺失时使用替代字体。';
      const asset=globalThis.AtlasVectors?.get(icon);
      $('iconnote').textContent=(asset?'当前图标 · '+asset.name+'。':'')+(diagram?'图标用于关键模块，可单独导出。':'表格和图表不显示图标，可单独下载或切换到示意图。');
      const prompts=({
        why:['输入','对照结果','改进结果'],teaser:['研究主体','发现一','发现二'],
        style:['主题','样式 A','样式 B'],evidence:['问题','证据','需求'],failure:['输入','失效','修正']
      })[type]||['第一阶段','第二阶段','第三阶段'];
      labels.forEach((label,i)=>{label.textContent=prompts[i];});
      for(const b of $('types').children)pick(b,b.value===type);
      for(const b of $('schemes').children)pick(b,colors.join()===D.schemes[b.value].join());
      [...$('paints').children].forEach((l,i)=>{l.querySelector('span').textContent=colors[i];});
      $('contrast').textContent=new Set(colors.map(c=>c.toLowerCase())).size<4?'有重复色，建议为不同类别选用不同颜色。':'从左到右对应数据顺序。请检查浅色在白底上的辨识度。';
      for(const b of $('icons').children){
        pick(b,b.value===icon);
        b.querySelector('img').src=uri(D.iconSVG(b.value,colors[0]));
      }
      try{
        svg=D.draw(draft);
        $('preview').src=uri(svg);
        $('preview').alt=draft.title;
        $('error').textContent='';
      }catch(error){
        svg='';
        $('error').textContent=error.message+'。预览保留上次有效结果，本次输入暂未保存。';
      }
      $('ppt').disabled=$('fig').disabled=$('export').disabled=$('spec').disabled=!svg;
      $('sync').textContent=!svg?'请检查输入':dirty?'编辑中':local?'版本已存本机':'仅在本次页面有效';
      $('undo').disabled=!dirty&&previous()<0;
      $('redo').disabled=dirty||following()<0;
    }
    function render(){
      draft=structuredClone(current());
      dirty=false;
      fields.forEach(update=>update());
      $('recall').disabled=$('drop').disabled=!history.favorite;
      $('history').replaceChildren();
      for(let i=history.frames.length-1;i>=0;i--){
        const frame=history.frames[i];
        const b=control('history','v'+frame.number+' · '+frame.what+(frame.parent?' ← v'+frame.parent:''),i,()=>go(i));
        pick(b,i===history.index);
        b.append(node('time',new Date(frame.at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})));
      }
      preview();
    }
    function commit(what,replaceDesign=false){
      preview();
      if(!svg)return false;
      if(JSON.stringify(current())!==JSON.stringify(draft)){
        const number=history.frames.at(-1).number+1;
        const parent=history.frames[history.index].number;
        const frame={number,parent,spec:structuredClone(draft),what,at:Date.now()};
        if(!replaceDesign){
          const prev=history.frames[history.index];
          frame.alternateTable=D.isTable(prev.spec.type)===D.isTable(draft.type)?prev.alternateTable:prev.spec.table;
        }
        redoPath.set(parent,number);
        if(redoPath.size>80)redoPath.delete(redoPath.keys().next().value);
        history.frames=[...history.frames,frame].slice(-80);
        history.index=history.frames.length-1;
        store();
      }
      render();
      return true;
    }
    function go(index){
      if(!history.frames[index])return;
      history.index=index;store();render();
    }
    $('undo').onclick=()=>{
      if(dirty)return go(history.index);
      const now=history.frames[history.index];
      redoPath.set(now.parent,now.number);
      go(previous());
    };
    $('redo').onclick=()=>go(following());
    window.addEventListener('pagehide',()=>{if(dirty&&svg)commit('离开前保存');});
    $('fromstudio').onclick=()=>{
      const {primary,accent}=reviewTheme();
      change({colors:[primary,accent,...draft.colors.slice(2)]},'沿用改稿实验的已采纳配色');
    };
    $('style').onclick=()=>{
      history.favorite=D.style(draft);store();
      $('recall').disabled=$('drop').disabled=false;
      toast(local?'已记住配色、字体和图标':'本次页面可用，未写入本机');
    };
    $('drop').onclick=()=>{
      history.favorite=null;store();
      $('recall').disabled=$('drop').disabled=true;
      toast(local?'已忘记常用画风，现有图稿保留':'本页已重置，未能更新本机存储');
    };
    $('recall').onclick=()=>change(D.style(history.favorite),'应用常用画风');
    for(const target of ['ppt','fig'])$(target).onclick=()=>{
      try{
        const scene=AtlasTemplate.fromDesign(draft);
        AtlasShowcase.output(target,scene,download);
        if(scene.notices?.length)toast('对外分享时请附上素材许可，见 licenses 目录');
      }catch(error){toast(error.message);}
    };
    $('export').onclick=()=>{if(svg)download(svg,'FigureAtlas-'+draft.type+'.svg','image/svg+xml;charset=utf-8');};
    $('icon').onclick=()=>download(D.iconSVG(draft.icon,draft.colors[0]),draft.icon+'.svg','image/svg+xml;charset=utf-8');
    const json=(o,name)=>download(JSON.stringify(o,null,2),'FigureAtlas-'+name+'.json','application/json');
    $('out').onclick=()=>json({version:1,...D.style(draft)},'style');
    $('spec').onclick=()=>{if(svg)json(D.forExport(draft),'design');};
    $('log').onclick=()=>json({version:1,index:history.index,frames:history.frames},'revisions');
    $('in').onclick=()=>$('file').click();
    $('file').onchange=async()=>{
      const file=$('file').files[0];
      $('file').value='';
      if(!file)return;
      try{
        if(file.size>16384)throw Error();
        const style=JSON.parse(await file.text());
        if(style.version!==1)throw Error();
        change(D.style(style),'导入个人画风');
      }catch{toast('请选择本工具生成的画风 JSON');}
    };
    $('restore').onclick=()=>$('project').click();
    $('project').onchange=async()=>{
      const file=$('project').files[0];
      $('project').value='';
      if(!file)return;
      try{
        if(file.size>1024*1024)throw Error();
        const spec=D.readDesign(JSON.parse(await file.text()));
        D.draw(spec);
        change(spec,'导入图稿',true);
      }catch{toast('无法读取，请使用图稿或修改记录 JSON');}
    };
    $('erase').onclick=()=>{$('reset').returnValue='';$('reset').showModal();};
    $('reset').onclose=()=>{
      if($('reset').returnValue!=='erase')return;
      redoPath.clear();
      history.frames=[{spec:current(),number:1,what:'当前稿',at:Date.now()}];
      history.index=0;
      store();render();
      toast(local?'旧版本已清除':'本页已清除，未能更新本机存储');
    };
    function privateShelf(){
      const assets=JSON.parse(document.getElementById('vector-data').textContent);
      if(!assets?.length)return;
      $('local').hidden=false;
      function list(){
        const q=$('find').value.trim().toLowerCase();
        $('assets').replaceChildren();
        for(const a of assets.filter(x=>[x.title,x.kind,x.tags].join(' ').toLowerCase().includes(q))){
          const b=control('assets',a.title,a.id,()=>{
            const link=node('a');
            link.href=a.url;
            link.download=a.id+'.svg';
            link.click();
          });
          const img=node('img');
          img.src=a.url;
          img.alt='';
          b.title=a.kind+' · '+a.use;
          b.prepend(img);
        }
        if(!$('assets').childElementCount)$('assets').textContent='没有匹配的素材';
      }
      $('find').oninput=list;
      list();
    }
    privateShelf();render();
    return {setIcon(id){
      if(!Object.hasOwn(D.glyphs,id)&&!globalThis.AtlasVectors?.get(id))return false;
      return change({icon:id},'选用素材库图标');
    },loadDesign(input){
      let spec;
      try{spec=D.readDesign(input);D.draw(spec);}
      catch{return false;}
      return change(spec,'采用研究方案',true);
    },apply(colors){
      const valid=colors.filter(D.color).slice(0,4);
      if(!valid.length)return;
      const ok=change({colors:[...valid,...draft.colors.slice(valid.length)]},'从参考图提取配色');
      toast(ok?'已采用前 '+valid.length+' 种颜色，原图内容不会带入':'配色已预览，修正数据后才会保存');
    }};
  }
  globalThis.AtlasDesk={init};
})();
