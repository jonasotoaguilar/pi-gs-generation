'use strict';
// `video_compose` frames and review operations: pure helpers plus the tool through the injected
// runner seam. No real ffmpeg or ffprobe is started; the fake runner writes the frame files the
// operation asks for and answers the probe shapes from argv.

const { test, describe, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const TOOL = require('../../lib/video-generation/compose-tool.ts');
const review = require('../../lib/video-generation/review.ts');
const { openWorkspace } = require('../../lib/video-generation/workspace.ts');

const SLUG = 'promo';
const scratch = [];

function scratchDir() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'odd-video-review-')));
  scratch.push(dir);
  return dir;
}

after(() => {
  for (const dir of scratch) {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* best effort */ }
  }
});

describe('review helpers', () => {
  test('default sample times come from the composed timeline, subtracting crossfade overlap', () => {
    const times = review.sampleTimesFromTimeline({
      segments: [
        { duration: 4 },
        { duration: 4, transition_in: { type: 'crossfade', duration: 1 } },
      ],
    });
    // segment 1: 0.2, 2, 3.8; segment 2 starts at 3: 3.2, 5, 6.8
    assert.deepEqual(times, [0.2, 2, 3.2, 3.8, 5, 6.8]);
    assert.deepEqual(review.sampleTimesFromTimeline(null), []);
  });

  test('volumedetect parsing reads ffmpeg own numbers and answers null when they are absent', () => {
    assert.deepEqual(review.parseVolumedetect('mean_volume: -18.4 dB\nmax_volume: -3.2 dB\n'), { mean: -18.4, max: -3.2 });
    assert.deepEqual(review.parseVolumedetect('nothing here'), { mean: null, max: null });
  });

  test('volumedetect and frame argvs are fixed shapes', () => {
    assert.deepEqual(review.volumedetectArgv('/x/final.mp4'), ['-hide_banner', '-nostdin', '-i', '/x/final.mp4', '-af', 'volumedetect', '-f', 'null', '-']);
    assert.deepEqual(review.volumedetectArgv('/x/final.mp4', 4.6, 10.9), ['-hide_banner', '-nostdin', '-ss', '4.6', '-to', '10.9', '-i', '/x/final.mp4', '-af', 'volumedetect', '-f', 'null', '-']);
    assert.deepEqual(review.framesArgv('/x/final.mp4', 2, '/x/qc/frame.png'), ['-hide_banner', '-nostdin', '-y', '-loglevel', 'error', '-ss', '2', '-i', '/x/final.mp4', '-frames:v', '1', '/x/qc/frame.png']);
  });

  test('narration windows take the manifest duration when present, else the next start or end', () => {
    const audio = { narration: [{ asset: 'a', start: 0 }, { asset: 'b', start: 5 }, { asset: 'c', start: 8 }] };
    const windows = review.narrationWindows({
      audio,
      entryById: (id) => (id === 'a' ? { duration: 4.5 } : { duration: 3 }),
      timelineEnd: 20,
    });
    assert.deepEqual(windows, [{ start: 0, end: 4.5 }, { start: 5, end: 8 }, { start: 8, end: 11 }]);
  });

  test('duplicated caption cues are only the ones drawn in the HTML', () => {
    const duplicates = review.duplicatedCaptionCues({
      html: '<div>Esto es Pi Studio Generation:</div>',
      cueTexts: ['Esto es Pi Studio Generation:', 'otra frase que no está'],
    });
    assert.deepEqual(duplicates, ['Esto es Pi Studio Generation:']);
  });
});

function world(overrides: any = {}) {
  const root = scratchDir();
  const workspaceRoot = path.join(root, 'ws');
  const calls = { run: [] };
  const volumes = overrides.volumes ?? {};
  const run = async (bin, argv) => {
    calls.run.push({ bin, argv });
    if (bin === 'ffprobe') {
      const joined = argv.join(' ');
      if (argv[argv.indexOf('-of') + 1] === 'default=nw=1') {
        return { status: 0, stdout: 'codec_type=video\nwidth=1920\nheight=1080\nduration=2.000000\n', stderr: '', error: null };
      }
      if (joined.includes('stream=codec_type')) return { status: 0, stdout: overrides.streams ?? 'video\naudio\n', stderr: '', error: null };
      return { status: 0, stdout: '2.000000\n', stderr: '', error: null };
    }
    if (argv.includes('volumedetect')) {
      const startAt = argv.indexOf('-ss');
      const key = startAt >= 0 ? String(argv[startAt + 1]) : 'whole';
      const value = volumes[key] ?? (key === 'whole' ? { mean: -18, max: -3 } : { mean: -16, max: -2 });
      const stderr = `[Parsed_volumedetect_0] mean_volume: ${value.mean} dB\n[Parsed_volumedetect_0] max_volume: ${value.max} dB\n`;
      return { status: 0, stdout: '', stderr, error: null };
    }
    if (argv.includes('-frames:v')) {
      fs.writeFileSync(argv[argv.length - 1], 'png');
      return { status: 0, stdout: '', stderr: '', error: null };
    }
    return { status: 1, stdout: '', stderr: 'unexpected', error: 'unexpected' };
  };
  const tool = TOOL.createVideoComposeTool({
    roots: { workspaceRoot, cacheRoot: path.join(root, 'cache'), installRoot: path.join(root, 'models') },
    settings: { engine: 'ffmpeg' },
    probe: async () => 'ready',
    run,
  });
  const workspace = openWorkspace({ root: workspaceRoot, slug: SLUG });
  workspace.ensure();
  fs.writeFileSync(path.join(workspace.rendersDir, 'final.mp4'), 'mp4');
  workspace.write('plan', { title: 'Promo', platform: 'web', target_duration: 2 });
  if (overrides.timeline !== null) {
    workspace.write('timeline', overrides.timeline ?? {
      segments: [{ id: 'one', kind: 'image', file: 'intro.png', duration: 2 }],
      width: 1920,
      height: 1080,
      fps: 30,
      audio: { narration: [{ asset: 'voice-1', start: 0.5 }], music: { asset: 'music-1', volume: -26 } },
    });
    workspace.write('assets', { assets: [{ id: 'intro-1', kind: 'image', file: 'intro.png' }, { id: 'voice-1', kind: 'audio', file: 'voice.wav', duration: 1.2 }, { id: 'music-1', kind: 'audio', file: 'music.mp3', duration: 2 }] });
  }
  return { root, workspaceRoot, workspace, tool, calls, volumes };
}

const call = (tool, params) => tool.execute('call-1', params, undefined, undefined, {});

describe('video_compose frames', () => {
  test('samples the timeline edges and midpoint into qc/frames and returns the paths', async () => {
    const { workspace, workspaceRoot, tool } = world();
    const result = await call(tool, { operation: 'frames', slug: SLUG });
    assert.equal(result.isError, undefined, result.content[0].text);
    const frames = result.details.frames;
    assert.deepEqual(frames.map((f) => f.time), [0.2, 1, 1.8]);
    assert.equal(frames.every((f) => fs.existsSync(f.path)), true);
    assert.equal(frames.every((f) => f.path.startsWith(path.join(workspaceRoot, SLUG, 'qc', 'frames'))), true);
    assert.match(frames[0].path, /frame-01-0\.2s\.png$/);
    assert.equal(workspace.qcDir, path.join(workspaceRoot, SLUG, 'qc'));
  });

  test('takes explicit times and refuses an invalid list before running anything', async () => {
    const { tool, calls } = world();
    const good = await call(tool, { operation: 'frames', slug: SLUG, times: [0.5, 1.5] });
    assert.deepEqual(good.details.frames.map((f) => f.time), [0.5, 1.5]);
    const before = calls.run.length;
    for (const times of [[], [-1], ['x'], new Array(30).fill(1)]) {
      const bad = await call(tool, { operation: 'frames', slug: SLUG, times });
      assert.equal(bad.isError, true);
      assert.equal(bad.content[0].text, 'video_compose `frames` takes `times` as a list of non-negative seconds.');
    }
    assert.equal(calls.run.length, before, 'a refused times list starts no child');
  });

  test('a missing file refuses with the file sentence', async () => {
    const { tool } = world();
    const result = await call(tool, { operation: 'frames', slug: SLUG, file: 'nope.mp4' });
    assert.equal(result.isError, true);
    assert.equal(result.content[0].text, 'That file is not in the production assets or renders directory.');
  });
});

describe('video_compose review', () => {
  test('passes a clean production and writes qc/review.json round 1', async () => {
    const { tool, workspace, calls } = world({
      volumes: { whole: { mean: -18, max: -3 }, '0.5': { mean: -16, max: -2 } },
    });
    const result = await call(tool, { operation: 'review', slug: SLUG });
    assert.equal(result.isError, undefined, result.content[0].text);
    assert.equal(result.details.ok, true);
    assert.equal(result.details.round, 1);
    assert.match(result.content[0].text, /round 1 of 2 · pass/);
    assert.match(result.content[0].text, /- duration_plan: pass/);
    assert.match(result.content[0].text, /- narration: pass/);
    assert.deepEqual(result.details.findings, []);
    const doc = JSON.parse(fs.readFileSync(path.join(workspace.qcDir, 'review.json'), 'utf8'));
    assert.equal(doc.ok, true);
    assert.equal(doc.round, 1);
    assert.equal(doc.frames.length, 3);
    assert.equal(fs.existsSync(path.join(workspace.qcDir, 'frames', 'frame-01-0.2s.png')), true);
    assert.equal(result.details.frames.length, 3);
    assert.equal(calls.run.some((c) => c.argv.includes('volumedetect')), true);
  });

  test('flags a narration window below the voice floor and a duplicated caption sidecar, and increments the round', async () => {
    const { tool, workspace } = world({
      // 0.5 s window is bed-only; whole file looks fine.
      volumes: { whole: { mean: -26, max: -8 }, '0.5': { mean: -44, max: -22 } },
    });
    fs.writeFileSync(path.join(workspace.rendersDir, 'final.srt'), '1\n00:00:00,500 --> 00:00:01,700\nEsto es Pi Studio Generation:\n\n');
    fs.writeFileSync(path.join(workspace.rendersDir, 'composition.html'), '<div class="cap">Esto es Pi Studio Generation:</div>');
    workspace.write('render', { engine: 'hyperframes', output: path.join(workspace.rendersDir, 'final.mp4'), duration: 2, captions_mode: 'sidecar', captions_burned: false, captions: path.join(workspace.rendersDir, 'final.srt') });

    const first = await call(tool, { operation: 'review', slug: SLUG });
    assert.equal(first.isError, undefined, first.content[0].text);
    assert.equal(first.details.ok, false);
    assert.equal(first.details.findings.some((f) => f.code === 'narration_missing'), true);
    assert.equal(first.details.findings.some((f) => f.code === 'captions_duplicated'), true);
    assert.match(first.content[0].text, /round 1 of 2 · 2 finding\(s\)/);
    const doc = JSON.parse(fs.readFileSync(path.join(workspace.qcDir, 'review.json'), 'utf8'));
    assert.equal(doc.findings.length, 2);

    const second = await call(tool, { operation: 'review', slug: SLUG });
    assert.equal(second.details.round, 2);
    assert.match(second.content[0].text, /round 2 of 2/);
  });

  test('flags a picture size that does not match the timeline', async () => {
    const { tool } = world({
      volumes: { whole: { mean: -18, max: -3 }, '0.5': { mean: -16, max: -2 } },
      timeline: {
        segments: [{ id: 'one', kind: 'image', file: 'intro.png', duration: 2 }],
        width: 1280,
        height: 720,
        fps: 30,
      },
    });
    const result = await call(tool, { operation: 'review', slug: SLUG });
    assert.equal(result.isError, undefined, result.content[0].text);
    assert.equal(result.details.findings.some((f) => f.code === 'size'), true);
    assert.equal(result.details.checks.some((c) => c.name === 'size' && c.status === 'fail'), true);
  });
});
