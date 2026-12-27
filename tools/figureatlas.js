#!/usr/bin/env node
'use strict';
// Unified FigureAtlas CLI entrypoint:
//   download-atlas | start | gate | attest | build | compare | rules | accept |
//   save-style | forget-style | styles | status | check | icons | presets | render | stop | edit | deliver
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const toolsDir = __dirname;
const STUDIO_COMMANDS = new Set([
  'presets', 'start', 'gate', 'attest', 'build', 'compare', 'rules',
  'accept', 'save-style', 'forget-style', 'styles', 'status', 'check',
  'icons', 'render', 'stop',
]);

const [cmd, ...rest] = process.argv.slice(2);

if (!cmd || cmd === '--help' || cmd === '-h') {
  console.log([
    'FigureAtlas Unified CLI — Deterministic Paper-Figure Harness',
    'State Flow: PICKING -> GATED -> ATTRIBUTED -> STAGE1 -> STAGE2 -> STAGE3 -> ACCEPTED',
    '',
    'Commands:',
    '  download-atlas [--mirror]       Download 11,961 caption-free paper figures from Hugging Face (~908 MB)',
    '  presets                         List optional author reference style presets',
    '  start <workDir> ...             Launch isolated compact picker (state: PICKING)',
    '  gate <workDir> ...              Close picker & emit brief-pack.json + keep-vs-skip.png (state: GATED)',
    '  attest <workDir> ...            Verify 4-axis visual attribution & kept layout anchor (state: ATTRIBUTED)',
    '  build <script> <workDir> --stage <1|2|3>   Enforced 3-stage vector build + rules hard-gate',
    '  compare <script> <workDir> --themes a,b    Compare palettes on the same layout',
    '  rules <list|add|remove|check>   Manage & run the 6 anti-AI SVG revision rules',
    '  accept <workDir> --author-confirm "..."    Save STAGE3-verified style to long-term store (state: ACCEPTED)',
    '  forget-style <styleId>          Revoke a saved long-term style record',
    '  styles                          List saved long-term approved styles',
    '  status <workDir>                Inspect workflow-state.json, lockedActions & nextCommand',
    '  icons <query>                   Search 5,038 native-ready open vector icons',
    '  edit <scene.json> <layer> <key> <val>      Surgical single-layer edit',
    '  deliver <scene.json> <outDir>   Deliver standalone scene to SVG / PPTX / JSON',
    '  render <in.svg> <out.png>       Render SVG to 2x PNG',
    '  stop <workDir>                  Stop isolated task picker cleanly',
  ].join('\n'));
  process.exit(0);
}

let targetScript;
let targetArgs;
if (STUDIO_COMMANDS.has(cmd)) {
  targetScript = path.join(toolsDir, 'studio-draw.js');
  targetArgs = [cmd, ...rest];
} else if (cmd === 'download-atlas') {
  targetScript = path.join(toolsDir, 'download-atlas.js');
  targetArgs = rest;
} else if (cmd === 'edit') {
  targetScript = path.join(toolsDir, 'edit.js');
  targetArgs = rest;
} else if (cmd === 'deliver') {
  targetScript = path.join(toolsDir, 'deliver.js');
  targetArgs = rest;
} else {
  console.error(`未知命令 "${cmd}"。运行 \`node tools/figureatlas.js --help\` 查看全部命令。`);
  process.exit(1);
}

const res = spawnSync(process.execPath, [targetScript, ...targetArgs], {
  stdio: 'inherit',
  env: process.env,
});
if (res.error) {
  console.error(res.error.message);
  process.exit(1);
}
process.exit(res.status ?? 1);
