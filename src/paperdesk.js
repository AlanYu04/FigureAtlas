// Paper leads are separate from gallery records, votes and preferences.
(() => {
  'use strict';
  const prefix='figureatlas.paperdesk.v1:';
  function element(tag,value=''){
    const node=document.createElement(tag);
    node.textContent=value;
    return node;
  }

  // Require the same DOI identity in the API record, the link and the storage key.
  function paper(raw){
    if(typeof raw?.url!=='string'||!raw.url.startsWith('https://doi.org/')||
       typeof raw.title!=='string'||!raw.title.trim()||raw.source!=='crossref'||
       !Number.isInteger(raw.year)||!Array.isArray(raw.authors))return null;
    try{
      const link=new URL(raw.url);
      const doi=decodeURIComponent(link.pathname.slice(1));
      if(link.origin!=='https://doi.org'||link.search||link.hash||
         !/^10\.\d{4,9}\/\S+$/.test(doi)||raw.id!=='doi:'+doi.toLowerCase())return null;
      return {id:raw.id,title:raw.title,year:raw.year,url:link.href,source:'crossref',
        authors:raw.authors.filter(name=>typeof name==='string')};
    }catch{return null;}
  }

  function init(root,{download,toast}){
    if(root.querySelector('.pd-desk'))return;
    root.innerHTML=`<div class="pd-desk">
      <div class="fa-head"><div><small>CROSSREF</small><h1>找论文</h1></div></div>
      <form id="pd-form" autocomplete="off">
        <label>论文题名关键词<input id="pd-query" type="search" required maxlength="200" placeholder="例如 scientific figure generation"></label>
        <label>出版年份<input id="pd-year" type="number" min="1900" placeholder="不限"></label>
        <label>最多返回<select id="pd-limit"><option value="5">5 篇</option><option value="10" selected>10 篇</option><option value="20">20 篇</option><option value="50">50 篇</option></select></label>
        <button class="primary" id="pd-search">联网检索</button>
        <small>点击检索会把关键词、年份和数量发送给 Crossref。请使用公开关键词。不会上传图库、投票或稿件。</small>
      </form>
      <div class="pd-columns">
        <section class="pd-pane">
          <div class="fa-tools"><h2>检索结果</h2><button id="pd-cancel" hidden>取消检索</button>
            <button id="pd-results-export" disabled>导出结果 JSON</button></div>
          <p id="pd-state" role="status">输入关键词后检索。可打开论文页面核对图号、页码与出处。</p>
          <div id="pd-actions" hidden class="fa-tools"><label><input id="pd-all" type="checkbox"> 全选可加入的论文</label>
            <button id="pd-add" class="primary" disabled>加入候选</button></div>
          <div id="pd-results"></div>
        </section>
        <section class="pd-pane">
          <div class="fa-tools"><h2 id="pd-total">素材候选</h2></div>
          <p>每篇论文先保留一条出处。导出 CSV 后，在「选图表」导入并补图。此处移除不会删除选图表记录。</p>
          <div class="fa-tools"><button id="pd-csv">导出候选 CSV</button><button id="pd-json">导出候选 JSON</button></div>
          <p id="pd-storage" role="status">候选保存在当前浏览器。换设备前请先导出。</p>
          <div id="pd-saved"></div>
        </section>
      </div></div>`;
    const $=id=>root.querySelector('#pd-'+id);
    $('year').max=new Date().getUTCFullYear();
    const saved=new Map();
    let rows=[],controller=null;
    try{
      for(let i=0;i<localStorage.length;i++){
        const key=localStorage.key(i);
        if(!key?.startsWith(prefix))continue;
        try{
          const row=paper(JSON.parse(localStorage.getItem(key)));
          if(row&&key===prefix+row.id)saved.set(row.id,row);
        }catch{ /* Ignore a damaged record without affecting the others. */ }
      }
    }catch{
      $('storage').textContent='无法访问本机存储。请在离开前导出候选。';
    }

    function entry(row){
      const article=element('article'),body=element('div');
      const link=element('a',row.title);
      link.href=row.url;
      link.target='_blank';
      link.rel='noopener noreferrer';
      const authors=row.authors.slice(0,3).join('、')+(row.authors.length>3?' 等':'');
      const meta=element('small',[row.year,authors].filter(Boolean).join(' · '));
      body.append(link,meta);
      article.append(body);
      return article;
    }

    function renderSaved(){
      $('total').textContent='素材候选 · '+saved.size;
      $('csv').disabled=$('json').disabled=!saved.size;
      $('saved').replaceChildren();
      for(const row of saved.values()){
        const item=entry(row),remove=element('button','移除');
        remove.setAttribute('aria-label','移除 '+row.title);
        remove.onclick=()=>{
          try{localStorage.removeItem(prefix+row.id);}
          catch{$('storage').textContent='无法确认本机删除，已从当前页面移除。';}
          saved.delete(row.id);
          renderSaved();
          renderResults();
        };
        item.append(remove);
        $('saved').append(item);
      }
    }
    const picked=new Set();
    function updateBatch(){
      const count=rows.filter(row=>!saved.has(row.id)).length;
      $('all').checked=count>0&&picked.size===count;
      $('all').indeterminate=picked.size>0&&picked.size<count;
      $('all').disabled=!count;
      $('add').disabled=!picked.size;
      $('add').textContent=picked.size?'加入候选 · '+picked.size:'加入候选';
    }
    function renderResults(){
      $('results').replaceChildren();
      $('results-export').disabled=!rows.length;
      $('actions').hidden=!rows.length;
      for(const row of rows){
        const item=entry(row);
        if(saved.has(row.id)){
          item.append(element('small','已加入'));
        }else{
          const box=element('input');
          box.type='checkbox';
          box.setAttribute('aria-label','选择 '+row.title);
          box.checked=picked.has(row.id);
          box.onchange=()=>{
            if(box.checked)picked.add(row.id);
            else picked.delete(row.id);
            updateBatch();
          };
          item.prepend(box);
        }
        $('results').append(item);
      }
      updateBatch();
    }
    $('all').onchange=()=>{
      picked.clear();
      if($('all').checked)for(const row of rows)if(!saved.has(row.id))picked.add(row.id);
      renderResults();
    };
    $('add').onclick=()=>{
      const count=picked.size;
      for(const row of rows){
        if(!picked.has(row.id))continue;
        saved.set(row.id,row);
        try{localStorage.setItem(prefix+row.id,JSON.stringify(row));}
        catch{$('storage').textContent='部分候选仅保留在当前页面。请在离开前导出。';}
      }
      picked.clear();
      renderSaved();
      renderResults();
      toast('已加入 '+count+' 篇论文');
    };
    $('cancel').onclick=()=>controller?.abort();
    $('form').onsubmit=async event=>{
      event.preventDefault();
      if(controller)return;
      const query=$('query').value.trim();
      const year=$('year').value?$('year').valueAsNumber:undefined;
      const limit=Number($('limit').value);
      controller=new AbortController();
      $('search').disabled=true;
      $('cancel').hidden=false;
      $('state').textContent='正在查询 Crossref…';
      rows=[];
      picked.clear();
      renderResults();
      try{
        const found=await AtlasPapers.search({source:'crossref',query,year,limit},{signal:controller.signal});
        controller.signal.throwIfAborted();
        rows=found.map(paper).filter(Boolean);
        $('state').textContent='「'+query+'」'+(year?' · '+year+' 年':'')+
          (rows.length?' · '+rows.length+' 篇':' · 没有可用结果，请缩短关键词或放宽年份。');
        renderResults();
      }catch(error){
        $('state').textContent=controller.signal.aborted?'已取消检索。':error.message;
      }finally{
        $('search').disabled=false;
        $('cancel').hidden=true;
        controller=null;
      }
    };
    function json(data,name){
      download(JSON.stringify(data,null,2),'FigureAtlas-'+name+'.json','application/json;charset=utf-8');
    }
    $('results-export').onclick=()=>json(rows,'Crossref');
    $('json').onclick=()=>json([...saved.values()],'paper-candidates');
    $('csv').onclick=()=>{
      const records=[...saved.values()].map(({id,title,year,url})=>({
        id:'paper-'+id,title,year,source:url,batch:'Crossref 论文候选'
      }));
      download(AtlasCSV.serialize(records),'FigureAtlas-paper-candidates.csv','text/csv;charset=utf-8');
    };
    renderSaved();
    renderResults();
  }
  globalThis.AtlasPaperDesk={init};
})();
