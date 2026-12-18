'use strict';
// S9-S11 — the gate: a generation tool does nothing until its own skill was read.
//
// The tool is codemode-only (S6), so the model learns it exists by reading the skill that documents
// it. The owner asked for the stronger half too: if a call arrives anyway, it is blocked until the
// skill was read with the `read` tool.
//
// The gate acts at `tool_call`, which is the one point Pi guarantees stops a call before it runs
// (`docs/extensions.md`: a blocked call "skips execution and `tool_result`"). That is why "nothing was
// run" is structurally true here and not a promise: the tool's `execute` is never reached, so no file,
// no counter and no network call of the feature can happen first.
const { test } = require('node:test');
const assert = require('node:assert/strict');

const { loadExtension } = require('../fixtures/load-extension.ts');

const IMAGE_SKILL = 'skills/image-generation/SKILL.md';
const VIDEO_SKILL = 'skills/video-generation/SKILL.md';
const VIDEO_STILLS = 'skills/video-generation/references/stills-generation.md';
const CWD = '/repo';

function handlersFor(loaded, event) {
  return loaded.hooks.filter(([name]) => name === event).map(([, handler]) => handler);
}

// Every entry's `tool_call` handler sees the call, exactly as Pi hands it to them; the first refusal
// wins, and a call nothing refuses is allowed.
async function callTool(loaded, toolName, ctx = { cwd: CWD }) {
  for (const handler of handlersFor(loaded, 'tool_call')) {
    const answer = await handler({ type: 'tool_call', toolCallId: 'call-1', toolName, input: {} }, ctx);
    if (answer !== null && typeof answer === 'object' && answer.block === true) return answer;
  }
  return null;
}

// One finished `read`. Every entry's `tool_result` handler sees it, as with the real host.
async function readFile(loaded, readPath, options: { isError?: boolean; ctx?: unknown } = {}) {
  const event = {
    type: 'tool_result',
    toolCallId: 'read-1',
    toolName: 'read',
    input: { path: readPath, offset: null, limit: null },
    content: [],
    isError: options.isError === true,
  };
  for (const handler of handlersFor(loaded, 'tool_result')) await handler(event, options.ctx ?? { cwd: CWD });
}

async function signal(loaded, event) {
  for (const handler of handlersFor(loaded, event)) await handler({ type: event }, { cwd: CWD });
}

test('an image call before the skill was read is blocked and names the file to read', async () => {
  const loaded = await loadExtension({});
  const refusal = await callTool(loaded, 'image_generate');
  assert.ok(refusal, 'the call is refused, not run');
  assert.match(refusal.reason, /image_generate/, 'the reason names the tool');
  assert.match(refusal.reason, /skills\/image-generation\/SKILL\.md/, 'and the exact file to read');
  assert.match(refusal.reason, /skills\/video-generation\/references\/stills-generation\.md/, 'and the video stills reference as the alternative for video work');
  assert.match(refusal.reason, /read/i, 'and says it is a read that opens the gate');
  assert.match(refusal.reason, /Nothing was run\./, 'and that nothing happened');
});

test('both video tools are blocked before their own skill was read', async () => {
  const loaded = await loadExtension({});
  for (const tool of ['video_assets', 'video_compose']) {
    const refusal = await callTool(loaded, tool);
    assert.ok(refusal, `${tool} is refused before the skill is read`);
    assert.match(refusal.reason, /skills\/video-generation\/SKILL\.md/, `${tool} names its own skill file`);
  }
});

test('reading the skill opens the gate for the rest of the session, and nothing else does', async () => {
  const loaded = await loadExtension({});
  // Not a read of any skill: settles nothing.
  await readFile(loaded, 'README.md');
  assert.ok(await callTool(loaded, 'image_generate'), 'an unrelated read does not open the image gate');
  assert.ok(await callTool(loaded, 'video_assets'), 'nor the video one');
  // A failed read settles nothing either.
  await readFile(loaded, IMAGE_SKILL, { isError: true });
  assert.ok(await callTool(loaded, 'image_generate'), 'a read that failed is not a read');
  // The real read does.
  await readFile(loaded, IMAGE_SKILL);
  assert.equal(await callTool(loaded, 'image_generate'), null, 'the gate is open for the image tool');
  assert.ok(await callTool(loaded, 'video_assets'), 'and the video gate is untouched');
  await readFile(loaded, `/elsewhere/${VIDEO_SKILL}`);
  assert.equal(await callTool(loaded, 'video_assets'), null, 'the video gate opens on its own skill, read by an absolute path');
  assert.equal(await callTool(loaded, 'video_compose'), null, 'and both tools of the slice share it');
});

test('a new session closes the gate again', async () => {
  const loaded = await loadExtension({});
  await readFile(loaded, IMAGE_SKILL);
  assert.equal(await callTool(loaded, 'image_generate'), null, 'open in the session that read it');
  await signal(loaded, 'session_start');
  assert.ok(await callTool(loaded, 'image_generate'), 'a session boundary drops the unlock, as the reminders machine already does');
});

test('a read outside the skill file never opens the gate', async () => {
  const loaded = await loadExtension({});
  for (const path of ['README.md', 'skills/image-generation/reference.md', 'skills/other/SKILL.md']) {
    await readFile(loaded, path);
    assert.ok(await callTool(loaded, 'image_generate'), `${path} is not the skill`);
  }
});

test('reading the video stills reference opens the image gate only', async () => {
  const loaded = await loadExtension({});
  // A failed read of the reference settles nothing.
  await readFile(loaded, VIDEO_STILLS, { isError: true });
  assert.ok(await callTool(loaded, 'image_generate'), 'a failed read is not a read');
  await readFile(loaded, `/elsewhere/${VIDEO_STILLS}`);
  assert.equal(await callTool(loaded, 'image_generate'), null, 'the video stills reference opens the image gate');
  assert.ok(await callTool(loaded, 'video_assets'), 'the video tools keep their own SKILL.md gate');
  assert.ok(await callTool(loaded, 'video_compose'), 'and their own skill was not read');
});
