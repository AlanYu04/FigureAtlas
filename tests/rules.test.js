'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const Rules = require('../src/picker/rules');
const P = require('../src/craft/precision');
const S = require('../src/craft/scene');

test('classify recognizes all 6 bilingual anti-AI rule triggers', () => {
  assert.deepEqual(Rules.classify('不要灰色字体，看不清'), ['no_gray_text']);
  assert.deepEqual(Rules.classify('Avoid gray text in captions'), ['no_gray_text']);
  assert.deepEqual(Rules.classify('很多灰色的横线、竖线，细线不要'), ['no_hairline']);
  assert.deepEqual(Rules.classify('箭头要加粗一点'), ['bold_arrows']);
  assert.deepEqual(Rules.classify('不要浅蓝色底框'), ['no_pale_blue_fill']);
  assert.deepEqual(Rules.classify('色块不要加边框描边'), ['no_box_border']);
  assert.deepEqual(Rules.classify('字太小了，字号放大'), ['min_font_size']);
  assert.deepEqual(Rules.classify('把这个箭头稍微右移一点'), []);
  assert.deepEqual(Rules.classify('保留左侧两张小图'), []);
});

test('rules store supports atomic add, dedupe, project filter, brief, and remove with 0600 permissions', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fa-rules-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const file = path.join(tmp, 'rules.json');

  const r1 = Rules.add('不要灰色字体', { file });
  assert.equal(r1.id, 'r1');
  assert.deepEqual(r1.kinds, ['no_gray_text']);
  const dup = Rules.add('不要灰色字体', { file });
  assert.equal(dup.id, 'r1');

  const r2 = Rules.add('箭头加粗', { file, project: 'proj-a' });
  assert.equal(r2.id, 'r2');
  const r3 = Rules.add('Keep clean rhythm', { file, kinds: ['free'] });
  assert.deepEqual(r3.kinds, []);

  assert.equal(fs.statSync(file).mode & 0o077, 0);

  const bGlobal = Rules.brief({ file });
  assert.equal(bGlobal.count, 2);
  assert.deepEqual(bGlobal.checks.map(c => c.kind), ['no_gray_text']);

  const bProj = Rules.brief({ file, project: 'proj-a' });
  assert.equal(bProj.count, 3);
  assert.deepEqual(bProj.checks.map(c => c.kind), ['no_gray_text', 'bold_arrows']);

  const removed = Rules.remove('r1', { file });
  assert.equal(removed.active, false);
  assert.equal(Rules.brief({ file }).count, 1);
  assert.throws(() => Rules.remove('r1', { file }), /No active rule/);
});

test('checkSvgString detects every one of the 6 anti-AI violations including CSS styles and AtlasPrecision thin arrows', () => {
  const badSvg = `<?xml version="1.0" encoding="utf-8"?>
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600" viewBox="0 0 1200 600">
    <style>
      .muted { fill: #777777; font-size: 10px; }
      #panel-box { stroke: #334155; stroke-width: 2; }
    </style>
    <rect id="panel-box" x="40" y="40" width="320" height="140" fill="#E4F0FD"/>
    <line id="sep" x1="40" y1="220" x2="600" y2="220" stroke="#999999" stroke-width="2"/>
    <path id="thin-stroke" d="M 40 260 L 240 280" fill="none" stroke="#112233" stroke-width="0.9"/>
    <text id="bad-text" class="muted" x="60" y="90">Faded small caption</text>
    <g id="layer-10" data-name="FlowLink">
      <path id="layer-11" data-name="FlowLink Shaft" d="M 360 110 L 520 110" fill="none" stroke="#112233" stroke-width="1.6"/>
      <path id="layer-12" data-name="FlowLink Head" d="M 510 104 L 524 110 L 510 116 Z" fill="#112233" stroke="none" stroke-width="0"/>
    </g>
  </svg>`;

  const res = Rules.checkSvgString(badSvg, Object.keys(Rules.KINDS));
  assert.equal(res.passed, false);
  for (const kind of Object.keys(Rules.KINDS)) {
    assert.ok((res.counts[kind] || 0) >= 1, `expected violation for ${kind}, got counts=${JSON.stringify(res.counts)}`);
  }
  assert.ok(res.violations.some(v => v.kind === 'bold_arrows' && v.element.includes('FlowLink Shaft')));
  assert.ok(res.violations.every(v => typeof v.fix === 'string' && v.fix.length > 10));
});

test('clean AtlasPrecision SVG passes all 6 anti-AI rules with zero violations', () => {
  const b = P.create('Clean Anti-AI Figure', 1200, 560);
  b.island('Left Zone', 32, 32, 500, 496, '#F5F5F4', { title: 'A) Input Pipeline' });
  b.island('Right Zone', 628, 32, 540, 496, '#FDF6EC', { title: 'B) Precision Synthesis' });
  b.box('Card 1', 72, 140, 420, 120, 'Structured Signal', { fill: '#FFFFFF', textColor: '#112233', size: 18 });
  b.box('Card 2', 668, 140, 460, 120, 'Clean Vector Output', { fill: '#FFFFFF', textColor: '#112233', size: 18 });
  b.curvedArrow('Main Flow', 540, 200, 584, 160, 622, 200, { color: '#0E7C6B', sw: 5, head: 14 });
  b.sArrow('Secondary Flow', 540, 320, 622, 320, { color: '#C85A17', sw: 3.5, head: 12 });
  const svg = S.svg(b.build());

  const res = Rules.checkSvgString(svg, Object.keys(Rules.KINDS));
  assert.equal(res.passed, true, `unexpected violations: ${JSON.stringify(res.violations)}`);
  assert.deepEqual(res.violations, []);
});

test('figureatlas rules CLI supports add, list, check (pass/fail exit codes), and remove', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fa-rules-cli-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const cli = path.join(root, 'tools', 'figureatlas.js');
  const rulesFile = path.join(tmp, 'rules.json');
  const env = { ...process.env, FIGUREATLAS_RULES_FILE: rulesFile };

  const added = JSON.parse(execFileSync(process.execPath, [cli, 'rules', 'add', '不要灰色字体'], { encoding: 'utf8', env }));
  assert.equal(added.ok, true);
  assert.equal(added.rule.id, 'r1');

  const listed = JSON.parse(execFileSync(process.execPath, [cli, 'rules', 'list'], { encoding: 'utf8', env }));
  assert.equal(listed.count, 1);

  const badSvg = path.join(tmp, 'bad.svg');
  fs.writeFileSync(badSvg, '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 800 400"><text x="40" y="80" fill="#888888" font-size="16">Gray label</text></svg>');
  const failCheck = spawnSync(process.execPath, [cli, 'rules', 'check', badSvg], { encoding: 'utf8', env });
  assert.equal(failCheck.status, 1);
  assert.equal(JSON.parse(failCheck.stdout).passed, false);

  const goodSvg = path.join(tmp, 'good.svg');
  fs.writeFileSync(goodSvg, '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 800 400"><text x="40" y="80" fill="#112233" font-size="18">Crisp dark label</text></svg>');
  const passCheck = spawnSync(process.execPath, [cli, 'rules', 'check', goodSvg], { encoding: 'utf8', env });
  assert.equal(passCheck.status, 0);
  assert.equal(JSON.parse(passCheck.stdout).passed, true);

  const removed = JSON.parse(execFileSync(process.execPath, [cli, 'rules', 'remove', 'r1'], { encoding: 'utf8', env }));
  assert.equal(removed.ok, true);
  assert.equal(removed.removed.active, false);
});
