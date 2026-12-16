'use strict';
// The tool's local runtime binding is probed on FIRST INVOCATION, never when the tool registers.
// The probe loads the native module, whose own distribution prints its Vulkan/CPU backend lines to
// stderr when it loads, and Pi loads every extension at startup (and on /resume). This suite puts a
// fake binding package under the agent dir and proves the module is not loaded at registration and
// is loaded exactly once, by the first call.

const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const tool = require('../../lib/image-generation/tool.ts');

const scratch = [];
after(() => {
  for (const dir of scratch) fs.rmSync(dir, { recursive: true, force: true });
});

function fakeAgentDir() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'odd-image-probe-')));
  scratch.push(dir);
  const pkg = path.join(dir, 'npm', 'node_modules', 'stable-diffusion-cpp-node-api');
  fs.mkdirSync(pkg, { recursive: true });
  const counter = path.join(dir, 'probe-count.txt');
  const entry = path.join(pkg, 'index.js');
  fs.writeFileSync(
    path.join(pkg, 'package.json'),
    JSON.stringify({ name: 'stable-diffusion-cpp-node-api', version: '0.15.0', main: 'index.js' }),
  );
  fs.writeFileSync(entry, `require('node:fs').appendFileSync(${JSON.stringify(counter)}, 'x');\nmodule.exports = {};\n`);
  return { dir, counter, entry };
}

function probeCount(counter) {
  return fs.existsSync(counter) ? fs.readFileSync(counter, 'utf8').length : 0;
}

function ctxOf(dir) {
  const registry = {
    getProviderAuthStatus: () => ({ configured: false }),
    isUsingOAuth: () => false,
    getModelsOfType: () => [],
  };
  return { cwd: dir, modelRegistry: registry, sessionManager: { getSessionId: () => 'probe-session' } };
}

test('registering the tool does not load the native runtime; the first call probes, once', async () => {
  const { dir, counter, entry } = fakeAgentDir();
  const imageTool = tool.createImageGenerateTool({ env: { PI_CODING_AGENT_DIR: dir }, deadlineMs: 5000 });
  assert.equal(probeCount(counter), 0, 'registration must not probe the native binding');

  const first = await imageTool.execute('call-1', { prompt: 'x' }, undefined, undefined, ctxOf(dir));
  assert.match(JSON.stringify(first), /no image provider configured/);
  assert.equal(probeCount(counter), 1, 'the first call probes once');

  // Drop the module cache so a second probe would really load the module again: only the tool's
  // own memoization can keep the count at one.
  delete require.cache[entry];
  await imageTool.execute('call-2', { prompt: 'x' }, undefined, undefined, ctxOf(dir));
  assert.equal(probeCount(counter), 1, 'later calls reuse the resolved binding');
});
