'use strict';
// S6-S8 — the generation tools are reached from a codemode script and are NOT declared to the model.
//
// They are the half of this package the model should discover AFTER reading the skill: a tool in the
// direct list is offered on every turn, before any skill was read, which is exactly what the owner
// asked to stop. `exposure: "codemode"` is Pi's own seam for it (`docs/extensions.md`, "Tool
// Exposure"): callable from a script, listed in the `codemode` prompt section, and never declared to
// the model as a direct tool unless someone activates it explicitly.
//
// What a test can observe here is the registration the host received, which is what decides both:
// Pi derives the declared list from `exposure`, so a tool that reports `codemode` is not in it.
const { test } = require('node:test');
const assert = require('node:assert/strict');

const { loadExtension } = require('../fixtures/load-extension.ts');

const GENERATION_TOOLS = Object.freeze(['image_generate', 'video_assets', 'video_compose']);

test('the generation tools are not in the declared list: every one registers as a codemode tool', async () => {
  const loaded = await loadExtension({});
  const reported = loaded.host.getAllTools();
  for (const name of GENERATION_TOOLS) {
    const tool = reported.find((entry) => entry.name === name);
    assert.ok(tool, `${name} is still registered, so a script can reach it`);
    assert.equal(tool.exposure, 'codemode', `${name} is callable from codemode and never declared to the model`);
  }
  const declared = reported.filter((entry) => entry.exposure !== 'codemode').map((entry) => entry.name);
  assert.deepEqual(declared, [], 'nothing this package registers is declared to the model as a direct tool');
});

test('the call surface is unchanged: the same names, the same required parameters', async () => {
  const loaded = await loadExtension({});
  const required = {
    image_generate: ['prompt'],
    video_assets: ['operation'],
    video_compose: ['operation', 'slug'],
  };
  for (const name of GENERATION_TOOLS) {
    const tool = loaded.tools.get(name);
    assert.ok(tool, `${name} registered`);
    assert.equal(typeof tool.execute, 'function', `${name} is still executable from a script`);
    assert.equal(tool.parameters.type, 'object', `${name} keeps its parameter schema`);
    assert.deepEqual(tool.parameters.required, required[name], `${name} requires exactly what it did`);
  }
});

test('the skills still point the model at themselves before a tool is reached', async () => {
  // The pointer is the gate now, not a prompt-phrase reminder: a call that arrives before the skill
  // was read is refused with the skill's own path, and the skill's description is what the model sees
  // when it lists them.
  const loaded = await loadExtension({});
  const events = loaded.hooks.map(([event]) => event);
  assert.equal(events.filter((event) => event === 'tool_call').length, 2, 'both entries gate their tools');
  for (const name of GENERATION_TOOLS) {
    const refusal = loaded.hooks
      .filter(([event]) => event === 'tool_call')
      .map(([, handler]) => handler({ type: 'tool_call', toolCallId: 'c1', toolName: name, input: {} }, { cwd: '/repo' }))
      .find((answer) => answer !== null && typeof answer === 'object' && answer.block === true);
    assert.ok(refusal, `${name} is refused before its skill is read`);
    assert.match(refusal.reason, /SKILL\.md/, `${name} names the file that opens it`);
  }
});
