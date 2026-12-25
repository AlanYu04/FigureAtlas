(() => {
  'use strict';

  const optional = {
    also: '副用途', chart: '图形', colors: '配色', tone: '色调',
    confidence: '置信度', basis: '分类依据', font: '字体', rank: '风格序号', collection: '快筛归类',
    section: '正文节号', sectionTitle: '章节标题', sectionVerified: '章节已核',
    roleConfidenceBand: '用途置信等级', featured: '图库精选',
    publicationStatus: '发表状态', captionSource: '图注来源',
  };
  const columns = {
    id: '记录ID', title: '论文题名', venue: '会议', year: '会议年份',
    source: '来源链接', number: '图号', page: '页码', role: '用途', layout: '构图标签',
    caption: '图注', batch: '批次', arxiv: 'arXiv 编号', decision: '选择',
    parts: '收藏局部', note: '备注', scope: '适用范围', auto: '代选', ...optional,
  };
  const aliases = {
    title: ['论文标题', '标题'], source: ['会议页面', '论文链接', 'arXiv 链接'],
    caption: ['会议版图注线索（自动初标）'], batch: ['批次（非审美排名）'],
    chart: ['图表类型', '图型'], layout: ['构图', '布局'], colors: ['色板'], basis: ['依据'],
    parts: ['收藏内容'], note: ['值得借鉴的做法'],
  };
  const keys = Object.keys(columns);
  const choices = new Map([['', ''], ['keep', '精选'], ['skip', '跳过'], ['later', '待定']]);
  const decisionValues = new Map([['未选', ''], ...Array.from(choices, ([k, v]) => [v, k])]);
  const autoValues = new Map([['', false], ['否', false], ['false', false], ['0', false],
    ['是', true], ['true', true], ['1', true]]);

  function fail(line, problem) {
    throw new Error('CSV 第 ' + line + ' 行：' + problem);
  }

  // Yield logical records one at a time. Quoted notes may contain CR/LF and doubled quotes.
  function* records(text) {
    let pos = 0, line = 1;
    while (pos < text.length) {
      const fields = [];
      const start = line;
      let separator;
      do {
        let value = '';
        if (text[pos] === '"') {
          pos++;
          for (;;) {
            const quote = text.indexOf('"', pos);
            if (quote === -1) fail(start, '引号未闭合');
            value += text.slice(pos, quote);
            pos = quote + 1;
            if (text[pos] !== '"') break;
            value += '"';
            pos++;
          }
          if (pos < text.length && !',\r\n'.includes(text[pos])) fail(start, '引号后有多余内容');
          line += (value.match(/\r\n|\r|\n/g) || []).length;
        } else {
          const begin = pos;
          while (pos < text.length && !',\r\n'.includes(text[pos])) {
            if (text[pos] === '"') fail(start, '字段中的引号需要转义');
            pos++;
          }
          value = text.slice(begin, pos);
        }
        fields.push(value);
        separator = text[pos++];
      } while (separator === ',');
      if (separator === '\r' && text[pos] === '\n') pos++;
      line++;
      if (fields.length > 1 || fields[0].trim()) yield { line: start, fields };
    }
  }

  // Neutralize spreadsheet formulas, including after leading spaces. Escape a literal
  // leading apostrophe as well, so importing an unmodified Atlas export is lossless.
  const dangerous = /^(?:['\t\r\n]|\s*[=+\-@＝＋－＠])/u;

  function cell(value) {
    const text = String(value ?? '');
    return '"' + (dangerous.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"';
  }

  function encodeParts(parts = []) {
    return parts.every(v => v && v === v.trim() && !/[、,，;；\[]/.test(v))
      ? parts.join('、') : JSON.stringify(parts);
  }

  function decodeParts(value, line) {
    if (!value.startsWith('[')) return value.split(/[、,，;；]/).map(v => v.trim()).filter(Boolean);
    let list;
    try { list = JSON.parse(value); } catch { fail(line, '收藏局部的列表格式错误'); }
    if (!Array.isArray(list) || list.some(v => typeof v !== 'string')) fail(line, '收藏局部应为文字列表');
    return list;
  }

  function serialize(rows, ranking = false) {
    const extra = ranking ? ['推荐顺序','参考编号','排序分','推荐依据'] : [];
    const lines = [[...Object.values(columns), ...extra].join(',')];
    for (const row of rows) {
      const decision = choices.get(row.decision ?? '');
      if (decision === undefined) fail(lines.length + 1, '未知选择');
      // Preserve trailing zeros in arXiv identifiers when opened in a spreadsheet.
      const arxiv = row.arxiv ? 'arXiv:' + row.arxiv : '';
      const fields = { ...row, arxiv, decision, parts: encodeParts(row.parts), auto: row.auto ? '是' : '否' };
      const values=keys.map(key=>cell(fields[key]));
      if (ranking) {
        const score=Number.isFinite(row.score)?String(row.score):cell(row.score);
        values.push(cell(lines.length),cell(row.reference),score,cell(row.reason));
      }
      lines.push(values.join(','));
    }
    return '\uFEFF' + lines.join('\r\n') + '\r\n';
  }

  function checkLink(source, line) {
    if (!source) return;
    let url;
    try { url = new URL(source); } catch { fail(line, '来源链接不是有效的网址'); }
    if (!/^https?:\/\//i.test(source) || url.username || url.password || /[\r\n\t]/.test(source)) {
      fail(line, '来源链接应为有效的 HTTP 或 HTTPS 网址');
    }
  }

  function parse(text) {
    const input = records(text.replace(/^\uFEFF/, ''));
    const header = input.next().value?.fields.map(v => v.trim());
    if (!header) throw new Error('CSV 为空，请先填写表头');
    if (new Set(header).size !== header.length) throw new Error('CSV 表头重复');
    const venueColumn = header.find(v => /^会议目录 \d{4}$/.test(v));
    const indices = {};
    for (const key of keys) {
      const names = [columns[key], key, ...(aliases[key] || [])];
      if (key === 'venue' && venueColumn) names.push(venueColumn);
      indices[key] = names.map(name => header.indexOf(name)).filter(i => i >= 0);
    }
    if (!indices.title.length) throw new Error('CSV 缺少“论文题名”列');
    const atlasExport = header.includes(columns.id) && header.includes(columns.parts);
    const result = [];
    const ids = new Set();
    for (const { line, fields } of input) {
      if (fields.length !== header.length) fail(line, '列数与表头不一致');
      const row = {};
      for (const key of keys) {
        let value = '';
        for (const index of indices[key]) {
          value = fields[index];
          if (value) break;
        }
        if (atlasExport && value.startsWith("'") && dangerous.test(value.slice(1))) value = value.slice(1);
        if (value || !Object.hasOwn(optional, key)) row[key] = value;
      }
      if (!row.title.trim()) fail(line, '请填写论文题名');
      if (!row.year && venueColumn) row.year = venueColumn.slice(-4);
      row.source = row.source.trim();
      checkLink(row.source, line);
      row.arxiv = row.arxiv.trim().replace(/^arxiv:\s*/i, '');
      if (row.arxiv && !/^(?:\d{4}\.\d{4,5}|[a-z.-]+\/\d{7})(?:v\d+)?$/i.test(row.arxiv)) {
        fail(line, 'arXiv 编号格式错误');
      }
      if (!row.id.trim()) {
        const paper = row.arxiv ? 'arxiv:' + row.arxiv :
          row.source ? 'source:' + row.source : 'title:' + row.title.trim();
        row.id = paper + (row.number ? '#fig:' + row.number : '');
      }
      if (ids.has(row.id)) fail(line, '记录 ID 重复，同一论文的不同图片请填写各自的图号或 ID');
      ids.add(row.id);
      const choice = row.decision.trim();
      row.decision = choices.has(choice) ? choice : decisionValues.get(choice);
      if (row.decision === undefined) fail(line, '选择应为精选、跳过、待定或留空');
      row.auto = autoValues.get(row.auto.trim().toLowerCase());
      if (row.auto === undefined) fail(line, '代选应为是或否');
      for (const field of ['sectionVerified', 'featured']) {
        if (row[field] === undefined) continue;
        const token = row[field].trim().toLowerCase();
        if (!token) delete row[field];
        else if (autoValues.has(token)) row[field] = autoValues.get(token);
        else fail(line, columns[field] + '应为是或否');
      }
      if (row.roleConfidenceBand !== undefined && !['high','medium','low'].includes(row.roleConfidenceBand)) {
        fail(line, '用途置信等级应为 high、medium 或 low');
      }
      row.parts = decodeParts(row.parts, line);
      result.push(row);
    }
    return result;
  }

  globalThis.AtlasCSV = { parse, serialize };
})();
