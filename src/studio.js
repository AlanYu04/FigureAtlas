/* Local editor. Only the three style bits can be changed by the policy. */
(() => {
  'use strict';
  const A = AtlasAgent;
  const $ = id => document.getElementById(id);
  const el = (tag, text = '', cls = '') => {
    const item = document.createElement(tag);
    item.textContent = text;
    item.className = cls;
    return item;
  };
  const pressed = (button, on) => button.setAttribute('aria-pressed', String(on));
  const personal = $('library-data').textContent.length > 12;
  const namespace = (personal ? 'personal-' : 'demo-') + 'v1-' + location.pathname;
  const key = 'figureatlas-studio-' + namespace;
  const styles = [['蓝绿','紫橙'],['圆角','直角'],['细线','粗线']];
  const style = (i, look) => styles[i][(look >> i) & 1];
  const emptyPaper = () => ({label:'', look:0, lock:0});
  const fresh = p => ({initial:p.look, lock:p.lock, log:[], ended:false});
  const defaults = () => ({
    papers:[emptyPaper(),emptyPaper()], paper:0, figure:0, saved:null,
    evidence:[], round:fresh(emptyPaper())
  });
  let data = defaults(), state, model, action, svg, view, timer;
  const paper = () => data.papers[data.paper];
  const row = () => AtlasExamples.rows[data.paper*3 + data.figure];

  function toast(message) {
    clearTimeout(timer);
    $('toast').textContent = message;
    $('toast').hidden = false;
    timer = setTimeout(() => $('toast').hidden = true, 2800);
  }
  function save() {
    let saved = true;
    try { localStorage.setItem(key, JSON.stringify(data)); }
    catch { saved = false; }
    $('storage').textContent = (personal ? '个人版 · 请勿外传　' : '离线版　') +
      (saved ? '改稿已存本机' : '改稿仅本页有效');
    $('storage').classList.toggle('warn', !saved);
  }
  function restore(stored) {
    const value = JSON.parse(stored);
    const bitset = v => Number.isInteger(v) && v >= 0 && v < 8;
    if (!value || ![0,1].includes(value.paper) || ![0,1,2].includes(value.figure) ||
        !Array.isArray(value.papers) || value.papers.length !== 2 ||
        value.papers.some(p => !bitset(p.look) || !bitset(p.lock) ||
          typeof p.label !== 'string' || p.label.length > 10) ||
        (value.saved !== null && !bitset(value.saved)) ||
        !Array.isArray(value.evidence) || value.evidence.length > 128 ||
        value.round.lock !== value.papers[value.paper].lock ||
        typeof value.round.ended !== 'boolean' || !Array.isArray(value.round.log) ||
        value.round.log.length > 3 ||
        value.round.log.some(event => !event.a || !bitset(event.a) || typeof event.yes !== 'boolean')) {
      throw new Error('无效的改稿记录');
    }
    return value;
  }
  function rebuild() {
    const round = data.round;
    model = AtlasPersonal.train(data.evidence);
    state = A.start(round.initial, round.lock);
    for (const event of round.log) state = model.update(state, event.a, event.yes, 0.25);
    paper().look = state.look;
    next();
  }
  function next() {
    action = data.round.ended ? 0 : model.choose(state);
    view = action ? 'offer' : 'now';
  }
  // One history observation per round, even when a user reviewed multiple proposals.
  function restart(change = () => {}) {
    data.evidence = futureEvidence();
    change();
    data.round = fresh(paper());
    rebuild();
    render();
  }
  function answer(yes) {
    if (!action) return;
    const a = action;
    data.round.log.push({a,yes,q:model.values(state)[a],figure:row().id});
    state = model.update(state, a, yes, 0.25);
    paper().look = state.look;
    next();
    render();
    toast((yes ? '已采纳' : '未采用') + (action ? '，画布已切到下一份提案' : '，画布显示当前稿'));
  }
  function canvas() {
    const look = view === 'start' ? state.initial : view === 'offer' ? state.look ^ action : state.look;
    document.querySelectorAll('[data-view]').forEach(b => {
      b.disabled = b.dataset.view === 'offer' && !action;
      pressed(b, b.dataset.view === view);
    });
    const r = row();
    svg = AtlasExamples.draw(r.id, {...A.theme(look),label:paper().label});
    $('drawing').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    $('drawing').alt = r.title + '。' + r.caption;
    $('figNote').textContent = r.layout + '　·　' + (view === 'offer' ? '预览待审核修改' : view === 'start' ? '本轮初始画风' : '当前稿');
    $('figNote').title = r.caption;
  }
  function futureEvidence() {
    return data.round.log.length && state.possible && state.possible !== 255
      ? [...data.evidence,state.possible].slice(-128) : data.evidence;
  }
  function previewLearning() {
    const before = AtlasPersonal.estimate(data.evidence);
    const after = AtlasPersonal.estimate(futureEvidence());
    $('memory').replaceChildren();
    styles.forEach(([off,on],i) => {
      const mass = prior => prior.reduce((acc,p,t) => acc + (t & (1 << i) ? p : 0),0);
      const pct = p => Math.round(100 * p) + '%';
      const bar = el('div','','scale');
      const fill = el('i');
      const marker = el('span');
      fill.style.width = pct(mass(after));
      marker.style.left = pct(mass(before));
      bar.append(fill,marker);
      const line = el('div','','forecast');
      line.append(el('span',off),bar,el('span',on),el('b',pct(mass(before)) + ' → ' + pct(mass(after))));
      $('memory').append(line);
    });
    $('memoryNote').textContent = (data.evidence.length ? '起点基于已结束的有效反馈。' : '起点来自模拟人群。') +
      '数字表示右侧样式的估计概率，箭头后为计入本轮反馈的预估值。开始新一轮时重新训练，最多参考最近 128 轮。';
  }
  function preferences() {
    $('dimensions').replaceChildren();
    A.names.forEach((name,i) => {
      const bit = 1 << i, locked = Boolean(paper().lock & bit);
      const line = el('div','','dimension');
      const edit = el('button',style(i,state.look));
      edit.id = 'change-' + bit;
      edit.title = '切换为' + style(i,state.look ^ bit);
      edit.disabled = locked;
      if (!i) {
        const {primary,accent} = A.theme(state.look);
        for (const color of [accent,primary]) {
          const dot = el('i');
          dot.style.backgroundColor = color;
          edit.prepend(dot);
        }
      }
      edit.onclick = () => {
        restart(() => { paper().look ^= bit; });
        view = 'now'; canvas();
      };
      const lock = el('button',locked ? '已锁定' : '锁定');
      lock.id = 'lock-' + bit;
      lock.setAttribute('aria-label', (locked ? '解锁' : '锁定') + name);
      pressed(lock, locked);
      lock.onclick = () => restart(() => { paper().lock ^= bit; });
      line.append(el('span',name), edit, lock);
      $('dimensions').append(line);
    });
    $('recall').disabled = data.saved === null;
    $('feedback').textContent = '已学习 ' + data.evidence.length + ' 轮 · 本轮 ' + data.round.log.length + ' 次';
  }
  function suggestions() {
    const {log,ended} = data.round;
    $('step').textContent = action ? '第 ' + (log.length + 1) + ' / 3 次' : '本轮已结束';
    [...$('budget').children].forEach((bar,i) => {
      bar.className = i < log.length ? 'done' : action && i === log.length ? 'next' : '';
    });
    const box = $('advice');
    box.replaceChildren();
    if (action) {
      box.append(el('h3', '调整' + A.label(action)));
      A.names.forEach((_,i) => {
        if (!(action & (1 << i))) return;
        const diff = el('div','','diff');
        diff.append(el('span',style(i,state.look)),'→',el('span',style(i,state.look ^ action)));
        box.append(diff);
      });
      box.append(el('p', '这项提案会同步到同篇三张图。可切换「已采纳」查看修改前的版本。'));
    } else {
      const reason = ended ? '你选择了提前交稿。' : !state.possible ? '反馈无法用固定偏好解释，本轮不会用于下轮训练。'
        : !state.left ? '三次审核机会已用完。' : state.lock === 7 ? '三项样式都已锁定。'
        : '继续提案的预计净收益不高于停止。';
      box.append(el('h3','保留当前稿'),el('p',reason + '可下载 SVG 或开始新一轮。'));
    }
    $('reject').disabled = $('accept').disabled = $('stop').disabled = !action;
    $('undo').disabled = !log.length && !ended;
    $('undo').textContent = ended ? '↶ 撤销结束' : '↶ 撤销反馈';
    const q = model.values(state);
    $('ranking').replaceChildren();
    for (const a of A.actions(state).sort((a,b) => q[b]-q[a])) {
      const line = el('div','','line');
      line.append(el('span',A.label(a)),el('b',q[a].toFixed(3)));
      $('ranking').append(line);
    }
    $('rounds').replaceChildren();
    if (!log.length) $('rounds').append(el('p', '还没有审核记录。采纳或拒绝后，这里会记下每次决定。','hint'));
    log.forEach(({a,yes},i) => {
      const line = el('div','','line');
      line.append(el('span',(i+1) + '　' + A.label(a)),el('b',yes ? '采纳' : '不采用'),
        el('span','奖励 ' + A.reward(a,yes).toFixed(2)));
      $('rounds').append(line);
    });
  }
  function render() {
    $('paper').value = String(data.paper);
    $('term').value = paper().label;
    $('figures').replaceChildren();
    AtlasExamples.rows.slice(data.paper*3,data.paper*3+3).forEach((r,i) => {
      const button = el('button','图 ' + r.number + ' · ' + r.role);
      pressed(button, i === data.figure);
      button.onclick = () => { data.figure = i; render(); };
      $('figures').append(button);
    });
    canvas();
    preferences();
    suggestions();
    previewLearning();
    save();
  }
  function download(text, name, type) {
    const link = el('a');
    link.href = URL.createObjectURL(new Blob([text],{type}));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  $('paper').onchange = e => restart(() => {data.paper = Number(e.target.value); data.figure = 0;});
  $('term').oninput = e => { paper().label = e.target.value; canvas(); save(); };
  $('restart').onclick = () => restart();
  $('accept').onclick = () => answer(true);
  $('reject').onclick = () => answer(false);
  $('undo').onclick = () => {
    if (data.round.ended) data.round.ended = false;
    else data.round.log.pop();
    rebuild();
    render();
  };
  $('stop').onclick = () => { data.round.ended = true; next(); render(); };
  $('remember').onclick = () => { data.saved = state.look; save(); preferences(); toast('已记住当前稿的画风，不含待审核修改'); };
  $('recall').onclick = () => {
    restart(() => {
      const p = paper();
      p.look = (p.look & p.lock) | (data.saved & ~p.lock);
    });
    view = 'now'; canvas(); toast('已应用画风，保留锁定项');
  };
  $('forget').onclick = () => { $('resetDialog').returnValue = ''; $('resetDialog').showModal(); };
  $('resetDialog').onclose = () => {
    if ($('resetDialog').returnValue !== 'clear') return;
    let cleared = true;
    try { localStorage.removeItem(key); } catch { cleared = false; }
    data.saved = null;
    data.evidence = [];
    $('includeHistory').checked = false;
    data.round = fresh(paper());
    rebuild(); view = 'now'; render();
    toast(cleared ? '已清除反馈和默认画风，图稿保留' : '本页已重置，无法确认旧记录是否清除');
  };
  document.querySelectorAll('[data-view]').forEach(b => {
    b.onclick = () => { view = b.dataset.view; canvas(); };
  });
  $('guide').onclick = () => $('help').showModal();
  $('drawing').onclick = $('zoom').onclick = () => {
    $('lightbox').querySelector('img').src = $('drawing').src;
    $('lightbox').showModal();
  };
  $('svg').onclick = () => download(svg, row().id + '-' + view + '.svg', 'image/svg+xml;charset=utf-8');
  $('trace').onclick = () => {
    const trace = {
      version:1, seed:17, episodes:60000, reviewCost:A.cost, learningRate:0.25,
      ...($('includeHistory').checked ? {historyMasks:data.evidence, prior:AtlasPersonal.estimate(data.evidence)} : {}),
      ...data.round, final:state, pending:action, displayed:view, figure:row().id
    };
    download(JSON.stringify(trace,null,2), 'figureatlas-trace.json', 'application/json');
  };
  let galleryPromise,screen,explore,desk,visible,showcase;
  const designer=()=>desk??=AtlasDesk.init({namespace,download,toast,reviewTheme:()=>A.theme(paper().look)});
  function onPalette(colors){
    tab('desk');
    designer().apply(colors);
    window.scrollTo(0,0);
  }
  const getPreview=id=>document.getElementById('preview-'+id)?.textContent||'';
  async function gallery(){
    const library=JSON.parse($('library-data').textContent);
    const refs=AtlasReferences.map(r=>({
      arxiv:'',parts:[],note:'',decision:'',scope:'',auto:false,caption:'',
      ...r,bundled:!!document.getElementById('preview-'+r.id)
    }));
    const rows=[...(library?.rows||[]),...AtlasExamples.rows,...refs];
    if(library?.csv)rows.push(...AtlasCSV.parse(library.csv));
    const previous=personal&&location.protocol==='file:'&&location.pathname.includes('/FigureAtlas-0.6-')
      ?namespace.replace('/FigureAtlas-0.6-','/FigureAtlas-0.5-'):null;
    const store=await AtlasGallery.init($('gallery'),rows,{namespace,previous,onPalette,getPreview});
    if($('gallery').dataset.migrationFailed)toast('旧版选图记录未能读入，旧文件仍可使用');
    return store;
  }
  async function tab(name){
    visible=name;
    document.querySelectorAll('[data-tab]').forEach(b=>{
      const show=b.dataset.tab===name;
      pressed(b,show);
      $(b.dataset.tab).hidden=!show;
    });
    if(name==='studio'){
      if(!model){
        try{rebuild();}
        catch{data=defaults();rebuild();toast('旧改稿记录无效，改用练习稿');}
      }
      render();
    }else{
      $('storage').textContent=personal?'个人版 · 仅本机使用':'本机运行';
      $('storage').classList.remove('warn');
    }
    if(name==='showcase')showcase??=AtlasShowcase.init($('showcase'),{toast,download,go:tab});
    if(name==='papers')AtlasPaperDesk.init($('papers'),{toast,download});
    if(name==='desk')designer();
    if(name==='shelf'&&!$('shelf').children.length){
      AtlasCatalog.shelf($('shelf'),{download,insert:id=>{
        tab('desk');
        if(!designer().setIcon(id))toast('请检查当前图稿的输入');
        window.scrollTo(0,0);
      }});
    }
    if(['screen','gallery','explore','showcase'].includes(name)){
      try{
        const store=await(galleryPromise??=gallery().catch(e=>{galleryPromise=null;throw e;}));
        if(visible!==name)return;
        if(name==='showcase')showcase.refresh(store.rows());
        else if(name==='gallery')store.show();
        else{
          screen??=AtlasScreen.init($('screen'),{gallery:store,personal,download,toast,go:tab});
          screen.resume();
          if(name==='explore'){
            explore??=AtlasCatalog.explore($('explore'),{context:screen.context,download,apply:spec=>{
              tab('desk');
              if(!designer().loadDesign(spec))toast('无法读取该稿');
              window.scrollTo(0,0);
            }});
            explore();
          }
        }
      }catch(error){toast('读取本地图库失败，请重试。'+error.message);console.error(error);}
    }
    if(name==='research')AtlasResearch.init();
  }
  $('open-shelf').onclick=()=>{tab('shelf');window.scrollTo(0,0);};
  document.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => tab(b.dataset.tab); });
  try {
    const stored = localStorage.getItem(key);
    if (stored) data = restore(stored);
  } catch {
    data = defaults();
    toast('本机记录无法加载，已启用默认示例');
  }
  if (personal) $('boundaries').textContent = '个人图库 · 仅供本机使用';
  const initialTab=location.hash.slice(1);
  if(['studio','research','advanced'].includes(initialTab)){
    for(const name of ['studio','research'])document.querySelector('[data-tab="'+name+'"]').hidden=false;
  }
  tab([...document.querySelectorAll('[data-tab]')].some(b=>b.dataset.tab===initialTab)?initialTab:personal||initialTab==='advanced'?'screen':'showcase');
})();
