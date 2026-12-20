(() => {
  'use strict';
  const A=globalThis.AtlasAuthor,$=id=>document.getElementById(id);
  const fields=['preferences','avoid','workflow'];
  function bind({hosted,key,names,topics,getItems,onChange}){
    const storeKey=key+'-author',dialog=$('profile'),status=$('p-state');
    let profile=A.empty(),unavailable=false,busy=false,role,rows;
    const purpose=()=>$('purpose').value;
    function badge(){
      const on=!!profile.roles[purpose()]?.enabled;
      $('profile-open').classList.toggle('active',on);
      $('profile-open').title=purpose()+(on?' · 已启用偏好':' · 编辑偏好');
    }
    async function load(){
      try{
        if(hosted){
          const response=await fetch('/profile');
          if(!response.ok)throw Error();
          profile=await response.json()??A.empty();
        }else profile=JSON.parse(localStorage.getItem(storeKey))??A.empty();
        if(!A.validate(profile))throw Error();
      }catch{profile=A.empty();unavailable=true;}
      badge();
      $('profile-open').disabled=false;
    }
    function preview(){
      const samples=$('p-replace').checked?rows:(profile.roles[role]?.rows||[]);
      const count=k=>samples.filter(x=>x[k]).length;
      const measured=samples.filter(x=>x.colors||x.layout||x.visual||x.font).length;
      $('p-stats').textContent=samples.length+' 项已选参考　·　'+measured+' 项可用于量化画风';
      $('p-detail').textContent='配色 '+count('colors')+'　图面分布 '+count('visual')+'　构图标签 '+count('layout')+'　字体 '+count('font');
      const freq=new Map();
      for(const row of samples)for(const tag of row.topics)freq.set(tag,(freq.get(tag)||0)+1);
      const labels=[...freq].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([t,n])=>t+' '+n);
      $('p-features').textContent=labels.length?'常见主题（可重叠）　'+labels.join('　'):'只记录选中的参考维度，不保存原图、论文标题和链接。';
      const palette=$('p-palette');
      palette.replaceChildren();
      const example=samples.find(x=>x.colors&&!x.layout&&!x.visual)||samples.find(x=>x.colors);
      if(example){
        palette.append('一组参考色');
        for(const c of example.colors.split(' ')){
          const dot=document.createElement('span');dot.title=c;dot.style.backgroundColor=c;palette.append(dot);
        }
      }
    }
    function open(){
      if(busy)return;
      role=purpose();
      const record=profile.roles[role]||A.blank();
      rows=A.capture(getItems(),topics);
      $('p-scope').textContent=role;
      $('p-info').textContent='在清单中切换用途。'+(hosted?'保存在本机的 profile.json。':'保存在当前浏览器。');
      $('p-enabled').checked=record.enabled;
      $('p-replace').disabled=!rows.length;
      $('p-replace').checked=false;
      $('p-replace').parentElement.hidden=!rows.length;
      $('p-update').textContent='用当前已选的 '+rows.length+' 项'+(record.rows.length?'替换本用途样本':'作为风格样本');
      $('p-clear').hidden=!profile.roles[role];
      $('p-export').disabled=!Object.keys(profile.roles).length;
      $('p-chat').open=false;
      $('p-topics').replaceChildren();
      for(const t of new Set([...names,...record.topics])){
        const button=document.createElement('button');
        button.textContent=t;button.setAttribute('aria-pressed',String(record.topics.includes(t)));
        button.onclick=()=>button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
        $('p-topics').append(button);
      }
      for(const k of fields)$('p-'+k).value=record[k];
      preview();
      $('p-save').disabled=unavailable;
      status.textContent=unavailable?'偏好读取失败，已停止写入。请检查原文件或服务。':'保存偏好不会确认选材或发布内容。';
      dialog.showModal();
      dialog.querySelector('.profile-scroll').scrollTop=0;
    }
    function extract(){
      const hints=A.suggest($('p-snippet').value);
      let n=0;
      for(const k of fields){
        const el=$('p-'+k);
        for(const text of hints[k]){
          const next=[el.value.trim(),text].filter(Boolean).join('\n');
          if(!el.value.includes(text)&&next.length<=el.maxLength){el.value=next;n++;}
        }
      }
      $('p-snippet').value='';
      status.textContent=n?'已填入 '+n+' 条建议，请核对下方内容再保存。':'没有可添加的句子，请直接编辑下方内容。';
    }
    function read(){
      const next={enabled:$('p-enabled').checked,topics:[...$('p-topics').querySelectorAll('[aria-pressed=true]')].map(b=>b.textContent),
        rows:$('p-replace').checked?rows:(profile.roles[role]?.rows||[])};
      for(const k of fields)next[k]=$('p-'+k).value.trim();
      return next;
    }
    async function save(clear){
      if(unavailable||busy)return;
      if(clear&&!confirm('清除「'+role+'」的偏好和样本？已选清单、快选进度和其他用途不变。'))return;
      const next={...profile,roles:{...profile.roles}};
      if(clear)delete next.roles[role];else next.roles[role]=read();
      if(!A.validate(next)){status.textContent='请检查偏好格式、主题数量和文本长度。';return;}
      busy=true;
      $('p-save').disabled=$('p-clear').disabled=true;
      try{
        if(hosted){
          const response=await fetch('/profile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(next)});
          if(response.status===409){status.textContent='其他窗口已更新。请另存当前文字后刷新。';return;}
          if(!response.ok)throw Error();
          const saved=await response.json();
          if(!saved.ok||saved.revision!==profile.revision+1)throw Error();
          next.revision=saved.revision;
        }else{
          const current=JSON.parse(localStorage.getItem(storeKey))??A.empty();
          if(current.revision!==profile.revision){status.textContent='其他窗口已更新，请刷新。';return;}
          next.revision++;
          localStorage.setItem(storeKey,JSON.stringify(next));
        }
      }catch{status.textContent='保存失败，请检查本机服务或浏览器存储。';return;}
      finally{busy=false;$('p-save').disabled=$('p-clear').disabled=false;}
      profile=next;
      badge();
      dialog.close();
      onChange(clear?'已清除此用途的偏好。':'已保存「'+role+'」偏好。');
    }
    $('p-export').onclick=()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([JSON.stringify(profile,null,2)],{type:'application/json'}));
      a.download='FigureAtlas-profile.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    };
    dialog.onclose=()=>{
      $('p-snippet').value='';
      for(const k of fields)$('p-'+k).value='';
    };
    $('profile-open').onclick=open;
    $('p-suggest').onclick=extract;
    $('p-replace').onchange=preview;
    $('p-clear').onclick=()=>save(true);
    $('p-save').onclick=()=>save(false);
    return {load,badge,preference:role=>A.preference(profile,role),scores:items=>A.scores(profile,purpose(),items,topics),revision:()=>profile.revision};
  }
  globalThis.AtlasBoardProfile={bind};
})();
