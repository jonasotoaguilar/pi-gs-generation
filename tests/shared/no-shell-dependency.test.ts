'use strict';
// S2 — this package has NO runtime dependency on Gentle Shell, and nothing it publishes decides
// whether a surface of this one loads.
//
// Two observations, neither of them a source read alone:
//   - BEHAVIOUR: with NOTHING published on the shell API's slot, the factory still registers both
//     commands and all three tools. In the package this slice came from the same host got nothing,
//     because a gate at the top of every entry answered "absent" and returned.
//   - STRUCTURE: no shipped file — `lib/`, `extensions/` or `skills/` — names the shell API, its
//     import path, its slot, its store, a section, a row or a tool design. A later change cannot
//     reintroduce the seam without turning this red.
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { loadExtension } = require('../fixtures/load-extension.ts');

// The slot the old package published its shell API on. Nothing may read it, so this file is the ONE
// place that even spells it, and only to prove it is empty and left alone.
const SHELL_SLOT = Symbol.for('odd-worktree/shell-api/v1');

const ROOT = path.join(__dirname, '..', '..');
const PACKAGE_COMMANDS = ['image-generation', 'video-generation'];
const PACKAGE_TOOLS = ['image_generate', 'video_assets', 'video_compose'];

const savedSlot = globalThis[SHELL_SLOT];
after(() => {
  if (savedSlot === undefined) delete globalThis[SHELL_SLOT];
  else globalThis[SHELL_SLOT] = savedSlot;
});

test('with nothing published on the shell API slot, both commands and all three tools register', async () => {
  delete globalThis[SHELL_SLOT];
  const loaded = await loadExtension({});
  assert.deepEqual([...loaded.commands.keys()].sort(), PACKAGE_COMMANDS, 'both pickers registered with no shell API at all');
  assert.deepEqual([...loaded.tools.keys()].sort(), PACKAGE_TOOLS, 'and all three tools');
  // The only hooks on a host that offers no `registerProvider` are the two skill-trigger machines
  // (S4), five events per entry — the session boundaries, the skill list and prompt of a run, the read
  // that settles a skill, and the invocation that settles it — followed by that entry's skill gate
  // (S9): the same two boundaries, the read that opens it, and the call it refuses. No provider login
  // is attached, because this host cannot take one.
  const hooks = loaded.hooks.map(([event]) => event);
  const triggerHooks = ['session_start', 'session_shutdown', 'before_agent_start', 'tool_result', 'input'];
  const gateHooks = ['session_start', 'session_shutdown', 'tool_result', 'tool_call'];
  const entryHooks = [...triggerHooks, ...gateHooks];
  assert.deepEqual(hooks, [...entryHooks, ...entryHooks], 'the trigger and gate events and nothing else: no login rides a host that cannot take a provider');
  assert.equal(globalThis[SHELL_SLOT], undefined, 'and the load published nothing on the slot');
});

test('an incompatible object on the slot changes nothing: the surfaces load anyway, and it is left as it was', async () => {
  const foreign = Object.freeze({ schema: 'some-other-plugin/shell-api', version: 99 });
  globalThis[SHELL_SLOT] = foreign;
  try {
    const loaded = await loadExtension({});
    assert.deepEqual([...loaded.commands.keys()].sort(), PACKAGE_COMMANDS, 'the gate is gone: a foreign object does not hold the entry out');
    assert.deepEqual([...loaded.tools.keys()].sort(), PACKAGE_TOOLS, 'nor a single tool');
    assert.equal(globalThis[SHELL_SLOT], foreign, 'and nothing this package does replaces it');
  } finally {
    if (savedSlot === undefined) delete globalThis[SHELL_SLOT];
    else globalThis[SHELL_SLOT] = savedSlot;
  }
});

// Every spelling the shell seam ever had: the vendored import paths, the gate, the slot, the store,
// the section and row registrations, the tool design and the resolution gate that read them.
const SHELL_SPELLINGS = Object.freeze([
  'lib/shell-api',
  'shell-api/api',
  'shell-api/extension',
  'issuesSidebarShellApi',
  'pi-gentle-shell-api',
  'odd-worktree/shell-api',
  'registerToolDesign',
  'resolveToolDesignSelection',
]);

// Every shipped text file, recursively: what a person can open inside the tarball. `scripts/` is
// scanned too even though it does not ship, because a build script that re-created the seam would be
// the same regression one step earlier.
function shippedFiles() {
  const found = [];
  const walk = (target) => {
    const stat = fs.statSync(target);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(target)) {
        if (entry === '__pycache__' || entry === 'node_modules') continue;
        walk(path.join(target, entry));
      }
      return;
    }
    if (/\.(?:ts|mts|js|mjs|json|md|py)$/.test(target)) found.push(target);
  };
  for (const dir of ['lib', 'extensions', 'skills', 'scripts']) walk(path.join(ROOT, dir));
  return found;
}

test('no shipped file names the shell API, its gate, its store or a tool design', () => {
  const offenders = [];
  for (const file of shippedFiles()) {
    const text = fs.readFileSync(file, 'utf8');
    for (const spelling of SHELL_SPELLINGS) {
      if (text.includes(spelling)) offenders.push(`${path.relative(ROOT, file)}: ${spelling}`);
    }
  }
  assert.deepEqual(offenders, [], 'nothing of this package reaches Gentle Shell');
});

test('the entries import nothing but the lib seam: no Pi package, no shell surface', () => {
  const entries = fs.readdirSync(path.join(ROOT, 'extensions')).filter((name) => name.endsWith('.ts')).sort();
  assert.deepEqual(entries, ['image.ts', 'video.ts'], 'two entries and no third one');
  for (const name of entries) {
    const text = fs.readFileSync(path.join(ROOT, 'extensions', name), 'utf8');
    const specifiers = [...text.matchAll(/\bfrom\s*["']([^"']+)["']/g)].map((match) => match[1]);
    assert.deepEqual(specifiers, ['../lib/extension-support/lib-seam.ts'], `${name} imports the seam and nothing else`);
  }
});
