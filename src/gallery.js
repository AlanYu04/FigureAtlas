(() => {
  'use strict';

  const statuses = { keep: '手选', skip: '跳过', later: '待定', auto: '代选', '': '未选' };
  const partNames = ['构图', '配色', '图标', '线条', '字体'];
  const pageSize = 8;
  const tags = value => String(value || '').split(/[、,，;；]/).map(x => x.trim()).filter(Boolean);
  const palette = row => (row.colors || '').split(/\s+/).filter(c => /^#[\da-f]{6}$/i.test(c)).slice(0, 4);
  const bank = row => /^\d+$/.test(row.rank) && Number(row.rank) > 0;
  const safeImage = value => /^data:image\/(?:jpeg|png|webp);base64,/i.test(value) ? value : '';
  const filters = ['queue', 'role', 'layout', 'chart', 'tone', 'status'];

  function paperKey(row) {
    const demo = /^demo-(transit|library)-\d+$/.exec(row.id);
    if (demo) return 'demo:' + demo[1];
    if (row.arxiv) return 'arxiv:' + row.arxiv.replace(/v\d+$/i, '');
    if (row.source) return 'source:' + row.source.split('#')[0];
    return 'title:' + row.title.trim().toLowerCase();
  }

  // Only the fixed layout is parsed as markup. All imported content is plain text.
  const layout = `
    <div class="ga-bar">
      <div><h2>选图表</h2><span id="ga-count"></span></div>
      <label><input id="ga-auto" type="checkbox"> 启用代选</label>
      <button id="ga-import">导入 CSV</button><input id="ga-file" type="file" accept=".csv,text/csv" hidden>
      <button id="ga-export">导出筛选结果</button>
      <button id="ga-all">导出全部 CSV</button>
    </div>
    <div class="ga-filters">
      <input id="ga-q" type="search" aria-label="搜索选图表" placeholder="搜索题名、会议、字体、备注…">
      <select id="ga-queue" aria-label="图片队列">
        <option value="bank">风格库</option><option value="extra">扩充候选</option><option value="sample">字体核对</option>
        <option value="images">有图预览</option><option value="metadata">待补图</option>
        <option value="pilot">首批试筛</option><option value="all">全部记录</option>
      </select>
      <select id="ga-role" aria-label="筛选主副用途"></select>
      <select id="ga-layout" aria-label="筛选构图"></select>
      <select id="ga-chart" aria-label="筛选图形"></select>
      <select id="ga-tone" aria-label="筛选色调"></select>
      <select id="ga-status" aria-label="筛选选择状态">
        <option value="all">全部状态</option><option value="selected">全部精选</option>
        <option value="keep">只看手选</option><option value="auto">只看代选</option>
        <option value="skip">已跳过</option><option value="later">待定</option><option value="new">未选</option>
      </select>
      <button id="ga-reset">重置筛选</button>
    </div>
    <div class="ga-info"><button id="ga-return" hidden>← 返回原筛选</button><span role="status" id="ga-feedback"></span><span id="ga-storage"></span></div>
    <div id="ga-empty" class="ga-box" hidden>当前条件下没有记录。试试「重置筛选」或导入新的 CSV。</div>
    <div id="ga-work">
      <div class="ga-editor">
        <div class="ga-box ga-main">
          <div class="ga-row">
            <span id="ga-position"></span>
            <button id="ga-related" hidden>只看同篇</button>
            <button id="ga-prev">上一张</button><button id="ga-next">下一张</button>
          </div>
          <button id="ga-preview" aria-label="查看大图" title="查看大图"><img id="ga-image" alt=""></button>
          <div id="ga-placeholder" hidden>只有论文信息，请查看原文后补图。</div>
          <div class="ga-row">
            <span id="ga-source"></span>
            <button id="ga-add">补充本地图</button>
            <input type="file" id="ga-photo" accept="image/jpeg,image/png,image/webp" hidden>
          </div>
          <div class="ga-row" id="ga-colors" hidden>
            <div id="ga-swatches"></div><button id="ga-use">用这组配色</button>
          </div>
          <div id="ga-evidence"><div id="ga-font"></div><div id="ga-basis"></div></div>
          <details id="ga-hint"><summary>图注与线索</summary><p></p></details>
        </div>
        <div class="ga-box ga-review">
          <div class="ga-row"><span id="ga-ref"></span><strong id="ga-badge"></strong></div>
          <h3 id="ga-name"></h3><div id="ga-tags"></div>
          <div class="ga-fields">
            <label>主用途<select id="ga-kind"></select></label>
            <label>图号<input type="text" id="ga-num" maxlength="32" placeholder="如 2b"></label>
          </div>
          <details id="ga-reclass"><summary>修正分类</summary>
            <label>副用途<input id="ga-also" maxlength="150" list="ga-roles" placeholder="如 动机、方法"></label>
            <label>构图<input id="ga-shape" maxlength="150" list="ga-layouts" placeholder="如 分阶段"></label>
            <label>图形<input id="ga-graphs" maxlength="150" list="ga-charts" placeholder="如 柱状图、折线图"></label>
            <datalist id="ga-roles"></datalist><datalist id="ga-layouts"></datalist><datalist id="ga-charts"></datalist>
            <button id="ga-correct">保存分类</button>
          </details>
          <fieldset><legend>想借鉴的部分</legend><div id="ga-parts"></div></fieldset>
          <label>备注<textarea id="ga-note" rows="2" placeholder="例如：只借鉴双路分栏，箭头再细一点"></textarea></label>
          <div class="ga-row ga-choices">
            <button data-choice="keep" class="primary">精选</button><button data-choice="skip">跳过</button>
            <button data-choice="later">待定</button><button data-choice="">清除手选</button>
          </div>
          <label><input type="checkbox" id="ga-advance"> 选择后自动看下一张</label>
        </div>
      </div>
      <div class="ga-box ga-list">
        <div class="ga-row"><strong id="ga-total"></strong>
          <button id="ga-back">上一页</button><span id="ga-page"></span><button id="ga-forward">下一页</button>
        </div>
        <div id="ga-rows"></div>
      </div>
    </div>
    <p class="ga-help">导入按记录 ID 去重，重复项保留原有选择。CSV 保存文字和选图记录，不含本地图片。代选可随时关闭，手选优先。用途同时检索主用途和副用途。分类依据保留初始判断，预览图取色可能受照片、压缩与背景影响。</p>
    <dialog id="ga-dialog" aria-label="原图预览"><button id="ga-close">关闭大图</button><img alt=""></dialog>
  `;

  function link(text, href) {
    const a = document.createElement('a');
    a.textContent = text;
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }

  async function init(root, rows = [], { namespace = 'default', previous, onPalette, getPreview } = {}) {
    const { AtlasExamples, AtlasStore, AtlasCSV } = globalThis;
    const exampleImages = new Map(AtlasExamples.rows.map(r =>
      [r.id, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(AtlasExamples.draw(r.id))]));
    const items = new Map((rows.length ? rows : AtlasExamples.rows).map(r => [r.id,
      exampleImages.has(r.id) ? {
        colors: '#184876 #087966', tone: '冷色', font: 'Arial / PingFang SC / Microsoft YaHei',
        chart: r.id === 'demo-transit-3' ? '柱状图' : '', ...r,
      } : { ...r }]));
    let related = null;
    const papers = new Map();
    let db, auto = true, advance = false, selected, filtered = [], index = 0;
    let order = items.size;
    let saved = {}, screening = {};
    root.textContent = '正在读取本机选图记录…';
    try {
      db = await AtlasStore.open('gallery-' + namespace);
      let data = await db.load();
      if (previous && !data.rows.length && !Object.keys(data.settings).length &&
          typeof indexedDB.databases === 'function') {
        // Only read the immediately preceding personal edition in this same folder.
        try {
          const oldName='gallery-'+previous;
          if ((await indexedDB.databases()).some(x=>x.name==='FigureAtlas:'+oldName)) {
            const old=await AtlasStore.open(oldName);
            try {
              const savedData=await old.load();
              if (savedData.rows.length || Object.keys(savedData.settings).length) {
                await db.save(savedData.rows,savedData.settings);
                data=savedData;
              }
            } finally { old.close(); }
          }
        } catch { root.dataset.migrationFailed='true'; }
      }
      saved = data.settings;
      if (saved.screening?.version === 1) screening = saved.screening;
      auto = saved.auto !== false;
      advance = !!saved.advance;
      for (const row of data.rows.sort((a, b) => a.order - b.order)) {
        items.set(row.id, { ...items.get(row.id), ...row });
        order = Math.max(order, (row.order ?? 0) + 1);
      }
    } catch { db = null; }

    root.innerHTML = layout;
    const get = id => root.querySelector('#ga-' + id);
    const decision = row => AtlasStore.decision(row, auto);
    // Filtering must never decode a library of embedded images.
    const hasImage = row => row.bundled === true || exampleImages.has(row.id) || !!safeImage(row.image);
    const image = row => exampleImages.get(row.id) || safeImage(row.image) ||
      (row.bundled === true ? safeImage(getPreview?.(row.id)) : '');
    const state = () => ({ screening, auto, advance, id: selected?.id, queue: related?.prior.queue || get('queue').value });
    const message = text => { get('feedback').textContent = text; };
    const storage = () => {
      get('storage').textContent = db ? '本机保存' : '仅本次页面有效，请导出 CSV 留档，重复 ID 不覆盖';
      get('storage').classList.toggle('ga-warn', !db);
    };
    storage();

    let pending = 0;
    function warnWhileSaving(event) {
      event.preventDefault();
      event.returnValue = true;
    }
    async function save(changes = []) {
      if (!db) return;
      get('storage').textContent = '保存中…';
      if (!pending++) window.addEventListener('beforeunload', warnWhileSaving);
      try { await db.save(changes, state()); }
      catch { db = null; }
      finally {
        if (!--pending) {
          window.removeEventListener('beforeunload', warnWhileSaving);
          storage();
        }
      }
    }

    function options() {
      const roles = new Set(['宣传首图', '动机', '方法', '定量实验', '定性实验', '实验']);
      const layouts = new Set(['对照', '分阶段', '并行分支', '循环', '矩阵', '层级', '单图']);
      const charts = new Set(['柱状图', '折线图', '饼图', '环形图', '多层环形图', '散点图', '雷达图', '热力图']);
      const tones = new Set();
      const batches = new Set();
      let ranked = 0;
      papers.clear();
      for (const row of items.values()) {
        const key = paperKey(row);
        papers.set(key, (papers.get(key) || 0) + 1);
        if (bank(row)) ranked++;
        if (row.batch) batches.add(row.batch);
        if (row.role) roles.add(row.role);
        if (row.collection) roles.add(row.collection);
        for (const name of tags(row.also)) roles.add(name);
        if (row.layout) layouts.add(row.layout);
        for (const name of tags(row.chart)) charts.add(name);
        if (row.tone) tones.add(row.tone);
      }
      function populate(id, label, values, datalist) {
        const select = get(id);
        const prior = select.value;
        select.replaceChildren(new Option(label, ''), new Option('待标注', '?'));
        if (datalist) get(datalist).replaceChildren();
        for (const value of values) {
          select.add(new Option(value, value));
          if (datalist) get(datalist).append(new Option(value, value));
        }
        select.value = values.has(prior) || prior === '?' ? prior : '';
      }
      populate('role', '全部用途', roles, 'roles');
      populate('layout', '全部构图', layouts, 'layouts');
      populate('chart', '全部图形', charts, 'charts');
      populate('tone', '全部色调', tones);
      get('kind').replaceChildren(new Option('待标注', ''));
      for (const role of roles) get('kind').add(new Option(role, role));
      const available = { bank: ranked, extra: batches.has('扩充候选'), sample: batches.has('字体核对') };
      for (const option of get('queue').options) {
        if (Object.hasOwn(available,option.value)) option.hidden = !available[option.value];
        if (option.value === 'bank') option.textContent = '风格库 · ' + ranked;
      }
    }

    function materials(row) {
      const swatches = get('swatches');
      swatches.replaceChildren();
      const colors = palette(row);
      for (const color of colors) {
        const chip = document.createElement('span');
        const dot = document.createElement('i');
        dot.style.backgroundColor = color;
        chip.append(dot, color);
        swatches.append(chip);
      }
      get('colors').hidden = !colors.length;
      get('use').hidden = typeof onPalette !== 'function';
      get('font').textContent = row.font ? '字体 · ' + row.font : '';
      const evidence = [row.confidence && '初标置信度 ' + row.confidence, row.basis].filter(Boolean);
      get('basis').textContent = evidence.join('　');
      get('evidence').hidden = !row.font && !evidence.length;
      const n = papers.get(paperKey(row));
      get('related').hidden = n < 2 || !!related;
      get('related').textContent = '同篇 ' + n + ' 条';
    }

    function showParts(row) {
      const box = get('parts');
      box.replaceChildren();
      for (const part of new Set([...partNames, ...(row.parts || [])])) {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.value = part;
        input.checked = row.parts?.includes(part) || false;
        input.onchange = () => {
          row.parts = Array.from(box.querySelectorAll('input:checked'), el => el.value);
          save([row]);
        };
        label.append(input, ' ' + part);
        box.append(label);
      }
    }

    function detail(row) {
      get('name').textContent = row.title;
      get('name').scrollTop = 0;
      get('tags').textContent = [row.collection && '快筛归类 ' + row.collection, row.also && '兼作' + row.also, row.layout, row.chart, row.tone].filter(Boolean).join(' · ');
      get('ref').textContent = [bank(row) && '#' + row.rank, row.batch, row.venue, row.year,
        row.page && '第 ' + row.page + ' 页'].filter(Boolean).join(' · ');
      get('also').value = row.also || '';
      get('shape').value = row.layout || '';
      get('graphs').value = row.chart || '';
      materials(row);
      get('badge').textContent = statuses[decision(row)];
      get('kind').value = row.role || '';
      get('num').value = row.number || '';
      get('note').value = row.note || '';
      get('hint').hidden = !row.caption;
      get('hint').querySelector('p').textContent = row.caption || '';
      get('source').replaceChildren();
      if (/^https?:\/\//i.test(row.source)) get('source').append(link('论文出处 ↗', row.source));
      if (row.arxiv) get('source').append(link('arXiv ↗', 'https://arxiv.org/abs/' + row.arxiv));
      if (exampleImages.has(row.id)) get('source').textContent = 'FigureAtlas 原创示例';
      const url = image(row);
      get('preview').hidden = !url;
      get('placeholder').hidden = !!url;
      if (url) {
        get('image').src = url;
        get('image').alt = row.title;
      } else get('image').removeAttribute('src');
      get('add').hidden = !!url;
      showParts(row);
      for (const button of root.querySelectorAll('[data-choice]')) {
        const choice = button.dataset.choice;
        button.setAttribute('aria-pressed', String(!!choice && choice === row.decision));
        button.disabled = !choice && !row.decision;
      }
    }

    function list() {
      const start = Math.floor(index / pageSize) * pageSize;
      get('page').textContent = (start / pageSize + 1) + ' / ' + Math.ceil(filtered.length / pageSize);
      get('back').disabled = !start;
      get('forward').disabled = start + pageSize >= filtered.length;
      get('total').textContent = '筛选结果 · ' + filtered.length;
      get('rows').replaceChildren();
      filtered.slice(start, start + pageSize).forEach((row, offset) => {
        const button = document.createElement('button');
        button.className = 'ga-item';
        button.setAttribute('aria-current', String(row === selected));
        const preview = document.createElement('span');
        const url = image(row);
        if (url) {
          const img = document.createElement('img');
          img.src = url;
          img.alt = '';
          preview.append(img);
        } else preview.textContent = '待补图';
        button.append(preview);
        for (const text of [row.title, [row.venue, row.year, row.number && '图 ' + row.number].filter(Boolean).join(' '),
          [row.role || '待标注', row.chart || row.layout].filter(Boolean).join(' · '), statuses[decision(row)]]) {
          const span = document.createElement('span');
          span.textContent = text;
          button.append(span);
        }
        button.onclick = () => {
          select(start + offset);
          get('work').scrollIntoView({ block: 'start' });
        };
        get('rows').append(button);
      });
    }

    function select(position, remember = true) {
      index = Math.min(Math.max(position, 0), filtered.length - 1);
      selected = filtered[index];
      get('work').hidden = !selected;
      get('empty').hidden = !!selected;
      get('export').disabled = !selected;
      if (!selected) get('total').textContent = '筛选结果 · 0';
      if (selected) {
        get('position').textContent = (index + 1) + ' / ' + filtered.length;
        get('prev').disabled = index === 0;
        get('next').disabled = index === filtered.length - 1;
        detail(selected);
        list();
      }
      if (remember) save();
    }

    function refresh(prefer, fallback = 0) {
      const query = get('q').value.trim().toLowerCase();
      const role = get('role').value;
      const arrangement = get('layout').value;
      const chart = get('chart').value;
      const tone = get('tone').value;
      const status = get('status').value;
      const queue = get('queue').value;
      let manual = 0, suggested = 0, previews = 0;
      filtered = [];
      for (const row of items.values()) {
        const choice = decision(row);
        const preview = hasImage(row);
        if (choice === 'keep') manual++;
        if (choice === 'auto') suggested++;
        if (preview) previews++;
        if (related && paperKey(row) !== related.key) continue;
        if ((queue === 'images' && !preview) || (queue === 'metadata' && preview) ||
          (queue === 'bank' && !bank(row)) || (queue === 'extra' && row.batch !== '扩充候选') ||
          (queue === 'sample' && row.batch !== '字体核对') ||
          (queue === 'pilot' && row.batch !== '小样本试筛')) continue;
        if (role && (role === '?' ? row.role || row.also || row.collection : row.role !== role && row.collection !== role && !tags(row.also).includes(role))) continue;
        if (arrangement && (arrangement === '?' ? row.layout : row.layout !== arrangement)) continue;
        if (chart && (chart === '?' ? row.chart : !tags(row.chart).includes(chart))) continue;
        if (tone && (tone === '?' ? row.tone : row.tone !== tone)) continue;
        if (status === 'selected' && !['keep', 'auto'].includes(choice)) continue;
        if (status === 'new' && choice) continue;
        if (status in statuses && choice !== status) continue;
        if (query && ![row.title, row.layout, row.venue, row.year, row.note, row.arxiv, row.caption,
          row.role, row.also, row.chart, row.colors, row.tone, row.basis, row.font, row.batch]
          .some(v => v && String(v).toLowerCase().includes(query))) continue;
        filtered.push(row);
      }
      if (queue === 'bank') filtered.sort((a,b) => Number(a.rank) - Number(b.rank));
      get('return').hidden = !related;
      get('count').textContent = items.size + ' 条 · ' + previews + ' 张图 · 手选 ' + manual + ' · 代选 ' + suggested;
      const preferred = filtered.findIndex(r => r.id === prefer);
      select(preferred < 0 ? fallback : preferred, false);
    }

    function reset(queue = 'all', id) {
      get('q').value = '';
      for (const id of filters) get(id).value = '';
      get('status').value = 'all';
      get('queue').value = queue;
      refresh(id);
    }

    get('auto').checked = auto;
    get('advance').checked = advance;
    get('q').oninput = () => refresh();
    for (const id of filters) get(id).onchange = () => {
      if (id === 'queue') related = null;
      refresh();
      save();
    };
    get('reset').onclick = () => { related = null; reset(); save(); };
    get('related').onclick = () => {
      const prior = Object.fromEntries([...filters,'q'].map(id => [id, get(id).value]));
      related = { key: paperKey(selected), prior, id: selected.id };
      reset('all', selected.id);
    };
    get('return').onclick = () => {
      const { prior, id } = related;
      related = null;
      for (const [name,value] of Object.entries(prior)) get(name).value = value;
      refresh(id);
      save();
    };
    get('use').onclick = () => {
      const colors = palette(selected);
      if (colors.length) onPalette?.(colors);
    };
    get('correct').onclick = () => {
      const row = selected;
      row.also = [...new Set(tags(get('also').value))].filter(v => v !== row.role).join('、');
      row.layout = get('shape').value.trim();
      row.chart = [...new Set(tags(get('graphs').value))].join('、');
      get('reclass').open = false;
      options();
      refresh(row.id,index);
      save([row]);
      message('分类已更新，初标依据保留供核对。');
    };
    get('auto').onchange = () => {
      auto = get('auto').checked;
      refresh(selected?.id);
      save();
      message(auto ? '已启用代选，手动决定优先。' : '已关闭代选，手动决定不变。');
    };
    get('advance').onchange = () => { advance = get('advance').checked; save(); };
    get('prev').onclick = () => select(index - 1);
    get('next').onclick = () => select(index + 1);
    get('back').onclick = () => select(Math.floor(index / pageSize) * pageSize - pageSize);
    get('forward').onclick = () => select(Math.floor(index / pageSize) * pageSize + pageSize);
    get('note').oninput = event => {
      selected.note = event.target.value;
      save([selected]);
    };
    get('num').oninput = event => {
      selected.number = event.target.value;
      list();
      save([selected]);
    };
    function forgetVote(row) {
      const pool = Number(row.rank)>0 ? 'bank' : 'uploads';
      for (const round of screening[pool]?.rounds || []) {
        round.votes = round.votes.filter(v => v.id !== row.id);
      }
      for (const track of Object.values(screening.collections?.[pool]?.tracks || {})) {
        track.history = track.history.filter(v => v.id !== row.id);
        track.later = track.later.filter(id => id !== row.id);
      }
    }
    get('kind').onchange = event => {
      const row = selected;
      forgetVote(row);
      row.role = event.target.value;
      delete row.collection;
      row.also = tags(row.also).filter(v => v !== row.role).join('、');
      refresh(row.id, index);
      save([row]);
    };
    for (const button of root.querySelectorAll('[data-choice]')) {
      button.onclick = () => {
        const row = selected;
        forgetVote(row);
        row.decision = button.dataset.choice;
        if (!row.decision || row.decision === 'later') delete row.collection;
        const next = advance && row.decision ? filtered[index + 1] : null;
        refresh(next?.id || row.id, index);
        save([row]);
        message(row.decision ? '已标为' + statuses[row.decision] : '已清除手选。');
      };
    }

    get('preview').onclick = () => {
      const dialog = get('dialog');
      dialog.querySelector('img').src = image(selected);
      dialog.querySelector('img').alt = selected.title;
      dialog.showModal();
    };
    get('close').onclick = () => get('dialog').close();

    get('add').onclick = () => get('photo').click();
    get('photo').onchange = async () => {
      const file = get('photo').files[0];
      const row = selected;
      get('photo').value = '';
      if (!file || !row) return;
      if (!['image/jpeg', 'image/webp', 'image/png'].includes(file.type) || file.size > 5 * 1024 ** 2) {
        return message('请使用 5 MB 以内的 PNG、JPEG 或 WebP 图片。');
      }
      try {
        const data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const info = await AtlasVisual.inspect(data);
        row.image = data;
        row.visual = info.visual;
        for(const k of ['width','height','whitespace'])row[k]=info[k];
        if (!row.colors) row.colors = info.colors;
        related = null;
        reset('images', row.id);
        save([row]);
        message('已补图，图片仅保存在当前浏览器中。');
      } catch { message('无法读取此图片，请检查文件。'); }
    };

    get('import').onclick = () => get('file').click();
    get('file').onchange = async () => {
      const file = get('file').files[0];
      get('file').value = '';
      if (!file) return;
      try {
        if (file.size > 32 * 1024 ** 2) throw Error('请拆分为每份不超过 32 MB 的 CSV');
        const incoming = AtlasCSV.parse(await file.text());
        const { added, skipped } = AtlasStore.merge(items, incoming);
        for (const row of added) {
          row.order = order++;
          items.set(row.id, row);
        }
        if (added.length) {
          related = null;
          options();
          reset('all', added[0].id);
          await save(added);
        }
        message('新增 ' + added.length + ' 条，跳过重复 ' + skipped + ' 条。');
      } catch (error) { message(error.message); }
    };

    function download(records, name) {
      const blob = new Blob([AtlasCSV.serialize(records)], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    }
    get('export').onclick = () => {
      refresh(selected?.id, index);
      if (!filtered.length) return message('没有符合当前筛选条件的记录。');
      download(filtered, 'FigureAtlas-selection.csv');
    };
    get('all').onclick = () => download(items.values(), 'FigureAtlas-all.csv');

    options();
    const all = Array.from(items.values());
    const defaultQueue = all.some(bank) ? 'bank' : all.some(hasImage) ? 'images' : 'all';
    const savedQueue = Array.from(get('queue').options).find(o => !o.hidden && o.value === saved.queue);
    reset(savedQueue?.value || defaultQueue, saved.id);
    let stale = false;
    return {
      rows: () => [...items.values()].filter(hasImage), image,
      sessions: Object.assign(screening, {version:1}),
      storage: () => !!db,
      sync(changed = []) {
        // One IndexedDB transaction for the picture decision and the resume point.
        stale = true;
        return save(changed);
      },
      addPhotos(newRows) {
        const {added} = AtlasStore.merge(items,newRows);
        for(const row of added){
          row.order = order++;
          items.set(row.id,row);
        }
        if(added.length){ stale = true; options(); }
        return added;
      },
      show(id) {
        if (id) { related = null; reset('all', id); }
        else if (stale) refresh(selected?.id, index);
        stale = false;
      }
    };
  }

  globalThis.AtlasGallery = { init };
})();
