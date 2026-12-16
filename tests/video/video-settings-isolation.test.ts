'use strict';
// The shared settings-document helpers let the video slice load even when the image slice is not
// present at all. A child process requires the copied video settings and roots with no
// lib/image-generation directory beside them.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const LIB_DIR = path.join(__dirname, '..', '..', 'lib');

test('video settings and roots load with the image slice unavailable', () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'odd-video-settings-isolation-')));
  try {
    const lib = path.join(root, 'lib');
    fs.mkdirSync(lib, { recursive: true });
    fs.cpSync(path.join(LIB_DIR, 'video-generation'), path.join(lib, 'video-generation'), { recursive: true });
    fs.cpSync(path.join(LIB_DIR, 'shared'), path.join(lib, 'shared'), { recursive: true });
    assert.equal(fs.existsSync(path.join(lib, 'image-generation')), false);

    const script = [
      "const settings = require('./lib/video-generation/settings.ts');",
      "const roots = require('./lib/video-generation/roots.ts');",
      "const doc = settings.documentPath({ document: 'global', env: { PI_CODING_AGENT_DIR: '/agent' } });",
      "const r = roots.videoRoots({ ctx: { cwd: '/work/app' }, env: { PI_CODING_AGENT_DIR: '/agent' } });",
      "process.stdout.write(JSON.stringify({ doc, cache: r.cacheRoot, install: r.installRoot }));",
    ].join('\n');
    const answer = spawnSync(process.execPath, ['-e', script], { cwd: root, encoding: 'utf8' });
    assert.equal(answer.status, 0, answer.stderr || answer.stdout);
    const parsed = JSON.parse(answer.stdout);
    assert.equal(parsed.doc, path.join('/agent', 'settings.json'));
    assert.equal(parsed.cache, path.join('/agent', 'video', 'cache'));
    assert.equal(parsed.install, path.join('/agent', 'video', 'models'));
  } finally {
    try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* OS scratch */ }
  }
});
