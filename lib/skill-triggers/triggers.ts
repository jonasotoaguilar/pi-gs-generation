'use strict';
// S4 — the skill-trigger reminders, ported from the monolith's `lib/skills/skill-triggers.ts`.
//
// A skill declares, next to its `SKILL.md`, the phrases that should remind the model to read it, and
// this module turns that declaration into ONE reminder per session, only while the skill is still
// unread. The declaration is DATA (`<baseDir>/hooks/triggers.json`) and nothing under a skill
// directory is ever executed: a skill can arrive from a package or another repository, so running
// discovered code at session start would run third-party code with the session's privileges. A
// missing, unreadable, unparseable or invalid file is SILENT and contributes NO trigger: the reminder
// is advisory, so a bad manifest costs the reminder and nothing else.
//
// WHAT THIS PORT KEEPS, AND WHY IT IS THIS SMALL. Both manifests this package ships — image and
// video — declare only `prompt` entries, so only the `prompt` half of the machine is here: the
// manifest reader, the strict parser, the per-session state, the phrase matcher and the reminder
// sentence. The upstream tool-call half — the `bash` command matcher, the `read`/`write`/`edit` path
// glob walk, the `tool_call` refusal and the `after` steered message — is NOT copied, because no
// manifest of this package declares an entry for it. The full schema is still validated (a manifest
// with an invalid `bash` rule is refused as a whole, exactly as upstream), and a well-formed entry of
// a kind this port does not match contributes no reminder: adding one to a manifest means porting its
// matcher here, and the register module names that in its own header.
//
// A skill ends in exactly one of three states per session: `pending` (still worth reminding), `read`
// (the session read the `SKILL.md` or invoked `/skill:<name>`) or `notified` (the reminder was already
// sent). Only `pending` is ever matched, and the skill is REMOVED from the index on either transition
// so the matchers never visit it again. Both signals are exact: the read is the successful `read` of
// that skill's own `SKILL.md`, and the invocation is an input that starts with `/skill:<name>`.
//
// Skills whose frontmatter sets `disable-model-invocation: true` contribute no reminder: Pi already
// told the model not to select them on its own.
//
// Everything here is pure over its arguments: no host import, no file read outside the injected
// `readManifest` seam (which defaults to a bounded descriptor read), no clock, no shared state, and no
// function throws — a throwing handler would break the thing it rides on.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

/** The manifest's own location below a skill's `baseDir`. */
const MANIFEST_DIR = 'hooks';
const MANIFEST_NAME = 'triggers.json';

/** The keys the manifest schema understands; any other key rejects the manifest. */
const BASH_KIND = 'bash';
const READ_KIND = 'read';
const WRITE_KIND = 'write';
const EDIT_KIND = 'edit';
const PROMPT_KIND = 'prompt';
const KINDS = Object.freeze([BASH_KIND, READ_KIND, WRITE_KIND, EDIT_KIND, PROMPT_KIND]);

/** The two moments a tool entry can act at: the preflight or the result. */
const WHEN_BEFORE = 'before';
const WHEN_AFTER = 'after';
const WHENS = Object.freeze([WHEN_BEFORE, WHEN_AFTER]);

/** How Pi spells an invocation of a skill: the input that starts with this is a read. */
const INVOCATION_PREFIX = '/skill:';

/**
 * The largest manifest read. A manifest is a handful of entries; anything past this is not one, and
 * reading it synchronously inside an awaited handler is work nobody asked for.
 */
const MAX_MANIFEST_BYTES = 16 * 1024;

/**
 * A manifest's text, or `null` when the path is not a small REGULAR file. Everything is decided on
 * ONE open descriptor: `open` accepts a non-blocking open so a FIFO cannot wait for a writer,
 * `fstat` answers for the inode actually opened — a pathname stat/read pair lets the file be replaced
 * or grown in between — and the read stops one byte past the cap, so a file that grows while it is
 * read is refused rather than loaded.
 */
function readManifestDefault(file) {
  const flags = fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK || 0);
  let fd;
  try {
    fd = fs.openSync(file, flags);
    const stats = fs.fstatSync(fd);
    if (stats.isFile() !== true) return null;
    const buffer = Buffer.allocUnsafe(MAX_MANIFEST_BYTES + 1);
    let total = 0;
    while (total < buffer.length) {
      const read = fs.readSync(fd, buffer, total, buffer.length - total, total);
      if (read === 0) break;
      total += read;
    }
    if (total > MAX_MANIFEST_BYTES) return null;
    return buffer.toString('utf8', 0, total);
  } catch {
    return null;
  } finally {
    if (fd !== undefined) {
      try { fs.closeSync(fd); } catch { /* nothing left to close */ }
    }
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && Array.isArray(value) === false;
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.length > 0;
}

/**
 * The host expands a leading `~` before a tool sees a path, so the same expansion here keeps a path
 * comparison honest. Nothing else is expanded or read.
 */
function expandHome(value) {
  if (value === '~') return os.homedir();
  if (value.startsWith('~/')) return path.join(os.homedir(), value.slice(2));
  return value;
}

/**
 * One tool kind's value: a list of entries. A bare string is shorthand for an `after` rule, and an
 * object is `{ match: [...], when?: "before" | "after" }`. `null` means the value is invalid, which
 * rejects the manifest that carries it. Validated even for the kinds this port does not match, so a
 * malformed manifest is refused as a whole instead of being half-read.
 */
function ruleList(value) {
  if (Array.isArray(value) === false) return null;
  const rules = [];
  for (const item of value) {
    if (typeof item === 'string') {
      if (nonEmptyString(item) === false) return null;
      rules.push({ when: WHEN_AFTER, match: [item] });
      continue;
    }
    if (isPlainObject(item) === false) return null;
    for (const key of Object.keys(item)) {
      if (key !== 'match' && key !== 'when') return null;
    }
    if (Array.isArray(item.match) === false) return null;
    for (const fragment of item.match) {
      if (nonEmptyString(fragment) === false) return null;
    }
    const when = item.when === undefined ? WHEN_AFTER : item.when;
    if (WHENS.includes(when) === false) return null;
    rules.push({ when, match: [...item.match] });
  }
  return rules;
}

/** `prompt` is a plain list of literals: it has no before/after, only a run start. */
function fragmentList(value) {
  if (Array.isArray(value) === false) return null;
  for (const item of value) {
    if (nonEmptyString(item) === false) return null;
  }
  return [...value];
}

/**
 * The manifest as one list per kind, or `null` for a file that must contribute nothing. Unknown keys
 * reject the WHOLE document, inside an entry too; a kind the file leaves out is empty.
 */
function parseTriggersManifest(text) {
  try {
    if (typeof text !== 'string') return null;
    const document = JSON.parse(text);
    if (isPlainObject(document) === false) return null;
    const manifest = { bash: [], read: [], write: [], edit: [], prompt: [] };
    for (const key of Object.keys(document)) {
      if (KINDS.includes(key) === false) return null;
      const list = key === PROMPT_KIND ? fragmentList(document[key]) : ruleList(document[key]);
      if (list === null) return null;
      manifest[key] = list;
    }
    return manifest;
  } catch {
    return null;
  }
}

/** The one file a skill may declare its triggers in, below the `baseDir` Pi loaded it from. */
function manifestFileIn(baseDir) {
  return path.join(baseDir, MANIFEST_DIR, MANIFEST_NAME);
}

/** What a skill with no usable manifest contributes: five empty lists, and no work at all. */
function emptyManifest() {
  return { bash: [], read: [], write: [], edit: [], prompt: [] };
}

/**
 * The trigger index: one entry per eligible skill, in the order Pi handed them in, frozen, with every
 * `prompt` fragment folded to the form the matcher compares in. A skill whose manifest is missing,
 * unreadable or invalid still gets an entry, but with no triggers, so it is silent and costs nothing.
 * A skill with no name or no paths is skipped, and a `disable-model-invocation` skill never enters.
 *
 * `readManifest` is the seam every suite injects; it defaults to the bounded descriptor read.
 */
function buildTriggerIndex(skills, options) {
  const settings = isPlainObject(options) ? options : {};
  const readManifest = typeof settings.readManifest === 'function' ? settings.readManifest : readManifestDefault;
  const index = [];
  for (const skill of Array.isArray(skills) ? skills : []) {
    try {
      if (isPlainObject(skill) === false) continue;
      const { name, filePath, baseDir } = skill;
      if (nonEmptyString(name) === false) continue;
      if (nonEmptyString(filePath) === false) continue;
      if (nonEmptyString(baseDir) === false) continue;
      if (skill.disableModelInvocation === true) continue;
      // One call, one decision. The reader owns the regular-file and size rules, so no pathname is
      // ever checked and then read separately.
      const text = readManifest(manifestFileIn(baseDir));
      const manifest = typeof text === 'string' ? parseTriggersManifest(text) : null;
      const read = manifest === null ? emptyManifest() : manifest;
      index.push(Object.freeze({
        name,
        // The reminder names this exact path, as Pi loaded it.
        path: filePath,
        // The comparison path, resolved against the skill's own directory so a relative `filePath`
        // needs no process state and an absolute one is taken as written.
        absPath: path.resolve(baseDir, filePath),
        prompt: Object.freeze(read.prompt.map((fragment) => fold(fragment))),
      }));
    } catch {
      // An unreadable manifest contributes no trigger and never breaks its siblings.
    }
  }
  return index;
}

/**
 * The per-session state machine. `pending` holds only skills that are still worth matching;
 * `settled` remembers the names that are `read` or `notified` — including a `/skill:<name>` the user
 * typed BEFORE the skill list was known — and `known` remembers every skill the index already judged,
 * so a session reads each manifest at most once.
 */
function createTriggerSession() {
  return { pending: new Map(), settled: new Set(), known: new Set() };
}

/** Whether any skill is still `pending`; nothing else is ever matched. */
function hasPending(session) {
  try {
    return isPlainObject(session) && session.pending instanceof Map && session.pending.size > 0;
  } catch {
    return false;
  }
}

/**
 * The text Pi delivers, composed for the WHOLE moment: one sentence naming every skill that matched
 * together, each with the exact `SKILL.md` path the session still has to read. The sentence states no
 * condition, because it only fires for a skill this session never read.
 */
function reminderText(reminders) {
  const list = (Array.isArray(reminders) ? reminders : []).filter((reminder) =>
    isPlainObject(reminder) && nonEmptyString(reminder.name) && nonEmptyString(reminder.path));
  if (list.length === 0) return '';
  const names = list.map((reminder) => `\`${reminder.name}\``).join(', ');
  const paths = list.map((reminder) => `\`${reminder.path}\``).join(', ');
  return `Read and follow the ${list.length === 1 ? 'skill' : 'skills'} ${names}: ${paths}`;
}

/**
 * The record of one reminder — the skill's name and its path, which is all the sentence needs. A
 * reminder settles the skill and prunes it from the index, so no later match reaches it.
 */
function remind(session, entry) {
  session.pending.delete(entry.name);
  session.settled.add(entry.name);
  return { name: entry.name, path: entry.path };
}

/**
 * The skill list of `before_agent_start` (`event.systemPromptOptions.skills`), read into the session.
 * Called on every run, but each skill is judged once: a name already settled (read or notified) never
 * returns to `pending`, and a triggerless skill is dropped from the machine, so nothing is left for
 * the matchers to visit.
 */
function setSkills(session, skills, options) {
  const added = [];
  try {
    if (isPlainObject(session) === false || session.pending instanceof Map === false) return added;
    // The filter comes FIRST, so a skill this session already judged never reaches the index. That is
    // what keeps each manifest read at most once per session, instead of once per run:
    // `buildTriggerIndex` reads `<baseDir>/hooks/triggers.json` synchronously.
    const fresh = (Array.isArray(skills) ? skills : []).filter((skill) =>
      isPlainObject(skill) && nonEmptyString(skill.name) && session.known.has(skill.name) === false);
    if (fresh.length === 0) return added;
    for (const entry of buildTriggerIndex(fresh, options)) {
      session.known.add(entry.name);
      if (session.settled.has(entry.name)) continue;
      if (entry.prompt.length === 0) continue;
      session.pending.set(entry.name, entry);
      added.push(entry.name);
    }
    // A skill whose manifest was MISSING or unreadable produced no entry at all, so it has to be
    // marked here as well — `known` is what keeps a broken manifest from being re-read on every run.
    for (const skill of fresh) session.known.add(skill.name);
  } catch {
    // A list this module cannot read leaves the session exactly as it was.
  }
  return added;
}

/** The skill name an input invokes, or `null`: `input.startsWith("/skill:<name>")`. */
function invokedSkillName(text) {
  if (typeof text !== 'string' || text.startsWith(INVOCATION_PREFIX) === false) return null;
  const rest = text.slice(INVOCATION_PREFIX.length);
  const end = rest.search(/\s/);
  const name = end < 0 ? rest : rest.slice(0, end);
  return name.length === 0 ? null : name;
}

/**
 * A successful read that resolves to a skill's `SKILL.md` marks that skill `read`. A read of any other
 * path settles nothing, so the reminder stays available. `cwd` resolves a relative read path the way
 * the `read` tool received it, and a `~` the host did not expand is expanded here.
 */
function noteSkillRead(session, readPath, cwd) {
  const answer = { read: false, skills: [] };
  try {
    if (isPlainObject(session) === false || session.pending instanceof Map === false) return answer;
    if (nonEmptyString(readPath) === false) return answer;
    const resolved = path.resolve(nonEmptyString(cwd) ? cwd : '.', expandHome(readPath));
    for (const entry of [...session.pending.values()]) {
      if (entry.absPath !== resolved) continue;
      session.pending.delete(entry.name);
      session.settled.add(entry.name);
      answer.skills.push(entry.name);
      answer.read = true;
    }
  } catch {
    return { read: false, skills: [] };
  }
  return answer;
}

/**
 * One user input, and the ONLY thing it decides is an invocation. An input that starts with
 * `/skill:<name>` is a read of that skill, so it is settled before anything is matched (a
 * not-yet-known name too, which the next skill list then skips). The prompt entries are NOT matched
 * here: this event fires before a turn exists, so its only possible delivery is a steered message that
 * can land after the model's first step. `before_agent_start` judges every prompt, first or later, and
 * delivers through the message of the run it starts.
 */
function noteUserInput(session, text) {
  try {
    if (isPlainObject(session) === false || session.pending instanceof Map === false) return;
    const invoked = invokedSkillName(text);
    if (invoked !== null) {
      session.pending.delete(invoked);
      session.settled.add(invoked);
    }
  } catch {
    // An input is never stopped by a reminder rule.
  }
}

/**
 * The form every `prompt` fragment is compared in, and the form the prompt is compared in: lowercase,
 * without accents, and with every run of whitespace collapsed to one space. `armá la cadena` and
 * `arma    la cadena` are the same request, and nobody should have to know whether the person typed
 * the accent or a second space.
 */
function fold(value) {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .trim();
}

/**
 * The characters that make a WORD, and so keep a `prompt` fragment from matching inside one. A hyphen
 * belongs to the word on purpose: `chained-pr` names a skill rather than saying "pr".
 */
const WORD_CHAR = /[\p{L}\p{N}_-]/u;

/**
 * Whether a `prompt` fragment is one PHRASE of the text. The fragment is literal, but both of its
 * edges must fall on a boundary: `pr` matches "abrí el pr" and "¿pr?" and never "chained-pr", whose
 * hyphen glues it to the word before it.
 */
function phraseMatches(text, fragment) {
  if (fragment.length === 0) return false;
  let at = text.indexOf(fragment);
  while (at >= 0) {
    const before = at === 0 ? '' : text[at - 1];
    const after = text.slice(at + fragment.length, at + fragment.length + 1);
    if (WORD_CHAR.test(before) === false && WORD_CHAR.test(after) === false) return true;
    at = text.indexOf(fragment, at + 1);
  }
  return false;
}

/** Every pending skill whose `prompt` entries match one text, each settling as it matches. */
function matchPrompts(session, text) {
  const reminders = [];
  // Once nothing is pending, nothing is matched at all.
  if (hasPending(session) === false) return reminders;
  if (typeof text !== 'string' || text.length === 0) return reminders;
  const subject = fold(text);
  for (const entry of [...session.pending.values()]) {
    if (entry.prompt.some((fragment) => phraseMatches(subject, fragment))) reminders.push(remind(session, entry));
  }
  return reminders;
}

/**
 * The `prompt` entries of the run that is about to start. The run's own `before_agent_start` calls
 * this AFTER its skill list is read, which is the only place the FIRST prompt of a session can be
 * judged: `input` runs before a turn exists, so on that first prompt nothing is pending yet.
 */
function notePrompt(session, text) {
  try {
    if (isPlainObject(session) === false || session.pending instanceof Map === false) return [];
    return matchPrompts(session, text);
  } catch {
    return [];
  }
}

module.exports = {
  INVOCATION_PREFIX,
  MANIFEST_DIR,
  MANIFEST_NAME,
  PROMPT_KIND,
  buildTriggerIndex,
  createTriggerSession,
  hasPending,
  invokedSkillName,
  manifestFileIn,
  notePrompt,
  noteSkillRead,
  noteUserInput,
  parseTriggersManifest,
  readManifestDefault,
  reminderText,
  setSkills,
};
