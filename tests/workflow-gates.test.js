'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const cli = path.join(root, 'tools', 'figureatlas.js');

// Tiny valid 1x1 PNG buffer for preview image fixtures
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

function runCli(args, env = {}) {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
}

test('full deterministic workflow harness enforces state ledger, anchor validation, viewed-image proof, stage locks, rules hard-refuse, and read-only style lock', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fa-harness-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const rulesFile = path.join(tmp, 'rules.json');
  const stylesFile = path.join(tmp, 'approved-styles.json');
  const env = {
    FIGUREATLAS_RULES_FILE: rulesFile,
    FIGUREATLAS_STYLES_FILE: stylesFile,
  };

  // Seed active anti-AI rules in isolated test rules file
  for (const ruleText of ['不要灰色字体', '不要浅蓝色底框', '色块不要加边框描边', '箭头加粗']) {
    const r = runCli(['rules', 'add', ruleText], env);
    assert.equal(r.status, 0, r.stderr);
  }

  // Create a synthetic picker session with real preview images on disk (kept + skipped)
  const sessDir = path.join(tmp, 'session');
  const previewDir = path.join(tmp, 'previews');
  const workDir = path.join(tmp, 'work');
  fs.mkdirSync(sessDir, { recursive: true });
  fs.mkdirSync(previewDir, { recursive: true });
  fs.writeFileSync(path.join(previewDir, 'ref-keep-1.png'), TINY_PNG);
  fs.writeFileSync(path.join(previewDir, 'ref-skip-1.png'), TINY_PNG);
  fs.writeFileSync(path.join(sessDir, 'session.json'), JSON.stringify({
    revision: 5,
    job: {
      phase: 'saved',
      task: { role: '方法' },
      keywords: ['agent', 'verification'],
      votes: [
        { id: 'ref-keep-1', axis: 'layout', choice: 'keep', accepted: { id: 'ref-keep-1', axis: 'layout', title: 'Asymmetric Loop', colors: '#0E7C6B #C85A17' } },
        { id: 'ref-skip-1', axis: 'layout', choice: 'skip' },
      ],
    },
    profiles: { '方法': { prefer: ['无边框'], avoid: ['灰字'] } },
  }));

  const badFigScript = path.join(tmp, 'fig-bad.js');
  fs.writeFileSync(badFigScript, `
    module.exports = ({ P, wireframe }) => {
      const b = P.create('Bad Draft', 1200, 560, { wireframe });
      b.island('Left', 32, 32, 520, 496, '#E4F0FD', { title: 'A) Pale Blue Zone' });
      b.box('Bordered', 80, 160, 380, 120, 'Faded Label', { fill: '#FFFFFF', stroke: '#334155', sw: 2, textColor: '#808080', size: 16 });
      b.arrow('ThinLink', 560, 220, 740, 220, { color: '#112233', sw: 1.5 });
      b.box('RightCard', 760, 160, 380, 120, 'Output Stage', { fill: '#FFFFFF', textColor: '#112233', size: 18 });
      return b.build();
    };
  `);

  const goodFigScript = path.join(tmp, 'fig-good.js');
  fs.writeFileSync(goodFigScript, `
    module.exports = ({ P, wireframe }) => {
      const b = P.create('Clean Verified Figure', 1200, 560, { wireframe });
      b.island('Left', 32, 32, 520, 496, '#F5F5F4', { title: 'A) Reference Gate' });
      b.island('Right', 620, 32, 548, 496, '#FDF6EC', { title: 'B) Precision Craft' });
      b.box('N1', 72, 160, 420, 110, 'Adaptive Planner', { fill: '#FFFFFF', textColor: '#112233', size: 18 });
      b.box('N2', 660, 160, 460, 110, 'Editable Vector', { fill: '#FFFFFF', textColor: '#112233', size: 18 });
      b.curvedArrow('MainFlow', 560, 215, 590, 175, 616, 215, { color: '#0E7C6B', sw: 5, head: 14 });
      return b.build();
    };
  `);

  // 0. Build Stage 1 MUST fail before gate
  const noGate = runCli(['build', goodFigScript, workDir, '--stage', '1'], env);
  assert.equal(noGate.status, 2);

  // 1. Gate passes and moves state to GATED (and renders keep-vs-skip.png!)
  const gated = runCli(['gate', sessDir, workDir, '--previews', previewDir], env);
  assert.equal(gated.status, 0, gated.stderr);
  const gateOut = JSON.parse(gated.stdout);
  assert.equal(gateOut.ok, true);
  assert.equal(gateOut.currentState, 'GATED');
  assert.ok(gateOut.lockedActions.includes('build --stage 1'));
  assert.ok(gateOut.nextCommand.includes('attest'));
  assert.equal(gateOut.revisionRulesCount, 4);
  assert.ok(fs.existsSync(path.join(workDir, 'keep-vs-skip.png')));
  assert.ok(fs.existsSync(path.join(workDir, 'workflow-state.json')));

  // 2. Build Stage 1 MUST refuse while in GATED (before attest)
  const blockedS1 = runCli(['build', goodFigScript, workDir, '--stage', '1'], env);
  assert.equal(blockedS1.status, 2);

  // 3. Attest MUST reject placeholder text, hallucinated ID, skipped ID, missing --viewed, and nonexistent --viewed
  const badPlaceholder = runCli([
    'attest', workDir,
    '--skeleton', 'ref-keep-1',
    '--layout', 'ok',
    '--palette', 'Clean white background with deep teal accent',
    '--elements', 'Crisp vector blocks with bold curved arrows',
    '--typography', 'Avenir Next bold headers with dark ink text',
    '--viewed', `${path.join(workDir, 'keep-vs-skip.png')},${path.join(previewDir, 'ref-keep-1.png')}`,
  ], env);
  assert.equal(badPlaceholder.status, 1);

  const badHallucinated = runCli([
    'attest', workDir,
    '--skeleton', 'hallucinated-999',
    '--layout', 'Two asymmetric borderless islands connected cleanly',
    '--palette', 'Clean white background with deep teal accent',
    '--elements', 'Crisp vector blocks with bold curved arrows',
    '--typography', 'Avenir Next bold headers with dark ink text',
    '--viewed', `${path.join(workDir, 'keep-vs-skip.png')},${path.join(previewDir, 'ref-keep-1.png')}`,
  ], env);
  assert.equal(badHallucinated.status, 1);

  const badSkipped = runCli([
    'attest', workDir,
    '--skeleton', 'ref-skip-1',
    '--layout', 'Two asymmetric borderless islands connected cleanly',
    '--palette', 'Clean white background with deep teal accent',
    '--elements', 'Crisp vector blocks with bold curved arrows',
    '--typography', 'Avenir Next bold headers with dark ink text',
    '--viewed', `${path.join(workDir, 'keep-vs-skip.png')},${path.join(previewDir, 'ref-keep-1.png')}`,
  ], env);
  assert.equal(badSkipped.status, 1);

  const missingViewed = runCli([
    'attest', workDir,
    '--skeleton', 'ref-keep-1',
    '--layout', 'Two asymmetric borderless islands connected cleanly',
    '--palette', 'Clean white background with deep teal accent',
    '--elements', 'Crisp vector blocks with bold curved arrows',
    '--typography', 'Avenir Next bold headers with dark ink text',
  ], env);
  assert.equal(missingViewed.status, 1);

  const fakeViewed = runCli([
    'attest', workDir,
    '--skeleton', 'ref-keep-1',
    '--layout', 'Two asymmetric borderless islands connected cleanly',
    '--palette', 'Clean white background with deep teal accent',
    '--elements', 'Crisp vector blocks with bold curved arrows',
    '--typography', 'Avenir Next bold headers with dark ink text',
    '--viewed', `${path.join(workDir, 'keep-vs-skip.png')},${path.join(tmp, 'ghost.png')}`,
  ], env);
  assert.equal(fakeViewed.status, 1);

  // 4. Valid attest passes and advances state to ATTRIBUTED
  const goodAttest = runCli([
    'attest', workDir,
    '--skeleton', 'ref-keep-1',
    '--layout', 'Asymmetric two-island loop matching ref-keep-1 layout flow',
    '--palette', 'Neutral light gray and warm cream islands with deep teal primary accent',
    '--elements', 'Borderless white cards linked by bold curved arrows without hairlines',
    '--typography', 'Avenir Next 18px high-contrast dark ink labels throughout',
    '--viewed', `${path.join(workDir, 'keep-vs-skip.png')},${path.join(previewDir, 'ref-keep-1.png')}`,
  ], env);
  assert.equal(goodAttest.status, 0, goodAttest.stderr);
  const attOut = JSON.parse(goodAttest.stdout);
  assert.equal(attOut.currentState, 'ATTRIBUTED');
  assert.ok(attOut.lockedActions.includes('build --stage 2'));

  // 5. Build Stage 2 MUST refuse before Stage 1
  const skipS1 = runCli(['build', goodFigScript, workDir, '--stage', '2'], env);
  assert.equal(skipS1.status, 2);

  // 6. Build Stage 1 succeeds and advances state to STAGE1
  const s1 = runCli(['build', goodFigScript, workDir, '--stage', '1'], env);
  assert.equal(s1.status, 0, s1.stderr);
  assert.equal(JSON.parse(s1.stdout).currentState, 'STAGE1');

  // 7. Build Stage 3 MUST refuse before Stage 2
  const skipS2 = runCli(['build', goodFigScript, workDir, '--stage', '3'], env);
  assert.equal(skipS2.status, 2);

  // 8. Tampering stage1.png breaks digest integrity lock on Stage 2
  const origS1Png = fs.readFileSync(path.join(workDir, 'stage1.png'));
  fs.writeFileSync(path.join(workDir, 'stage1.png'), Buffer.from('forged'));
  const tamperedS2 = runCli(['build', goodFigScript, workDir, '--stage', '2'], env);
  assert.equal(tamperedS2.status, 2);
  fs.writeFileSync(path.join(workDir, 'stage1.png'), origS1Png);

  // 9. Build Stage 2 succeeds and advances state to STAGE2
  const s2 = runCli(['build', goodFigScript, workDir, '--stage', '2'], env);
  assert.equal(s2.status, 0, s2.stderr);
  assert.equal(JSON.parse(s2.stdout).currentState, 'STAGE2');

  // 10. Long-term style store MUST still NOT exist (read-only during drafting!) and accept MUST refuse at STAGE2
  assert.equal(fs.existsSync(stylesFile), false);
  const earlyAccept = runCli(['accept', workDir, '--author-confirm', '定稿了，以后沿用这个风格'], env);
  assert.equal(earlyAccept.status, 2);

  // 11. Build Stage 3 with active rule violations MUST HARD-REFUSE (exit 3), emit stage3-report.json,
  //     refuse to emit final.pptx / final.scene.json, and keep state at STAGE2!
  const badS3 = runCli(['build', badFigScript, workDir, '--stage', '3'], env);
  assert.equal(badS3.status, 3);
  const badS3Out = JSON.parse(badS3.stdout);
  assert.equal(badS3Out.blocked, true);
  assert.equal(badS3Out.rulesBlocked, true);
  assert.equal(badS3Out.currentState, 'STAGE2');
  assert.ok(badS3Out.ruleViolations >= 4);
  assert.ok(fs.existsSync(path.join(workDir, 'stage3-report.json')));
  assert.equal(fs.existsSync(path.join(workDir, 'final.pptx')), false);
  assert.equal(fs.existsSync(path.join(workDir, 'final.scene.json')), false);

  // 12. Clean Stage 3 PASSES (exit 0), emits all final deliverables, advances state to STAGE3
  const goodS3 = runCli(['build', goodFigScript, workDir, '--stage', '3', '--required', 'Adaptive Planner,Editable Vector'], env);
  assert.equal(goodS3.status, 0, goodS3.stderr);
  const goodS3Out = JSON.parse(goodS3.stdout);
  assert.equal(goodS3Out.ok, true);
  assert.equal(goodS3Out.currentState, 'STAGE3');
  assert.equal(goodS3Out.hardIssues, 0);
  assert.equal(goodS3Out.ruleViolations, 0);
  for (const f of ['final.svg', 'final.png', 'final.pptx', 'final.scene.json', 'review.json', 'manifest.json']) {
    assert.ok(fs.existsSync(path.join(workDir, f)), `missing ${f}`);
  }

  // Long-term styles store is STILL untouched until explicit accept!
  assert.equal(fs.existsSync(stylesFile), false);

  // 13. Status command reports complete ledger state cleanly
  const st = runCli(['status', workDir], env);
  assert.equal(st.status, 0, st.stderr);
  const stOut = JSON.parse(st.stdout);
  assert.equal(stOut.currentState, 'STAGE3');
  assert.equal(stOut.attributionDone, true);
  assert.equal(stOut.skeletonAnchor, 'ref-keep-1');
  assert.equal(stOut.finalDelivered, true);

  // 14. Accept rejects placeholder confirmation & tampered final.svg, succeeds with explicit author confirmation
  const badConfirm = runCli(['accept', workDir, '--author-confirm', 'ok'], env);
  assert.equal(badConfirm.status, 2);

  const origFinalSvg = fs.readFileSync(path.join(workDir, 'final.svg'), 'utf8');
  fs.writeFileSync(path.join(workDir, 'final.svg'), origFinalSvg + ' ');
  const tamperedAccept = runCli(['accept', workDir, '--author-confirm', '定稿了，以后论文都用这个配色和构图'], env);
  assert.equal(tamperedAccept.status, 2);
  fs.writeFileSync(path.join(workDir, 'final.svg'), origFinalSvg);

  const accepted = runCli(['accept', workDir, '--author-confirm', '定稿了，以后论文都用这个配色和构图', '--scope', 'layout,palette,font'], env);
  assert.equal(accepted.status, 0, accepted.stderr);
  const accOut = JSON.parse(accepted.stdout);
  assert.equal(accOut.ok, true);
  assert.equal(accOut.currentState, 'ACCEPTED');
  assert.equal(accOut.style.id, 'style-1');
  assert.deepEqual(accOut.style.scope, ['layout', 'palette', 'font']);
  assert.equal(accOut.style.skeleton, 'ref-keep-1');
  assert.ok(fs.existsSync(stylesFile));

  // 15. List & revoke saved style
  const listed = JSON.parse(runCli(['styles'], env).stdout);
  assert.equal(listed.count, 1);
  const revoked = runCli(['forget-style', 'style-1'], env);
  assert.equal(revoked.status, 0, revoked.stderr);
  assert.equal(JSON.parse(runCli(['styles'], env).stdout).count, 0);
});

test('weak --bypass reasons are rejected while substantive user authorization works cleanly', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fa-bypass-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  for (const weak of ['true', 'auto', 'skip', 'ok', '12345']) {
    const res = runCli(['gate', tmp, '--bypass', weak]);
    assert.notEqual(res.status, 0, `expected --bypass "${weak}" to be rejected`);
  }

  const ok = runCli(['gate', tmp, '--bypass', 'Author explicitly requested skipping picker for quick revision']);
  assert.equal(ok.status, 0, ok.stderr);
  const out = JSON.parse(ok.stdout);
  assert.equal(out.ok, true);
  assert.equal(out.currentState, 'ATTRIBUTED');
});
