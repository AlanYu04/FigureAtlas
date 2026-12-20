'use strict';
// Read a single design or the selected revision. Never evaluate a user's JSON as code.
const fs = require('node:fs');
require('./src/vectors.js');
require('./src/design.js');
const D = globalThis.AtlasDesign;
const usage = 'node render.js --example | node render.js <图稿.json 或 -> [--style 画风.json]';

function readJSON(file, limit) {
  const fd = file === '-' ? 0 : fs.openSync(file,'r');
  try {
    const bytes = Buffer.alloc(limit+1);
    let n = 0;
    while (n < bytes.length) {
      const count = fs.readSync(fd, bytes, n, bytes.length-n, null);
      if (!count) break;
      n += count;
    }
    if (n > limit) throw Error();
    return JSON.parse(bytes.toString('utf8',0,n).replace(/^\uFEFF/, ''));
  } finally {
    if (fd !== 0) fs.closeSync(fd);
  }
}

function render(args) {
  if (args.length === 1 && args[0] === '--example') {
    return JSON.stringify(D.initial(),null,2)+'\n';
  }
  if ((args.length !== 1 && !(args.length === 3 && args[1] === '--style')) ||
      args[0].startsWith('--') || args[2] === '-') throw Error();
  const spec = D.readDesign(readJSON(args[0],1024*1024));
  if (args[2] !== undefined) {
    const style = readJSON(args[2],16384);
    if (style.version !== 1) throw Error();
    Object.assign(spec,D.style(style));
  }
  return D.draw(spec);
}

try {
  process.stdout.write(render(process.argv.slice(2)));
} catch {
  console.error('无法出图，请检查文件、画风版本和图稿字段。\n'+usage);
  process.exitCode = 1;
}
