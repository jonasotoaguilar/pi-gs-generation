'use strict';
// S5 — `image_generate` drawn by its OWN renderer, registered through `pi.registerToolRenderer`.
//
// In the monolith the card was drawn on the shell's card substrate in whichever style the shell had
// chosen; this package has no shell, so the drawing here is self-contained: plain rows composed with
// `@earendil-works/pi-tui`'s `Text` and painted with this package's own role palette
// (`../shared/tui-paint.ts`). Nothing about a card style, a tool design or a settings document takes
// part in it, and no colour is named: every cell is a theme ROLE handed to the injected `theme`.
//
// What the row states is what the call and its answer already say:
//   - the CALL is the tool's name, the model once the answer named it (handed over through the
//     `context.state` cell the two slots share, exactly as the monolith did) and the prompt the call
//     asked for; a call still running adds one honest line saying so.
//   - the RESULT is the model, the MIME and the byte count, then the saved path, and every further
//     line the tool printed once the reader expands the row.
//
// It degrades honestly and never throws:
//   - a result with no answer (still running, cut short, or not an answer this card can read) draws
//     the raw text the tool printed, or one muted line saying there is no output yet;
//   - an error result draws the tool's own error text in the error role;
//   - a host without `pi.registerToolRenderer` registers nothing and keeps Pi's own box (`registered`
//     answers false); a host that refuses the hook or throws keeps it too;
//   - a theme without `fg`/`bold`, or one that throws, paints nothing and the rows stay plain.
//
// Nothing is registered, executed or shadowed here beyond the one resolver: the arguments and the
// answer are only read.

const { Text } = require('@earendil-works/pi-tui');

// The one tool this card owns: the image tool, registered by `./tool.ts`.
const IMAGE_TOOL = 'image_generate';
// The one separator between the parts of the answer's summary line.
const SEPARATOR = ' · ';
const SAVED_PREFIX = 'saved: ';
const BYTES_SUFFIX = ' bytes';
// What the answer's summary line is made of: `image_generate · <model> · image/<fmt> · N bytes`.
const MIME_PATTERN = /^image\/[a-z0-9][a-z0-9.+-]*$/iu;
const BYTES_PATTERN = /^\d+ bytes$/u;
// The line a call still running states, and the one a result with nothing to show states.
const RUNNING_TEXT = 'generating…';
const EMPTY_TEXT = 'no output yet';
/**
 * The cell the result half writes and the call half reads: the model a call sent is only known from
 * the answer, and the answer arrives after the call was already drawn. `context.state` is the host's
 * own cell shared by the two slots, and the host builds the result component before it renders the
 * pass, so the heading above carries the model on the same frame the answer first appears.
 */
const ANSWER_MARK = Symbol.for('pi-studio-generation.image-card-answer');

const asObject = (value) => (value !== null && typeof value === 'object' ? value : {});

// The one import of the package's own palette, read lazily so a host without `@earendil-works/pi-tui`
// fails at registration (where the guard is) instead of at module load.
let palette = null;
function painting() {
  if (palette === null) palette = require('../shared/tui-paint.ts');
  return palette;
}

/** `text` painted with one theme role, or plain when the theme is absent or hostile. */
function paint(theme, role, text) {
  try {
    return painting().paint(theme, role, text);
  } catch {
    return String(text);
  }
}

/** `text` emphasized through the theme, or plain when the theme is absent or hostile. */
function emphasize(theme, text) {
  try {
    return painting().emphasize(theme, text);
  } catch {
    return String(text);
  }
}

/** The text a result's content states, every part joined as the tool printed it. */
function resultText(result) {
  try {
    const content = asObject(result).content;
    if (typeof content === 'string') return content;
    if (Array.isArray(content) === false) return '';
    return content
      .map((part) => (typeof part === 'string' ? part : asObject(part).type === 'text' ? asObject(part).text : ''))
      .filter((text) => typeof text === 'string' && text.length > 0)
      .join('\n');
  } catch {
    return '';
  }
}

/** The answer the tool's own `details` state, or `undefined` when they state none this card can draw. */
function answerFromDetails(details) {
  const value = asObject(details);
  const file = value.path;
  const model = value.model;
  const mimeType = value.mimeType;
  const bytes = value.bytes;
  if (typeof file !== 'string' || file.length === 0) return undefined;
  if (typeof model !== 'string' || model.length === 0) return undefined;
  if (typeof mimeType !== 'string' || MIME_PATTERN.test(mimeType) === false) return undefined;
  if (typeof bytes !== 'number' || Number.isFinite(bytes) === false || bytes < 0) return undefined;
  return { model, mimeType, bytes: String(Math.floor(bytes)), path: file, notes: [] };
}

/**
 * The answer an `image_generate` result states in its TEXT, read only when the details state none
 * (a stored result whose details were dropped, or another writer of the same line). `<tool> · <model> ·
 * image/<fmt> · N bytes` is the summary line — the model, then the MIME and the byte count — and
 * `saved: <path>` is the line under it. Every further line the tool printed is kept in `notes`.
 */
function answerFromText(text) {
  try {
    if (typeof text !== 'string' || text.length === 0) return undefined;
    const lines = text.replace(/\r\n/gu, '\n').split('\n').map((line) => line.trimEnd());
    const first = lines.findIndex((line) => line.trim() !== '');
    if (first === -1) return undefined;
    const parts = lines[first].trim().split(SEPARATOR);
    if (parts.length < 4 || parts[0] !== IMAGE_TOOL) return undefined;
    const mime = parts.findIndex((part) => MIME_PATTERN.test(part));
    // The MIME and the byte count close the line, and exactly one model stands in front of them.
    if (mime < 2 || mime !== parts.length - 2) return undefined;
    if (BYTES_PATTERN.test(parts[mime + 1]) === false) return undefined;
    const named = parts.slice(1, mime);
    if (named.length !== 1 || named[0].length === 0) return undefined;
    // Without its `saved:` line the answer states no file, so it is not an answer this card draws.
    const saved = lines.findIndex((line, index) => index > first && line.startsWith(SAVED_PREFIX));
    if (saved === -1) return undefined;
    const file = lines[saved].slice(SAVED_PREFIX.length).trim();
    if (file.length === 0) return undefined;
    return {
      model: named[0],
      mimeType: parts[mime],
      bytes: parts[mime + 1].slice(0, -BYTES_SUFFIX.length),
      path: file,
      notes: lines.slice(saved + 1).map((line) => line.trim()).filter((line) => line.length > 0),
    };
  } catch {
    return undefined;
  }
}

/**
 * Every further line the tool printed under its `saved:` line, when it printed any. The structured
 * details carry the model, the format and the size; the extra sentences the tool adds (a used seed, an
 * ignored option, the destination note) exist only in its text, so they are read from there and shown
 * once the reader expands the row.
 */
function notesFromText(text) {
  try {
    if (typeof text !== 'string' || text.length === 0) return [];
    const lines = text.replace(/\r\n/gu, '\n').split('\n').map((line) => line.trimEnd());
    const saved = lines.findIndex((line) => line.startsWith(SAVED_PREFIX));
    if (saved === -1) return [];
    return lines.slice(saved + 1).map((line) => line.trim()).filter((line) => line.length > 0);
  } catch {
    return [];
  }
}

/**
 * The answer a result states: its own `details` first, because they are the tool's structured answer,
 * and the printed summary line when they are absent. `undefined` is "no answer this card can draw",
 * which is the caller's cue to show the raw text instead.
 */
function imageAnswer(result) {
  try {
    const text = resultText(result);
    const fromDetails = answerFromDetails(asObject(result).details);
    if (fromDetails !== undefined) return { ...fromDetails, notes: notesFromText(text) };
    return answerFromText(text);
  } catch {
    return undefined;
  }
}

/** The model the shared cell holds, or an empty string while no answer named one. */
function sharedModel(state) {
  const value = asObject(asObject(state)[ANSWER_MARK]).model;
  return typeof value === 'string' ? value : '';
}

/** Hands the model the answer named to the call half; a result with no readable answer clears it. */
function rememberAnswer(state, answer) {
  if (state === null || typeof state !== 'object') return;
  try {
    state[ANSWER_MARK] = Object.freeze(answer === undefined ? {} : { model: answer.model });
  } catch {
    // A frozen or foreign state cell costs the heading's model and nothing else.
  }
}

/** The prompt the call asked for, as one plain block: no blank rows around it. */
function imagePrompt(args) {
  const prompt = asObject(args).prompt;
  if (typeof prompt !== 'string') return '';
  const lines = prompt.replace(/\r\n/gu, '\n').split('\n').map((line) => line.trimEnd());
  while (lines.length > 0 && lines[0].trim() === '') lines.shift();
  while (lines.length > 0 && lines[lines.length - 1].trim() === '') lines.pop();
  return lines.join('\n');
}

/** The one line the answer's summary states, as the tool printed it. */
function answerSummary(answer) {
  return `${answer.model}${SEPARATOR}${answer.mimeType}${SEPARATOR}${answer.bytes}${BYTES_SUFFIX}`;
}

/** A component that draws no rows: the honest answer when this module cannot draw anything. */
function emptyComponent() {
  return {
    render() {
      return [];
    },
    invalidate() {
      // Nothing is cached: there is no row to invalidate.
    },
  };
}

/** A `Text` over `lines`, or no rows when the host's own component refuses the text. */
function textComponent(lines) {
  const rows = lines.filter((line) => typeof line === 'string' && line.length > 0);
  if (rows.length === 0) return emptyComponent();
  try {
    return new Text(rows.join('\n'), 0, 0);
  } catch {
    return emptyComponent();
  }
}

/**
 * The call half: the tool's name and — once the answer named it — the model, over the prompt the call
 * asked for, and one line saying the call is still running. Plain rows for one width, rebuilt by
 * `Text` on every frame.
 */
function renderCall(args, theme, context) {
  try {
    const ctx = asObject(context);
    const heading = paint(theme, 'toolTitle', emphasize(theme, IMAGE_TOOL));
    const model = sharedModel(ctx.state);
    const lines = [model.length === 0 ? heading : `${heading} ${paint(theme, 'muted', model)}`];
    const prompt = imagePrompt(args);
    if (prompt !== '') lines.push(paint(theme, 'text', prompt));
    // A call that already failed is drawn by the result half; the running line belongs to a call the
    // host is still waiting for.
    if (ctx.isPartial !== false && ctx.isError !== true) lines.push(paint(theme, 'dim', RUNNING_TEXT));
    return textComponent(lines);
  } catch {
    return emptyComponent();
  }
}

/**
 * The answer half: the model, the MIME and the size, then the saved path, then the rest of the
 * answer once expanded. An error or an answer this card cannot read shows the tool's own text, so no
 * output is ever lost; a result with nothing in it says so instead of drawing an empty box.
 */
function renderResult(result, options, theme, context) {
  try {
    const opts = asObject(options);
    const ctx = asObject(context);
    const failed = opts.isError === true || ctx.isError === true || asObject(result).isError === true;
    const partial = opts.isPartial === true || (opts.isPartial === undefined && ctx.isPartial === true);
    const expanded = opts.expanded === true || ctx.expanded === true;
    const text = resultText(result);
    const answer = failed ? undefined : imageAnswer(result);
    rememberAnswer(ctx.state, answer);
    if (failed) {
      const lines = [paint(theme, 'error', `${IMAGE_TOOL}${SEPARATOR}failed`)];
      if (text !== '') lines.push(paint(theme, 'error', text));
      return textComponent(lines);
    }
    if (answer === undefined) {
      const lines = [paint(theme, partial ? 'warning' : 'muted', `${IMAGE_TOOL}${SEPARATOR}${partial ? RUNNING_TEXT : EMPTY_TEXT}`)];
      if (text !== '') lines.push(paint(theme, 'text', text));
      return textComponent(lines);
    }
    const lines = [
      paint(theme, partial ? 'warning' : 'success', answerSummary(answer)),
      paint(theme, 'text', `${SAVED_PREFIX}${answer.path}`),
    ];
    if (expanded) {
      for (const note of answer.notes) lines.push(paint(theme, 'dim', note));
    }
    return textComponent(lines);
  } catch {
    return emptyComponent();
  }
}

/** What the host's `registerToolRenderer` receives: the resolver that picks this card for its tool. */
function createImageToolResolver() {
  return (toolName, next) => {
    // What the rest of the chain — later resolvers, then the registered tool — would draw. For every
    // other tool it is handed back exactly as resolved, so this card never claims a row it does not own.
    let inherited;
    try {
      inherited = typeof next === 'function' ? next() : undefined;
    } catch {
      inherited = undefined;
    }
    if (toolName !== IMAGE_TOOL) return inherited;
    // A renderer another resolver already supplied for this tool is respected; the registered tool
    // itself declares no renderer of its own, so what normally arrives here has neither slot and this
    // card fills them in.
    const real = asObject(inherited);
    if (typeof real.renderCall === 'function' || typeof real.renderResult === 'function') return inherited;
    return { renderCall, renderResult };
  };
}

/**
 * The entry's one-line wiring point: register through the host's hook when it has one, and report the
 * outcome rather than throwing. A host without `registerToolRenderer` draws its own box and loses
 * nothing: this is the only thing this function does.
 */
function registerImageCard(pi) {
  try {
    const host = asObject(pi);
    const register = host.registerToolRenderer;
    if (typeof register !== 'function') return { registered: false, resolver: undefined };
    const resolver = createImageToolResolver();
    try {
      register.call(pi, resolver);
      return { registered: true, resolver };
    } catch {
      return { registered: false, resolver };
    }
  } catch {
    // A host object that cannot even be read keeps Pi's own row.
    return { registered: false, resolver: undefined };
  }
}

module.exports = {
  IMAGE_TOOL,
  imageAnswer,
  registerImageCard,
};
