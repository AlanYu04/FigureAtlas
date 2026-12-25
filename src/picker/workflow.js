'use strict';
// Deterministic stateful workflow harness for FigureAtlas:
//   PICKING -> GATED -> ATTRIBUTED -> STAGE1 -> STAGE2 -> STAGE3 -> ACCEPTED
// Enforces hard locks in executable code so no AI agent can skip steps, hallucinate
// layout anchors, ship broken SVGs, or silently pollute long-term author style preferences.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const rootDir = path.resolve(__dirname, '..', '..');

const STATES = ['PICKING', 'GATED', 'ATTRIBUTED', 'STAGE1', 'STAGE2', 'STAGE3', 'ACCEPTED'];
const STATE_ORDER = Object.fromEntries(STATES.map((s, i) => [s, i]));
const ALLOWED_SCOPES = new Set(['layout', 'palette', 'font', 'elements', 'icons', 'density']);

const PLACEHOLDER_RE = /^(todo|tbd|ok|okay|yes|no|none|n\/a|na|null|undefined|test|testing|placeholder|skip|auto|same|default|good|nice|looks good|done|pass|true|false|bypass|\.+|-+|_+|\?+|无|暂无|默认|跳过|同上|可以|好的|测试|确认)$/i;

function sha256Text(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function atomicWriteJson(filePath, obj) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmp = path.join(dir, `.${path.basename(filePath)}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(tmp, filePath);
}

function statePath(workDir) {
  return path.join(path.resolve(workDir), 'workflow-state.json');
}

function readState(workDir) {
  const file = statePath(workDir);
  if (!fs.existsSync(file)) return null;
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!data || typeof data !== 'object' || !STATES.includes(data.currentState)) {
    throw Error(`workflow-state.json 状态非法: ${file}`);
  }
  return data;
}

function writeState(workDir, state) {
  const absWork = path.resolve(workDir);
  const next = {
    version: 1,
    workDir: absWork,
    ...state,
    updatedAt: new Date().toISOString(),
  };
  atomicWriteJson(statePath(absWork), next);
  return next;
}

function validateSubstantiveText(value, fieldName, minLen = 8) {
  if (typeof value !== 'string') {
    throw Error(`缺少必填参数 --${fieldName}（需要至少 ${minLen} 个字符的具体说明）`);
  }
  const clean = value.trim().replace(/\s+/g, ' ');
  if (clean.length < minLen) {
    throw Error(`参数 --${fieldName} 内容过短（${clean.length} < ${minLen} 字符），请给出具体视觉观察而非占位符`);
  }
  if (PLACEHOLDER_RE.test(clean)) {
    throw Error(`参数 --${fieldName} 不能使用占位词 "${clean}"，必须填写真实结论`);
  }
  if (/^(.)\1+$/.test(clean.replace(/\s+/g, ''))) {
    throw Error(`参数 --${fieldName} 不能是重复字符`);
  }
  return clean;
}

function validateBypassReason(reason) {
  if (typeof reason !== 'string' || reason === 'true') {
    throw Error('使用 --bypass 必须提供用户明确授权跳过选图的原话或具体原因（至少 6 个字符）');
  }
  const clean = reason.trim().replace(/\s+/g, ' ');
  if (clean.length < 6 || PLACEHOLDER_RE.test(clean)) {
    throw Error(`--bypass 原因无效 ("${clean}")：请提供至少 6 个字符的明确用户授权说明，不能用 auto/skip/true 等占位词`);
  }
  return clean;
}

function lockedActionsFor(currentState) {
  switch (currentState) {
    case 'PICKING':
      return ['attest', 'build --stage 1', 'build --stage 2', 'build --stage 3', 'accept'];
    case 'GATED':
      return ['build --stage 1', 'build --stage 2', 'build --stage 3', 'accept'];
    case 'ATTRIBUTED':
      return ['build --stage 2', 'build --stage 3', 'accept'];
    case 'STAGE1':
      return ['build --stage 3', 'accept'];
    case 'STAGE2':
      return ['accept'];
    case 'STAGE3':
      return [];
    case 'ACCEPTED':
      return [];
    default:
      return ['gate', 'attest', 'build --stage 1', 'build --stage 2', 'build --stage 3', 'accept'];
  }
}

function nextCommandFor(workDir, currentState, briefPack = null) {
  const absWork = path.resolve(workDir);
  if (currentState === 'PICKING') {
    return `Wait for author to finish picking, then run: node tools/figureatlas.js gate "${absWork}"`;
  }
  if (currentState === 'GATED') {
    const anchorHint = briefPack?.layoutPicks?.[0]?.id || briefPack?.picks?.[0]?.id || '<kept-anchor-id>';
    const viewedHints = [];
    if (briefPack?.keepVsSkipSheet) viewedHints.push(briefPack.keepVsSkipSheet);
    if (briefPack?.layoutPicks?.[0]?.previewPath) viewedHints.push(briefPack.layoutPicks[0].previewPath);
    const viewedFlag = viewedHints.length ? ` --viewed "${viewedHints.join(',')}"` : '';
    return `Visually inspect keep-vs-skip.png and layoutPicks images, then run: node tools/figureatlas.js attest "${absWork}" --skeleton "${anchorHint}" --layout "<构图归因>" --palette "<配色归因>" --elements "<元素归因>" --typography "<字体归因>"${viewedFlag}`;
  }
  if (currentState === 'ATTRIBUTED') {
    return `node tools/figureatlas.js build "${path.join(absWork, 'figure.js')}" "${absWork}" --stage 1`;
  }
  if (currentState === 'STAGE1') {
    return `Visually inspect stage1.png, then run: node tools/figureatlas.js build "${path.join(absWork, 'figure.js')}" "${absWork}" --stage 2`;
  }
  if (currentState === 'STAGE2') {
    return `Visually inspect stage2.png, then run: node tools/figureatlas.js build "${path.join(absWork, 'figure.js')}" "${absWork}" --stage 3 --required "<必留术语1,必留术语2>"`;
  }
  if (currentState === 'STAGE3') {
    return `Visually inspect final.png and deliver to author; run stop when done. Only if author explicitly confirms saving style long-term: node tools/figureatlas.js accept "${absWork}" --author-confirm "<作者确认原话>" --scope "layout,palette,font"`;
  }
  if (currentState === 'ACCEPTED') {
    return `Workflow accepted and style saved. Stop picker if still running: node tools/figureatlas.js stop "${absWork}"`;
  }
  return `node tools/figureatlas.js start "${absWork}" --role "方法" --brief "<一句话图意>"`;
}

function guidance(workDir, currentState, briefPack = null) {
  return {
    currentState: currentState || 'NONE',
    lockedActions: lockedActionsFor(currentState),
    nextCommand: nextCommandFor(workDir, currentState, briefPack),
  };
}

function recordPicking(workDir, meta) {
  const absWork = path.resolve(workDir);
  const existing = readState(absWork);
  const history = existing?.history ? [...existing.history] : [];
  history.push({ state: 'PICKING', event: 'start', at: new Date().toISOString() });
  return writeState(absWork, {
    currentState: 'PICKING',
    gateMode: null,
    gateToken: null,
    role: meta.role || '方法',
    digests: {},
    attribution: null,
    acceptance: null,
    history,
  });
}

function recordGate(workDir, pack, autoAttribution = null) {
  const absWork = path.resolve(workDir);
  const packPath = path.join(absWork, 'brief-pack.json');
  const existing = readState(absWork);
  const history = existing?.history ? [...existing.history] : [];
  const nextState = autoAttribution ? 'ATTRIBUTED' : 'GATED';
  history.push({ state: nextState, event: `gate:${pack.mode}`, at: new Date().toISOString() });

  const digests = {
    briefPack: sha256File(packPath),
  };
  if (autoAttribution) {
    const attrPath = path.join(absWork, 'attribution.json');
    atomicWriteJson(attrPath, autoAttribution);
    digests.attribution = sha256File(attrPath);
  }

  return writeState(absWork, {
    currentState: nextState,
    gateMode: pack.mode,
    gateToken: pack.gateToken,
    role: pack.role || '方法',
    digests,
    attribution: autoAttribution ? {
      skeleton: autoAttribution.skeleton,
      viewed: autoAttribution.viewed || [],
      mode: autoAttribution.mode,
    } : null,
    acceptance: null,
    history,
  });
}

function resolveExistingFile(workDir, rawPath) {
  const trimmed = String(rawPath || '').trim();
  if (!trimmed) return null;
  const candidates = [
    path.resolve(trimmed),
    path.resolve(workDir, trimmed),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile() && fs.statSync(c).size > 0) {
      return c;
    }
  }
  return null;
}

function recordAttest(workDir, params) {
  const absWork = path.resolve(workDir);
  const packPath = path.join(absWork, 'brief-pack.json');
  if (!fs.existsSync(packPath)) {
    throw Error('门禁阻断：缺少 brief-pack.json，必须先通过 `gate` 才能执行 `attest`。');
  }
  const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
  if (!pack.gateToken) {
    throw Error('门禁阻断：brief-pack.json 缺少有效 gateToken，请重新执行 `gate`。');
  }

  const state = readState(absWork);
  if (!state) {
    throw Error('状态账本缺失：未找到 workflow-state.json，请先执行 `gate`。');
  }
  if (!['GATED', 'ATTRIBUTED'].includes(state.currentState)) {
    throw Error(`状态门禁阻断：当前状态为 ${state.currentState}，仅允许在 GATED 或 ATTRIBUTED 状态执行 attest。`);
  }
  if (state.gateToken !== pack.gateToken || (state.digests?.briefPack && state.digests.briefPack !== sha256File(packPath))) {
    throw Error('门禁篡改检查失败：brief-pack.json 与 workflow-state.json 不一致，请重新运行 `gate`。');
  }

  const skeleton = String(params.skeleton || '').trim();
  if (!skeleton || PLACEHOLDER_RE.test(skeleton)) {
    throw Error('缺少有效构图骨架锚点 --skeleton "<kept-id>"（不能留空或填占位词）。');
  }

  const layout = validateSubstantiveText(params.layout, 'layout', 8);
  const palette = validateSubstantiveText(params.palette, 'palette', 8);
  const elements = validateSubstantiveText(params.elements, 'elements', 8);
  const typography = validateSubstantiveText(params.typography, 'typography', 8);

  const isRealPicker = ['picker-saved', 'picker-active-with-picks'].includes(pack.mode);
  let anchorRecord = null;
  if (isRealPicker) {
    const layoutPicks = Array.isArray(pack.layoutPicks) ? pack.layoutPicks : [];
    const allPicks = Array.isArray(pack.picks) ? pack.picks : [];
    const skippedIds = new Set((pack.skipped || []).map(s => s.id).filter(Boolean));
    const keptPool = layoutPicks.length > 0 ? layoutPicks : allPicks;
    const allKeptIds = new Set(allPicks.map(p => p.id).filter(Boolean));
    const allowedIds = new Set(keptPool.map(p => p.id).filter(Boolean));

    if (skippedIds.has(skeleton) && !allKeptIds.has(skeleton)) {
      throw Error(`骨架锚点被拒："${skeleton}" 是作者跳过(SKIPPED)的图，严禁复刻弃图！允许的留图 ID: ${[...allowedIds].join(', ')}`);
    }
    if (!allowedIds.has(skeleton)) {
      throw Error(`骨架锚点幻觉被拒："${skeleton}" 不在作者本次保留的 ${layoutPicks.length ? 'layoutPicks' : 'picks'} 中！合法 ID: ${[...allowedIds].join(', ')}`);
    }
    anchorRecord = keptPool.find(p => p.id === skeleton) || allPicks.find(p => p.id === skeleton) || null;
  }

  // Validate --viewed files exist on disk AND cover keep-vs-skip.png + anchor preview when present
  const viewedRaw = Array.isArray(params.viewed)
    ? params.viewed
    : String(params.viewed || '').split(/[,，;；]+/).map(s => s.trim()).filter(Boolean);

  const resolvedViewed = [];
  for (const item of viewedRaw) {
    const resolved = resolveExistingFile(absWork, item);
    if (!resolved) {
      throw Error(`--viewed 文件不存在或为空: "${item}"（必须先真实查看磁盘上的图片文件）`);
    }
    if (!resolvedViewed.includes(resolved)) resolvedViewed.push(resolved);
  }

  const requiredFiles = [];
  const kvsPath = pack.keepVsSkipSheet && fs.existsSync(pack.keepVsSkipSheet)
    ? path.resolve(pack.keepVsSkipSheet)
    : (fs.existsSync(path.join(absWork, 'keep-vs-skip.png')) ? path.join(absWork, 'keep-vs-skip.png') : null);
  if (kvsPath) requiredFiles.push({ label: 'keep-vs-skip.png', abs: kvsPath });
  if (anchorRecord?.previewPath && fs.existsSync(anchorRecord.previewPath)) {
    requiredFiles.push({ label: `skeleton anchor preview (${path.basename(anchorRecord.previewPath)})`, abs: path.resolve(anchorRecord.previewPath) });
  }

  for (const req of requiredFiles) {
    if (!resolvedViewed.includes(req.abs)) {
      throw Error(`--viewed 缺少必看参考图 ${req.label}（${req.abs}）。请先用看图工具查看该图并在 --viewed 中列出路径。`);
    }
  }

  const attribution = {
    version: 1,
    mode: isRealPicker ? 'visual-verified' : `${pack.mode}-attested`,
    gateToken: pack.gateToken,
    briefPackSha256: sha256File(packPath),
    skeleton,
    axes: { layout, palette, elements, typography },
    viewed: resolvedViewed,
    attestedAt: new Date().toISOString(),
  };

  const attrPath = path.join(absWork, 'attribution.json');
  atomicWriteJson(attrPath, attribution);

  const history = [...(state.history || []), { state: 'ATTRIBUTED', event: 'attest', skeleton, at: attribution.attestedAt }];
  const nextState = writeState(absWork, {
    ...state,
    currentState: 'ATTRIBUTED',
    digests: {
      ...(state.digests || {}),
      attribution: sha256File(attrPath),
    },
    attribution: {
      skeleton,
      viewed: resolvedViewed,
      mode: attribution.mode,
    },
    history,
  });

  return { attribution, attributionPath: attrPath, state: nextState };
}

function assertStageReady(workDir, stage) {
  const absWork = path.resolve(workDir);
  const packPath = path.join(absWork, 'brief-pack.json');
  if (!fs.existsSync(packPath)) {
    throw Error('门禁缺失：当前工作目录没有 brief-pack.json。请先运行 `gate` 通过选图门禁。');
  }
  const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
  if (!pack.gateToken || !['picker-saved', 'picker-active-with-picks', 'explicit-bypass', 'preset-reference'].includes(pack.mode)) {
    throw Error('门禁令牌无效：请重新运行 `gate`。');
  }

  const state = readState(absWork);
  if (!state) {
    throw Error('状态账本缺失：当前工作目录没有 workflow-state.json，请先按流程运行 `gate`。');
  }
  if (state.gateToken !== pack.gateToken) {
    throw Error('门禁令牌不匹配：workflow-state.json 与 brief-pack.json 不一致，请重新执行 `gate`。');
  }
  if (state.digests?.briefPack && state.digests.briefPack !== sha256File(packPath)) {
    throw Error('完整性校验失败：brief-pack.json 已被修改，请重新运行 `gate`。');
  }

  const attrPath = path.join(absWork, 'attribution.json');
  if (STATE_ORDER[state.currentState] < STATE_ORDER.ATTRIBUTED || !fs.existsSync(attrPath)) {
    throw Error(`阶段 1 门禁阻断：当前状态为 ${state.currentState}，尚未完成 4 角度视觉归因与骨架锚定！请先查看 keep-vs-skip.png 和 layoutPicks 原图，再运行 \`attest\`。`);
  }
  const attr = JSON.parse(fs.readFileSync(attrPath, 'utf8'));
  if (attr.gateToken !== pack.gateToken) {
    throw Error('归因记录与当前门禁令牌不匹配，请重新运行 `attest`。');
  }
  if (state.digests?.attribution && state.digests.attribution !== sha256File(attrPath)) {
    throw Error('完整性校验失败：attribution.json 已被外部篡改，请重新运行 `attest`。');
  }

  if (stage >= 2) {
    const s1Svg = path.join(absWork, 'stage1.svg');
    const s1Png = path.join(absWork, 'stage1.png');
    if (STATE_ORDER[state.currentState] < STATE_ORDER.STAGE1) {
      throw Error(`阶段 2 门禁阻断：当前状态为 ${state.currentState}，必须先完成 \`build --stage 1\`（无边框线框定构图）才能进入 Stage 2。`);
    }
    if (!fs.existsSync(s1Svg) || !fs.existsSync(s1Png) || fs.statSync(s1Svg).size === 0 || fs.statSync(s1Png).size === 0) {
      throw Error('阶段 2 门禁阻断：缺少非空的 stage1.svg 或 stage1.png。必须先完成 --stage 1 渲染核验。');
    }
    if (state.digests?.stage1Svg && state.digests.stage1Svg !== sha256File(s1Svg)) {
      throw Error('阶段 2 完整性校验失败：stage1.svg 与账本摘要不一致，请重跑 --stage 1。');
    }
    if (state.digests?.stage1Png && state.digests.stage1Png !== sha256File(s1Png)) {
      throw Error('阶段 2 完整性校验失败：stage1.png 与账本摘要不一致，请重跑 --stage 1。');
    }
  }

  if (stage === 3) {
    const s2Svg = path.join(absWork, 'stage2.svg');
    const s2Png = path.join(absWork, 'stage2.png');
    if (STATE_ORDER[state.currentState] < STATE_ORDER.STAGE2) {
      throw Error(`阶段 3 门禁阻断：当前状态为 ${state.currentState}，必须先完成 \`build --stage 2\`（全彩+图标版）才能导出 Stage 3 终稿。`);
    }
    if (!fs.existsSync(s2Svg) || !fs.existsSync(s2Png) || fs.statSync(s2Svg).size === 0 || fs.statSync(s2Png).size === 0) {
      throw Error('阶段 3 门禁阻断：缺少非空的 stage2.svg 或 stage2.png。必须先完成 --stage 2 并肉眼自查。');
    }
    if (state.digests?.stage2Svg && state.digests.stage2Svg !== sha256File(s2Svg)) {
      throw Error('阶段 3 完整性校验失败：stage2.svg 与账本摘要不一致，请重跑 --stage 2。');
    }
    if (state.digests?.stage2Png && state.digests.stage2Png !== sha256File(s2Png)) {
      throw Error('阶段 3 完整性校验失败：stage2.png 与账本摘要不一致，请重跑 --stage 2。');
    }
  }

  return { pack, state, attribution: attr };
}

function recordStageComplete(workDir, stage, files) {
  const absWork = path.resolve(workDir);
  const state = readState(absWork);
  const digests = { ...(state.digests || {}) };
  let targetState = state.currentState;

  if (stage === 1) {
    digests.stage1Svg = sha256File(files.svg);
    digests.stage1Png = sha256File(files.png);
    if (STATE_ORDER[targetState] < STATE_ORDER.STAGE1) targetState = 'STAGE1';
    else targetState = 'STAGE1';
  } else if (stage === 2) {
    digests.stage2Svg = sha256File(files.svg);
    digests.stage2Png = sha256File(files.png);
    targetState = 'STAGE2';
  } else if (stage === 3) {
    digests.finalSvg = sha256File(files.svg);
    digests.finalPng = sha256File(files.png);
    targetState = 'STAGE3';
  }

  const history = [...(state.history || []), { state: targetState, event: `build:stage${stage}`, at: new Date().toISOString() }];
  return writeState(absWork, {
    ...state,
    currentState: targetState,
    digests,
    history,
  });
}

// ---------- Long-Term Approved Style Store (Read-Only during draft loop!) ----------

function resolveStylesFile(opts = {}) {
  if (typeof opts === 'string') return path.resolve(opts);
  if (opts && opts.file) return path.resolve(opts.file);
  if (process.env.FIGUREATLAS_STYLES_FILE) return path.resolve(process.env.FIGUREATLAS_STYLES_FILE);
  return path.join(rootDir, '.private', 'approved-styles.json');
}

function loadApprovedStyles(opts = {}) {
  const file = resolveStylesFile(opts);
  if (!fs.existsSync(file)) return [];
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!data || !Array.isArray(data.styles)) throw Error('Invalid approved-styles file');
  return data.styles.filter(s => s && s.active !== false);
}

function acceptStyle(workDir, opts = {}) {
  const absWork = path.resolve(workDir);
  const state = readState(absWork);
  if (!state) {
    throw Error('拒绝写入长期偏好：未找到 workflow-state.json。');
  }
  if (state.currentState !== 'STAGE3') {
    throw Error(`拒绝写入长期偏好：当前状态为 ${state.currentState}，仅允许在 STAGE3（0 排版报错且 0 活跃规则违规）定稿后经作者明确确认才能保存长期偏好。`);
  }

  const authorConfirm = validateSubstantiveText(opts.authorConfirm, 'author-confirm', 4);

  const rawScopes = Array.isArray(opts.scope)
    ? opts.scope
    : String(opts.scope || 'layout,palette,font').split(/[,，;；]+/).map(s => s.trim()).filter(Boolean);
  if (!rawScopes.length) {
    throw Error('必须指定至少一个保存维度 --scope（如 layout,palette,font）');
  }
  for (const sc of rawScopes) {
    if (!ALLOWED_SCOPES.has(sc)) {
      throw Error(`非法 scope "${sc}"，可选值: ${[...ALLOWED_SCOPES].join(', ')}`);
    }
  }
  const scope = [...new Set(rawScopes)];

  const finalSvg = path.join(absWork, 'final.svg');
  const finalPptx = path.join(absWork, 'final.pptx');
  const finalScenePath = path.join(absWork, 'final.scene.json');
  const reviewPath = path.join(absWork, 'review.json');
  const packPath = path.join(absWork, 'brief-pack.json');

  for (const f of [finalSvg, finalPptx, finalScenePath, reviewPath, packPath]) {
    if (!fs.existsSync(f)) {
      throw Error(`拒绝写入长期偏好：缺少定稿文件 ${path.basename(f)}。`);
    }
  }
  const actualSvgHash = sha256File(finalSvg);
  if (state.digests?.finalSvg && state.digests.finalSvg !== actualSvgHash) {
    throw Error('拒绝写入长期偏好：final.svg 已被修改，与 STAGE3 审核摘要不符。请重跑 --stage 3。');
  }

  const review = JSON.parse(fs.readFileSync(reviewPath, 'utf8'));
  if ((review.hardIssues ?? 1) !== 0 || review.rulesBlocked === true) {
    throw Error('拒绝写入长期偏好：终稿复核存在未修复的硬错误或规则违规。');
  }

  const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
  const finalScene = JSON.parse(fs.readFileSync(finalScenePath, 'utf8'));
  const attr = fs.existsSync(path.join(absWork, 'attribution.json'))
    ? JSON.parse(fs.readFileSync(path.join(absWork, 'attribution.json'), 'utf8'))
    : null;

  const stylesFile = resolveStylesFile({ file: opts.stylesFile });
  const storeData = fs.existsSync(stylesFile)
    ? JSON.parse(fs.readFileSync(stylesFile, 'utf8'))
    : { version: 1, styles: [] };
  if (!storeData || !Array.isArray(storeData.styles)) throw Error('Invalid approved-styles file');

  let maxNum = 0;
  for (const s of storeData.styles) {
    const m = /^style-(\d+)$/.exec(String(s.id || ''));
    if (m) maxNum = Math.max(maxNum, Number(m[1]));
  }
  const now = new Date().toISOString();
  const record = {
    id: `style-${maxNum + 1}`,
    name: String(opts.name || finalScene.name || path.basename(absWork)).trim(),
    role: pack.role || '方法',
    scope,
    authorConfirm,
    skeleton: attr?.skeleton || null,
    palette: pack.palette || [],
    font: finalScene.font || pack.profile?.font || 'Avenir Next',
    provenance: {
      workDir: absWork,
      gateMode: pack.mode,
      gateToken: pack.gateToken,
      finalSvgSha256: actualSvgHash,
      approvedAt: now,
    },
    active: true,
  };
  storeData.styles.push(record);
  atomicWriteJson(stylesFile, storeData);

  const history = [...(state.history || []), { state: 'ACCEPTED', event: 'accept', styleId: record.id, at: now }];
  const nextState = writeState(absWork, {
    ...state,
    currentState: 'ACCEPTED',
    acceptance: {
      styleId: record.id,
      scope,
      authorConfirm,
      approvedAt: now,
      stylesFile,
    },
    history,
  });

  return { record, stylesFile, state: nextState };
}

function forgetStyle(styleId, opts = {}) {
  const stylesFile = resolveStylesFile(opts);
  if (!fs.existsSync(stylesFile)) {
    throw Error(`未找到长期风格记录: ${styleId}`);
  }
  const storeData = JSON.parse(fs.readFileSync(stylesFile, 'utf8'));
  if (!storeData || !Array.isArray(storeData.styles)) throw Error('Invalid approved-styles file');
  let found = null;
  for (const s of storeData.styles) {
    if (s.id === styleId && s.active !== false) {
      s.active = false;
      s.revokedAt = new Date().toISOString();
      found = s;
      break;
    }
  }
  if (!found) throw Error(`未找到活跃的长期风格记录: ${styleId}`);
  atomicWriteJson(stylesFile, storeData);
  return found;
}

module.exports = {
  STATES,
  STATE_ORDER,
  ALLOWED_SCOPES,
  sha256Text,
  sha256File,
  statePath,
  readState,
  writeState,
  validateSubstantiveText,
  validateBypassReason,
  lockedActionsFor,
  nextCommandFor,
  guidance,
  recordPicking,
  recordGate,
  recordAttest,
  assertStageReady,
  recordStageComplete,
  resolveStylesFile,
  loadApprovedStyles,
  acceptStyle,
  forgetStyle,
};
