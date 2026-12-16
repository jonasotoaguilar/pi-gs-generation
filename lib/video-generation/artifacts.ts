'use strict';
// The seven artifacts of a production and their validators.
//
// This module is DATA plus pure checks. One artifact is one JSON document with a fixed name,
// in the order the phases produce it: plan, script, scene_plan, assets, timeline,
// render, publish. Each declares the fields a later phase reads — a required key and the type it
// must hold — so no phase has to guess what an earlier one wrote. `script.<lang>`, `timeline.<lang>`
// and the composer's `render.<lang>` are the same base schema stored under a locale-suffixed name.
//
// A declared field is what a later phase CANNOT work without; the optional facts of a document are
// simply absent from its list and pass through untouched, which is how `publish` carries its tags,
// chapters, thumbnail and notes without making any of them mandatory.
//
// There is no schema library here and none is added: a validator walks the declared fields in
// order and refuses the FIRST one that is missing or holds the wrong type with a fixed
// sentence naming that field. The caller is told what to fix instead of being handed a path
// into a JSON blob.
//
// `validateArtifact` is the whole contract: it answers the value unchanged, or throws a
// `WorkspaceError` whose `code` is `unknown_artifact`, `not_object`, `missing_field` or
// `invalid_field`.

const { WorkspaceError } = require('./errors.ts');
const { isLocale } = require('./locale.ts');

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNonblankString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

// The types a field may declare. `number` means a finite number: `NaN` and `Infinity` do not
// survive JSON, so they are not a duration, a width or a frame rate either.
const FIELD_TYPES = Object.freeze({
  string: (value) => typeof value === 'string',
  number: (value) => typeof value === 'number' && Number.isFinite(value),
  array: (value) => Array.isArray(value),
  object: (value) => isPlainObject(value),
  boolean: (value) => typeof value === 'boolean',
});

const ARTICLES = Object.freeze({
  string: 'a string',
  number: 'a number',
  array: 'an array',
  object: 'an object',
  boolean: 'a boolean',
});

function field(key, type) {
  return Object.freeze({ key, type });
}

function optionalField(key, expectation, accepts) {
  return Object.freeze({ key, expectation, accepts });
}

function artifact(name, fields, optional: readonly any[] = []) {
  return Object.freeze({
    name,
    file: `${name}.json`,
    fields: Object.freeze(fields),
    optional: Object.freeze(optional),
  });
}

const PLAN_SHAPES = Object.freeze(['16:9', '9:16', '1:1', '4:5', '21:9']);
const PLAN_DURATION_CLASSES = Object.freeze(['short', 'long']);
const PLAN_CAPTION_MODES = Object.freeze(['burn', 'sidecar', 'both', 'none']);

// The deterministic production dimensions a plan MAY declare. They are optional so every plan
// written before they existed stays valid; when present each is checked with one fixed sentence.
const PLAN_OPTIONAL = Object.freeze([
  optionalField('shape', `one of ${PLAN_SHAPES.map((value) => `\`${value}\``).join(', ')}`, (value) => PLAN_SHAPES.includes(value)),
  optionalField('duration_class', `one of ${PLAN_DURATION_CLASSES.map((value) => `\`${value}\``).join(', ')}`, (value) => PLAN_DURATION_CLASSES.includes(value)),
  optionalField('languages', 'a non-empty array of locale strings', (value) => Array.isArray(value) && value.length > 0 && value.every(isLocale)),
  optionalField('style', 'a non-empty string', isNonblankString),
  optionalField('tone', 'a non-empty string', isNonblankString),
  optionalField('audience', 'a non-empty string', isNonblankString),
  optionalField('cta', 'a non-empty string', isNonblankString),
  optionalField('captions', `one of ${PLAN_CAPTION_MODES.map((value) => `\`${value}\``).join(', ')}`, (value) => PLAN_CAPTION_MODES.includes(value)),
]);

// The phase order is the resume order: a later phase may read every artifact before it.
const ARTIFACTS = Object.freeze([
  artifact(
    'plan',
    [field('title', 'string'), field('platform', 'string'), field('target_duration', 'number')],
    PLAN_OPTIONAL,
  ),
  artifact('script', [field('title', 'string'), field('scenes', 'array')]),
  artifact('scene_plan', [field('scenes', 'array')]),
  artifact('assets', [field('assets', 'array')]),
  artifact('timeline', [
    field('segments', 'array'),
    field('width', 'number'),
    field('height', 'number'),
    field('fps', 'number'),
  ]),
  artifact('render', [field('engine', 'string'), field('output', 'string'), field('duration', 'number')]),
  // The publication stage, written after the render, because a package is made of the file the
  // render really wrote. Its target list is the phase's own decision and never inferred here.
  artifact('publish', [field('targets', 'array'), field('title', 'string'), field('description', 'string')]),
]);

const LOCALIZED_ARTIFACT_BASES = Object.freeze(['script', 'timeline', 'render']);
// What a person may mark with a locale suffix through artifact_write / artifact_read: the two
// hand-written per-language documents. `render` is localized only by the composer, and never edited.
const USER_LOCALIZED_BASES = Object.freeze(['script', 'timeline']);

const ARTIFACT_NAMES = Object.freeze(ARTIFACTS.map((entry) => entry.name));

function unknownArtifactMessage(name) {
  return `The video workspace has no artifact named \`${String(name)}\`.`;
}

function missingArtifactMessage(name) {
  return `The ${name} artifact has not been written yet.`;
}

function unreadableArtifactMessage(name) {
  return `The ${name} artifact could not be read.`;
}

function invalidJsonMessage(name) {
  return `The ${name} artifact is not valid JSON.`;
}

function notObjectMessage(name) {
  return `The ${name} artifact must be a JSON object.`;
}

function missingFieldMessage(name, key) {
  return `The ${name} artifact is missing the required field \`${key}\`.`;
}

function invalidFieldMessage(name, key, type) {
  return `The ${name} artifact is invalid: \`${key}\` must be ${ARTICLES[type] ?? type}.`;
}

function invalidFieldExpectationMessage(name, key, expectation) {
  return `The ${name} artifact is invalid: \`${key}\` must be ${expectation}.`;
}

function localizedOf(name) {
  if (typeof name !== 'string') return null;
  const dot = name.indexOf('.');
  if (dot <= 0) return null;
  const base = name.slice(0, dot);
  const locale = name.slice(dot + 1);
  if (!LOCALIZED_ARTIFACT_BASES.includes(base) || !isLocale(locale)) return null;
  return { base, locale };
}

function findArtifact(name) {
  const localized = localizedOf(name);
  const baseName = localized === null ? name : localized.base;
  const found = ARTIFACTS.find((entry) => entry.name === baseName);
  if (!found) throw new WorkspaceError('unknown_artifact', unknownArtifactMessage(name));
  if (localized === null) return found;
  return Object.freeze({
    ...found,
    name,
    base: baseName,
    locale: localized.locale,
    file: `${baseName}.${localized.locale}.json`,
  });
}

function artifactFile(name) {
  return findArtifact(name).file;
}

function localizedBaseOf(name) {
  const localized = localizedOf(name);
  return localized === null ? null : localized.base;
}

function isUserLocalizedArtifact(name) {
  const localized = localizedOf(name);
  return localized !== null && USER_LOCALIZED_BASES.includes(localized.base);
}

// The first failing field, in declaration order, as one sentence. A field holding `undefined`
// is missing: JSON cannot carry it, so nothing on disk can satisfy it. Optional fields are checked
// only when present, so an older document that omits them stays valid.
function validateArtifact(name, value) {
  const entry = findArtifact(name);
  if (!isPlainObject(value)) throw new WorkspaceError('not_object', notObjectMessage(entry.name));
  for (const declared of entry.fields) {
    const held = Object.prototype.hasOwnProperty.call(value, declared.key) ? value[declared.key] : undefined;
    if (held === undefined) throw new WorkspaceError('missing_field', missingFieldMessage(entry.name, declared.key));
    if (!FIELD_TYPES[declared.type](held)) {
      throw new WorkspaceError('invalid_field', invalidFieldMessage(entry.name, declared.key, declared.type));
    }
  }
  for (const declared of entry.optional ?? []) {
    const held = Object.prototype.hasOwnProperty.call(value, declared.key) ? value[declared.key] : undefined;
    if (held === undefined) continue;
    if (!declared.accepts(held)) {
      throw new WorkspaceError(
        'invalid_field',
        invalidFieldExpectationMessage(entry.name, declared.key, declared.expectation),
      );
    }
  }
  return value;
}

// `workspace.ts` reports a missing, unreadable or unparsable document with the artifact named,
// so those three sentences cross the module boundary; the rest stay private to the validator.
module.exports = {
  ARTIFACTS,
  ARTIFACT_NAMES,
  USER_LOCALIZED_BASES,
  artifactFile,
  findArtifact,
  invalidJsonMessage,
  isUserLocalizedArtifact,
  localizedBaseOf,
  missingArtifactMessage,
  unreadableArtifactMessage,
  validateArtifact,
};
