'use strict';
// S2: in the PUBLISHED package the image tool loads its lazy modules and resolves the stored
// provider instead of refusing before it reads readiness. The build rewrites only quoted static
// `.ts` specifiers, so a template-literal require survives into `dist/` as a missing module and
// `optionalModule` swallows the MODULE_NOT_FOUND. This suite builds the package and drives the
// BUILT CommonJS module with a temporary agent directory and a fake registry: no network and no
// real auth files.
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const BUILT_TOOL = path.join(ROOT, 'dist', 'lib', 'image-generation', 'tool.js');

const TRANSPARENT_JPEG = 'image_generate cannot put a transparent background in a jpeg: use png or webp. Nothing was sent.';
const NO_PROVIDER_PREFIX = 'image_generate has no image provider configured:';

const scratch = [];
function scratchRoot() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'odd-image-dist-test-'));
  scratch.push(dir);
  return dir;
}

after(() => {
  for (const dir of scratch) {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* the OS temp directory cleans what it cannot */ }
  }
});

function textOf(result) {
  return result.content
    .filter((part) => part.type === 'text')
    .map((part) => part.text)
    .join('\n');
}

test('the built image tool loads its lazy modules and resolves a stored provider without network', () => {
  const build = spawnSync(process.execPath, ['scripts/build-package.mjs'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(build.status, 0, `build failed: ${build.stderr}`);

  const agentRoot = scratchRoot();
  fs.writeFileSync(
    path.join(agentRoot, 'settings.json'),
    `${JSON.stringify({ imageGeneration: { provider: 'codex' } })}\n`,
  );

  const TOOL = require(BUILT_TOOL);
  const tool = TOOL.createImageGenerateTool({
    localBinding: null,
    env: { PI_CODING_AGENT_DIR: agentRoot },
    deadlineMs: 5000,
  });
  const ctx = {
    modelRegistry: {
      getProviderAuthStatus: (id) => (
        id === 'openai-codex' ? { configured: true, source: 'stored' } : { configured: false, source: 'stored' }
      ),
      isUsingOAuth: (model) => model?.provider === 'openai-codex' || model?.provider === 'codex-images',
      getModelsOfType: () => [],
    },
  };

  return tool.execute(
    'call-1',
    { prompt: 'x', background: 'transparent', outputFormat: 'jpeg' },
    undefined,
    undefined,
    ctx,
  ).then((result) => {
    const text = textOf(result);
    assert.equal(text.includes(NO_PROVIDER_PREFIX), false, `the built tool must resolve codex, not refuse before readiness: ${text}`);
    assert.equal(text, TRANSPARENT_JPEG, 'the stored codex provider reached the request option check');
    const builtCode = fs.readFileSync(BUILT_TOOL, 'utf8');
    assert.doesNotMatch(builtCode, /\brequire\s*\(\s*`/, 'the built tool carries no template-literal require');
    assert.doesNotMatch(builtCode, /["']\.\.?\/[^"'\n]*\.ts["']/, 'and no quoted relative `.ts` specifier');
  });
});
