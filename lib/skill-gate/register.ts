'use strict';
// S9-S11 — the gate in front of the generation tools: a tool does nothing until its skill was read.
//
// WHY it exists: `image_generate`, `video_assets` and `video_compose` are codemode-only (S6), so the
// model learns they exist by reading the skill that documents them. The owner asked for the missing
// half: a call that arrives BEFORE that read is refused, not served, so a tool can never be used from
// memory or from a guess about its parameters.
//
// WHEN it fires: at `tool_call`, the one point Pi guarantees comes before execution — "a blocked call
// skips execution and `tool_result`" (`docs/extensions.md`). The refusal is therefore structural:
// the tool's own `execute` is never reached, so no file is written, no counter moves and no request
// leaves the process. That is what makes "Nothing was run." a fact rather than a promise.
//
// WHAT opens it: ONE successful `read` of the skill's own `SKILL.md`, aimed at the skill's directory —
// `skills/<skill>/SKILL.md` installed inside this package, or any absolute path whose last two
// components are `<skill>/SKILL.md`. Nothing else opens it: not a failed read (`isError`), not a read
// of a sibling file, not another skill's read. The unlock lives for the session that read the skill
// and is DROPPED on either session boundary (`session_start`, `session_shutdown`), so `/new`,
// `/resume`, a fork or a `/reload` never inherits it.
//
// WHAT it deliberately does NOT do: it reads no manifest, keeps no index and consults no host skill
// list, so a skill whose manifest is missing or whose invocation is disabled is still gated exactly
// the same way. And like every other hook of this package, each handler is its own guard: a host
// without `on`, an event it cannot read or a path it cannot resolve costs the refusal and nothing
// else — no handler throws, and none of them can fail the call it inspects.

const os = require('node:os');
const path = require('node:path');

// The one filename a Pi skill is read from. A read of any other name is not the skill.
const SKILL_FILE = 'SKILL.md';

const MESSAGES = Object.freeze({
  read_first: (tool, paths) =>
    `Blocked: \`${tool}\` does nothing until its skill is read. Read ${paths.map((entry) => `\`${entry}\``).join(' or ')} with the \`read\` tool, then call it again. Nothing was run.`,
});

function asObject(value) {
  return value !== null && typeof value === 'object' ? value : {};
}

function nonEmptyString(value) {
  return typeof value === 'string' && value !== '' ? value : '';
}

// A `~` the host did not expand is expanded here, and a relative read path resolves against the
// session's cwd exactly as the `read` tool received it.
function expandHome(value) {
  if (value === '~') return os.homedir();
  return value.startsWith('~/') ? path.join(os.homedir(), value.slice(2)) : value;
}

// Whether one finished read IS the skill: the file is `SKILL.md` and its own directory carries the
// skill's name. Nothing else is compared, so any install location answers alike.
function isSkillRead(skill, readPath, cwd) {
  try {
    if (nonEmptyString(readPath) === '' || nonEmptyString(skill) === '') return false;
    const resolved = path.resolve(nonEmptyString(cwd) ? cwd : '.', expandHome(readPath));
    return path.basename(resolved) === SKILL_FILE && path.basename(path.dirname(resolved)) === skill;
  } catch {
    return false;
  }
}

// An additional accepted read: one package-relative file (for example the video skill's own stills
// reference) whose trailing path components match the file the agent read, wherever the package is
// installed. The spelling is normalized to '/' so a Windows absolute path matches too.
function isListedRead(reference, readPath, cwd) {
  try {
    const entry = nonEmptyString(reference).replace(/\\/g, '/').replace(/^\.\//, '');
    if (entry === '' || nonEmptyString(readPath) === '') return false;
    const resolved = path.resolve(nonEmptyString(cwd) ? cwd : '.', expandHome(readPath));
    const normalized = resolved.split(path.sep).join('/');
    return normalized === entry || normalized.endsWith(`/${entry}`);
  } catch {
    return false;
  }
}

/**
 * One entry's gate. `options.skill` is the ONE skill this entry owns and `options.tools` the tool
 * names it guards — so two entries never open each other's gate, and the video slice's two tools
 * share the gate of the one skill that documents both. Returns whether the host took the handlers; an
 * absent `on`, an empty skill or no tool registers nothing and throws nothing.
 */
function registerSkillGate(pi, options) {
  const host = asObject(pi);
  const settings = asObject(options);
  const skill = nonEmptyString(settings.skill);
  const tools = Array.isArray(settings.tools) ? settings.tools.map(nonEmptyString).filter((name) => name !== '') : [];
  // Additional files whose read also opens this gate (a companion reference owned by the same
  // package, e.g. the video skill's stills reference for image_generate).
  const references = Array.isArray(settings.references)
    ? settings.references.map(nonEmptyString).filter((entry) => entry !== '')
    : [];
  if (typeof host.on !== 'function' || skill === '' || tools.length === 0) return false;
  // The paths the refusal names: the skill's own file as this package installs it, plus any
  // companion references that also open it.
  const skillPath = `skills/${skill}/${SKILL_FILE}`;
  const acceptedPaths = [skillPath, ...references];
  let session = null;
  // Built on first use and dropped by either session boundary: no state outlives the session that
  // built it, and a stale unlock never carries into the next one.
  const stateOf = () => {
    if (session === null) session = { read: false };
    return session;
  };
  const onRead = (event, ctx) => {
    try {
      const result = asObject(event);
      if (result.toolName !== 'read' || result.isError === true) return undefined;
      const input = asObject(result.input);
      if (typeof input.path !== 'string') return undefined;
      const cwd = typeof asObject(ctx).cwd === 'string' ? asObject(ctx).cwd : undefined;
      if (isSkillRead(skill, input.path, cwd) || references.some((entry) => isListedRead(entry, input.path, cwd))) {
        stateOf().read = true;
      }
    } catch {
      // A read is never failed by a gate rule.
    }
    return undefined;
  };
  const onCall = (event) => {
    try {
      const call = asObject(event);
      const tool = nonEmptyString(call.toolName);
      if (tool === '' || tools.includes(tool) === false) return undefined;
      if (stateOf().read) return undefined;
      return { block: true, reason: MESSAGES.read_first(tool, acceptedPaths) };
    } catch {
      // A call is never blocked by a gate that could not read the event.
      return undefined;
    }
  };
  const dropSession = () => {
    session = null;
    return undefined;
  };
  // Each event is attached on its own: a host that refuses one keeps the rest, and nothing here
  // removes what another extension registered on the same event.
  const attach = (event, handler) => {
    try {
      host.on(event, handler);
    } catch {
      // A refused hook costs the gate on that event and nothing else.
    }
  };
  attach('session_start', dropSession);
  attach('session_shutdown', dropSession);
  attach('tool_result', onRead);
  attach('tool_call', onCall);
  return true;
}

module.exports = {
  MESSAGES,
  isListedRead,
  isSkillRead,
  registerSkillGate,
};
