'use strict';
// S4 — the image and video skill reminders travel with this package's own entries.
//
// What is proved here, all through the entries' own registered handlers (never through a module's
// internals): a fresh session offers the image skill's reminder at `before_agent_start` for a prompt
// its manifest matches, once and only once; the video entry answers a video request and neither entry
// answers the other's; a read of the skill or a `/skill:<name>` invocation settles it; a session
// boundary resets the machine, so the next session reminds again; and a missing or malformed manifest
// is silent instead of throwing.
//
// The manifests are the ones this package ships (`skills/*/hooks/triggers.json`), read through Pi's
// own `event.systemPromptOptions.skills` shape.
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { loadExtension } = require('../fixtures/load-extension.ts');

const ROOT = path.resolve(__dirname, '..', '..');
const IMAGE_ENTRY = path.join(ROOT, 'extensions', 'image.ts');
const VIDEO_ENTRY = path.join(ROOT, 'extensions', 'video.ts');
const IMAGE_DIR = path.join(ROOT, 'skills', 'image-generation');
const VIDEO_DIR = path.join(ROOT, 'skills', 'video-generation');

// The skill Pi hands a run, in the shape `systemPromptOptions.skills` really carries.
function skill(name, baseDir) {
  return { name, description: '', filePath: path.join(baseDir, 'SKILL.md'), baseDir, disableModelInvocation: false };
}

const IMAGE_SKILL = skill('image-generation', IMAGE_DIR);
const VIDEO_SKILL = skill('video-generation', VIDEO_DIR);

// The prompts each shipped manifest declares, read from the manifest itself so this suite cannot
// drift into asserting a phrase the reminder would never match.
function firstPromptOf(baseDir) {
  const manifest = JSON.parse(fs.readFileSync(path.join(baseDir, 'hooks', 'triggers.json'), 'utf8'));
  return manifest.prompt[0];
}

const IMAGE_PROMPT = firstPromptOf(IMAGE_DIR);
const VIDEO_PROMPT = firstPromptOf(VIDEO_DIR);

/** The handlers ONE entry registered for `event`, in registration order. */
async function handlersOf(entry, event) {
  const loaded = await loadExtension({}, { entries: [entry] });
  return loaded.hooks.filter(([name]) => name === event).map(([, handler]) => handler);
}

/**
 * One entry load, and its handlers by event. A stateful sequence must come from ONE load: Pi loads each
 * entry as its own module instance, so two loads are two independent machines by design.
 */
async function loadedEntry(entry) {
  const loaded = await loadExtension({}, { entries: [entry] });
  return (event) => loaded.hooks.filter(([name]) => name === event).map(([, handler]) => handler);
}

/** One `before_agent_start` run carrying a prompt and the skills Pi loaded. */
function agentStart(prompt, skills) {
  return { type: 'before_agent_start', messageType: 'user', prompt, systemPromptOptions: { skills } };
}

// A skill directory this package does not ship: used to prove a manifest that is absent or broken is
// silent. It lives in the system temp directory and is removed when the suite ends.
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'pi-gs-generation-triggers-'));
after(() => {
  try {
    fs.rmSync(scratch, { recursive: true, force: true });
  } catch {
    // A scratch directory that cannot be removed is the OS temp directory's to clean.
  }
});

function scratchSkill(name) {
  const baseDir = path.join(scratch, name);
  fs.mkdirSync(baseDir, { recursive: true });
  return skill(name, baseDir);
}

test('a fresh session offers the image reminder at before_agent_start, once', async () => {
  const [skills] = await handlersOf(IMAGE_ENTRY, 'before_agent_start');
  assert.equal(typeof skills, 'function', 'the image entry registered its before_agent_start handler');

  const first = await skills(agentStart(IMAGE_PROMPT, [IMAGE_SKILL]), {});
  assert.equal(first && typeof first === 'object', true, 'a matching prompt returns the run message');
  assert.equal(first.message.customType, 'pi-gs-generation.skill-trigger', 'the reminder is this package\'s own message');
  assert.equal(first.message.display, true, 'and it is shown');
  assert.equal(
    first.message.content,
    `Read and follow the skill \`image-generation\`: \`${IMAGE_SKILL.filePath}\``,
    'the sentence names the skill and the exact SKILL.md the session still has to read',
  );

  const second = await skills(agentStart(IMAGE_PROMPT, [IMAGE_SKILL]), {});
  assert.equal(second, undefined, 'the same session is never reminded twice');
});

test('the video entry answers a video request, and neither entry answers the other\'s prompt', async () => {
  const [imageSkills] = await handlersOf(IMAGE_ENTRY, 'before_agent_start');
  const [videoSkills] = await handlersOf(VIDEO_ENTRY, 'before_agent_start');

  assert.equal(await imageSkills(agentStart(VIDEO_PROMPT, [IMAGE_SKILL]), {}), undefined, 'the image entry ignores the video prompt');
  assert.equal(await videoSkills(agentStart(IMAGE_PROMPT, [VIDEO_SKILL]), {}), undefined, 'the video entry ignores the image prompt');

  const video = await videoSkills(agentStart(VIDEO_PROMPT, [VIDEO_SKILL]), {});
  assert.equal(video && typeof video === 'object', true, 'the video entry offers its own skill at before_agent_start');
  assert.equal(
    video.message.content,
    `Read and follow the skill \`video-generation\`: \`${VIDEO_SKILL.filePath}\``,
    'with the video skill and its own SKILL.md',
  );
});

test('a custom run reads the skill list but never matches a prompt', async () => {
  const [skills] = await handlersOf(IMAGE_ENTRY, 'before_agent_start');
  const custom = { type: 'before_agent_start', messageType: 'custom', message: { content: 'hi' }, systemPromptOptions: { skills: [IMAGE_SKILL] } };
  assert.equal(await skills(custom, {}), undefined, 'a custom run gets no reminder');
  // The list was still read, so the very next user run matches it: the machine is pending, not empty.
  const user = await skills(agentStart(IMAGE_PROMPT, [IMAGE_SKILL]), {});
  assert.equal(user && typeof user === 'object', true, 'and the first user run still matches the skill');
});

test('a read of the skill settles it, so the prompt no longer reminds', async () => {
  const handlers = await loadedEntry(IMAGE_ENTRY);
  const [skills] = handlers('before_agent_start');
  const [result] = handlers('tool_result');
  assert.equal(typeof result, 'function', 'the image entry registered its tool_result handler');
  // Nothing pending yet is fine: the first run only reads the list.
  assert.equal(await result({ toolName: 'read', input: { path: IMAGE_SKILL.filePath } }, { cwd: ROOT }), undefined, 'a read answers nothing');
  assert.equal(await skills(agentStart('hola, ¿cómo estás?', [IMAGE_SKILL]), {}), undefined, 'no match, no reminder');
  assert.equal(await result({ toolName: 'read', input: { path: IMAGE_SKILL.filePath } }, { cwd: ROOT }), undefined, 'the skill is read');
  assert.equal(await skills(agentStart(IMAGE_PROMPT, [IMAGE_SKILL]), {}), undefined, 'and a read skill is never reminded');
});

test('a failed read of the skill settles nothing', async () => {
  const handlers = await loadedEntry(IMAGE_ENTRY);
  const [skills] = handlers('before_agent_start');
  const [result] = handlers('tool_result');
  await skills(agentStart('hola', [IMAGE_SKILL]), {});
  await result({ toolName: 'read', isError: true, input: { path: IMAGE_SKILL.filePath } }, { cwd: ROOT });
  const reminded = await skills(agentStart(IMAGE_PROMPT, [IMAGE_SKILL]), {});
  assert.equal(reminded && typeof reminded === 'object', true, 'an error result is not a read of the skill');
});

test('/skill:<name> settles the skill like a read', async () => {
  const handlers = await loadedEntry(VIDEO_ENTRY);
  const [skills] = handlers('before_agent_start');
  const [input] = handlers('input');
  assert.equal(typeof input, 'function', 'the video entry registered its input handler');
  await skills(agentStart('hola', [VIDEO_SKILL]), {});
  await input({ type: 'input', text: '/skill:video-generation hazme un clip' }, {});
  assert.equal(await skills(agentStart(VIDEO_PROMPT, [VIDEO_SKILL]), {}), undefined, 'an invoked skill is not reminded');
});

test('state resets per session: a new session reminds the same skill again', async () => {
  const handlers = await loadedEntry(IMAGE_ENTRY);
  const [skills] = handlers('before_agent_start');
  const starts = handlers('session_start');
  const shutdowns = handlers('session_shutdown');
  // Two boundaries are attached by this entry: the reminders machine, which owns the state driven
  // below and registers FIRST, and the skill gate's own session drop. The count is pinned so a later
  // change cannot reorder them under this test's feet.
  assert.equal(starts.length, 2, 'the reminders machine and the gate each take the session boundary');
  assert.equal(shutdowns.length, 2, 'and each takes the shutdown');

  const first = await skills(agentStart(IMAGE_PROMPT, [IMAGE_SKILL]), {});
  assert.equal(first && typeof first === 'object', true, 'session one is reminded');
  assert.equal(await skills(agentStart(IMAGE_PROMPT, [IMAGE_SKILL]), {}), undefined, 'and only once');

  await shutdowns[0]({ type: 'session_shutdown', reason: 'new' }, {});
  const afterShutdown = await skills(agentStart(IMAGE_PROMPT, [IMAGE_SKILL]), {});
  assert.equal(afterShutdown && typeof afterShutdown === 'object', true, 'the next session is reminded again');

  await starts[0]({ type: 'session_start', reason: 'resume' }, {});
  const afterStart = await skills(agentStart(IMAGE_PROMPT, [IMAGE_SKILL]), {});
  assert.equal(afterStart && typeof afterStart === 'object', true, 'and so is one started after session_start');
});

test('a missing or malformed manifest is silent and never throws', async () => {
  const [skills] = await handlersOf(IMAGE_ENTRY, 'before_agent_start');
  const absent = scratchSkill('absent-skill');
  const broken = scratchSkill('broken-skill');
  fs.mkdirSync(path.join(broken.baseDir, 'hooks'), { recursive: true });
  fs.writeFileSync(path.join(broken.baseDir, 'hooks', 'triggers.json'), '{"prompt": [1, 2, 3]}');

  assert.equal(await skills(agentStart(IMAGE_PROMPT, [absent]), {}), undefined, 'no manifest, no reminder');
  assert.equal(await skills(agentStart(IMAGE_PROMPT, [broken]), {}), undefined, 'an invalid manifest, no reminder');
  // Handlers also survive payloads the host never promised.
  assert.equal(await skills(undefined, undefined), undefined, 'an absent event is tolerated');
  assert.equal(await skills({ type: 'before_agent_start', messageType: 'user', prompt: 42 }, {}), undefined, 'a non-string prompt is tolerated');
  assert.equal(await skills({ type: 'before_agent_start', messageType: 'user', prompt: IMAGE_PROMPT, systemPromptOptions: { skills: 'nope' } }, {}), undefined, 'an unreadable skill list is tolerated');
});
