/* Original, fictional examples. Each figure exports real text and named SVG groups. */
(() => {
  'use strict';

  const ink = '#1d3043', secondary = '#4e6374', line = '#cfdae3', warm = '#ab4818';
  const examples = [
    ['transit', '1', '首班和末班，为什么只答对一题？', '动机', '共享输入 · 双路对照',
      '两种方法读同一张时刻表。把证据、处理方式和结果横向对齐，读者能定位错误发生在哪一步。', transitComparison],
    ['transit', '2', '从问题中定位一条证据', '方法', '三阶段 · 重点标注',
      '把问题切成词组，标出与表格中完全相同的字段。相同颜色和底纹表示同一条证据。', transitPipeline],
    ['transit', '3', '同义改写如何影响答对比例？', '定量实验', '分组条形图 · 直接标注',
      '两组题数不同，使用相同的百分比刻度并在条形外注明分子与分母。比例只针对这三道演示题。', transitChart],
    ['library', '1', '同一时间，两种问法', '定性实验', '样本矩阵 · 逐项核对',
      '同一列始终对应同一项证据。把中间输出和标准答案一起展示，区分没有命中与返回错误时间。', libraryCases],
    ['library', '2', '增加一条同义词规则', '方法', '并行消融 · 对齐操作',
      '两路共享资料与读出规则，只改变是否把“关门”映射到“闭馆”。不引入额外的反馈回路。', libraryAblation],
    ['library', '3', '一条规则修复了哪道题？', '定量实验', '成对比较 · 逐题标记',
      '把正确与失败逐题展开，避免总分掩盖仍未解决的问题。“开门”仍未映射到“开馆”。', libraryScores],
  ];

  const rows = examples.map(([paper, number, title, role, layout, caption]) => ({
    id: 'demo-' + paper + '-' + number, title, role, layout, caption, number,
    venue: '原创示例', year: '', source: '', page: '', batch: '示例', arxiv: '',
    decision: '', parts: [], note: '', scope: '', auto: false,
  }));

  function escapeText(value) {
    return String(value).replace(/[\u0000-\u001f\u007f-\u009f\ufffe\uffff]/g, ' ')
      .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  }

  const group = (id, children) => `<g id="${id}">${children}</g>`;
  const text = (x, y, value, size = 17, color = ink, bold = 500, align = 'middle') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${bold}" text-anchor="${align}">${escapeText(value)}</text>`;
  const dot = (x, y, radius, color) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}"/>`;
  const stroke = (d, color = line, width = 1.5) =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

  function draw(id, options = {}) {
    const i = rows.findIndex(row => row.id === id);
    if (i < 0) throw new RangeError('未找到示例图');
    const row = rows[i];
    const { primary = '#184876', accent = '#087966', label = '', radius = 10, weight = 2 } = options;
    const color = (value, fallback) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
    const a = color(primary, '#184876'), b = color(accent, '#087966');
    const r = Number.isFinite(+radius) ? Math.min(24, Math.max(0, +radius)) : 10;
    const w = Number.isFinite(+weight) ? Math.min(5, Math.max(1, +weight)) : 2;
    const chars = Array.from(String(label).trim().toWellFormed() || '字段匹配');
    const name = chars.length > 10 ? chars.slice(0, 9).join('') + '…' : chars.join('');
    const method = (x, y, width, color = b, size = 20) =>
      text(x, y, name, Math.min(size, Math.floor(width / Array.from(name).length)), color, 700);
    const box = (x, y, width, height, fill = '#fff', border = 'none', opacity = 1) =>
      `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${r}" fill="${fill}" fill-opacity="${opacity}" stroke="${border}" stroke-width="${w * .65}"/>`;
    const arrow = (key, path, x, y, color) =>
      group(key, stroke(path, color, w) + stroke(`M${x-8} ${y-6}l8 6-8 6`, color, w));
    const theme = { a, b, w, method, box, arrow };
    const header = group('figure-heading',
      box(18, 15, 7, 25, b) + text(37, 35, row.title, 22, ink, 700, 'start') +
      text(781, 34, row.role + '    /    图 ' + row.number, 15, secondary, 600, 'end') + stroke('M18 54H782'));
    const [body, note] = examples[i][6](theme);
    const footer = group('legend',
      stroke('M18 355H782') + text(20, 382, note, 15, secondary, 500, 'start') +
      text(780, 382, '虚构数据 · 仅作演示', 14, secondary, 500, 'end'));
    return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 800 400" role="img" font-family="Arial, PingFang SC, Microsoft YaHei, sans-serif"><title>${row.title}</title><desc>${row.caption}</desc><rect id="background" width="800" height="400" fill="white"/>${header}${body}${footer}</svg>`;
  }

  function transitComparison({ a, b, w, method, box, arrow }) {
    const bus = group('bus-icon',
      box(39, 138, 69, 54, a) + box(45, 147, 57, 20, '#fff') +
      stroke('M74 148V166', a, w) + dot(51, 180, 4, '#fff') + dot(96, 180, 4, '#fff') +
      stroke('M51 192v5M96 192v5', a, 7));
    const source = group('timetable',
      box(19, 115, 222, 183, '#f5f8fc', line) + bus +
      text(168, 159, '滨河线', 22, ink, 700) + text(168, 185, '发车时刻', 16, secondary) +
      stroke('M36 212H224') +
      text(71, 243, '首班') + text(171, 243, '06:30', 22, a, 700) +
      text(71, 278, '末班') + text(171, 278, '21:40', 22, b, 700));
    const question = group('question', text(130, 93, '末班车几点发车？', 20, ink, 700));
    const branches = [a, b].map((color, j) => {
      const y = 136 + j * 143;
      const key = j ? 'retrieval' : 'baseline';
      const mark = j ? 'M697 269l5 5 9-11' : 'M697 120l12 12m0-12-12 12';
      return group(key,
        arrow('input-to-' + key, `M241 206H276V${y}H311`, 311, y, color) +
        group(key + '-operation', box(319, y - 51, 205, 102, color, color, .06) +
          (j ? method(421, y - 7, 184) : text(421, y - 7, '只取首条', 20, color, 700)) +
          text(421, y + 26, j ? '提取「末班」' : '保留「首班」', 17)) +
        arrow(key + '-to-output', `M525 ${y}H579`, 579, y, color) +
        group(key + '-output', box(588, y - 51, 192, 102, '#fff', line) +
          text(649, y, j ? '21:40' : '06:30', 27, color, 700) +
          stroke(mark, j ? b : warm, Math.max(2.5, w)) +
          text(741, y - 4, j ? '正确' : '错误', 16, j ? b : warm, 700) +
          text(684, y + 28, j ? '取到目标字段' : '丢失末班信息', 16, secondary)));
    }).join('');
    return [question + source + branches, '首班问题两路均回答 06:30。图中展示产生分歧的末班问题。'];
  }

  function transitPipeline({ a, b, w, method, box, arrow }) {
    const labels = [
      group('read-query', text(120, 100, '①  读取问题', 18, a, 700) +
        box(20, 129, 202, 144, a, 'none', .06) + box(37, 159, 50, 36, b, 'none', .14) +
        text(62, 184, '末班', 19, b, 700) + text(144, 184, '车几点发车?', 18) +
        text(121, 243, '关键词「末班」', 16, secondary)),
      group('lookup', text(333, 100, '②', 18, b, 700) + method(424, 100, 153, b, 18) +
        box(283, 129, 234, 144, '#fff', line) + text(348, 175, '首班', 18, secondary) +
        text(455, 175, '06:30', 19, secondary) + box(295, 197, 210, 58, b, b, .08) +
        text(348, 233, '末班', 20, b, 700) + text(455, 233, '21:40', 22, b, 700)),
      group('readout', text(680, 100, '③  读出时间', 18, b, 700) +
        box(579, 129, 201, 144, b, 'none', .07) + dot(680, 182, 31, '#fff') +
        stroke('M680 154a28 28 0 1 1-.01 0M680 182l-16-6M680 182l-19 11', b, w) +
        text(680, 251, '21:40', 26, b, 700)),
    ];
    return [labels.join('') + arrow('query-to-lookup', 'M222 202H276', 276, 202, a) +
      arrow('lookup-to-readout', 'M517 226H572', 572, 226, b) +
      group('lookup-rule', dot(205, 316, 5, b) + text(412, 322, '同色底纹标出完整命中的字段和对应时间。', 18)),
    '匹配规则只查找原词。没有命中时，不返回时间。'];
  }

  function transitChart({ a, b, w, method, box }) {
    const key = group('series',
      dot(256, 88, 6, a) + text(313, 94, '只取首条', 17, a, 700) +
      dot(421, 88, 6, b) + method(510, 94, 148, b, 17));
    let bars = '';
    for (const [j, n] of [2, 3].entries()) {
      const top = 125 + j * 103;
      const name = j ? 'with-paraphrase' : 'original';
      const pair = [a, b].map((color, i) => {
        const rate = (i + 1) / n;
        const y = top + i * 36;
        return group(name + (i ? '-retrieval' : '-baseline'),
          box(177, y, 455 * rate, 24, color) +
          text(188 + 455 * rate, y + 19, `${Math.round(100 * rate)}%  (${i + 1}/${n})`, 17, color, 700, 'start'));
      });
      bars += group(name, text(148, top + 36, j ? '加入改写题' : '原始两题', 18, ink, 600, 'end') + pair.join(''));
    }
    const grid = [0, .5, 1].map(rate => {
      const x = 177 + 455 * rate;
      return stroke(`M${x} 114V303`,line,w) + text(x, 327, rate * 100 + '%', 15, secondary);
    });
    return [key + group('axis', grid.join('') + text(706, 327, '答对比例', 15, secondary)) + bars,
      '新增问题“最晚一班几点发车？”未出现「末班」，两种方法均答错。'];
  }

  function libraryCases({ a, b, w, method, box }) {
    const source = group('evidence', box(19, 73, 762, 50, a, 'none', .06) +
      text(42, 105, '图书馆开放时间', 18, a, 700, 'start') +
      text(404, 105, '开馆　08:00', 18, ink, 650) + text(649, 105, '闭馆　20:30', 18, ink, 650));
    const heading = group('columns', text(135, 162, '提问', 17, secondary) + method(339, 162, 158, b, 17) +
      text(515, 162, '返回值', 17, secondary) + text(690, 162, '标准答案', 17, secondary) + stroke('M19 174H781',line,w));
    const outputs = ['闭馆', '关门'].map((word, i) => {
      const y = 211 + i * 81, color = i ? warm : b;
      return group(i ? 'paraphrase' : 'literal', box(19, y - 34, 762, 67, color, 'none', .055) +
        text(135, y + 7, '几点' + word + '？', 20, ink, 600) +
        text(339, y + 7, i ? '未命中' : '命中「闭馆」', 18, color, 650) +
        text(515, y + 7, i ? '空值' : '20:30', 20, color, 700) +
        text(690, y + 7, '20:30', 20, ink, 650));
    });
    return [source + heading + outputs.join(''), '只改动问法。两题的目标时间相同，第二题在检索环节失败。'];
  }

  function libraryAblation({ a, b, box, method, arrow }) {
    const title = group('shared-query', text(400, 91, '“图书馆几点关门？”', 21, ink, 700) +
      text(400, 120, '同一资料　·　开馆 08:00　　 闭馆 20:30', 16, secondary));
    const branches = [a,b].map((color, i) => {
      const key = i ? 'normalized' : 'unchanged', y = 182 + 107 * i;
      return group(key,
        group(key + '-preprocess', box(21, y-39, 242, 78, color, color, .06) +
          text(142, y-5, i ? '添加同义词规则' : '原词查询', 19, color, 700) +
          text(142, y+23, i ? '关门 → 闭馆' : '保留「关门」', 17)) +
        arrow(key + '-to-retrieval', `M263 ${y}H310`, 310, y, color) +
        group(key + '-retrieval', box(319, y-33, 185, 66, '#fff', line) + method(412, y+7, 165, ink)) +
        arrow(key + '-to-result', `M504 ${y}H551`, 551, y, color) +
        group(key + '-result', box(560, y-33, 219, 66, color, 'none', .07) +
          text(670, y+7, i ? '命中　20:30' : '未命中　空值', 19, i ? b : warm, 650)));
    });
    return [title + branches.join(''), '只有下路先将“关门”替换为“闭馆”。两路使用相同的匹配规则。'];
  }

  function libraryScores({ a, b, box, method, w }) {
    const fields = ['开馆','闭馆','关门','开门'];
    const heading = group('trials', fields.map((v,i) => text(249+i*120, 113, v, 18, ink, 650)).join('') +
      text(731, 113, '答对', 17, secondary) + stroke('M21 139H780') + stroke('M669 76V301'));
    const trials = [a,b].map((color, j) => {
      const y = 184 + j*82;
      const marks = fields.map((v,i) => {
        const x=249+i*120, pass = i < 2+j;
        const d = pass ? `M${x-9} ${y}l6 6 12-13` : `M${x-7} ${y-7}l14 14m0-14-14 14`;
        return group((j ? 'augmented-' : 'plain-') + i, dot(x,y,20,pass ? color : '#f9e8dd') +
          stroke(d,pass ? 'white' : warm,Math.max(2,w)));
      });
      return group(j ? 'augmented' : 'plain', (j ? text(101,y+7,'加一条规则',18,color,700) : method(101,y+7,155,color,18)) +
        marks.join('') + text(731,y+8,(2+j)+' / 4',23,color,700));
    });
    return [box(432,75,114,227,b,'none',.08) + heading + trials.join('') +
      group('mark-key',text(400,332,'✓  答对　　 ×  未命中　　 浅色列为本次改进',16,secondary)),
    '每列问“几点…？”。同义词规则只映射「关门」，尚未覆盖「开门」。'];
  }

  globalThis.AtlasExamples = { rows, draw };
})();
