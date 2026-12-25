#!/usr/bin/env node
'use strict';
// Unified FigureAtlas pipeline CLI:
//   start   -> One-command isolated picker launch (auto free port, anti-fatigue compact deck)
//   gate    -> Auto-finish picker, enforce hard gate, extract BOTH kept & skipped votes,
//              highlight layoutPicks, and render keep-vs-skip.png for 4-angle visual taste attribution
//   icons   -> Search 5,038 native-ready vector icons (including 1,164 colorful Fluent icons)
//   build   -> Enforce 3-stage progression (Stage 1 Wireframe -> Stage 2 Color+Icons -> Stage 3 Final SVG/PNG/PPTX/Figma)
//   compare -> Render 2-3 palettes on the EXACT same layout into themes-compare.png
//   render  -> Render any SVG to crisp 2x PNG via headless Chrome (or macOS qlmanage)
//   stop    -> Stop an isolated task picker cleanly
//   check   -> Inspect gate/stage/delivery status of a workspace
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { execFileSync, spawn } = require('node:child_process');

const rootDir = path.resolve(__dirname, '..');
const S = require(path.join(rootDir, 'src', 'craft', 'scene'));
const V = require(path.join(rootDir, 'src', 'craft', 'vectors'));
const P = require(path.join(rootDir, 'src', 'craft', 'precision'));
const Team = require(path.join(rootDir, 'src', 'export', 'team'));
const PPTX = require(path.join(rootDir, 'src', 'export', 'pptx'));

const COMPACT_AXES = ['layout', 'style', 'colors', 'icons'];
const ALL_AXES = ['task', 'layout', 'style', 'colors', 'palette', 'icons', 'font'];

const usage = [
  '用法:',
  '  node tools/studio-draw.js presets                                                # 查看内置可选风格参考包（含作者预存风格）',
  '  node tools/studio-draw.js start <workDir> --role <方法|动机|宣传首图|实验> --brief "<一句话图意>" [--keywords "词1,词2"] [--axes "layout,style,colors,icons" | all] [--per-axis 10]',
  '  node tools/studio-draw.js gate <workDir> [--preset <风格ID>] [--bypass "<用户明确授权跳过原因>"] [--no-finish]',
  '  node tools/studio-draw.js gate <pickerURL|sessionDir> <workDir> [--bypass "<原因>"] [--previews <dir>]',
  '  node tools/studio-draw.js icons <关键词> [--category <分类>] [--color-only] [--limit 12]',
  '  node tools/studio-draw.js build <script.js|scene.json> <workDir> --stage <1|2|3> [--wireframe] [--required "词1,词2"] [--allow-small-font]',
  '  node tools/studio-draw.js compare <script.js> <workDir> --themes "t1,t2,t3"',
  '  node tools/studio-draw.js render <input.svg> <output.png> [--scale 2]',
  '  node tools/studio-draw.js stop <workDir>',
  '  node tools/studio-draw.js check <workDir>',
].join('\n');

function loadPresetIndex() {
  const idxPath = path.join(rootDir, 'presets', 'index.json');
  if (!fs.existsSync(idxPath)) return { version: 1, note: '', presets: [] };
  return JSON.parse(fs.readFileSync(idxPath, 'utf8'));
}

function loadPreset(id) {
  const clean = String(id || '').trim();
  if (!/^[a-z0-9-]+$/i.test(clean)) throw Error(`非法风格 ID: ${clean}`);
  const filePath = path.join(rootDir, 'presets', `${clean}.json`);
  if (!fs.existsSync(filePath)) {
    const avail = loadPresetIndex().presets.map(p => p.id).join(', ');
    throw Error(`未找到预存风格 "${clean}"。可用可选风格参考: ${avail || '(无)'}`);
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function cmdPresets() {
  const idx = loadPresetIndex();
  console.log(JSON.stringify({
    ok: true,
    note: idx.note,
    count: idx.presets.length,
    presets: idx.presets,
  }, null, 2));
}

function sha256(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function parseFlags(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
    } else {
      pos.push(a);
    }
  }
  return { pos, flags };
}

function splitList(val) {
  if (!val || val === true) return [];
  return String(val).split(/[,，、;；]+/).map(s => s.trim()).filter(Boolean);
}

function findChrome() {
  const envBin = process.env.FIGUREATLAS_CHROME || process.env.CHROME_PATH;
  if (envBin && fs.existsSync(envBin)) return envBin;
  const candidates = [];
  if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Google Chrome Beta.app/Contents/MacOS/Google Chrome Beta',
      '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'
    );
  } else if (process.platform === 'win32') {
    const roots = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
    const rels = [
      ['Google', 'Chrome', 'Application', 'chrome.exe'],
      ['Microsoft', 'Edge', 'Application', 'msedge.exe'],
      ['BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'],
      ['Chromium', 'Application', 'chrome.exe'],
    ];
    for (const r of roots) for (const rel of rels) candidates.push(path.join(r, ...rel));
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/snap/bin/chromium',
      '/usr/bin/microsoft-edge',
      '/usr/bin/brave-browser'
    );
  }
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  const names = process.platform === 'win32'
    ? ['chrome.exe', 'msedge.exe']
    : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'];
  const locator = process.platform === 'win32' ? 'where' : 'which';
  for (const bin of names) {
    try {
      const out = execFileSync(locator, [bin], { stdio: 'pipe', timeout: 3000 }).toString('utf8').split(/\r?\n/)[0].trim();
      if (out && fs.existsSync(out)) return out;
    } catch {}
  }
  return null;
}

function renderHtmlToPng(htmlText, pngPath, width, height, scale = 2) {
  const absPng = path.resolve(pngPath);
  const chrome = findChrome();
  if (!chrome) return null;
  const tmpHtml = path.join(path.dirname(absPng), `.render-${process.pid}-${Date.now()}.html`);
  fs.writeFileSync(tmpHtml, htmlText, { mode: 0o600 });
  try {
    execFileSync(chrome, [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      `--force-device-scale-factor=${scale}`,
      `--window-size=${width},${height}`,
      `--screenshot=${absPng}`,
      pathToFileURL(tmpHtml).href,
    ], { stdio: 'pipe', timeout: 30000 });
    if (fs.existsSync(absPng) && fs.statSync(absPng).size > 0) {
      return { renderer: 'chrome-headless', width: width * scale, height: height * scale };
    }
  } finally {
    try { fs.unlinkSync(tmpHtml); } catch {}
  }
  return null;
}

function svgSize(svgText) {
  const vb = svgText.match(/viewBox="[\d.\-]+\s+[\d.\-]+\s+([\d.]+)\s+([\d.]+)"/i);
  if (vb) return { width: Math.ceil(Number(vb[1])), height: Math.ceil(Number(vb[2])) };
  const wm = svgText.match(/\bwidth="([\d.]+)"/i);
  const hm = svgText.match(/\bheight="([\d.]+)"/i);
  return { width: Math.ceil(Number(wm?.[1] || 1440)), height: Math.ceil(Number(hm?.[1] || 760)) };
}

function renderSvgToPng(svgPath, pngPath, scale = 2) {
  const absSvg = path.resolve(svgPath);
  const absPng = path.resolve(pngPath);
  const svgText = fs.readFileSync(absSvg, 'utf8');
  const { width, height } = svgSize(svgText);
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;width:${width}px;height:${height}px;overflow:hidden;background:#fff}svg{display:block;width:${width}px;height:${height}px}</style></head><body>${svgText}</body></html>`;
  const res = renderHtmlToPng(html, absPng, width, height, scale);
  if (res) return res;
  if (process.platform === 'darwin' && fs.existsSync('/usr/bin/qlmanage')) {
    const outDir = path.dirname(absPng);
    execFileSync('/usr/bin/qlmanage', ['-t', '-s', String(Math.max(width, height)), '-o', outDir, absSvg], { stdio: 'pipe', timeout: 30000 });
    const generated = path.join(outDir, path.basename(absSvg) + '.png');
    if (fs.existsSync(generated)) {
      fs.renameSync(generated, absPng);
      return { renderer: 'qlmanage', width, height };
    }
  }
  throw Error('未找到可用的 SVG 渲染器（请安装 Chrome / Chromium / Edge，或通过环境变量 FIGUREATLAS_CHROME 指定浏览器路径）');
}

function findFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function detectLocalLibrary(flags) {
  if (flags.library && flags.previews) {
    return { library: path.resolve(flags.library), previews: path.resolve(flags.previews), votes: flags.votes ? path.resolve(flags.votes) : null };
  }
  if (flags.offline) return { library: null, previews: null, votes: null };
  const relDir = path.join(rootDir, '.private', 'atlas', 'releases');
  if (fs.existsSync(relDir)) {
    const dirs = fs.readdirSync(relDir)
      .filter(d => fs.existsSync(path.join(relDir, d, 'library.json')) && fs.existsSync(path.join(relDir, d, 'preview')))
      .sort()
      .reverse();
    if (dirs.length) {
      const best = path.join(relDir, dirs[0]);
      const votesFile = path.join(rootDir, '.private', 'atlas', 'seed', 'author-votes.csv');
      return {
        library: path.join(best, 'library.json'),
        previews: path.join(best, 'preview'),
        votes: fs.existsSync(votesFile) ? votesFile : null,
      };
    }
  }
  return { library: null, previews: null, votes: null };
}

async function agentHttp(urlBase, body) {
  const url = new URL('/agent', urlBase);
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { origin: url.origin, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Error(`选图台请求失败 (HTTP ${res.status})`);
  const data = await res.json();
  if (data.error) throw Error(data.error);
  return data;
}

async function cmdStart(pos, flags) {
  const [workDir] = pos;
  if (!workDir) throw Error(usage);
  const absWork = path.resolve(workDir);
  const studioDir = path.join(absWork, 'studio');
  fs.mkdirSync(studioDir, { recursive: true, mode: 0o700 });

  const port = flags.port && Number(flags.port) > 0 ? Number(flags.port) : await findFreePort();
  const url = `http://127.0.0.1:${port}/`;
  const role = flags.role || '方法';
  const brief = String(flags.brief || `${role}图候选筛选`).trim();
  const axesArg = flags.axes === 'all' ? ALL_AXES : (flags.axes ? splitList(flags.axes) : COMPACT_AXES);
  const perAxis = Math.min(20, Math.max(6, Number(flags['per-axis'] || 10)));
  const keywords = splitList(flags.keywords);
  const operations = splitList(flags.operations);
  const iconUses = splitList(flags['icon-uses']);

  const lib = detectLocalLibrary(flags);
  const args = [path.join(rootDir, 'tools', 'agent.js'), 'start', studioDir, String(port)];
  if (lib.library && lib.previews) {
    args.push(lib.library, lib.previews);
    if (lib.votes) args.push(lib.votes);
  }

  const env = { ...process.env };
  const palFile = path.join(rootDir, '.private', 'style4', 'palettes.json');
  if (!env.FIGUREATLAS_PALETTES && fs.existsSync(palFile)) env.FIGUREATLAS_PALETTES = palFile;

  const logOut = fs.openSync(path.join(absWork, 'picker.log'), 'a', 0o600);
  const logErr = fs.openSync(path.join(absWork, 'picker.err'), 'a', 0o600);
  const child = spawn(process.execPath, args, {
    cwd: rootDir,
    env,
    detached: true,
    stdio: ['ignore', logOut, logErr],
  });
  child.unref();
  fs.closeSync(logOut);
  fs.closeSync(logErr);

  // Wait for picker HTTP readiness
  let ready = false;
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(1000) });
      if (r.ok) { ready = true; break; }
    } catch {}
    await new Promise(r => setTimeout(r, 250));
  }
  if (!ready) {
    try { process.kill(child.pid); } catch {}
    throw Error(`选图台启动超时，请检查 ${path.join(absWork, 'picker.err')}`);
  }

  // Push compact learn brief immediately
  const st0 = await agentHttp(url);
  const learnPayload = { role, brief, axes: axesArg, perAxis };
  if (keywords.length) learnPayload.keywords = keywords;
  if (operations.length) learnPayload.operations = operations;
  if (iconUses.length) learnPayload.iconUses = iconUses;
  const st1 = await agentHttp(url, { command: 'learn', data: learnPayload, revision: st0.revision });

  const meta = {
    url,
    port,
    pid: child.pid,
    studioDir,
    library: lib.library,
    previewDir: lib.previews,
    role,
    brief,
    axes: axesArg,
    perAxis,
    startedAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(absWork, 'picker.json'), JSON.stringify(meta, null, 2) + '\n', { mode: 0o600 });

  console.log(JSON.stringify({
    ok: true,
    url,
    port,
    pid: child.pid,
    libraryMode: lib.library ? 'local-atlas' : 'builtin-examples',
    role,
    axes: axesArg,
    perAxis,
    sections: st1.sections,
    totalCards: (st1.sections || []).reduce((s, x) => s + x.total, 0),
    sshTunnelHint: `ssh -fNT -L 127.0.0.1:${port}:127.0.0.1:${port} <your-remote-host>`,
    nextStep: `请把 ${url} 发给作者选图，停下等作者回复「选好了/结束了」，然后执行 node tools/studio-draw.js gate "${absWork}"。`,
  }, null, 2));
}

function cmdStop(pos) {
  const [workDir] = pos;
  if (!workDir) throw Error('用法: node tools/studio-draw.js stop <workDir>');
  const metaPath = path.join(path.resolve(workDir), 'picker.json');
  if (!fs.existsSync(metaPath)) {
    console.log(JSON.stringify({ ok: true, stopped: false, reason: '未找到 picker.json' }));
    return;
  }
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  let stopped = false;
  if (meta.pid) {
    try { process.kill(meta.pid, 'SIGTERM'); stopped = true; } catch {}
  }
  console.log(JSON.stringify({ ok: true, stopped, pid: meta.pid, port: meta.port }));
}

function readSessionFile(sessionPath) {
  const file = fs.statSync(sessionPath).isDirectory() ? path.join(sessionPath, 'session.json') : sessionPath;
  if (!fs.existsSync(file)) return null;
  return { file, data: JSON.parse(fs.readFileSync(file, 'utf8')) };
}

function resolvePreviewDir(explicit, pickerMeta, sessionDir) {
  if (explicit && fs.existsSync(explicit)) return path.resolve(explicit);
  if (pickerMeta?.previewDir && fs.existsSync(pickerMeta.previewDir)) return path.resolve(pickerMeta.previewDir);
  if (sessionDir) {
    const sibling = path.resolve(sessionDir, '..', 'preview');
    if (fs.existsSync(sibling)) return sibling;
  }
  const detected = detectLocalLibrary({});
  return detected.previews;
}

function findPreviewFile(previewDir, id) {
  if (!previewDir || !id) return null;
  for (const name of [id, id.replace(/^local-/, '')]) {
    for (const ext of ['webp', 'png', 'jpg', 'jpeg']) {
      const f = path.join(previewDir, `${name}.${ext}`);
      if (fs.existsSync(f)) return f;
    }
  }
  return null;
}

function loadLibraryIndex(pickerMeta) {
  const libFile = pickerMeta?.library || detectLocalLibrary({}).library;
  if (!libFile || !fs.existsSync(libFile)) return new Map();
  try {
    const arr = JSON.parse(fs.readFileSync(libFile, 'utf8'));
    if (Array.isArray(arr)) return new Map(arr.map(r => [r.id, r]));
  } catch {}
  return new Map();
}

function extractPalette(picks, profile) {
  const colors = [];
  const pushHex = str => {
    for (const m of String(str || '').matchAll(/#[0-9a-f]{6}/gi)) {
      const h = m[0].toUpperCase();
      if (!colors.includes(h)) colors.push(h);
    }
  };
  for (const pick of picks || []) {
    if (pick.colors) pushHex(pick.colors);
    if (Array.isArray(pick.swatches)) pick.swatches.forEach(pushHex);
  }
  if (Array.isArray(profile?.accents)) profile.accents.forEach(pushHex);
  return colors.slice(0, 8);
}

function renderKeepVsSkipSheet(kept, skipped, outPng) {
  const kList = kept.filter(x => x.previewPath).slice(0, 9);
  const sList = skipped.filter(x => x.previewPath).slice(0, 9);
  if (!kList.length && !sList.length) return null;
  const esc = s => String(s || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const card = (x, badgeCls) => `
    <div class="c">
      <div class="img"><img src="${esc(pathToFileURL(x.previewPath).href)}"></div>
      <div class="m"><span class="b ${badgeCls}">${esc(x.axis || '')}</span><span>${esc(x.id)}${x.layout ? ' · ' + esc(x.layout) : ''}</span></div>
    </div>`;
  const rowsK = Math.ceil(kList.length / 3), rowsS = Math.ceil(sList.length / 3);
  const height = 100 + rowsK * 236 + (sList.length ? 46 + rowsS * 236 : 0);
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;padding:14px;background:#f4f6f9;font-family:"Avenir Next","Segoe UI","Inter","PingFang SC","Microsoft YaHei",system-ui,sans-serif;color:#112233;box-sizing:border-box;width:1360px}
    h2{margin:4px 0 10px;font-size:18px;font-weight:700}
    h2.k{color:#0E7C6B} h2.s{color:#C93D34;margin-top:18px}
    .g{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
    .c{background:#fff;border-radius:10px;padding:8px;height:210px;display:flex;flex-direction:column;justify-content:space-between}
    .img{height:176px;display:flex;align-items:center;justify-content:center;overflow:hidden}
    .img img{max-width:100%;max-height:100%;object-fit:contain}
    .m{font-size:12px;font-weight:700;display:flex;gap:6px;align-items:center;white-space:nowrap;overflow:hidden}
    .b{padding:1px 7px;border-radius:999px;font-size:11px;color:#fff}
    .b.k{background:#0E7C6B} .b.s{background:#C93D34}
  </style></head><body>
    <h2 class="k">KEPT (${kept.length} total, showing ${kList.length}) — Study layout skeleton, colors & visual rhythm</h2>
    <div class="g">${kList.map(x => card(x, 'k')).join('')}</div>
    ${sList.length ? `<h2 class="s">SKIPPED (${skipped.length} total, showing ${sList.length}) — Identify rejected anti-patterns & pitfalls</h2>
    <div class="g">${sList.map(x => card(x, 's')).join('')}</div>` : ''}
  </body></html>`;
  return renderHtmlToPng(html, outPng, 1360, Math.min(2400, height), 1);
}

async function cmdGate(pos, flags) {
  // Support both `gate <workDir>` (reads picker.json) and `gate <url|sessionDir> <workDir>`
  let target = pos[0], workDir = pos[1];
  let pickerMeta = null;
  if (pos.length === 1 && pos[0]) {
    workDir = pos[0];
    const pJson = path.join(path.resolve(workDir), 'picker.json');
    if (fs.existsSync(pJson)) {
      pickerMeta = JSON.parse(fs.readFileSync(pJson, 'utf8'));
      target = pickerMeta.url || pickerMeta.studioDir;
    } else if (flags.bypass || flags.preset) {
      target = 'none';
    } else {
      throw Error(`未在 ${workDir} 找到 picker.json；请先运行 start 或使用 --preset <风格ID> 或传入 <pickerURL|sessionDir> <workDir>`);
    }
  }
  if (!target || !workDir) throw Error(usage);
  const absWork = path.resolve(workDir);
  fs.mkdirSync(absWork, { recursive: true, mode: 0o700 });

  if (!pickerMeta) {
    const pJson = path.join(absWork, 'picker.json');
    if (fs.existsSync(pJson)) pickerMeta = JSON.parse(fs.readFileSync(pJson, 'utf8'));
  }

  if (flags.preset) {
    const preset = loadPreset(flags.preset);
    const role = flags.role || '方法';
    const pal = [
      ...(preset.palette?.primaryAccents || []),
      ...(preset.palette?.islands || []),
      preset.palette?.semanticAccent,
    ].filter(Boolean);
    const pack = {
      version: 2,
      mode: 'preset-reference',
      optionalReference: true,
      presetId: preset.id,
      preset,
      createdAt: new Date().toISOString(),
      source: `presets/${preset.id}.json`,
      revision: null,
      role,
      keywords: [],
      layoutPicks: [],
      picks: [],
      skipped: [],
      palette: pal,
      profile: {
        prefer: [],
        avoid: preset.skeleton?.avoid || [],
        font: preset.typography?.font || 'Avenir Next',
        density: 'dense',
      },
    };
    pack.gateToken = sha256(JSON.stringify(pack)).slice(0, 24);
    const packPath = path.join(absWork, 'brief-pack.json');
    fs.writeFileSync(packPath, JSON.stringify(pack, null, 2) + '\n', { mode: 0o600 });
    console.log(JSON.stringify({
      ok: true,
      blocked: false,
      mode: 'preset-reference',
      optionalReference: true,
      presetId: preset.id,
      presetName: preset.name,
      preview: preset.preview ? path.join(rootDir, preset.preview) : null,
      briefPack: packPath,
      gateToken: pack.gateToken,
      role,
      palette: pack.palette,
      nextStep: `已载入可选预存参考风格「${preset.name}」（仅作起步参考，作者随时可在对话中覆盖任何细节）。请先查看示例预览 ${preset.preview || ''} 吃透骨架与色阶，再按 Stage 1 -> Stage 2 -> Stage 3 绘制。`,
    }, null, 2));
    return;
  }

  if (flags.bypass) {
    const reason = String(flags.bypass).trim();
    if (reason.length < 4 || reason === 'true') {
      throw Error('使用 --bypass 必须写明用户的明确授权原因');
    }
    let status = null;
    if (target !== 'none' && /^https?:\/\//i.test(target)) {
      try { status = await agentHttp(target); } catch {}
    }
    const role = flags.role || status?.role || '方法';
    const prof = status?.profiles?.[role] || {};
    const pack = {
      version: 2,
      mode: 'explicit-bypass',
      bypassReason: reason,
      createdAt: new Date().toISOString(),
      source: target,
      revision: status?.revision ?? null,
      role,
      keywords: status?.keywords || [],
      layoutPicks: [],
      picks: status?.picks || [],
      skipped: [],
      palette: extractPalette(status?.picks, prof),
      profile: {
        prefer: prof.prefer || [],
        avoid: prof.avoid || [],
        font: prof.mix?.font || prof.priorStyle?.font || 'Avenir Next',
        density: prof.mix?.density || 'regular',
      },
      nextStep: '已记录用户明确授权跳过选图。请按三阶段流程绘制：stage 1 -> 肉眼查看 stage1.png -> stage 2 -> 肉眼查看 stage2.png -> stage 3。',
    };
    pack.gateToken = sha256(JSON.stringify({ mode: pack.mode, reason, at: pack.createdAt })).slice(0, 24);
    const outPath = path.join(absWork, 'brief-pack.json');
    fs.writeFileSync(outPath, JSON.stringify(pack, null, 2) + '\n', { mode: 0o600 });
    console.log(JSON.stringify({ ok: true, mode: pack.mode, briefPack: outPath, gateToken: pack.gateToken, palette: pack.palette, profile: pack.profile }, null, 2));
    return;
  }

  // Fetch status from live URL or session file
  let status, sessionObj = null, sessionDir = null;
  if (/^https?:\/\//i.test(target)) {
    status = await agentHttp(target);
    // Auto-finish guided session if user already voted and hasn't clicked "结束筛选" yet (unless --no-finish)
    if (!flags['no-finish'] && status.phase === 'references' && Number(status.seen || 0) > 0 && status.learn && Array.isArray(status.sections) && status.sections.length > 0) {
      try { status = await agentHttp(target, { command: 'finish', data: {}, revision: status.revision }); } catch {}
    }
    if (pickerMeta?.studioDir && fs.existsSync(pickerMeta.studioDir)) {
      sessionDir = pickerMeta.studioDir;
      sessionObj = readSessionFile(sessionDir);
    }
  } else {
    sessionObj = readSessionFile(target);
    if (!sessionObj) throw Error(`无法读取会话文件: ${target}`);
    sessionDir = path.dirname(sessionObj.file);
    const raw = sessionObj.data;
    const job = raw.job || {};
    status = {
      revision: raw.revision ?? 0,
      phase: job.phase || 'idle',
      role: job.task?.role || '方法',
      keywords: job.keywords || [],
      picks: (job.votes || []).filter(v => v.choice === 'keep').map(v => v.accepted || { id: v.id, axis: v.axis }).concat(job.picks || []),
      seen: Array.isArray(job.votes) ? job.votes.length : (job.seen || 0),
      profiles: raw.profiles || {},
    };
  }

  const picksRaw = Array.isArray(status.picks) ? status.picks : [];
  // Deduplicate picks by (axis, id)
  const seenPickKey = new Set();
  const picks = [];
  for (const p of picksRaw) {
    const k = `${p.axis || ''}:${p.id}`;
    if (!p.id || seenPickKey.has(k)) continue;
    seenPickKey.add(k);
    picks.push(p);
  }
  const seen = Number(status.seen || 0);
  const finished = ['saved', 'drafts', 'chosen'].includes(status.phase);
  const hasSelections = picks.length > 0 && seen > 0;

  if (!finished && !hasSelections) {
    console.log(JSON.stringify({
      ok: false,
      blocked: true,
      phase: status.phase,
      seen,
      picks: picks.length,
      reason: '选图门禁未通过：作者尚未在选图台完成本轮参考选择。',
      nextStep: '请先把选图台链接发给作者，等作者选完并回复「选好了」后，再重新执行 gate；严禁跳过选图直接画图。',
    }, null, 2));
    process.exitCode = 2;
    return;
  }

  const previewDir = resolvePreviewDir(flags.previews, pickerMeta, sessionDir);
  const libMap = loadLibraryIndex(pickerMeta);

  const enrich = (item, fallbackAxis) => {
    const row = libMap.get(item.id) || {};
    return {
      ...item,
      axis: item.axis || fallbackAxis || '',
      layout: item.layout || row.layout || '',
      tone: item.tone || row.tone || '',
      colors: item.colors || row.colors || '',
      whitespace: row.whitespace ?? null,
      previewPath: findPreviewFile(previewDir, item.id),
    };
  };

  const enrichedPicks = picks.map(p => enrich(p));
  const layoutPicks = enrichedPicks.filter(p => p.axis === 'layout');

  // Collect ALL skipped votes from session.json when available (critical for Keep-vs-Skip taste attribution!)
  const skipped = [];
  const rawVotes = sessionObj?.data?.job?.votes || [];
  for (const v of rawVotes) {
    if (v.choice === 'skip' && v.id) {
      const row = libMap.get(v.id) || {};
      skipped.push(enrich({ id: v.id, axis: v.axis, title: row.title || '', venue: row.venue, year: row.year }, v.axis));
    }
  }

  const avgWs = arr => {
    const vals = arr.map(x => x.whitespace).filter(v => typeof v === 'number');
    return vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100 : null;
  };
  const tasteSummary = {
    totalVoted: seen,
    keptCount: enrichedPicks.length,
    skippedCount: skipped.length,
    layoutPicksCount: layoutPicks.length,
    avgWhitespaceKept: avgWs(enrichedPicks),
    avgWhitespaceSkipped: avgWs(skipped),
  };

  // Render visual Keep-vs-Skip contact sheet (zero Python needed!)
  const sheetPath = path.join(absWork, 'keep-vs-skip.png');
  const sheetRendered = renderKeepVsSkipSheet(enrichedPicks, skipped, sheetPath);

  const prof = status.profiles?.[status.role] || {};
  const pack = {
    version: 2,
    mode: finished ? 'picker-saved' : 'picker-active-with-picks',
    createdAt: new Date().toISOString(),
    source: target,
    revision: status.revision,
    phase: status.phase,
    role: status.role || '方法',
    keywords: status.keywords || [],
    seen,
    tasteSummary,
    keepVsSkipSheet: sheetRendered ? sheetPath : null,
    layoutPicks,
    picks: enrichedPicks,
    skipped: skipped.slice(0, 40),
    palette: extractPalette(enrichedPicks, prof),
    profile: {
      prefer: prof.prefer || [],
      avoid: prof.avoid || [],
      font: prof.mix?.font || prof.priorStyle?.font || 'Avenir Next',
      density: prof.mix?.density || 'regular',
    },
    nextStep: '门禁已通过！动笔前务必：(1) 用看图工具打开 keep-vs-skip.png 做 4 角度留弃视觉审美归因；(2) 重点细看 layoutPicks 里的原图，明确点名借鉴作者留下的构图骨架；所有视觉风格一律以作者本次选图和指令为最高优先，默认无边框高对比积木仅作为可选参考基线。',
  };
  pack.gateToken = sha256(JSON.stringify({ rev: pack.revision, ids: enrichedPicks.map(p => p.id), role: pack.role })).slice(0, 24);
  const outPath = path.join(absWork, 'brief-pack.json');
  fs.writeFileSync(outPath, JSON.stringify(pack, null, 2) + '\n', { mode: 0o600 });

  console.log(JSON.stringify({
    ok: true,
    blocked: false,
    mode: pack.mode,
    briefPack: outPath,
    gateToken: pack.gateToken,
    role: pack.role,
    tasteSummary,
    keepVsSkipSheet: pack.keepVsSkipSheet,
    layoutPickIds: layoutPicks.map(p => p.id),
    palette: pack.palette,
    profile: pack.profile,
    nextStep: pack.nextStep,
  }, null, 2));
}

function cmdIcons(pos, flags) {
  const query = pos.join(' ').trim();
  const category = flags.category || '';
  const limit = Math.min(50, Math.max(1, Number(flags.limit || 12)));
  let hits = V.search(query, category, true);
  if (flags['color-only']) {
    hits = hits.filter(i => /^(fluent|flat|research)-/.test(i.id));
  }
  const out = hits.slice(0, limit).map(i => ({
    id: i.id,
    name: i.name,
    category: i.category,
    colorful: /^(fluent|flat|research)-/.test(i.id),
  }));
  console.log(JSON.stringify({ query, category: category || 'all', count: out.length, icons: out }, null, 2));
}

function loadSceneFromInput(inputPath, brief, stage, wireframe) {
  const abs = path.resolve(inputPath);
  if (abs.endsWith('.json')) {
    const raw = JSON.parse(fs.readFileSync(abs, 'utf8'));
    return S.validate(raw.scene || raw);
  }
  delete require.cache[require.resolve(abs)];
  const mod = require(abs);
  const fn = typeof mod === 'function' ? mod : mod?.build || mod?.default;
  if (typeof fn !== 'function') throw Error('绘图脚本必须导出一个函数：module.exports = ({ P, brief, stage, wireframe }) => scene');
  const out = fn({ P, S, V, brief, stage, wireframe });
  return S.validate(out?.build ? out.build() : out);
}

function checkGate(absWork) {
  const packPath = path.join(absWork, 'brief-pack.json');
  if (!fs.existsSync(packPath)) {
    throw Error('门禁缺失：当前工作目录没有 brief-pack.json。请先运行 `node tools/studio-draw.js gate <workDir>` 通过选图门禁。');
  }
  const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
  if (!pack.gateToken || !['picker-saved', 'picker-active-with-picks', 'explicit-bypass', 'preset-reference'].includes(pack.mode)) {
    throw Error('门禁令牌无效：请重新运行 `node tools/studio-draw.js gate`。');
  }
  return pack;
}

function cmdBuild(pos, flags) {
  const [inputPath, workDir] = pos;
  const stage = Number(flags.stage);
  if (!inputPath || !workDir || ![1, 2, 3].includes(stage)) {
    throw Error('用法: node tools/studio-draw.js build <script.js|scene.json> <workDir> --stage <1|2|3>');
  }
  const absWork = path.resolve(workDir);
  const brief = checkGate(absWork);

  const s1Png = path.join(absWork, 'stage1.png');
  const s2Png = path.join(absWork, 'stage2.png');
  if (stage >= 2 && !fs.existsSync(s1Png)) {
    throw Error('阶段门禁：缺少 stage1.png。必须先完成 --stage 1（无边框线框定构图）并渲染核验，才能进入 stage 2。');
  }
  if (stage === 3 && !fs.existsSync(s2Png)) {
    throw Error('阶段门禁：缺少 stage2.png。必须先完成 --stage 2（全彩+图标版）并肉眼看图自查，才能导出 stage 3 终稿。');
  }

  const wireframe = flags.wireframe === true || (stage === 1 && flags.wireframe !== 'false');
  const scene = loadSceneFromInput(inputPath, brief, stage, wireframe);
  const required = flags.required ? splitList(flags.required) : [];
  const report = Team.reviews(scene, required);

  const hardLayout = report.layout.filter(x => !(flags['allow-small-font'] && x.issue.startsWith('小字号')));
  const hardCount = hardLayout.length + report.contrast.length + report.integrity.length;
  const totalCount = report.layout.length + report.contrast.length + report.integrity.length;

  const prefix = stage === 3 ? 'final' : `stage${stage}`;
  const svgPath = path.join(absWork, `${prefix}.svg`);
  const pngPath = path.join(absWork, `${prefix}.png`);
  const scenePath = path.join(absWork, `${prefix}.scene.json`);
  const reviewPath = path.join(absWork, stage === 3 ? 'review.json' : `review-stage${stage}.json`);

  const svgText = S.svg(scene);
  fs.writeFileSync(svgPath, svgText, { mode: 0o600 });
  fs.writeFileSync(scenePath, JSON.stringify(scene, null, 2) + '\n', { mode: 0o600 });
  const renderInfo = renderSvgToPng(svgPath, pngPath, Number(flags.scale || 2));

  const reviewObj = {
    stage,
    wireframe,
    hardIssues: hardCount,
    totalIssues: totalCount,
    report,
    render: renderInfo,
    checkedAt: new Date().toISOString(),
  };
  fs.writeFileSync(reviewPath, JSON.stringify(reviewObj, null, 2) + '\n', { mode: 0o600 });

  if (stage === 3) {
    if (hardCount > 0) {
      console.log(JSON.stringify({
        ok: false,
        stage: 3,
        blocked: true,
        hardIssues: hardCount,
        report,
        previewPng: pngPath,
        reason: '终稿自检未通过：存在文字溢出、重叠、越界、对比度不足或缺失必留术语，请修复后再运行 --stage 3。',
      }, null, 2));
      process.exitCode = 3;
      return;
    }
    const pptxPath = path.join(absWork, 'final.pptx');
    fs.writeFileSync(pptxPath, PPTX.encode(scene), { mode: 0o600 });
    const manifest = {
      version: 2,
      name: scene.name,
      width: scene.width,
      height: scene.height,
      font: scene.font,
      gateMode: brief.mode,
      gateToken: brief.gateToken,
      role: brief.role,
      layoutPickIds: (brief.layoutPicks || []).map(p => p.id),
      referenceIds: (brief.picks || []).map(p => p.id),
      palette: brief.palette,
      files: ['final.svg', 'final.png', 'final.pptx', 'final.scene.json', 'review.json'],
      svgSha256: sha256(svgText),
      deliveredAt: new Date().toISOString(),
    };
    fs.writeFileSync(path.join(absWork, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { mode: 0o600 });
    console.log(JSON.stringify({
      ok: true,
      stage: 3,
      hardIssues: 0,
      warnings: totalCount,
      files: { svg: svgPath, png: pngPath, pptx: pptxPath, scene: scenePath, review: reviewPath },
      render: renderInfo,
      nextStep: '终稿已导出 SVG / PNG / PPTX / Figma 图层 JSON。请务必肉眼再看一遍 final.png 确认无误后再交付给作者。',
    }, null, 2));
    return;
  }

  const nextHint = stage === 1
    ? `Stage 1 线框已渲染到 ${pngPath}。请立刻用看图工具查看 stage1.png，检查构图是否真正吸收了 layoutPicks 的非对称结构，再进 --stage 2。`
    : `Stage 2 全彩版已渲染到 ${pngPath}。请立刻用看图工具核验 stage2.png（零多余边框、无小号灰字、箭头精致、对齐无重叠），修完瑕疵再跑 --stage 3。`;

  console.log(JSON.stringify({
    ok: true,
    stage,
    wireframe,
    hardIssues: hardCount,
    totalIssues: totalCount,
    report,
    files: { svg: svgPath, png: pngPath, scene: scenePath, review: reviewPath },
    render: renderInfo,
    nextStep: nextHint,
  }, null, 2));
}

function cmdCompare(pos, flags) {
  const [inputPath, workDir] = pos;
  const themes = splitList(flags.themes);
  if (!inputPath || !workDir || themes.length < 2) {
    throw Error('用法: node tools/studio-draw.js compare <script.js> <workDir> --themes "t1,t2,t3"');
  }
  const absWork = path.resolve(workDir);
  const brief = checkGate(absWork);
  const rendered = [];
  const prevEnv = process.env.FIGUREATLAS_THEME;
  try {
    for (const th of themes) {
      process.env.FIGUREATLAS_THEME = th;
      const scene = loadSceneFromInput(inputPath, brief, 2, false);
      const svgPath = path.join(absWork, `theme-${th}.svg`);
      const pngPath = path.join(absWork, `theme-${th}.png`);
      fs.writeFileSync(svgPath, S.svg(scene), { mode: 0o600 });
      renderSvgToPng(svgPath, pngPath, Number(flags.scale || 2));
      rendered.push({ theme: th, svg: svgPath, png: pngPath, width: scene.width, height: scene.height });
    }
  } finally {
    if (prevEnv === undefined) delete process.env.FIGUREATLAS_THEME;
    else process.env.FIGUREATLAS_THEME = prevEnv;
  }
  const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  const cardH = Math.round(1280 * (rendered[0].height / rendered[0].width));
  const totalH = 24 + rendered.length * (cardH + 56);
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;padding:12px;background:#f4f6f9;font-family:"Avenir Next","Segoe UI","Inter","PingFang SC","Microsoft YaHei",system-ui,sans-serif;width:1320px;box-sizing:border-box}
    .c{background:#fff;border-radius:12px;padding:10px;margin-bottom:14px}
    .t{font-size:17px;font-weight:700;color:#112233;margin:0 0 8px}
    img{display:block;width:100%;height:auto}
  </style></head><body>${rendered.map(r => `<div class="c"><div class="t">Theme: ${esc(r.theme)}</div><img src="${esc(pathToFileURL(r.png).href)}"></div>`).join('')}</body></html>`;
  const cmpPath = path.join(absWork, 'themes-compare.png');
  const stitched = renderHtmlToPng(html, cmpPath, 1320, Math.min(3600, totalH), 1);
  console.log(JSON.stringify({ ok: true, themes: rendered, compareSheet: stitched ? cmpPath : null }, null, 2));
}

function cmdRender(pos, flags) {
  const [svgPath, pngPath] = pos;
  if (!svgPath || !pngPath) throw Error('用法: node tools/studio-draw.js render <input.svg> <output.png> [--scale 2]');
  const info = renderSvgToPng(svgPath, pngPath, Number(flags.scale || 2));
  console.log(JSON.stringify({ ok: true, output: path.resolve(pngPath), ...info }, null, 2));
}

function cmdCheck(pos) {
  const [workDir] = pos;
  if (!workDir) throw Error('用法: node tools/studio-draw.js check <workDir>');
  const absWork = path.resolve(workDir);
  const exists = f => fs.existsSync(path.join(absWork, f));
  const pack = exists('brief-pack.json') ? JSON.parse(fs.readFileSync(path.join(absWork, 'brief-pack.json'), 'utf8')) : null;
  const review = exists('review.json') ? JSON.parse(fs.readFileSync(path.join(absWork, 'review.json'), 'utf8')) : null;
  console.log(JSON.stringify({
    workDir: absWork,
    pickerRunning: exists('picker.json'),
    gatePassed: !!pack?.gateToken,
    gateMode: pack?.mode || null,
    picks: pack?.picks?.length || 0,
    skipped: pack?.skipped?.length || 0,
    layoutPicks: pack?.layoutPicks?.length || 0,
    keepVsSkipSheet: exists('keep-vs-skip.png'),
    stage1Done: exists('stage1.png'),
    stage2Done: exists('stage2.png'),
    finalDelivered: exists('final.pptx') && exists('final.svg') && exists('final.scene.json'),
    finalHardIssues: review?.hardIssues ?? null,
  }, null, 2));
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const { pos, flags } = parseFlags(rest);
  if (!cmd || cmd === '--help' || cmd === '-h') {
    console.log(usage);
    return;
  }
  if (cmd === 'presets') cmdPresets();
  else if (cmd === 'start') await cmdStart(pos, flags);
  else if (cmd === 'stop') cmdStop(pos);
  else if (cmd === 'gate') await cmdGate(pos, flags);
  else if (cmd === 'icons') cmdIcons(pos, flags);
  else if (cmd === 'build') cmdBuild(pos, flags);
  else if (cmd === 'compare') cmdCompare(pos, flags);
  else if (cmd === 'render') cmdRender(pos, flags);
  else if (cmd === 'check') cmdCheck(pos);
  else throw Error(`未知子命令: ${cmd}\n${usage}`);
}

main().catch(err => {
  console.error(err.message || String(err));
  process.exitCode = 1;
});
