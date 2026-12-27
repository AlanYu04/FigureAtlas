'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFile, execFileSync } = require('node:child_process');
const { promisify } = require('node:util');

const execFileAsync = promisify(execFile);
const root = path.resolve(__dirname, '..');
const cli = path.join(root, 'tools', 'figureatlas.js');

test('download-atlas supports --check, downloads, verifies SHA-256, and extracts cleanly', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fa-dl-test-'));
  let srv;
  try {
    // 1. Build a tiny valid v3.2 tarball
    const srcRel = path.join(tmp, 'src-rel');
    fs.mkdirSync(path.join(srcRel, 'v3.2', 'preview'), { recursive: true });
    fs.writeFileSync(path.join(srcRel, 'v3.2', 'library.json'), JSON.stringify({ rows: [{ id: 'demo-1', title: 'Demo' }] }));
    fs.writeFileSync(path.join(srcRel, 'v3.2', 'preview', 'demo-1.webp'), 'fake-webp');
    const archive = path.join(tmp, 'mock-atlas.tar.gz');
    execFileSync('tar', ['-czf', archive, '-C', srcRel, 'v3.2']);
    const sha = crypto.createHash('sha256').update(fs.readFileSync(archive)).digest('hex');

    // 2. Serve archive on ephemeral loopback HTTP server
    srv = http.createServer((req, res) => {
      res.writeHead(200, { 'content-type': 'application/gzip' });
      fs.createReadStream(archive).pipe(res);
    });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${srv.address().port}/mock-atlas.tar.gz`;

    const dest = path.join(tmp, 'dest-releases');

    // 3. --check before download reports installed=false
    const { stdout: out0 } = await execFileAsync(process.execPath, [cli, 'download-atlas', '--check', '--dest', dest], { encoding: 'utf8' });
    const before = JSON.parse(out0);
    assert.equal(before.ok, true);
    assert.equal(before.installed, false);

    // 4. Download + SHA-256 verify + extract
    const { stdout: out1 } = await execFileAsync(process.execPath, [cli, 'download-atlas', '--url', url, '--sha256', sha, '--dest', dest], { encoding: 'utf8' });
    const res = JSON.parse(out1);
    assert.equal(res.ok, true);
    assert.equal(res.downloaded, true);
    assert.equal(res.installed, true);
    assert.equal(res.previewCount, 1);
    assert.ok(fs.existsSync(path.join(dest, 'v3.2', 'library.json')));

    // 5. Repeat call detects alreadyInstalled cleanly
    const { stdout: out2 } = await execFileAsync(process.execPath, [cli, 'download-atlas', '--url', url, '--sha256', sha, '--dest', dest], { encoding: 'utf8' });
    const again = JSON.parse(out2);
    assert.equal(again.ok, true);
    assert.equal(again.alreadyInstalled, true);
  } finally {
    if (srv) srv.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
