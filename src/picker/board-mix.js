// Only a user-confirmed combination can be written to storage. Preview is local and transient.
(()=>{
  'use strict';
  const preset=id=>globalThis.AtlasStarter.list.find(x=>x.id===id);
  const labels={field:'描边插画',press:'圆章',studio:'轴测底座'};
  const themes={field:'松绿与琥珀',press:'酒红与苔绿',studio:'钴蓝与橘红'};
  const parallelExample=[
    {label:'Drafts',detail:'Two layouts',icon:'atlas-outline'},
    {label:'Content',detail:'Required terms',icon:'atlas-planner'},
    {label:'Layout',detail:'Reading order',icon:'atlas-layers'},
    {label:'Style',detail:'Selected references',icon:'atlas-picks'},
    {label:'Author',detail:'Final decision',icon:'atlas-author'}
  ];
  function defaults(id,role){
    const item=preset(id);
    return {layout:item.layouts[0],palette:id,icons:id,font:item.font,density:'compact',title:role==='方法'?'hide':'show'};
  }
  function fromBrief(brief,role){
    const parsed=globalThis.AtlasPilot.parse(brief,role);
    if(parsed.steps.length<3||parsed.steps.length>5||parsed.steps.some(s=>!s||s.length>34))return null;
    return {title:parsed.title,steps:parsed.steps.map(label=>({label})),parallel:false};
  }
  function taskFor(state,layout){
    const {role,starter,title,parallel,mix,steps}=state;
    const colors=state.scheme?{scheme:globalThis.AtlasPilot.scheme(state.scheme)}:
      state.accents?{accents:[...state.accents]}:{};
    return {...colors,role,starter,title:title.trim()||role,parallel,mix:{...mix,layout:layout||mix.layout},
      steps:steps.map(({label,detail,icon})=>({label:label.trim(),
        ...(detail?.trim()?{detail:detail.trim()}:{}),...(icon!==undefined?{icon}:{})}))};
  }
  async function readTask(task){
    // Only the drawing fields exported here enter the editor. Never restore a profile or run a model.
    const {role,starter='field',title,steps,parallel=false,mix={}}=task||{};
    if(!globalThis.AtlasPilot.roles.includes(role)||!preset(starter)||typeof title!=='string'||
        !Array.isArray(steps)||typeof parallel!=='boolean')throw Error('请选择自由组合导出的任务文件。');
    const settings={...defaults(starter,role),...globalThis.AtlasStarter.validateMix(mix)};
    const request={role,starter,title,parallel,mix:settings,steps};
    if(task.scheme!==undefined)request.scheme=globalThis.AtlasPilot.scheme(task.scheme);
    else if(task.accents!==undefined)request.accents=task.accents;
    const {story}=await globalThis.AtlasPilot.run(request);
    return {...request,steps:story.steps.map(({label,detail},i)=>({label,detail,icon:steps[i].icon}))};
  }
  function recommend(preference,role,mix){
    if(!preference?.rows.length)return null;
    const learned=globalThis.AtlasMemory.learn({role,preference});
    const kept=new Set(preference.votes.filter(v=>v.choice==='keep').map(v=>v.id));
    const rows=preference.rows.filter(r=>kept.has(r.id)),choice={...mix};
    if(!rows.some(r=>r.colors||globalThis.AtlasMemory.layoutHint(r)||globalThis.AtlasMemory.fontHint(r)))return null;
    if(rows.some(globalThis.AtlasMemory.layoutHint))choice.layout=learned.layouts[0];
    if(rows.some(globalThis.AtlasMemory.fontHint))choice.font=learned.font;
    if(rows.some(r=>r.colors)){
      const rgb=c=>c.match(/[a-f\d]{2}/ig).map(x=>parseInt(x,16));
      const samples=globalThis.AtlasTaste.profile(preference).colors.map(rgb);
      if(!samples.length)return choice;
      const distance=item=>samples.reduce((sum,c)=>sum+Math.min(...item.colors.map(color=>
        rgb(color).reduce((d,n,i)=>d+(n-c[i])**2,0))),0);
      choice.palette=globalThis.AtlasStarter.list.slice().sort((a,b)=>distance(a)-distance(b))[0].id;
    }
    return choice;
  }
  function bind(author,key,onImport){
    const $=name=>document.getElementById('mx-'+name),dialog=document.getElementById('mixer');
    const {list,validateMix}=globalThis.AtlasStarter,Pilot=globalThis.AtlasPilot,icons=globalThis.AtlasBoardIcons;
    const versions=[...$('versions').children],controls=['svg','task','ppt','scene','zoom','notices'];
    let state,run,active=0,generation=0,lastSource;
    const status=t=>{$('status').textContent=t;};
    const storage=()=>key+'-mix-'+state.role;
    function stored(){
      try{
        const saved=localStorage.getItem(storage());
        if(saved)return validateMix(JSON.parse(saved));
      }catch{/* Browsers may deny local storage. Drawing still works. */}
    }
    const names=()=>state.parallel?Pilot.branchNames:Pilot.names;
    function press(parent,current){
      for(const btn of $(parent).children)btn.setAttribute('aria-pressed',String(btn.value===current));
    }
    function show(){
      const draft=run.candidates[active],svg=globalThis.AtlasScene.svg(draft.scene);
      $('art').src='data:image/svg+xml,'+encodeURIComponent(svg);
      $('art').alt=names()[draft.layout]+' · '+draft.scene.name;
      $('art').hidden=false;
      $('notices').hidden=!draft.scene.notices?.length;
      $('check').textContent=draft.issues?draft.issues+' 处待复查':'文字和边界检查通过';
      $('check').title=Object.values(draft.rounds.at(-1).report).flat().map(r=>r.issue).join(' · ');
      versions.forEach((button,index)=>{
        button.textContent=names()[run.candidates[index].layout];
        button.setAttribute('aria-pressed',String(index===active));
      });
      press('layout',draft.layout);
      run.story.steps.forEach(({icon},i)=>{
        const button=$('steps').children[i].querySelector('button');
        button.replaceChildren();
        if(icon){
          const img=document.createElement('img');
          img.src=icons.thumbnail(icon,state.mix.palette);img.alt='';
          button.append(img);
        }else button.textContent='＋';
        button.title=(icon||'未匹配')+' · 点击更换';
      });
    }
    async function render(){
      const token=++generation;
      run=null;
      for(const b of controls)$(b).disabled=true;
      for(const b of versions)b.disabled=true;
      try{
        const next=await Pilot.run(taskFor(state));
        if(token!==generation)return;
        run=next;active=0;
        $('error').hidden=true;
        show();
        for(const b of controls)$(b).disabled=false;
        for(const b of versions)b.disabled=false;
      }catch(e){
        if(token!==generation)return;
        $('art').hidden=true;$('error').hidden=false;
        $('error').textContent=e.message;
        $('check').textContent='请补充图中内容';
      }
    }
    function clearColors(){delete state.scheme;delete state.accents;}
    function sync(){
      feedbackPreview();
      for(const k of ['layout','palette','icons'])press(k,state.mix[k]);
      for(const b of $('layout').children){b.textContent=names()[b.value];b.title=b.textContent;b.setAttribute('aria-label',b.textContent);}
      press('mode',state.parallel?'parallel':'sequence');
      $('visible').checked=state.mix.title==='show';
      $('font').value=state.mix.font;
      $('density').value=state.mix.density;
      $('color-name').textContent=state.scheme||state.accents?'自定义配色':themes[state.mix.palette];
      $('saved').hidden=!stored();
      $('help').textContent=state.parallel?'首尾衔接，中间各项并行。点图标更换。':'按步骤顺序绘制。点图标更换。';
      $('add').disabled=state.steps.length>=5;
      $('mode').lastElementChild.disabled=state.steps.length<4;
      for(const b of $('steps').querySelectorAll('.mx-delete'))b.disabled=state.steps.length<=(state.parallel?4:3);
      render();
    }
    function rebuild(){
      $('steps').replaceChildren(...state.steps.map((step,i)=>{
        const el=document.createElement('div'),icon=document.createElement('button');
        icon.className='mx-icon';icon.textContent='＋';
        icon.setAttribute('aria-label','更换第 '+(i+1)+' 个图标');
        icon.onclick=()=>icons.open({label:step.label||'步骤 '+(i+1),palette:state.mix.palette,
          current:run?.story.steps[i]?.icon,onSelect:id=>{step.icon=id;render();}});
        el.append(icon);
        for(const k of ['label','detail']){
          const input=document.createElement('input');
          input.maxLength=k==='label'?34:24;input.value=step[k]||'';
          input.placeholder=k==='label'?'填写步骤':'添加说明';
          input.setAttribute('aria-label','第 '+(i+1)+' 步'+(k==='label'?'名称':'说明'));
          input.oninput=()=>{step[k]=input.value;render();};
          el.append(input);
        }
        const remove=document.createElement('button');
        remove.className='mx-delete';remove.textContent='×';
        remove.setAttribute('aria-label','移除第 '+(i+1)+' 步');
        remove.onclick=()=>{state.steps.splice(i,1);rebuild();};
        el.append(remove);
        return el;
      }));
      sync();
    }
    $('add').onclick=()=>{
      const index=state.steps.length-(state.parallel?1:0);
      state.steps.splice(index,0,{label:''});
      rebuild();
      $('steps').children[index].querySelector('input').focus();
    };
    for(const button of $('mode').children)button.onclick=()=>{
      state.parallel=button.value==='parallel';sync();
    };
    $('title').oninput=()=>{state.title=$('title').value;render();};
    $('visible').onchange=()=>{state.mix.title=$('visible').checked?'show':'hide';feedbackPreview();render();};
    $('role').replaceChildren(...Pilot.roles.map(r=>new Option(r,r)));
    $('role').onchange=()=>{
      state.role=$('role').value;
      previous=null;$('undo').hidden=true;
      state.mix.title=state.role==='方法'?'hide':'show';
      status('切换用途保留图中内容，可单独套用已保存组合。');sync();
    };
    $('font').replaceChildren(...list.map(o=>new Option(o.font,o.font)));
    for(const k of ['font','density'])$(k).onchange=()=>{state.mix[k]=$(k).value;feedbackPreview();render();};
    function option(k,id,label){
      const b=document.createElement('button');
      b.value=id;b.setAttribute('aria-label',label);b.title=label;
      b.onclick=()=>{if(k==='palette')clearColors();state.mix[k]=id;sync();};
      $(k).append(b);
      return b;
    }
    for(const id of ['flow','arc','fold'])option('layout',id,Pilot.names[id]);
    for(const {id,colors} of list){
      const b=option('palette',id,themes[id]);
      for(const color of colors){
        const dot=document.createElement('span');dot.style.backgroundColor=color;b.append(dot);
      }
      option('icons',id,labels[id]).textContent=labels[id];
    }
    function switchDraft(index){
      if(!run)return;
      active=index;
      state.mix.layout=run.candidates[index].layout;
      feedbackPreview();
      show();
    }
    versions.forEach((button,i)=>{button.onclick=()=>switchDraft(i);});
    dialog.onkeydown=e=>{
      if(e.isComposing||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.target.closest('input,select,textarea'))return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();switchDraft(1-active);}
    };
    $('restore').onclick=()=>{
      previous=null;$('undo').hidden=true;
      clearColors();state.mix=defaults(state.starter,state.role);status('已恢复'+preset(state.starter).name+'，保留图中内容。');sync();
    };
    $('pref').onclick=()=>{
      const next=recommend(author.preference(state.role),state.role,state.mix);
      if(!next){status('先在「我的偏好」里为本用途保存并启用参考。');return;}
      previous=null;$('undo').hidden=true;
      if(next.palette!==state.mix.palette)clearColors();
      state.mix=next;status('已按确认过的参考推荐。图标保持原样。');sync();
    };
    $('pin').onclick=()=>{
      try{
        if(state.scheme||state.accents){status('请下载任务 JSON 保留自定义配色。');return;}
        localStorage.setItem(storage(),JSON.stringify(validateMix(state.mix)));
        $('saved').hidden=false;status('本机已记住「'+state.role+'」的画风，不保存文字和素材。');
      }catch{status('浏览器未允许保存。可下载任务 JSON。');}
    };
    $('load').onclick=()=>{
      const saved=stored();
      if(saved){previous=null;$('undo').hidden=true;clearColors();state.mix={...state.mix,...saved};status('已套用「'+state.role+'」的上次组合。');sync();}
      else status('未找到可用组合。');
    };
    $('clear').onclick=()=>{
      try{
        localStorage.removeItem(storage());$('saved').hidden=true;status('已清除当前用途的组合。');
      }catch{status('请检查浏览器本地存储权限。');}
    };
    $('zoom').onclick=()=>{
      document.getElementById('q-heading').textContent=$('art').alt;
      const image=new Image();image.src=$('art').src;image.alt=$('art').alt;
      document.getElementById('q-scroll').replaceChildren(image);
      document.getElementById('q-dialog').showModal();
    };
    function exportDraft(kind){
      if(!run)return;
      const {scene,layout}=run.candidates[active];
      try{
        const [data,ext,type]=kind==='notices'?[scene.notices.join('\n\n'),'txt','text/plain;charset=utf-8']:
          kind==='svg'?[globalThis.AtlasScene.svg(scene),'svg','image/svg+xml']:
          kind==='ppt'?[globalThis.AtlasPPTX.encode(scene),'pptx','application/vnd.openxmlformats-officedocument.presentationml.presentation']:
          kind==='task'?[JSON.stringify(taskFor(state,layout),null,2),'json','application/json']:
          [JSON.stringify(scene,null,2),'scene.json','application/json'];
        const a=document.createElement('a');
        a.download='FigureAtlas-'+(kind==='task'?'task':layout)+'.'+ext;
        a.href=URL.createObjectURL(new Blob([data],{type}));
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
      }catch(e){status(e.message);}
    }
    for(const id of ['task','svg','ppt','scene','notices'])$(id).onclick=()=>exportDraft(id);
    const feedback=$('feedback'),suggestion=$('proposal');
    let proposal,previous;
    function feedbackPreview(){
      proposal=globalThis.AtlasFeedback.suggest(feedback.value,state.mix);
      const words={layout:names(),palette:themes,icons:labels,density:{compact:'紧凑',regular:'舒展'},
        title:{hide:'隐藏图名',show:'显示图名'}};
      const changes=Object.entries(proposal).map(([k,v])=>words[k]?.[v]||v);
      suggestion.textContent=changes.length?'将改为 '+changes.join(' · '):feedback.value.trim()?'没有明确改动，请在上方选择。':'只在本机识别画风指令。';
      $('apply').disabled=!changes.length;
    }
    feedback.oninput=feedbackPreview;
    $('apply').onclick=()=>{
      feedbackPreview();
      if($('apply').disabled)return;
      previous=Object.fromEntries(Object.keys(proposal).map(k=>[k,{from:state.mix[k],to:proposal[k]}]));
      if(proposal.palette){previous.palette.colors={scheme:state.scheme,accents:state.accents};clearColors();}
      state.mix={...state.mix,...proposal};
      feedback.value='';$('undo').hidden=false;sync();
      status('已预览改动。满意后可点击「记住这套」。');
    };
    $('undo').onclick=()=>{
      for(const [k,{from,to}] of Object.entries(previous)){
        if(state.mix[k]===to){
          state.mix[k]=from;
          if(k==='palette')Object.assign(state,previous[k].colors);
        }
      }
      previous=null;$('undo').hidden=true;sync();status('已撤回反馈改动。');
    };
    dialog.onclose=()=>{feedback.value='';proposal=null;previous=null;$('undo').hidden=true;};
    $('import').onclick=()=>$('file').click();
    $('file').onchange=async()=>{
      const file=$('file').files[0];
      $('file').value='';
      if(!file)return;
      const token=generation;
      try{
        if(file.size>65536)throw Error('任务文件请控制在 64 KiB 以内。');
        const loaded=await readTask(JSON.parse(await file.text()));
        if(token!==generation||!dialog.open)return;
        state=loaded;
        onImport?.(state.starter);
        feedback.value='';previous=null;$('undo').hidden=true;
        $('title').value=state.title;$('role').value=state.role;
        rebuild();status('任务已打开。编辑中的内容仅保留在当前页面。');
      }catch{status('无法读取。请使用自由组合导出的任务 JSON。');}
    };
    dialog.querySelector('[data-close]').addEventListener('click',()=>document.getElementById('starters').close());
    function open(starter){
      const input=document.getElementById('brief'),brief=input.value.trim(),role=document.getElementById('purpose').value;
      const key=JSON.stringify([role,brief]);
      if(lastSource!==key){
        const plan=brief!==input.defaultValue.trim()&&fromBrief(brief,role);
        state=plan?{role,...plan}:{role:brief===input.defaultValue.trim()&&role==='宣传首图'?'方法':role,title:'Parallel review',parallel:true,steps:structuredClone(parallelExample)};
        status(plan?'已载入清单中的步骤。':brief!==input.defaultValue.trim()?
          '清单未拆成 3–5 步，先显示可改写的示例。':'并行评审示例 · 可直接修改步骤和图标');
        lastSource=key;
      }
      if(state.starter!==starter){
        state.starter=starter;state.mix=defaults(starter,state.role);
      }
      $('title').value=state.title;
      $('role').value=state.role;
      dialog.showModal();
      rebuild();
    }
    return open;
  }
  const api={bind,defaults,recommend,fromBrief,taskFor,readTask};
  globalThis.AtlasBoardMix=api;
  if(typeof module!=='undefined')module.exports=api;
})();
