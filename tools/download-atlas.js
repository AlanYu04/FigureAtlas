#!/usr/bin/env node
'use strict';
// Download and verify the FigureAtlas v3.2 offline reference library (11,961 caption-free figures)
// from Hugging Face Datasets (supports --mirror for fast mainland China access via hf-mirror.com).
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const rootDir = path.resolve(__dirname, '..');

const DEFAULT_REPO = 'Xiaoguanbx/FigureAtlas-Assets';
const DEFAULT_VERSION = 'v3.2';
const DEFAULT_ARCHIVE = 'figureatlas-atlas-v3.2.tar.gz';
const DEFAULT_SHA256 = 'e637dcc48532b2811e51fe0540651f943e418e5aee47c62f8ac04909e55d2270';

const usage = [
  'FigureAtlas Reference Atlas Downloader (11,961 caption-free paper figures, ~908 MB)',
  '',
  'Usage:',
  '  node tools/figureatlas.js download-atlas [--mirror] [--force] [--check] [--dest <dir>] [--url <archiveUrl>]',
  '',
  'Options:',
  '  --mirror       Use https://hf-mirror.com (fast download in mainland China, no VPN required)',
  '  --endpoint <u> Custom Hugging Face endpoint (or set HF_ENDPOINT env var)',
  '  --url <u>      Direct archive URL override (skips default SHA-256 unless --sha256 is passed)',
  '  --sha256 <h>   Expected SHA-256 hex digest',
  '  --dest <dir>   Target releases directory (default: .private/atlas/releases)',
  '  --force        Re-download and re-extract even if v3.2 is already installed',
  '  --check        Check whether the local reference atlas is already installed (JSON output)',
  '  --help         Show this help',
].join('\n');

function parseArgs(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') { flags.help = true; continue; }
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) flags[k] = true;
      else { flags[k] = next; i++; }
    }
  }
  return flags;
}

function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha256');
    const rs = fs.createReadStream(filePath);
    rs.on('data', chunk => h.update(chunk));
    rs.on('end', () => resolve(h.digest('hex')));
    rs.on('error', reject);
  });
}

function inspectInstalled(destDir) {
  const relDir = path.join(destDir, DEFAULT_VERSION);
  const libFile = path.join(relDir, 'library.json');
  const prevDir = path.join(relDir, 'preview');
  const installed = fs.existsSync(libFile) && fs.existsSync(prevDir);
  let previewCount = 0;
  if (installed) {
    try { previewCount = fs.readdirSync(prevDir).filter(f => !f.startsWith('.')).length; } catch {}
  }
  return {
    installed: installed && previewCount > 0,
    version: DEFAULT_VERSION,
    releaseDir: relDir,
    libraryPath: libFile,
    previewDir: prevDir,
    previewCount,
  };
}

function resolveDownloadUrl(flags) {
  if (flags.url) return String(flags.url).trim();
  const base = flags.endpoint
    ? String(flags.endpoint).replace(/\/+$/, '')
    : flags.mirror
      ? 'https://hf-mirror.com'
      : (process.env.HF_ENDPOINT ? process.env.HF_ENDPOINT.replace(/\/+$/, '') : 'https://huggingface.co');
  return `${base}/datasets/${DEFAULT_REPO}/resolve/main/${DEFAULT_ARCHIVE}`;
}

async function downloadWithFetch(url, outFile) {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok || !res.body) {
    throw new Error(`HTTP ${res.status} downloading ${url}`);
  }
  const total = Number(res.headers.get('content-length') || 0);
  let loaded = 0;
  let lastPct = -1;
  const ws = fs.createWriteStream(outFile);
  const readable = Readable.fromWeb(res.body);
  readable.on('data', chunk => {
    loaded += chunk.length;
    if (total > 0) {
      const pct = Math.floor((loaded / total) * 100);
      if (pct >= lastPct + 5 || pct === 100) {
        lastPct = pct;
        process.stderr.write(`\rDownloading... ${pct}% (${(loaded / 1048576).toFixed(1)} / ${(total / 1048576).toFixed(1)} MB)`);
      }
    }
  });
  await pipeline(readable, ws);
  if (total > 0) process.stderr.write('\n');
}

async function downloadFile(url, outFile) {
  const curlCheck = spawnSync('curl', ['--version'], { stdio: 'pipe' });
  if (curlCheck.status === 0) {
    const res = spawnSync('curl', ['-fL', '--retry', '3', '--retry-delay', '2', '-C', '-', '--progress-bar', '-o', outFile, url], {
      stdio: 'inherit',
    });
    if (res.status === 0 && fs.existsSync(outFile) && fs.statSync(outFile).size > 0) return 'curl';
    // If resume failed (e.g. HTTP 416 or server doesn't support range), fall back cleanly to fresh fetch
    try { fs.unlinkSync(outFile); } catch {}
  }
  await downloadWithFetch(url, outFile);
  return 'fetch';
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));
  if (flags.help) {
    console.log(usage);
    return;
  }

  const destDir = path.resolve(flags.dest || path.join(rootDir, '.private', 'atlas', 'releases'));
  const status = inspectInstalled(destDir);

  if (flags.check) {
    console.log(JSON.stringify({
      ok: true,
      dataset: `https://huggingface.co/datasets/${DEFAULT_REPO}`,
      ...status,
    }, null, 2));
    return;
  }

  if (status.installed && !flags.force) {
    console.log(JSON.stringify({
      ok: true,
      alreadyInstalled: true,
      message: `参考图库 ${DEFAULT_VERSION} 已就绪（${status.previewCount} 张图），无需重复下载。如需重下请加 --force。`,
      ...status,
    }, null, 2));
    return;
  }

  fs.mkdirSync(destDir, { recursive: true });
  const url = resolveDownloadUrl(flags);
  const expectedSha = flags.sha256 ? String(flags.sha256).trim().toLowerCase() : (flags.url ? null : DEFAULT_SHA256);
  const archivePath = path.join(destDir, `.${DEFAULT_ARCHIVE}.part`);

  console.error(`[FigureAtlas] Downloading reference atlas (${DEFAULT_VERSION}) from:\n  ${url}`);
  const method = await downloadFile(url, archivePath);

  if (expectedSha) {
    console.error('[FigureAtlas] Verifying SHA-256 checksum...');
    const actualSha = await sha256File(archivePath);
    if (actualSha !== expectedSha) {
      try { fs.unlinkSync(archivePath); } catch {}
      throw new Error(`SHA-256 mismatch! expected=${expectedSha}, actual=${actualSha}`);
    }
  }

  console.error(`[FigureAtlas] Extracting into ${destDir}...`);
  const tarRes = spawnSync('tar', ['-xzf', archivePath, '-C', destDir], { stdio: 'inherit' });
  try { fs.unlinkSync(archivePath); } catch {}
  if (tarRes.status !== 0) {
    throw new Error(`tar extraction failed with exit code ${tarRes.status}`);
  }

  const after = inspectInstalled(destDir);
  if (!after.installed) {
    throw new Error(`Extraction completed but ${after.libraryPath} or preview/ was not found.`);
  }

  console.log(JSON.stringify({
    ok: true,
    downloaded: true,
    method,
    url,
    verifiedSha256: expectedSha || 'skipped-custom-url',
    ...after,
  }, null, 2));
}

main().catch(err => {
  console.error(`[FigureAtlas] download-atlas failed: ${err.message || err}`);
  process.exitCode = 1;
});
