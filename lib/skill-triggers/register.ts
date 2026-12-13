'use strict';
// S4 — the skill-trigger REMINDERS wired to Pi's events, one call per entry.
//
// `triggers.js` is the machine (manifest parsing plus the per-session state); this module is the only
// thing that touches the host: which events it listens to, in which order their payloads are read,
// and how the reminder is delivered. The monolith wired it from `extensions/skills.ts` through a
// process-wide piece registry, because its core entry owned ONE handler per event and the group could
// not promise a position in Pi's discovery order. This package has no core and no third entry, so
// each entry registers its own handlers on its own events and the registry, its priorities and the
// cross-entry session slot are not ported. The observable machine is the same: the same manifest, the
// same trigger text, the same `pending`/`read`/`notified` states, and the same per-session reset.
//
// THE EVENTS, and what each one decides (the monolith's piece ids are named beside them):
//   - `session_start` + `session_shutdown` (`skill-trigger-session`): the machine of a session is
//     built on first use and DROPPED on either event, so a session switch (`/new`, `/resume`, a fork,
//     a `/reload`) never carries one session's `notified` skills into the next. Pi reloads the entries
//     on those operations too; clearing on both ends makes the guarantee independent of that.
//   - `before_agent_start` (`skill-trigger-skills`): the host's own skill list is read from
//     `event.systemPromptOptions.skills`, the manifest is parsed as DATA, and the run's `prompt`
//     triggers are matched right after it — the only place the FIRST prompt of a session can be
//     judged. The reminder rides out as the handler's own `message`; returning nothing leaves the run
//     exactly as the host proposed it. A `custom` run reads the list and matches no prompt.
//   - `tool_result` (`skill-trigger-read`): a SUCCESSFUL `read` that resolves to the skill's own
//     `SKILL.md` settles it, so the reminder is never repeated after the model read the skill.
//   - `input` (`skill-trigger-input`): `input.text` starting with `/skill:<name>` is the user invoking
//     the skill, which settles it. Prompt triggers are NOT judged here: this event fires before a turn
//     exists, so its only possible delivery would be a steered message that can land after the model's
//     first step, while the run's own `message` always arrives before it.
//
// The two tool-call channels of the monolith — the `tool_call` refusal for a `before` entry and the
// steered message for an `after` one — are not registered: they are the `bash`/`read`/`write`/`edit`
// half of the machine, and neither manifest of this package declares an entry of those kinds. Adding
// one means porting that matcher before it can fire.
//
// Every handler is its own guard: a host without `on`, an event this module cannot read, or a
// manifest that cannot be parsed costs the reminder and nothing else; no handler throws, and none of
// them can change what a command, a tool or a login does.

const {
  createTriggerSession,
  notePrompt,
  noteSkillRead,
  noteUserInput,
  reminderText,
  setSkills,
} = require('./triggers.ts');

/** The custom message type the reminder is delivered as; the host box renders its `content`. */
const REMINDER_CUSTOM_TYPE = 'pi-gs-generation.skill-trigger';

function asObject(value) {
  return value !== null && typeof value === 'object' ? value : {};
}

function stringField(value) {
  return typeof value === 'string' ? value : '';
}

/**
 * One entry's reminders, registered on the host's events. `options.skill` is the ONE skill this entry
 * owns: its own manifest, and nothing else, is what the machine reads — the host's skill list is
 * filtered to that name before it reaches the state, so two entries never remind for the same skill.
 * Returns whether the host took the handlers; an absent `on` registers nothing and throws nothing.
 */
function registerSkillTriggers(pi, options) {
  const host = asObject(pi);
  const skill = stringField(asObject(options).skill);
  if (typeof host.on !== 'function' || skill === '') return false;
  let session = null;
  // Built on first use and dropped by either session boundary: no reminder work happens before the
  // first run, and a stale machine never outlives the session that built it.
  const sessionOf = () => {
    if (session === null) session = createTriggerSession();
    return session;
  };
  const dropSession = () => {
    session = null;
  };
  // The host's own list, narrowed to this entry's skill. A list this module cannot read is empty, and
  // an absent field is an empty list: Pi owns discovery, this module never guesses a registry path.
  const ownedSkills = (event) => {
    const promptOptions = asObject(asObject(event).systemPromptOptions);
    const skills = Array.isArray(promptOptions.skills) ? promptOptions.skills : [];
    return skills.filter((entry) => asObject(entry).name === skill);
  };
  const onSkills = (event) => {
    try {
      setSkills(sessionOf(), ownedSkills(event));
      if (asObject(event).messageType !== 'user' || typeof asObject(event).prompt !== 'string') return undefined;
      const reminders = notePrompt(sessionOf(), event.prompt);
      if (reminders.length === 0) return undefined;
      return { message: { customType: REMINDER_CUSTOM_TYPE, content: reminderText(reminders), display: true } };
    } catch {
      // An advisory reminder never breaks the run it rides on.
      return undefined;
    }
  };
  const onResult = (event, ctx) => {
    try {
      const result = asObject(event);
      if (result.toolName !== 'read' || result.isError === true) return undefined;
      const input = asObject(result.input);
      if (typeof input.path !== 'string') return undefined;
      const cwd = typeof asObject(ctx).cwd === 'string' ? asObject(ctx).cwd : undefined;
      noteSkillRead(sessionOf(), input.path, cwd);
    } catch {
      // A read is never failed by a reminder rule.
    }
    return undefined;
  };
  const onInput = (event) => {
    try {
      noteUserInput(sessionOf(), stringField(asObject(event).text));
    } catch {
      // An input is never stopped by a reminder rule.
    }
    return undefined;
  };
  const onSessionStart = () => {
    dropSession();
    return undefined;
  };
  const onSessionShutdown = () => {
    dropSession();
    return undefined;
  };
  // Each event is attached on its own: a host that refuses one keeps the rest, and nothing here
  // removes what another extension registered on the same event.
  const attach = (event, handler) => {
    try {
      host.on(event, handler);
    } catch {
      // A refused hook costs the reminder on that event and nothing else.
    }
  };
  attach('session_start', onSessionStart);
  attach('session_shutdown', onSessionShutdown);
  attach('before_agent_start', onSkills);
  attach('tool_result', onResult);
  attach('input', onInput);
  return true;
}

module.exports = { registerSkillTriggers };
