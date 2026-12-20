(() => {
  'use strict';

  const A = globalThis.AtlasAgent;
  const E = globalThis.AtlasEval;
  const $ = id => document.getElementById(id);
  const names = {
    fixed: '固定顺序', greedy: '条件贪心', myopic: '仅即时奖励（γ = 0）',
    q: 'Q 学习（γ = 1）', oracle: '贝叶斯上界',
  };
  const signed = value => (value > 0 ? '+' : '') + value.toFixed(5);
  const percent = value => (value * 100).toFixed(2) + '%';

  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function table(headers, rows, highlight) {
    const result = element('table');
    const tr = result.createTHead().insertRow();
    headers.forEach(title => tr.append(element('th', title)));
    const body = result.createTBody();
    for (const values of rows) {
      const row = body.insertRow();
      if (values[0] === highlight) row.className = 'learned';
      values.forEach(text => { row.insertCell().textContent = text; });
    }
    return result;
  }

  function comparison(report) {
    const rows = report.results.filter(r => r.distribution === $('distribution').value);
    $('benchTable').replaceChildren(table(
      ['策略', '净收益', '审核次数', '采纳属性数', '成功率', '锁定违规率', '各种子净收益'],
      rows.map(r => [names[r.method], r.net.toFixed(5), r.turns.toFixed(3), r.gain.toFixed(3),
        percent(r.success), percent(r.violations), r.perSeed.map(v => v.toFixed(5)).join(' / ')]), names.q));
    const net = method => rows.find(row => row.method === method).net;
    const delta = method => signed(net('q') - net(method));
    const conclusion = net('q') < 0 ? '平均收益低于直接停止（0）。' :
      net('q') < net('fixed') ? '在这个分布下，固定顺序净收益更高。' : '净收益提高不代表所有属性都能匹配。';
    $('interpretation').textContent = 'Q 学习相对固定顺序 ' + delta('fixed') +
      '，相对条件贪心 ' + delta('greedy') + '。' + conclusion;
  }

  function learningCurve(data) {
    const controls = element('div', undefined, 'tabs');
    const chart = element('div', undefined, 'curves');
    const note = element('p');
    const intro = element('div', undefined, 'line');
    intro.append(element('h2','下一份稿子，历史反馈能帮多少？'), controls);
    const panel = element('article', undefined, 'paper bench');
    panel.id = 'story';
    panel.append(intro, chart, note, element('p','每组 ' + data.authors +
      ' 名模拟作者。色条表示每轮净收益，两组共用 0 至 1 的刻度。人群整体完全相同，只有个人偏好能否延续不同。','hint'));
    function show(k) {
      [...controls.children].forEach(b => b.setAttribute('aria-pressed',String(b.value === String(k))));
      chart.replaceChildren();
      for (const distribution of ['stable','independent']) {
        const group = element('div');
        const at = method => data.results.find(r => r.distribution === distribution && r.method === method && r.k === k);
        const base = at('q'), personal = at('personal');
        group.append(element('h3', distribution === 'stable' ? '同一作者有稳定偏好' : '每轮重新随机选择偏好'));
        for (const [label,entry] of [['冻结 Q',base], ['个人 Q',personal], ['条件贪心',at('greedy')]]) {
          const bar = element('div', undefined, 'scale');
          const fill = element('i');
          fill.style.width = percent(entry.net);
          bar.append(fill);
          const line = element('div', undefined, 'measure');
          line.append(element('span',label),bar,element('b',entry.net.toFixed(4)));
          group.append(line);
        }
        group.append(element('small', '个人 Q 全匹配率 ' + percent(personal.success) +
          '，平均审核 ' + personal.turns.toFixed(2) + ' 次'));
        chart.append(group);
      }
      note.textContent = k ? '积累 ' + k + ' 轮反馈，稳定组个人 Q 的净收益上升，随机组下降。相同历史下，贪心策略也能利用偏好。' :
        '没有历史时，两组起点一样。切换历史轮数，看看两组结果何时分开。';
    }
    for (const k of data.history) {
      const button = element('button',k + ' 轮');
      button.value = k;
      button.onclick = () => show(k);
      controls.append(button);
    }
    show(data.history.at(-1));
    $('research').querySelector('.intro').after(panel);
  }

  function personalSnapshot() {
    const card = element('article', undefined, 'paper bench');
    card.id = 'personalSnapshot';
    $('research').querySelector('.replay').before(card);
    card.append(element('h2', '跨轮对照 · 完整数据'));
    const raw = $('personal-data')?.textContent;
    try {
      const data = JSON.parse(raw || 'null');
      if (!data) {
        card.append(element('p', '可在项目目录运行 node src/personalize-bench.js --json，比较偏好稳定与每轮随机的模拟作者。'));
        return null;
      }
      learningCurve(data);
      const rows = [];
      for (const distribution of ['stable', 'independent']) {
        for (const k of data.history) {
          const at = method => data.results.find(r =>
            r.distribution === distribution && r.method === method && r.k === k);
          const personal = at('personal');
          const greedy = at('greedy');
          rows.push([distribution === 'stable' ? '偏好稳定' : '每轮独立', k,
            at('q').net.toFixed(5), personal.net.toFixed(5), signed(personal.delta),
            personal.stderr.toFixed(5), greedy.net.toFixed(5), signed(personal.greedyDelta),personal.greedyStderr.toFixed(5)]);
        }
      }
      const wrap = element('div');
      wrap.style.overflowX = 'auto';
      wrap.style.marginTop = '12px';
      wrap.append(table(['模拟条件', '历史轮数', '冻结 Q', '个人 Q', '相对冻结 Q', '对冻结 Q 的标准误', '同历史贪心', '相对贪心', '对贪心的标准误'], rows));
      card.append(element('p', '跨轮实验采用固定快照，上方的分布切换与重新训练只改变单轮实验。已知真实人群分布但没有个人历史的最优策略，净收益为 ' + data.pooledOracle.net.toFixed(5) + '，平均审核 ' + data.pooledOracle.turns.toFixed(3) + ' 次。'),
        wrap, element('p', '表中比较净收益。个人 Q 和贪心使用同一份历史，差值标准误反映固定偏好中心下的历史采样波动。每轮独立时，历史不能预测下一轮的目标。', 'hint'));
      return data;
    } catch {
      card.append(element('p', '快照无法读取，请重新运行 node src/personalize-bench.js --json 并核对数据格式。'));
      return null;
    }
  }

  function replay(choose, initial, lock, target) {
    let state = A.start(initial, lock), net = 0;
    const trace = [];
    while (state.left) {
      const action = choose(state);
      if (!action) break;
      const yes = A.accepts(state, action, target);
      trace.push({ action, yes });
      net += A.reward(action, yes);
      state = A.step(state, action, yes);
    }
    return { trace, net, left: state.left };
  }

  // Alternate positive and negative examples. These are deliberately selected, not a sample.
  function casesFor(report) {
    const q = A.train(report.seeds[0], report.episodes).choose;
    const greedy = E.planner(A.priors.aligned, false);
    const wins = [], losses = [];
    for (let initial = 0; initial < 8; initial++) {
      for (let target = 0; target < 8; target++) {
        for (let lock = 0; lock < 7; lock++) {
          const first = replay(q, initial, lock, target);
          const second = replay(greedy, initial, lock, target);
          const delta = first.net - second.net;
          if (Math.abs(delta) < 1e-8) continue;
          (delta > 0 ? wins : losses).push({ initial, target, lock, first, second });
        }
      }
    }
    const result = [];
    for (let i = 0; i < Math.max(wins.length, losses.length); i++) {
      if (wins[i]) result.push(wins[i]);
      if (losses[i]) result.push(losses[i]);
    }
    return result;
  }

  function look(mask) {
    return [mask & 1 ? '紫橙' : '蓝绿', mask & 2 ? '直角' : '圆角', mask & 4 ? '粗线' : '细线'].join('、');
  }

  function showCase(item, seed) {
    const output = $('case');
    if (!item) {
      output.textContent = '本次没有净收益不同的对照案例。';
      return;
    }
    const { initial, target, lock, first, second } = item;
    output.replaceChildren(element('p', '初稿为' + look(initial) + '。目标为' + look(target) +
      '。锁定项为' + (lock ? A.label(lock) : '无') + '。'));
    for (const [name, run] of [[names.q, first], [names.greedy, second]]) {
      const row = element('div', undefined, 'traceLine');
      row.append(element('b', name));
      for (const { action, yes } of run.trace) {
        row.append(element('span', A.label(action) + (yes ? ' · 采纳' : ' · 拒绝'), yes ? 'yes' : 'no'));
      }
      if (run.left) row.append(element('span', '主动停止'));
      row.append(element('strong', '净收益 ' + run.net.toFixed(2)));
      output.append(row);
    }
    output.append(element('p', '按净收益差异挑选的示例，Q 学习种子为 ' + seed +
      '。分布只改变案例的权重，不改变这两种策略在同一初稿和目标下的动作。', 'hint'));
  }

  function init() {
    if ($('research').dataset.initialized) return;
    $('research').dataset.initialized = 'true';
    const snapshot = personalSnapshot();
    let report, cases = [], index = 0;

    function run() {
      $('run').disabled = $('report').disabled = $('nextCase').disabled = $('distribution').disabled = true;
      $('benchStatus').textContent = '正在本机训练并枚举模拟任务…';
      setTimeout(() => {
        try {
          report = E.run();
          cases = casesFor(report);
          index = 0;
          comparison(report);
          showCase(cases[index], report.seeds[0]);
          $('benchStatus').textContent = '训练种子 ' + report.seeds.join('、') +
            '。每个种子训练 ' + report.episodes.toLocaleString('zh-CN') +
            ' 轮。每个分布精确评测 448 种组合，重复运行使用相同种子。';
          $('report').disabled = $('distribution').disabled = false;
          $('nextCase').disabled = cases.length < 2;
        } catch (error) {
          $('benchStatus').textContent = '评测失败，请重试。' + error.message;
        } finally {
          $('run').disabled = false;
        }
      }, 0);
    }

    $('run').onclick = run;
    $('distribution').onchange = () => comparison(report);
    $('nextCase').onclick = () => {
      index = (index + 1) % cases.length;
      showCase(cases[index], report.seeds[0]);
    };
    $('report').onclick = () => {
      const json = JSON.stringify({ ...report, reviewCost: A.cost, priors: A.priors, personalSnapshot: snapshot }, null, 2);
      const link = element('a');
      link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      link.download = 'FigureAtlas-benchmark.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    };
    run();
  }

  globalThis.AtlasResearch = { init };
})();
