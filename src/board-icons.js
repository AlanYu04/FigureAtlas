// This picker uses only the editable subset of the bundled catalogue.
(()=>{
  'use strict';
  const illustrated=Object.entries({
    brief:'任务描述',picks:'参考选材',planner:'规划 · 猫头鹰',outline:'提纲',
    layers:'图层',review:'评审',author:'作者',memory:'风格记忆',
    query:'提问',retrieve:'检索',rerank:'重排',answer:'回答'
  }).map(([key,name])=>({id:'atlas-'+key,name}));
  const common=['fluent-fire','lucide-snowflake','fluent-bear','fluent-teddy-bear','fluent-robot','fluent-brain'];
  function search(value,current){
    const q=value.trim().toLowerCase(),V=globalThis.AtlasVectors;
    const results=new Map();
    function add(item){
      if(item?.nativeReady||globalThis.AtlasStarterIcons.has(item?.id))results.set(item.id,item);
    }
    if(!q)add(illustrated.find(item=>item.id===current)||V.get(current));
    for(const item of illustrated)if(item.name.includes(q)||item.id.includes(q))add(item);
    if(!q)for(const id of common)add(V.get(id));
    for(const item of V.search(q,'',true))add(item);
    return [...results.values()];
  }
  function thumbnail(id,palette){
    const A=globalThis.AtlasStarterIcons;
    const svg=A.has(id)?A.svg(id,palette).replace('<svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 106 106" stroke-linejoin="round" stroke-linecap="round">'):
      globalThis.AtlasVectors.get(id)?.svg;
    if(!svg)throw Error('请选择素材库中的图标');
    return 'data:image/svg+xml,'+encodeURIComponent(svg);
  }
  function open({label,current,palette,onSelect}){
    const element=(tag,text)=>{
      const node=document.createElement(tag);
      if(text)node.textContent=text;
      return node;
    };
    const dialog=element('dialog'),header=element('div'),heading=element('h2','为「'+label+'」选图标');
    dialog.id='board-icons';
    heading.id='board-icons-title';
    dialog.setAttribute('aria-labelledby',heading.id);
    header.className='bar';
    const close=element('button','取消'),auto=element('button','自动匹配');
    close.onclick=()=>dialog.close();
    function choose(id){dialog.close();onSelect(id);}
    auto.onclick=()=>choose(undefined);
    header.append(heading,close);
    const controls=element('div'),input=element('input');
    controls.className='bar';
    input.type='search';
    input.autofocus=true;
    input.placeholder='搜索火焰、冻结、小熊或英文名';
    input.setAttribute('aria-label','搜索图标');
    input.maxLength=80;
    controls.append(input,auto);
    const count=element('span'),list=element('div'),more=element('button','加载更多');
    count.setAttribute('role','status');
    list.className='icon-choices';
    let results,cursor;
    function next(){
      const batch=results.slice(cursor,cursor+36);
      for(const {id,name} of batch){
        const button=element('button'),img=element('img');
        img.alt='';
        img.src=thumbnail(id,palette);
        button.title=id;
        button.setAttribute('aria-pressed',String(current===id));
        button.append(img,element('span',name));
        button.onclick=()=>choose(id);
        list.append(button);
      }
      cursor+=batch.length;
      more.hidden=cursor===results.length;
      count.textContent=cursor?'可编辑图标　'+cursor+' / '+results.length:'没有匹配的图标，试试其他关键词';
    }
    function refresh(){
      list.replaceChildren();
      list.scrollTop=0;
      results=search(input.value,current);
      cursor=0;
      next();
    }
    input.oninput=refresh;
    more.onclick=()=>{
      const start=cursor;
      next();
      list.children[start]?.focus();
    };
    dialog.onclose=()=>dialog.remove();
    dialog.append(header,controls,count,list,more);
    refresh();
    document.body.append(dialog);
    dialog.showModal();
  }
  globalThis.AtlasBoardIcons={open,thumbnail};
  if(typeof module!=='undefined')module.exports={search,thumbnail};
})();
