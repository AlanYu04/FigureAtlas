(() => {
  'use strict';
  const node=(tag,value='',cls='')=>{
    const el=document.createElement(tag);el.className=cls;el.textContent=value;return el;
  };
  const uri=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  function shelf(root,{download,insert}){
    const V=AtlasVectors;
    const credits={
      lucide:'Lucide · ISC / MIT',fluent:'Microsoft Fluent Emoji · MIT',
      tabler:'Tabler Icons · MIT',flat:'Icons8 Flat Color Icons · MIT',research:'FigureAtlas · 原创'
    };
    root.innerHTML=`<div class="fa-head"><div><small>VECTOR LIBRARY</small><h1>矢量素材</h1></div>
    <div class="fa-tools"><input id="vc-search" type="search" aria-label="搜索矢量素材" placeholder="小熊、机器人、火焰、冻结…">
    <select id="vc-category" aria-label="素材分类"></select>
    <select id="vc-native" aria-label="原生编辑兼容性"><option value="">全部格式</option><option value="native">仅原生可编辑</option></select></div></div>
    <div class="fa-tools" id="vc-chips"></div>
    <div class="qs-split"><div><div id="vc-items"></div><div class="fa-tools" id="vc-bottom">
    <button id="vc-prev">上一页</button><span id="vc-count"></span><button id="vc-next">下一页</button></div></div>
    <aside class="qs-side" id="vc-side"><img id="vc-preview" alt="">
    <h2 id="vc-name"></h2><strong id="vc-format"></strong><p id="vc-label"></p><code id="vc-id"></code>
    <button id="vc-use" class="primary">用于图稿</button><button id="vc-out">下载 SVG</button>
    <p>示意图中的主图标可替换。线性图标沿用主色，彩色插图保留原色。部分图表不显示图标。</p>
    <small id="vc-attribution"></small></aside></div>`;
    const $=id=>document.getElementById('vc-'+id);
    $('category').add(new Option('全部分类',''));
    for(const category of new Set(V.items.map(x=>x.category)))$('category').add(new Option(category,category));
    let current,page=0;
    function select(item){
      current=item;
      $('side').hidden=!item;
      if(!item)return;
      $('preview').src=uri(item.svg);
      $('name').textContent=item.name;
      $('format').textContent=item.nativeReady?'可导出 Figma 与 PPT 原生对象':'仅支持 SVG，原生导出前请更换图标';
      $('label').textContent=item.category+' · '+item.tags;
      $('id').textContent=item.id;
      $('attribution').textContent=credits[item.id.split('-')[0]];
      for(const b of $('items').children)b.setAttribute('aria-pressed',String(b.value===item.id));
    }
    function show(){
      const list=V.search($('search').value.trim(),$('category').value,$('native').value==='native');
      if(!$('search').value.trim()&&!$('category').value){
        const leaders=['fluent-bear','lucide-flame','lucide-snowflake','fluent-student','fluent-robot','fluent-teacher','research-agent-team','research-attention','research-error-bars','flat-heat-map','tabler-chart-sankey'];
        list.sort((a,b)=>(leaders.includes(a.id)?leaders.indexOf(a.id):100)-(leaders.includes(b.id)?leaders.indexOf(b.id):100));
      }
      const block=list.slice(page*42,(page+1)*42);
      $('items').replaceChildren();
      for(const item of block){
        const b=node('button'),img=new Image();
        b.value=item.id;img.src=uri(item.svg);img.alt='';b.title=item.name+(item.nativeReady?'':' · 仅 SVG');
        b.append(img,node('span',item.name));
        b.onclick=()=>select(item);
        $('items').append(b);
      }
      $('count').textContent=list.length?'共 '+list.length+' 件　·　'+(page+1)+' / '+Math.ceil(list.length/42):'没有匹配的素材，请更换关键词或放宽筛选';
      $('prev').disabled=page===0;$('next').disabled=(page+1)*42>=list.length;
      select(block[0]);
    }
    for(const q of ['全部','火焰','冻结','小熊','导师','机器人','学生','机械臂','动物','表情','多智能体','数据','实验','热力图','误差棒']){
      const btn=node('button',q);
      btn.onclick=()=>{$('category').value='';$('search').value=q==='全部'?'':q;page=0;show();};
      $('chips').append(btn);
    }
    $('search').oninput=$('category').onchange=$('native').onchange=()=>{page=0;show();};
    $('prev').onclick=()=>{page--;show();};$('next').onclick=()=>{page++;show();};
    $('use').onclick=()=>insert(current.id);
    $('out').onclick=()=>download(current.svg,current.id+'.svg','image/svg+xml;charset=utf-8');
    show();
  }
  function explore(root,{context,apply,download}){
    root.innerHTML=`<div class="fa-head"><div><small>AUTO RESEARCH　/　本地图库</small><h1>用同一份内容试三套配色</h1></div>
      <button id="ex-export">导出研究记录</button></div>
    <form id="ex-form" class="fa-tools">
      <label>参考图关键词<input id="ex-query" type="search" placeholder="留空搜索全部"></label>
      <label>参考图用途<select id="ex-role"><option value="">全部用途</option><option>动机</option><option>宣传首图</option><option>方法</option><option>定量实验</option><option>定性实验</option></select></label>
      <label>试稿模板<select id="ex-type"></select></label>
      <label>试稿标题<input id="ex-title" maxlength="32" placeholder="留空使用示例标题"></label>
      <button class="primary">生成对照稿</button>
    </form>
    <div id="ex-status" role="status"></div><div id="ex-drafts"></div>
    <div class="qs-side"><h2>选图依据</h2><p id="ex-summary"></p>
    <p>只检索当前快筛来源。优先参考自己保留的图，再看未审核的推荐。跳过项不会入选。色值不足时用模板色补齐，参考不足时使用内置色板。打开方案后请替换示例文字和数值。</p>
    <p>导出的 JSON 包含查询词、选图统计、参考 ID、推荐理由和可编辑图稿。不会上传图片或在后台训练模型。</p></div>`;
    const $=id=>document.getElementById('ex-'+id);
    for(const [k,label] of Object.entries(AtlasDesign.types))$('type').add(new Option(label,k));
    $('type').value='why';
    let record;
    function generate(){
      const {rows,votes,items,image,pool,collection}=context();
      const input={query:$('query').value.trim(),role:$('role').value,type:$('type').value,title:$('title').value.trim()};
      record=null;
      $('export').disabled=true;
      $('drafts').replaceChildren();
      $('summary').textContent='';
      let out;
      try{out=AtlasAPI.run({action:'research',rows,votes,...input});}
      catch(error){$('status').textContent=error.message;return;}
      $('export').disabled=false;
      record={version:1,pool,collection,input,...out};
      const label={bank:'个人风格库',practice:'练习卡',uploads:'我的图片'}[pool];
      $('status').textContent=label+(collection?' · '+collection+'精选':'')+'　·　检索 '+rows.length+' 张，匹配 '+out.matched+' 张，其中保留 '+out.kept+' 张，另有 '+out.unseen+' 张待核对'+
          (!out.matched?'。无匹配，下面仅展示内置色板。':'');
      $('summary').textContent=out.profile.summary.join('　/　');
      $('drafts').replaceChildren();
      out.variants.forEach(({reference,design,source,reasons},i)=>{
        const card=node('article'),sample=new Image(),meta=node('div','','ex-ref');
        sample.src=uri(AtlasDesign.draw(design));sample.alt=design.title;
        card.append(node('h2',String.fromCharCode(65+i)+'　'+source),sample);
        const ref=items.get(reference);
        if(ref){
          const img=new Image();img.src=image(ref);img.alt=ref.title;meta.append(img);
        }
        meta.append(node('span',ref?.title||'预设配色'));
        const open=node('button','继续编辑','primary'),out=node('button','下载图稿');
        open.onclick=()=>apply(design);
        out.onclick=()=>download(JSON.stringify(design,null,2),'FigureAtlas-option-'+(i+1)+'.json','application/json');
        const buttons=node('div','','fa-tools');buttons.append(open,out);
        card.append(meta,node('p',reasons.join('，')),buttons);
        $('drafts').append(card);
      });
    }
    $('form').onsubmit=e=>{e.preventDefault();generate();};
    $('export').onclick=()=>download(JSON.stringify(record,null,2),'FigureAtlas-research.json','application/json');
    return generate;
  }
  globalThis.AtlasCatalog={shelf,explore};
})();
