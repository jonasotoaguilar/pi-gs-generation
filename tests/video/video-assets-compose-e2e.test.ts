'use strict';
// End-to-end regression for the manifest path defect: real video_assets operations record bare
// basenames, timeline.json references those names, and video_compose render passes asset validation
// and reaches its engine without `asset_unlisted` or `name_invalid` on either ffmpeg or HyperFrames.

const { test, describe, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ASSETS_TOOL = require('../../lib/video-generation/assets-tool.ts');
const COMPOSE_TOOL = require('../../lib/video-generation/compose-tool.ts');
const HYPERFRAMES = require('../../lib/video-generation/compose/hyperframes.ts');
const { createCache } = require('../../lib/video-generation/cache.ts');
const { openWorkspace } = require('../../lib/video-generation/workspace.ts');

const scratch = [];
function scratchDir() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'odd-video-e2e-')));
  scratch.push(dir);
  return dir;
}
afterEach(() => {
  while (scratch.length > 0) {
    const dir = scratch.pop();
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* OS scratch */ }
  }
});

const textOf = (result) => result.content.filter((part) => part.type === 'text').map((part) => part.text).join('\n');
const PNG_PROBE = JSON.stringify({
  streams: [{ codec_type: 'video', codec_name: 'png', width: 1080, height: 1350 }],
  format: {},
});

function e2eFixture() {
  const root = scratchDir();
  const cwd = path.join(root, 'project');
  const workspaceRoot = path.join(cwd, '.pi', 'video');
  const cacheRoot = path.join(root, 'cache');
  fs.mkdirSync(cwd, { recursive: true });
  const input = path.join(root, 'still.png');
  fs.writeFileSync(input, Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.from('synthetic still'),
  ]));
  const files = [];
  const call = async (tool, params) => tool.execute('call-1', params, undefined, undefined, { cwd });
  const assets = ASSETS_TOOL.createVideoAssetsTool({
    env: {},
    roots: { workspaceRoot, cacheRoot, installRoot: path.join(root, 'models') },
    cache: createCache({ root: cacheRoot }),
    settings: { music: 'synth' },
    readiness: { probe: () => 'ready' },
    writeDefault: async () => {},
    probe: async () => 4,
    run: async (bin, argv) => {
      files.push({ bin, argv });
      if (bin === 'ffprobe') return { status: 0, stdout: PNG_PROBE, stderr: '', error: null };
      throw new Error('unexpected child');
    },
  });
  return { root, cwd, workspaceRoot, cacheRoot, input, assets, call, files };
}

async function buildProduction(fixture) {
  const imported = await fixture.call(fixture.assets, {
    operation: 'file_import',
    slug: 'demo',
    path: fixture.input,
  });
  assert.equal(imported.isError, undefined, textOf(imported));
  assert.equal(imported.details.assets[0].file, 'image-01.png');

  const bed = await fixture.call(fixture.assets, {
    operation: 'music_synthesize',
    slug: 'demo',
    cuts: [0, 2],
    duration: 4,
    mood: 'major',
  });
  assert.equal(bed.isError, undefined, textOf(bed));
  assert.equal(bed.details.assets[0].file, 'audio-02.wav');

  const timeline = {
    width: 1080,
    height: 1350,
    fps: 30,
    segments: [{ id: 'shot-1', kind: 'image', file: imported.details.assets[0].file, duration: 4 }],
    audio: { music: { asset: bed.details.assets[0].id } },
  };
  const written = await fixture.call(fixture.assets, {
    operation: 'artifact_write',
    slug: 'demo',
    name: 'timeline',
    content: timeline,
  });
  assert.equal(written.isError, undefined, textOf(written));

  const manifest = JSON.parse(fs.readFileSync(path.join(fixture.workspaceRoot, 'demo', 'assets.json'), 'utf8'));
  for (const entry of manifest.assets) {
    assert.equal(entry.file.includes('/'), false, `${entry.id} records a bare basename`);
    assert.equal(entry.file.includes('\\'), false);
  }
}

describe('real video_assets recordings compose through video_compose', () => {
  test('ffmpeg render passes asset validation and reaches ffmpeg with the bare asset names', async () => {
    const fixture = e2eFixture();
    await buildProduction(fixture);
    const children = [];
    const compose = COMPOSE_TOOL.createVideoComposeTool({
      env: {},
      roots: { workspaceRoot: fixture.workspaceRoot, cacheRoot: fixture.cacheRoot, installRoot: path.join(fixture.root, 'models') },
      settings: { engine: 'ffmpeg' },
      probe: async () => 'ready',
      writeDefault: async () => {},
      run: async (bin, argv) => {
        children.push({ bin, argv });
        if (bin === 'ffprobe') return { status: 0, stdout: '4.000000\n', stderr: '', error: null };
        const output = argv[argv.length - 1];
        fs.writeFileSync(output, 'synthetic output');
        return { status: 0, stdout: '', stderr: '', error: null };
      },
    });

    const result = await compose.execute('call-1', { operation: 'render', slug: 'demo' }, undefined, undefined, { cwd: fixture.cwd });
    assert.equal(result.isError, undefined, textOf(result));
    const render = JSON.parse(fs.readFileSync(path.join(fixture.workspaceRoot, 'demo', 'render.json'), 'utf8'));
    assert.equal(render.engine, 'ffmpeg');
    assert.equal(fs.existsSync(render.output), true);
    assert.equal(render.captions_mode, 'burn');
    assert.equal(render.captions_burned, false);
    const ffmpeg = children.filter((child) => child.bin === 'ffmpeg');
    assert.ok(ffmpeg.length >= 1, 'the render reached ffmpeg');
    assert.ok(ffmpeg.some((child) => child.argv.includes(path.join(fixture.workspaceRoot, 'demo', 'assets', 'image-01.png'))));
  });

  test('HyperFrames render materializes the referenced assets without name_invalid', async () => {
    const fixture = e2eFixture();
    await buildProduction(fixture);
    const materialized = [];
    const compose = COMPOSE_TOOL.createVideoComposeTool({
      env: {},
      roots: { workspaceRoot: fixture.workspaceRoot, cacheRoot: fixture.cacheRoot, installRoot: path.join(fixture.root, 'models') },
      settings: { engine: 'hyperframes' },
      probe: async () => 'ready',
      writeDefault: async () => {},
      run: async () => ({ status: 0, stdout: '4.000000\n', stderr: '', error: null }),
      renderHyperframes: async (options) => {
        HYPERFRAMES.materializeWorkspace({
          directory: options.directory,
          html: options.html,
          files: options.files,
          assetsDir: options.assetsDir,
          meta: {},
        });
        materialized.push(options.files.map((file) => file.name));
        fs.writeFileSync(options.output, 'synthetic output');
        return { ok: true, engine: 'hyperframes', determinism: 'not guaranteed', output: options.output, duration: 4 };
      },
    });

    const result = await compose.execute('call-1', {
      operation: 'render',
      slug: 'demo',
      html: '<html><body>composed</body></html>',
    }, undefined, undefined, { cwd: fixture.cwd });
    assert.equal(result.isError, undefined, textOf(result));
    assert.equal(materialized.length, 1);
    assert.deepEqual(materialized[0], ['image-01.png', 'audio-02.wav']);
    const render = JSON.parse(fs.readFileSync(path.join(fixture.workspaceRoot, 'demo', 'render.json'), 'utf8'));
    assert.equal(render.engine, 'hyperframes');
    assert.equal(render.captions_burned, false);
  });
});
