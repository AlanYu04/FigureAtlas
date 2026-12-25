'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const P = require('../src/craft/precision');
const S = require('../src/craft/scene');
const Team = require('../src/export/team');
const PPTX = require('../src/export/pptx');

test('AtlasPrecision builds borderless asymmetric figure with islands, bubbles, badges, sculpted arrows & Fluent color icons', () => {
  const b = P.create('Anti-AI-Slop Method', 1440, 720);
  assert.equal(b.scene.font, 'Avenir Next', 'default font should be Avenir Next, never raw Arial');

  b.island('Island A', 24, 20, 620, 380, '#E4F0FD', { title: 'A) Picker & Taste Gate' });
  b.icon('Author', 'fluent-teacher', 54, 160, 68);
  b.bubble('Author Say', 130, 82, 240, 62, 'Keep clean flow,\nskip cluttered boxes', { fill: '#FFFFFF', tail: 'down-left', tailX: 152 });
  b.badge('Ok Disk', 560, 120, 18, '✓', { fill: '#168052' });
  b.curvedArrow('Keep Arc', 92, 244, 140, 320, 260, 300, { color: '#246BCE', sw: 6, head: 14, label: 'Keep' });
  b.swatchRow('Pal Dots', 280, 290, ['#0E7C6B', '#246BCE', '#DF7020', '#112233']);

  b.island('Island B', 692, 20, 724, 380, '#FDF2E3', { title: 'B) Precision Craft' });
  b.icon('Artist', 'fluent-artist', 730, 120, 64);
  b.sArrow('Fan 1', 820, 152, 960, 118, { color: '#0E7C6B', sw: 3 });
  b.sArrow('Fan 2', 820, 152, 960, 186, { color: '#DF7020', sw: 3 });
  b.box('Out1', 970, 96, 200, 44, 'Editable SVG', { fill: '#C6EFE6', textColor: '#0E7C6B' });
  b.box('Out2', 970, 164, 200, 44, 'Native PPTX', { fill: '#FDE0BA', textColor: '#9A3F0B' });

  b.island('Island C', 24, 446, 1392, 250, '#E6F4F1', { title: 'C) Style Memory & Evolution' });
  b.barChart('Gain', 900, 502, 440, 174, [
    { label: 'Base', value: 62, color: '#94A3B8' },
    { label: 'Ours', value: 89, color: '#0E7C6B' },
  ], { title: 'Quality Score', max: 100, bg: '#FFFFFF' });

  b.blockArrow('A to B', 650, 210, 686, 210, { color: '#246BCE' });
  b.blockArrow('B to C', 1054, 406, 1054, 440, { color: '#DF7020' });
  b.blockArrow('C to A', 160, 440, 160, 406, { color: '#0E7C6B' });

  const scene = b.build();
  assert.equal(scene.version, 1);
  assert.ok(scene.notices && scene.notices.length > 0, 'should carry Fluent icon license notices');
  const review = Team.reviews(scene, ['A) Picker & Taste Gate', 'Editable SVG', 'Native PPTX']);
  assert.deepEqual(review.integrity, []);
  assert.deepEqual(review.contrast, []);
  assert.deepEqual(review.layout, []);
  const svg = S.svg(scene);
  assert.ok(svg.startsWith('<svg ') && svg.includes('Avenir Next'));
  const pptx = PPTX.encode(scene);
  assert.ok(pptx instanceof Uint8Array && pptx.byteLength > 2000);
});

test('AtlasPrecision wireframe mode converts chromatic fills to grayscale cleanly', () => {
  const b = P.create('Wireframe Check', 1200, 600, { wireframe: true });
  b.island('I1', 40, 40, 500, 480, '#E4F0FD', { title: 'Input' });
  b.box('B1', 80, 140, 260, 100, 'Encoder', { fill: '#FDE0BA', textColor: '#9A3F0B' });
  const scene = b.build();
  const colors = [];
  S.walk(scene.nodes, n => {
    for (const k of ['fill', 'stroke']) {
      if (n[k] && n[k].startsWith('#')) colors.push(n[k]);
    }
  });
  assert.ok(colors.length > 0);
  for (const hex of colors) {
    assert.equal(hex.slice(1, 3), hex.slice(3, 5), `non-gray color ${hex}`);
    assert.equal(hex.slice(3, 5), hex.slice(5, 7), `non-gray color ${hex}`);
  }
});

test('studio-draw CLI supports compact one-command start/stop, Keep-vs-Skip gate, theme compare, and 3-stage enforcement', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fa-precision-'));
  const cli = path.join(root, 'tools', 'studio-draw.js');
  const workDir = path.join(tmp, 'task');
  try {
    // 1. One-command start with compact anti-fatigue deck (offline examples, 2 axes x 8 cards)
    const started = JSON.parse(execFileSync(process.execPath, [
      cli, 'start', workDir,
      '--offline',
      '--role', '方法',
      '--brief', 'Test compact picker start',
      '--axes', 'layout,colors',
      '--per-axis', '8',
    ], { encoding: 'utf8' }));
    assert.equal(started.ok, true);
    assert.equal(started.perAxis, 8);
    assert.equal(started.totalCards, 16);
    assert.ok(fs.existsSync(path.join(workDir, 'picker.json')));

    // 2. Gate MUST block before any votes are cast
    const blocked = spawnSync(process.execPath, [cli, 'gate', workDir], { encoding: 'utf8' });
    assert.equal(blocked.status, 2);
    assert.equal(JSON.parse(blocked.stdout).blocked, true);

    // Stop the offline server cleanly
    const stopped = JSON.parse(execFileSync(process.execPath, [cli, 'stop', workDir], { encoding: 'utf8' }));
    assert.equal(stopped.ok, true);

    // 3. Test session gate with BOTH kept and skipped votes -> produces layoutPicks + tasteSummary
    const sessDir = path.join(tmp, 'session');
    const drawDir = path.join(tmp, 'draw');
    fs.mkdirSync(sessDir, { recursive: true });
    fs.writeFileSync(path.join(sessDir, 'session.json'), JSON.stringify({
      revision: 9,
      job: {
        phase: 'saved',
        task: { role: '方法' },
        keywords: ['agent'],
        votes: [
          { id: 'ref-keep-1', axis: 'layout', choice: 'keep', accepted: { id: 'ref-keep-1', axis: 'layout', title: 'Kept Layout', colors: '#0E7C6B #DF7020' } },
          { id: 'ref-skip-1', axis: 'layout', choice: 'skip' },
        ],
      },
      profiles: { '方法': { prefer: ['无边框'], avoid: ['灰字'] } },
    }));
    const passed = JSON.parse(execFileSync(process.execPath, [cli, 'gate', sessDir, drawDir], { encoding: 'utf8' }));
    assert.equal(passed.ok, true);
    assert.equal(passed.tasteSummary.keptCount, 1);
    assert.equal(passed.tasteSummary.skippedCount, 1);
    assert.deepEqual(passed.layoutPickIds, ['ref-keep-1']);
    assert.deepEqual(passed.palette, ['#0E7C6B', '#DF7020']);

    // 4. Test 3-stage progression + live theme compare
    const scriptPath = path.join(tmp, 'fig.js');
    fs.writeFileSync(scriptPath, `
      module.exports = ({ P, wireframe }) => {
        const th = process.env.FIGUREATLAS_THEME || 'a';
        const fill = th === 'b' ? '#FDF2E3' : '#E4F0FD';
        const b = P.create('Gate Test', 1200, 560, { wireframe });
        b.island('Left', 32, 32, 520, 496, fill, { title: 'A) Reference Gate' });
        b.island('Right', 608, 32, 560, 496, '#E6F4F1', { title: 'B) Precision Craft' });
        b.box('N1', 80, 160, 380, 110, 'Adaptive Planner', { fill: '#FFFFFF', icon: 'fluent-robot' });
        b.box('N2', 660, 160, 420, 110, 'Editable Vector', { fill: '#FFFFFF', icon: 'fluent-artist-palette' });
        b.blockArrow('A to B', 560, 280, 600, 280, { color: '#246BCE' });
        return b.build();
      };
    `);
    const skipS1 = spawnSync(process.execPath, [cli, 'build', scriptPath, drawDir, '--stage', '2'], { encoding: 'utf8' });
    assert.notEqual(skipS1.status, 0);

    // Build Stage 1 must be blocked until attest is recorded for real-picker votes
    const unattested = spawnSync(process.execPath, [cli, 'build', scriptPath, drawDir, '--stage', '1'], { encoding: 'utf8' });
    assert.equal(unattested.status, 2);

    const attested = JSON.parse(execFileSync(process.execPath, [
      cli, 'attest', drawDir,
      '--skeleton', 'ref-keep-1',
      '--layout', 'Two asymmetric borderless islands linked left-to-right',
      '--palette', 'Clean white background with deep teal and restrained orange accents',
      '--elements', 'Colorful Fluent icons paired with bold solid block arrows',
      '--typography', 'Avenir Next bold titles with crisp dark ink body labels',
    ], { encoding: 'utf8' }));
    assert.equal(attested.ok, true);
    assert.equal(attested.currentState, 'ATTRIBUTED');

    const s1 = JSON.parse(execFileSync(process.execPath, [cli, 'build', scriptPath, drawDir, '--stage', '1'], { encoding: 'utf8' }));
    assert.equal(s1.ok, true);
    assert.equal(s1.hardIssues, 0);

    const cmp = JSON.parse(execFileSync(process.execPath, [cli, 'compare', scriptPath, drawDir, '--themes', 'a,b'], { encoding: 'utf8' }));
    assert.equal(cmp.ok, true);
    assert.equal(cmp.themes.length, 2);
    assert.ok(fs.existsSync(path.join(drawDir, 'theme-a.png')));
    assert.ok(fs.existsSync(path.join(drawDir, 'theme-b.png')));

    const s2 = JSON.parse(execFileSync(process.execPath, [cli, 'build', scriptPath, drawDir, '--stage', '2'], { encoding: 'utf8' }));
    assert.equal(s2.ok, true);

    const s3 = JSON.parse(execFileSync(process.execPath, [cli, 'build', scriptPath, drawDir, '--stage', '3', '--required', 'Adaptive Planner,Editable Vector'], { encoding: 'utf8' }));
    assert.equal(s3.ok, true);
    assert.equal(s3.hardIssues, 0);
    for (const f of ['final.svg', 'final.png', 'final.pptx', 'final.scene.json', 'review.json', 'manifest.json']) {
      assert.ok(fs.existsSync(path.join(drawDir, f)), `missing ${f}`);
    }
  } finally {
    try { spawnSync(process.execPath, [cli, 'stop', workDir]); } catch {}
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('studio-draw CLI lists optional author style presets and loads preset cleanly via gate --preset', () => {
  const cli = path.join(root, 'tools', 'studio-draw.js');
  const listed = JSON.parse(execFileSync(process.execPath, [cli, 'presets'], { encoding: 'utf8' }));
  assert.equal(listed.ok, true);
  assert.ok(listed.count >= 3, 'should ship at least 3 optional reference presets');
  const ids = listed.presets.map(p => p.id);
  assert.ok(ids.includes('alan-clockwise-loop'));
  assert.ok(ids.includes('alan-analytical-dual'));
  assert.ok(ids.includes('classic-journal-clean'));
  assert.ok(listed.presets.every(p => p.optionalReference === true));

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fa-preset-'));
  try {
    const gated = JSON.parse(execFileSync(process.execPath, [cli, 'gate', tmp, '--preset', 'alan-analytical-dual'], { encoding: 'utf8' }));
    assert.equal(gated.ok, true);
    assert.equal(gated.mode, 'preset-reference');
    assert.equal(gated.optionalReference, true);
    assert.equal(gated.presetId, 'alan-analytical-dual');
    assert.ok(fs.existsSync(path.join(tmp, 'brief-pack.json')));
    const bp = JSON.parse(fs.readFileSync(path.join(tmp, 'brief-pack.json'), 'utf8'));
    assert.equal(bp.preset.skeleton.pattern, 'left-analytical-column-right-dual-case-lanes');

    const figScript = path.join(tmp, 'preset-fig.js');
    fs.writeFileSync(figScript, `module.exports = ({ P, wireframe }) => { const b = P.create('Preset Smoke', 1200, 560, { wireframe }); b.island('I1', 40, 40, 1120, 480, '#EBF3FC', { title: 'Preset Build Check' }); b.box('B1', 120, 180, 360, 100, 'Preset OK', { fill: '#FFFFFF' }); return b.build(); };`);
    const pBuild = JSON.parse(execFileSync(process.execPath, [cli, 'build', figScript, tmp, '--stage', '1'], { encoding: 'utf8' }));
    assert.equal(pBuild.ok, true);

    const bad = spawnSync(process.execPath, [cli, 'gate', tmp, '--preset', 'nonexistent-style'], { encoding: 'utf8' });
    assert.notEqual(bad.status, 0);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
