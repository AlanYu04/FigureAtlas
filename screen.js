(() => {
  'use strict';
  const text=(tag,value,cls='')=>{
    const el=document.createElement(tag); el.className=cls;el.textContent=value;return el;
  };
  const uri=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  function init(root,{gallery,personal,download,toast,go}){
    root.innerHTML=`<div class="fa-head">
  <div><small id="qs-kicker"></small><h1 id="qs-title">挑出你喜欢的图</h1></div>
  <div class="fa-tools">
    <select id="qs-source" aria-label="快筛来源"></select>
    <select id="qs-mode" aria-label="实验候选范围" hidden>
      <option value="body">正文实验 · 第 5 节优先</option>
      <option value="five">只看第 5 节</option>
      <option value="legacy">原实验候选 · 含首图</option>
    </select>
    <input type="file" hidden multiple id="qs-files" accept="image/png,image/jpeg,image/webp">
    <button id="qs-add">＋ 导入图片</button>
    <button id="qs-pack" title="仅含分类标签、图形特征、临时编号与判断，不含图片、原文或文件名">导出偏好 JSON</button>
  </div>
</div>
<div class="qs-collections">
  <div id="qs-tracks" aria-label="按用途筛图"></div>
  <div class="qs-summary"><span id="qs-sum"></span><button id="qs-mixed">混合快筛</button></div>
</div>
<div class="qs-split">
  <div>
    <div id="qs-stage">
      <div id="qs-meta"><span id="qs-index"></span><progress max="50" id="qs-progress"></progress><span id="qs-size"></span></div>
      <button id="qs-view" title="点击看大图" aria-label="放大图片"><img alt="" id="qs-image" draggable="false"></button>
      <div id="qs-caption"></div><a id="qs-paper" hidden target="_blank" rel="noopener noreferrer">原文 ↗</a>
    </div>
    <div id="qs-decide">
      <button id="qs-skip"><kbd>←</kbd> 跳过</button>
      <button id="qs-later" hidden>稍后 <kbd>↓</kbd></button>
      <button id="qs-undo">↶　撤销 <kbd>Z</kbd></button>
      <button id="qs-keep" class="primary">保留 <kbd>→</kbd></button>
    </div>
    <div id="qs-report" hidden></div>
    <div class="fa-hint" id="qs-hint" role="status"></div>
  </div>
  <aside class="qs-side">
    <div class="qs-label"><h2>我的选择</h2><small id="qs-local"></small></div>
    <div id="qs-goalbox" hidden><label>本组目标<select id="qs-goal"><option value="50">50 张</option><option value="75">75 张</option><option value="100">100 张</option></select></label><button id="qs-resume-later" hidden></button></div>
    <div id="qs-counts"><div><b id="qs-yes"></b>保留</div><div><b id="qs-no"></b>跳过</div></div>
    <p id="qs-parts" hidden></p>
    <div id="qs-recent"></div>
    <button id="qs-csv">导出保留清单</button>
    <button id="qs-body-csv" hidden>仅导出正文精选</button>
    <div class="qs-rule"></div>
    <h2 id="qs-next"></h2>
    <p id="qs-explain"></p>
    <button id="qs-plan">从所选图试配色 ↗</button>
    <details><summary>操作说明和数据范围</summary>
      <p>1 至 4 切换用途，分类中按 ↓ 暂放这张，下次可找回。← 会对整张图标记跳过，→ 把它计入当前组。旧手选按主用途计入。兼有多种用途的图只计一次。相同来源的混合与分类使用同一份选图表，模拟练习独立。</p><p>左右键或点击按钮即可判断，按 Z 撤销。跳过会保留原图。各来源的判断分开保存。个人库与本地导入的判断同步到选图表。练习卡仅供体验。</p>
      <p>推荐按保留组与跳过组的特征差异排序。导出偏好包含该来源的临时编号、分类标签、图形特征和快筛投票，未包含图片、论文标题与备注。文件仍可能体现个人偏好。</p>
    </details>
  </aside>
</div>
<dialog id="qs-dialog"><form method="dialog"><button>关闭</button></form><img alt="参考图大图"></dialog>`;
    const $=name=>document.getElementById('qs-'+name);
    const P=AtlasPreference,G=AtlasGroups,data=gallery.sessions;
    const books=data.collections??={};
    let group='',groupAll=[],book,track,hasBody=false;
    const mode=key=>key==='experiment'&&hasBody?book.experimentMode:'';
    const training=AtlasAPI.practice();
    const isPractice=()=>pool==='practice';
    let pool=data.source||(personal?'bank':'practice'),state,rows,items,round;
    let active,loaded=false,busy=false,rankings=[],nextImage;
    function sourceRows(){
      const photos=gallery.rows();
      const sources={
        bank:photos.filter(r=>Number(r.rank)>0),
        uploads:photos.filter(r=>!r.bundled&&!Number(r.rank)&&r.image),
        practice:training
      };
      const names={bank:'个人风格库',uploads:'我的图片',practice:'练习卡 · 模拟数据'};
      $('source').replaceChildren();
      for(const [key,list] of Object.entries(sources)){
        if(list.length)$('source').add(new Option(names[key]+' · '+list.length,key));
      }
      if(!Object.hasOwn(sources,pool)||!sources[pool].length)pool='practice';
      data.source=$('source').value=pool;
      return sources[pool];
    }
    const votes=()=>group?G.votes(rows):state.rounds.flatMap(r=>r.votes);
    const completed=()=>round.votes.length>=round.ids.length;
    const image=r=>isPractice()?uri(AtlasDesign.draw(r.design)):gallery.image(r);
    const visible=()=>!root.hidden&&!$('dialog').open;
    function packageData(){
      const body=['body','five'].includes(mode(group));
      const portableRows=body?rows.map(r=>({...r,paperId:G.unit(r,true)})):rows;
      return {version:1,source:pool,...(group?{collection:G.names[group],goal:track.goal}:{}),...AtlasAPI.portable(portableRows,votes())};
    }
    function context(){
      const result=packageData(),references=new Map();
      result.rows.forEach((r,i)=>{
        const original=rows[i];
        references.set(r.id,original);
        // Local query fields are never copied to the downloadable feature pack.
        r.title=original.title;
        r.caption=original.caption;
        if(original.collection)r.also=[r.also,original.collection].filter(Boolean).join('、');
      });
      return {rows:result.rows,votes:result.votes,items:references,image,pool,collection:result.collection};
    }
    async function sync(changes=[]){
      $('local').textContent='保存中';
      await gallery.sync(isPractice()?[]:changes);
      $('local').textContent=gallery.storage()?'保存在本机':'仅本页有效';
      if(!gallery.storage())$('hint').textContent='浏览器无法保存，关闭前请导出偏好和保留清单。';
    }
    function start(ids,kind){
      round={ids,kind,votes:[]};
      state.rounds.push(round);
    }
    function changeTrack(key){
      if(busy||!book)return;
      book.active=key;
      resume();
    }
    function trackButtons(){
      const totals=G.summary(groupAll);
      $('tracks').replaceChildren();
      for(const [i,k] of G.keys.entries()){
        const goal=book.tracks[k]?.goal||50;
        const btn=text('button','','qs-group');
        btn.value=k;btn.disabled=busy;
        btn.setAttribute('aria-pressed',String(k===group));
        btn.onclick=()=>changeTrack(k);
        const label=text('span'),bar=text('progress');
        bar.max=goal;bar.value=Math.min(goal,totals[k]);
        label.append(text('b',(i+1)+'　'+G.names[k]),text('span',totals[k]+' / '+goal+(totals[k]>=goal?' ✓':'')));
        btn.append(label,bar);$('tracks').append(btn);
      }
      $('sum').textContent=(isPractice()?'练习卡 · ':'')+'已保留 '+totals.kept+' 张'+
        (totals.other?'（另有 '+totals.other+' 张在四组之外，已计入总数）':'')+
        '　·　'+(group?'按保留张数达标，每张只计一组':'点击上方切换到按用途精选');
      $('mixed').setAttribute('aria-pressed',String(!group));
      $('mixed').disabled=busy;
      $('goalbox').hidden=$('later').hidden=!group;
    }
    function prepareGroup(){
      const info=G.open(book,groupAll,group,pool==='uploads',mode(group));
      track=info.track;rows=info.rows;
      items=new Map(groupAll.map(r=>[r.id,r]));
      const position=info.done?null:track.queue[0];
      round={kind:'collection',ids:position?[position]:[],votes:[]};
      $('goal').value=String(track.goal);
      $('resume-later').hidden=!track.later.length;
      $('resume-later').textContent='重新看稍后的 '+track.later.length+' 张';
      render();
    }
    function decideGroup(choice){
      const row=active;
      if(!G.select(track,group,row,choice))return;
      prepareGroup();
      sync(choice==='later'?[]:[row]);
    }
    function groupReport(){
      active=null;enable(false);
      const over=G.summary(rows).kept>=track.goal;
      const stats=P.profile(rows,votes()),box=$('report');
      box.replaceChildren(text('h2',over?G.names[group]+'已保留 '+stats.kept+' 张':'这组暂时没有更多候选'));
      for(const label of stats.summary)box.append(text('p',label));
      const actions=text('div','','fa-tools');
      const nextGoal=G.goals.find(n=>n>stats.kept&&n>track.goal);
      if(over&&nextGoal){
        const more=text('button','继续选到 '+nextGoal+' 张','primary');
        more.id='qs-extend';more.onclick=()=>{track.goal=nextGoal;prepareGroup();sync();};
        actions.append(more);
      }
      const totals=G.summary(groupAll);
      const next=G.keys.find(k=>k!==group&&totals[k]<(book.tracks[k]?.goal||50)&&
        G.shortlist(G.scope(groupAll,k,pool==='uploads',mode(k)),k,book.tracks[k]?.later||[],mode(k)).length);
      if(next){
        const btn=text('button','去选'+G.names[next]+(next==='teaser'?'':'图')+' →');
        btn.onclick=()=>changeTrack(next);actions.append(btn);
      }
      const back=text('button','撤销最后一次');back.id='qs-back';back.disabled=G.undoIndex(track)<0;back.onclick=undo;
      actions.append(back);box.append(actions);
      $('hint').textContent=over?'可以导出这一组的偏好和清单，或换组继续。':
        '稍后的图片可以重新查看。没有足够候选时会保留实际进度。';
    }
    $('mode').onchange=()=>{
      book.experimentMode=$('mode').value;
      $('mode').blur();prepareGroup();sync();
    };
    $('mixed').onclick=()=>changeTrack('');
    $('goal').onchange=()=>{
      track.goal=Number($('goal').value);$('goal').blur();prepareGroup();sync();
    };
    $('later').onclick=()=>vote('later');
    $('resume-later').onclick=()=>{
      const resumed=new Set(track.later);
      track.history=track.history.filter(v=>v.choice!=='later'||!resumed.has(v.id));
      track.queue=[...track.later,...track.queue];track.later=[];
      prepareGroup();sync();
    };
    function resume(){
      const all=sourceRows();
      book=books[pool]??={active:pool==='bank'?'motivation':'',tracks:{}};
      hasBody=all.some(r=>G.bodySection(r));
      if(hasBody&&!['body','five','legacy'].includes(book.experimentMode)){
        book.experimentMode='body';
        if(pool==='bank')book.active='experiment';
      }
      group=G.keys.includes(book.active)?book.active:'';
      groupAll=all;
      if(isPractice()){
        groupAll=all.map(r=>({...r}));
        const byId=new Map(groupAll.map(r=>[r.id,r]));
        for(const key of G.keys){
          for(const event of book.tracks[key]?.history||[]){
            const row=byId.get(event.id);
            if(row&&event.choice!=='later'){ row.decision=event.choice;row.collection=G.names[key]; }
          }
        }
      }
      if(group){prepareGroup();sync();return;}
      state=data[pool]??={rounds:[]};
      items=new Map(all.map(r=>[r.id,r]));
      // A later manual change in the full gallery takes priority over a fast vote.
      for(const r of state.rounds){
        r.votes=r.votes.filter(v=>items.has(v.id)&&
          (isPractice()||(!items.get(v.id).collection&&items.get(v.id).decision===v.choice)));
        const cast=new Set(r.votes.map(v=>v.id));
        r.ids=[...cast,...r.ids.filter(id=>items.has(id)&&!cast.has(id)&&!items.get(id).decision)];
      }
      const seen=new Set(votes().map(v=>v.id));
      rows=all.filter(r=>!r.decision||seen.has(r.id));
      round=state.rounds.at(-1);
      if(!round||(!round.ids.length&&!seen.size)){
        state.rounds=[];
        const refs=context();
        start(P.sample(refs.rows,50).map(r=>refs.items.get(r.id).id),'seed');
      }
      render();sync();
    }
    function counts(){
      const log=votes(),kept=log.filter(v=>v.choice==='keep');
      $('yes').textContent=kept.length;
      $('no').textContent=log.length-kept.length;
      $('csv').disabled=!kept.length;
      const scope=mode(group);
      $('mode').hidden=$('parts').hidden=$('body-csv').hidden=!scope;
      if(scope){
        $('mode').value=scope;
        const selected=kept.map(v=>items.get(v.id));
        const body=selected.filter(r=>G.bodySection(r));
        const five=body.filter(r=>G.bodySection(r)==='5').length;
        const early=selected.filter(r=>String(r.number)==='1').length;
        $('parts').textContent='正文 '+body.length+' 张（第 5 节 '+five+' 张） · 原库 '+(selected.length-body.length)+' 张（Figure 1 占 '+early+' 张）';
        $('body-csv').disabled=!body.length;
      }
      $('recent').replaceChildren();
      for(const v of kept.slice(-6).reverse()){
        const row=items.get(v.id),btn=text('button',''),img=new Image();
        img.src=image(row);img.alt=row.title;btn.append(img);
        btn.onclick=()=>zoom(row);
        $('recent').append(btn);
      }
      $('pack').disabled=!rows.length;
      trackButtons();
      $('decide').classList.toggle('qs-four',!!group);
      $('csv').textContent=group?'导出'+G.names[group]+'清单':'导出保留清单';
      if(group){
        const remaining=Math.max(0,track.goal-kept.length);
        $('next').textContent=remaining?'还差 '+remaining+' 张':'本组已达标';
        $('explain').textContent={
          motivation:'这张图怎样解释研究问题？看失败案例、反差和证据组织。',
          teaser:'缩成论文首页的宽度，是否还看得出核心发现？',
          method:'换成自己的模块后，还愿意采用这套结构和连线吗？',
          experiment:'看指标、坐标、对照与图例。复合图可能只有局部实验面板。'
        }[group]+' 只用本组判断推荐，代选不计入。';
        if(scope&&scope!=='legacy'){
          const pending=G.bodyCandidates(rows,track.later);
          const five=pending.filter(r=>G.bodySection(r)==='5').length;
          $('explain').textContent='当前范围待看 '+pending.length+' 张，其中第 5 节 '+five+' 张。范围只筛候选，已选图都计入实验总数。';
        }
        $('kicker').textContent=(pool==='bank'?'个人图库':isPractice()?'练习模式':'本地图片')+'　/　'+G.names[group]+'精选';
        return;
      }
      $('next').textContent=round.kind==='seed'?'下一步 · 推荐复核':'下一步 · 更新推荐';
      $('explain').textContent=isPractice()?'这些图由模板生成，练习结果独立保存。导入一批论文截图就能筛自己的图。':
        '首轮抽取最多 50 张。完成后，按你的判断重排其他图，复核下一组 10 张。旧的代选结果不会计入偏好。';
      $('kicker').textContent=(pool==='bank'?'个人图库':isPractice()?'练习模式':'本地图片')+'　/　第 '+state.rounds.length+' 轮';
    }
    function zoom(row){
      if(!row)return;
      $('dialog').querySelector('img').src=image(row);
      $('dialog').showModal();
    }
    function enable(on){
      loaded=on;
      $('later').disabled=$('keep').disabled=$('skip').disabled=!on;
    }
    function preview(){
      const n=round.votes.length;
      const item=items.get(round.ids[n]);
      active=item;
      $('index').textContent=(n+1)+' / '+round.ids.length;
      if(!group)$('size').textContent=state.rounds.length===1?'多样抽样':'推荐复核';
      $('progress').max=round.ids.length;
      $('progress').value=n;
      $('paper').hidden=true;
      $('caption').textContent=item.title;
      $('hint').textContent='键盘 ← 跳过　→ 保留　Z 撤销　·　点图放大，跳过不会删除原图';
      if(group){
        const count=Number($('yes').textContent);
        const kind=G.reason[G.level(item,group,pool==='uploads')];
        $('index').textContent='保留 '+count+' / '+track.goal;
        $('progress').max=track.goal;$('progress').value=count;
        $('size').textContent=kind+(item.role?' · '+item.role:'');
        $('hint').textContent='← 整图跳过　→ 保留到'+G.names[group]+'　↓ 稍后　Z 撤销　·　1 至 4 切组';
        $('caption').textContent=(group==='experiment'&&item.chart?'['+item.chart+']　':'')+item.title;
        if(group==='experiment'){
          const section=G.bodySection(item);
          if(item.number&&item.page){
            $('size').textContent=(section?'§'+section:'原库')+' · Fig. '+item.number+' · p. '+item.page;
          }
          if(section){
            $('caption').textContent=[item.chart&&'['+item.chart+']',item.sectionTitle,item.title].filter(Boolean).join(' · ');
            if(/^https:\/\//i.test(item.source)){
              $('paper').href=item.source;
              $('paper').hidden=false;
            }
          }
        }
      }
      const img=$('image');
      enable(false);
      img.onload=()=>{if(active===item&&img.naturalWidth)enable(true);};
      img.onerror=()=>{
        if(active!==item)return;
        $('later').disabled=!group;
        $('hint').textContent=group?'预览失败，按 ↓ 暂放这张，或在选图表补图。':'图片无法显示，可在选图表检查原图。';
      };
      img.src=image(item);
      const upcoming=items.get(group?track.queue[1]:round.ids[n+1]);
      if(upcoming){nextImage=new Image();nextImage.src=image(upcoming);}
    }
    function report(){
      active=null;enable(false);
      const log=votes(),stats=P.profile(rows,log),box=$('report');
      const refs=context();
      rankings=P.rank(refs.rows,refs.votes);
      const review=round.kind==='ranked';
      const picked=round.votes.filter(v=>v.choice==='keep').length;
      box.replaceChildren(text('h2',review?'这组推荐保留了 '+picked+' / '+round.votes.length+' 张':
        '还有 '+rankings.length+' 张候选图'));
      for(const label of stats.summary)box.append(text('p',label));
      const actions=text('div','','fa-tools');
      const again=text('button','撤销最后一次');
      again.id='qs-back';again.disabled=!log.length;again.onclick=undo;
      if(rankings.length){
        const take=Math.min(10,rankings.length);
        const next=text('button','复核前 '+take+' 张 →','primary');
        next.id='qs-more';
        next.onclick=()=>{start(rankings.slice(0,take).map(r=>refs.items.get(r.id).id),'ranked');render();sync();};
        const out=text('button','导出排序 JSON');
        out.id='qs-rank';
        out.onclick=()=>download(JSON.stringify({version:1,profile:stats,ranked:rankings},null,2),'FigureAtlas-rank.json','application/json');
        const csv=text('button','导出推荐 CSV');
        csv.id='qs-list';
        csv.title='含题名、原始记录 ID、来源和备注，仅供个人使用';
        csv.onclick=()=>download(AtlasCSV.serialize(rankings.map(hit=>({
          ...refs.items.get(hit.id),decision:'',auto:false,reference:hit.id,
          score:hit.score,reason:hit.reasons.join(' · ')
        })),true),'FigureAtlas-recommendations.csv','text/csv;charset=utf-8');
        actions.append(next,out,csv);
      }
      actions.append(again);box.append(actions);
      const grid=text('div','','qs-results');
      for(const hit of rankings.slice(0,6)){
        const item=refs.items.get(hit.id),btn=text('button',''),img=new Image();
        img.alt=item.title;img.src=image(item);
        btn.append(img,text('span',hit.reasons.join(' · ')));
        btn.onclick=()=>zoom(item);grid.append(btn);
      }
      box.append(grid);
      $('hint').textContent=rankings.length?'推荐不会自动入选。CSV 包含题名、来源和备注，请自行保管。':'当前来源已筛完。可导入更多图片，或打开自动研究。';
    }
    function render(){
      counts();
      const over=completed();
      $('title').textContent=over?'本轮完成':round.kind==='ranked'?'这些推荐合你心意吗？':'挑出你喜欢的图';
      $('stage').hidden=$('decide').hidden=over;
      $('report').hidden=!over;
      $('undo').disabled=!votes().length;
      if(group){
        const done=Number($('yes').textContent)>=track.goal;
        $('title').textContent=over?(done?'已达目标':'候选已看完'):'选出你的'+G.names[group]+(group==='teaser'?'':'图');
        $('undo').disabled=G.undoIndex(track)<0;
        if(over)groupReport();else preview();
      }else if(over)report();else preview();
    }
    function vote(choice){
      if(busy||!active||!visible()||(!loaded&&!(group&&choice==='later'&&!$('later').disabled)))return;
      const row=active;
      if(group){decideGroup(choice);return;}
      if(!isPractice()){row.decision=choice;delete row.collection;}
      round.votes.push({id:row.id,choice});
      render();sync([row]);
    }
    function undo(){
      if(busy||!visible())return;
      if(group){
        const row=G.undo(track,items);
        if(row){
          if(mode(group)){
            const section=G.bodySection(row);
            if(!section)book.experimentMode='legacy';
            else if(mode(group)==='legacy'||(mode(group)==='five'&&section!=='5'))book.experimentMode='body';
            if(track.mode!==book.experimentMode){
              track.mode=book.experimentMode;
              track.queue=[row.id];
              toast('已切回原图所在范围');
            }
          }
          prepareGroup();sync([row]);
        }
        return;
      }
      if(!votes().length)return;
      while(!round.votes.length){state.rounds.pop();round=state.rounds.at(-1);}
      const v=round.votes.at(-1),row=items.get(v.id);
      if(!isPractice()&&(row.collection||row.decision!==v.choice)){resume();return;}
      round.votes.pop();
      if(!isPractice())row.decision='';
      render();sync([row]);
    }
    $('skip').onclick=()=>vote('skip');
    $('keep').onclick=()=>vote('keep');
    $('undo').onclick=undo;
    $('view').onclick=()=>zoom(active);
    $('source').onchange=()=>{pool=$('source').value;resume();$('source').blur();};
    $('add').onclick=()=>$('files').click();
    const file=(kind,ext)=>'FigureAtlas-'+kind+(group?'-'+group:'')+'.'+ext;
    $('pack').onclick=()=>download(JSON.stringify(packageData()),file('preference','json'),'application/json');
    $('plan').onclick=()=>go('explore');
    $('body-csv').onclick=()=>{
      const kept=rows.filter(r=>r.decision==='keep'&&G.bodySection(r)).map(r=>({...r,auto:false}));
      download(AtlasCSV.serialize(kept),file('body','csv'),'text/csv;charset=utf-8');
    };
    $('csv').onclick=()=>{
      const kept=votes().filter(v=>v.choice==='keep').map(v=>({...items.get(v.id),decision:'keep',auto:false}));
      download(AtlasCSV.serialize(kept),file('kept','csv'),'text/csv;charset=utf-8');
    };
    window.addEventListener('keydown',event=>{
      if(!visible()||busy||event.defaultPrevented||event.ctrlKey||event.shiftKey||event.altKey||event.metaKey||
        event.target.closest?.('input,textarea,select,[contenteditable]'))return;
      const key=event.key.toLowerCase();
      if(/^[1-4]$/.test(key)){event.preventDefault();if(!event.repeat)changeTrack(G.keys[Number(key)-1]);return;}
      if(group&&key==='arrowdown'){event.preventDefault();if(!event.repeat)vote('later');return;}
      if(!['arrowleft','arrowright','z'].includes(key))return;
      event.preventDefault();
      if(event.repeat)return;
      if(key==='z')undo();
      else vote(key==='arrowright'?'keep':'skip');
    });
    $('files').onchange=async()=>{
      const files=Array.from($('files').files);
      $('files').value='';
      if(!files.length||busy)return;
      busy=true;
      $('source').disabled=$('add').disabled=true;
      let accepted=0,failed=0;
      try{
        for(let i=0;i<files.length;i+=6){
          const chunk=await Promise.allSettled(files.slice(i,i+6).map(AtlasVisual.fromFile));
          const good=chunk.filter(x=>x.status==='fulfilled').map(x=>x.value);
          const added=gallery.addPhotos(good);
          failed+=chunk.length-good.length;
          accepted+=added.length;
          if(added.length)await gallery.sync(added);
          $('hint').textContent='导入中 · '+Math.min(i+6,files.length)+' / '+files.length;
        }
        if(accepted)pool='uploads';
        resume();
        toast('新增 '+accepted+' 张，重复 '+(files.length-accepted-failed)+' 张，无法读取 '+failed+' 张'+
          (failed?'。请使用 12 MB 内的 PNG / JPEG / WebP。':''));
      }finally{
        busy=false;$('source').disabled=$('add').disabled=false;trackButtons();
      }
    };
    return {resume,context};
  }
  globalThis.AtlasScreen={init};
})();
