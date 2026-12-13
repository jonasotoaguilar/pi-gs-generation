'use strict';
// S5 — `image_generate` keeps a renderer of its own, and it degrades honestly.
//
// Everything here goes through the public surface: the resolver the image entry hands to Pi's
// `registerToolRenderer`, the two slots the resolver returns, and the rows those slots' components
// draw for a width. Nothing reads module-internal state, a settings document, a theme file or a
// terminal.
//
// The cases are the ones a person sees: a call while it runs, a successful generation, an error, a
// result with nothing in it, and a host without the hook (or one that refuses it) falling back to the
// host's own box without throwing.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { loadExtension } = require('../fixtures/load-extension.ts');
const { registerImageCard } = require('../../lib/image-generation/card.ts');

const ROOT = path.resolve(__dirname, '..', '..');
const IMAGE_ENTRY = path.join(ROOT, 'extensions', 'image.ts');

// A theme as a test can see it: every role is its own tag, so a row says which role painted it.
const theme = {
  fg: (role, value) => `<${role}>${value}</${role}>`,
  bold: (value) => `<bold>${value}</bold>`,
};
const plainTheme = { fg: (_role, value) => value, bold: (value) => value };

/** The rows a component draws, trailing padding removed and joined. */
function draw(component, width = 100) {
  assert.equal(typeof component.render, 'function', 'the slot returned a component');
  return component
    .render(width)
    .map((row) => row.replace(/ +$/gu, ''))
    .join('\n');
}

// The registered tool as Pi resolves it for a row: its definition, with no renderer of its own.
const TOOL_DEFINITION = Object.freeze({ name: 'image_generate', label: 'Image Generate', execute: async () => undefined });

/** Load the image entry and return what it handed to `registerToolRenderer`. */
async function loadedResolvers() {
  const resolvers = [];
  const loaded = await loadExtension({ registerToolRenderer: (resolver) => resolvers.push(resolver) }, { entries: [IMAGE_ENTRY] });
  return { loaded, resolvers };
}

test('the image entry registers one resolver, and it draws only its own tool', async () => {
  const { loaded, resolvers } = await loadedResolvers();
  assert.deepEqual([...loaded.tools.keys()].sort(), ['image_generate'], 'the tool still registers');
  assert.equal(resolvers.length, 1, 'exactly one tool renderer was handed over');
  const resolve = resolvers[0];

  // The resolver is called with the tool name and `next()`, which resolves the rest of the chain.
  const otherDefinition = Object.freeze({ name: 'bash' });
  assert.equal(resolve('bash', () => otherDefinition), otherDefinition, 'another tool is handed back exactly as resolved');
  assert.equal(resolve('bash', () => undefined), undefined, 'and an unresolvable one stays unresolvable');

  const ours = resolve('image_generate', () => TOOL_DEFINITION);
  assert.notEqual(ours, TOOL_DEFINITION, 'the row is ours instead of the host\'s default drawing');
  assert.equal(typeof ours.renderCall, 'function', 'with a call slot');
  assert.equal(typeof ours.renderResult, 'function', 'and a result slot');
  assert.equal(ours.renderShell, undefined, 'drawn inside Pi\'s own box, not a shell of its own');

  const foreign = Object.freeze({ renderCall: () => undefined });
  assert.equal(resolve('image_generate', () => foreign), foreign, 'a renderer another resolver already supplied is respected');
});

test('a successful generation shows the prompt, the model, the format, the size and the path', async () => {
  const { resolvers } = await loadedResolvers();
  const card = resolvers[0]('image_generate', () => TOOL_DEFINITION);
  const state = {};

  const call = draw(card.renderCall({ prompt: 'a red fox icon on white' }, plainTheme, { args: { prompt: 'a red fox icon on white' }, state, isPartial: true }));
  assert.match(call, /image_generate/u, 'the call names the tool');
  assert.match(call, /a red fox icon on white/u, 'and shows the prompt it asked for');
  assert.match(call, /generating…/u, 'a call still running says so');

  const result = {
    content: [{
      type: 'text',
      text: 'image_generate · codex:gpt-6-astra · image/png · 2048 bytes\nsaved: /tmp/out/fox.png\nseed: 7 — the same prompt reproduces this image.',
    }],
    details: { path: '/tmp/out/fox.png', mimeType: 'image/png', model: 'codex:gpt-6-astra', bytes: 2048 },
  };
  const settled = draw(card.renderResult(result, { expanded: false, isPartial: false }, plainTheme, { state, isPartial: false }));
  assert.match(settled, /codex:gpt-6-astra/u, 'the answer names the model that sent it');
  assert.match(settled, /image\/png/u, 'the format');
  assert.match(settled, /2048 bytes/u, 'the size');
  assert.match(settled, /saved: \/tmp\/out\/fox\.png/u, 'and where the original really is');
  assert.doesNotMatch(settled, /seed: 7/u, 'the extra lines stay collapsed');

  // The model the answer named reaches the call half on the same frame, through the shared state.
  const callAfter = draw(card.renderCall({ prompt: 'a red fox icon on white' }, plainTheme, { args: { prompt: 'a red fox icon on white' }, state, isPartial: false }));
  assert.match(callAfter, /codex:gpt-6-astra/u, 'the heading carries the model once the answer named it');
  assert.doesNotMatch(callAfter, /generating…/u, 'and a settled call no longer says it is running');

  // Expanded, the rest of the answer is shown in the dim role.
  const expanded = draw(card.renderResult(result, { expanded: true, isPartial: false }, theme, { state, isPartial: false }));
  assert.match(expanded, /<dim>seed: 7/u, 'expanding shows the answer\'s further lines');
});

test('an error result shows the tool\'s own text in the error role', async () => {
  const { resolvers } = await loadedResolvers();
  const card = resolvers[0]('image_generate', () => TOOL_DEFINITION);
  const failure = {
    content: [{ type: 'text', text: 'No image provider is configured. Open /image-generation.' }],
    details: {},
    isError: true,
  };
  const text = draw(card.renderResult(failure, { expanded: false, isPartial: false }, theme, { state: {}, isPartial: false, isError: true }));
  assert.match(text, /<error>image_generate · failed/u, 'the row says the call failed');
  assert.match(text, /<error>No image provider is configured\. Open \/image-generation\./u, 'and keeps the tool\'s own words');
  assert.doesNotMatch(text, /saved:/u, 'no path is invented');
});

test('an in-flight result, an empty result and an unreadable answer all render without throwing', async () => {
  const { resolvers } = await loadedResolvers();
  const card = resolvers[0]('image_generate', () => TOOL_DEFINITION);

  const running = draw(card.renderResult({ content: [], details: {} }, { expanded: false, isPartial: true }, plainTheme, { state: {}, isPartial: true }));
  assert.match(running, /generating…/u, 'a running result says it is running, never an invented answer');

  const empty = draw(card.renderResult({ content: [], details: {} }, { expanded: false, isPartial: false }, plainTheme, { state: {}, isPartial: false }));
  assert.match(empty, /no output yet/u, 'a result with nothing in it says so');

  const missing = draw(card.renderResult(undefined, undefined, undefined, undefined));
  assert.match(missing, /no output yet/u, 'a missing result is the same honest row');

  const unreadable = draw(card.renderResult({ content: [{ type: 'text', text: 'something else entirely' }], details: { path: '' } }, { expanded: false, isPartial: false }, plainTheme, { state: {}, isPartial: false }));
  assert.match(unreadable, /something else entirely/u, 'text this card cannot parse is still shown, never dropped');
});

test('a hostile theme and a call with no prompt still draw plain rows', async () => {
  const { resolvers } = await loadedResolvers();
  const card = resolvers[0]('image_generate', () => TOOL_DEFINITION);
  const hostile = { fg() { throw new Error('no theme'); }, bold() { throw new Error('no theme'); } };
  const call = draw(card.renderCall(undefined, hostile, undefined));
  assert.match(call, /image_generate/u, 'the tool name survives a theme that throws');
  assert.match(call, /generating…/u, 'and the running line is plain text');
});

test('a host without registerToolRenderer, or one that refuses it, falls back without throwing', async () => {
  const loaded = await loadExtension({}, { entries: [IMAGE_ENTRY] });
  assert.deepEqual([...loaded.tools.keys()], ['image_generate'], 'the tool still registers');
  assert.equal(loaded.hooks.some(([event]) => event === 'session_start'), true, 'and the entry loaded completely');

  assert.deepEqual(registerImageCard(undefined), { registered: false, resolver: undefined }, 'no host, no card');
  assert.deepEqual(registerImageCard({}), { registered: false, resolver: undefined }, 'no hook, no card');
  assert.deepEqual(registerImageCard({ registerToolRenderer: 42 }), { registered: false, resolver: undefined }, 'a non-function hook, no card');
  assert.deepEqual(
    (({ registered }) => ({ registered }))(registerImageCard({ registerToolRenderer() { throw new Error('refused'); } })),
    { registered: false },
    'a hook that throws keeps the host\'s own box',
  );

  let handed = null;
  const accepted = registerImageCard({ registerToolRenderer(resolver) { handed = resolver; } });
  assert.equal(accepted.registered, true, 'a working hook is reported as taken');
  assert.equal(typeof handed, 'function', 'and receives the resolver');
});
