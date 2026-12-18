'use strict';
// The ElevenLabs account voice catalog.
//
// What this module owns: the ONE GET that lists the voices an account can narrate with, the parsing
// of its answer into a small `{ id, name, category, labels }` shape, the human descriptor a panel
// draws beside the name (never the raw id), and the deterministic default voice a narration falls
// back to when nobody chose one or passed a `voice`.
//
// The endpoint is ElevenLabs' own `GET /v1/voices` with the `xi-api-key` header: the same key
// `/login` stores for narration. Nothing here formats a key, an id or a response body into a
// sentence; every refusal is one fixed sentence per code, and an HTTP status other than the named
// classes keeps its number so a 404/422 (unknown account/voice) is distinguishable from a 500.
//
// A list is data, not a promise: an empty account answers an empty list, and only a malformed body
// or a refused request is a refusal.

const { WorkspaceError } = require('./errors.ts');

const ELEVENLABS = 'elevenlabs';
const ELEVENLABS_VOICES_URL = 'https://api.elevenlabs.io/v1/voices';

const MESSAGES = Object.freeze({
  provider_unknown: 'Voices are listed for elevenlabs only.',
  key_missing: 'ElevenLabs voices need an API key; configure the tts section with /video-generation.',
  fetch_invalid: 'ElevenLabs voices need a fetch to reach the service.',
  fetch_failed: 'ElevenLabs voices could not be reached.',
  unauthorized: 'ElevenLabs refused the API key (401); store a valid key with /login.',
  forbidden: 'ElevenLabs refused the request (403); check the account and its key with /login.',
  rate_limited: 'ElevenLabs is rate limiting requests (429); list voices again later.',
  server_error: 'ElevenLabs reported a server error (5xx); list voices again later.',
  body_invalid: 'ElevenLabs answered something that is not a voice list.',
  no_voices: 'ElevenLabs answered no usable voices, so no default voice could be chosen.',
});

function refuse(code) {
  return new WorkspaceError(code, MESSAGES[code]);
}

function httpFailure(status) {
  return new WorkspaceError('http_failed', `ElevenLabs answered HTTP ${status} when listing voices.`);
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNonblankString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function labelText(labels, key) {
  if (!isObject(labels)) return '';
  const raw = labels[key];
  return typeof raw === 'string' && raw.trim() !== '' ? raw.trim() : '';
}

// One voice of the answer, or `null` when the entry cannot be drawn or spoken: an entry needs a
// non-blank `voice_id` and a non-blank `name`. Labels are kept only as trimmed strings.
function normalizeVoice(raw) {
  if (!isObject(raw)) return null;
  const id = isNonblankString(raw.voice_id) ? raw.voice_id.trim() : '';
  const name = isNonblankString(raw.name) ? raw.name.trim() : '';
  if (id === '' || name === '') return null;
  const labels = isObject(raw.labels) ? raw.labels : {};
  return Object.freeze({
    id,
    name,
    category: isNonblankString(raw.category) ? raw.category.trim() : '',
    labels: Object.freeze({
      accent: labelText(labels, 'accent'),
      description: labelText(labels, 'description'),
      gender: labelText(labels, 'gender'),
      age: labelText(labels, 'age'),
      useCase: labelText(labels, 'use_case'),
    }),
  });
}

// The voice parsed from one body: `voices` must be an array (an empty one is an empty list); entries
// that are not drawable voices are dropped. Anything else is the one invalid-body refusal.
function parseVoices(body) {
  if (!isObject(body) || !Array.isArray(body.voices)) throw refuse('body_invalid');
  const voices = [];
  for (const entry of body.voices) {
    const voice = normalizeVoice(entry);
    if (voice !== null) voices.push(voice);
  }
  return voices;
}

// The one catalog read. The fetch is injected; production passes the global one. A failed fetch is
// the one sentence, a non-success status is classified with its number kept for the rest, and the
// body is read as JSON only on success.
async function listElevenLabsVoices({ key, fetch: fetchImpl = globalThis.fetch }: { key?: any; fetch?: any } = {}) {
  if (!isNonblankString(key)) throw refuse('key_missing');
  if (typeof fetchImpl !== 'function') throw refuse('fetch_invalid');
  let response;
  try {
    response = await fetchImpl(ELEVENLABS_VOICES_URL, {
      method: 'GET',
      headers: { 'xi-api-key': key, Accept: 'application/json' },
      redirect: 'error',
    });
  } catch {
    throw refuse('fetch_failed');
  }
  if (!isObject(response) || typeof response.status !== 'number') throw refuse('fetch_failed');
  if (response.status < 200 || response.status >= 300) {
    if (response.status === 401) throw refuse('unauthorized');
    if (response.status === 403) throw refuse('forbidden');
    if (response.status === 429) throw refuse('rate_limited');
    if (response.status >= 500) throw refuse('server_error');
    throw httpFailure(response.status);
  }
  let body;
  try {
    body = await response.json();
  } catch {
    throw refuse('body_invalid');
  }
  return parseVoices(body);
}

// The human descriptor drawn after the name in a panel row: description and accent when the voice
// carries them (`calm · american`), else an empty string. It never contains the id.
function voiceDescriptor(voice) {
  if (!isObject(voice) || !isObject(voice.labels)) return '';
  return [voice.labels.description, voice.labels.accent].filter((part) => isNonblankString(part)).join(' · ');
}

// What the settings document stores for one selected voice: its id, its name and the descriptor it
// was drawn with, so the panel can name it without a network call and without ever drawing the id.
function storedVoiceOf(voice) {
  if (!isObject(voice) || !isNonblankString(voice.id) || !isNonblankString(voice.name)) return null;
  return Object.freeze({
    id: voice.id,
    name: voice.name,
    descriptor: typeof voiceDescriptor(voice) === 'string' ? voiceDescriptor(voice) : '',
  });
}

// The stored entry is valid only with a non-blank id and name; a descriptor is optional text.
function normalizeStoredVoice(raw) {
  if (!isObject(raw)) return null;
  if (!isNonblankString(raw.id) || !isNonblankString(raw.name)) return null;
  return Object.freeze({
    id: raw.id,
    name: raw.name,
    descriptor: isNonblankString(raw.descriptor) ? raw.descriptor.trim() : '',
  });
}

// The deterministic default: the voice named Rachel (any case) when the account has it, else the
// first `premade` voice, else the first voice of the catalog; `null` for an empty catalog.
function chooseDefaultVoice(voices) {
  if (!Array.isArray(voices)) return null;
  const drawable = voices.filter((voice) => isObject(voice) && isNonblankString(voice.id) && isNonblankString(voice.name));
  if (drawable.length === 0) return null;
  const rachel = drawable.find((voice) => voice.name.trim().toLowerCase() === 'rachel');
  if (rachel !== undefined) return rachel;
  const premade = drawable.find((voice) => voice.category === 'premade');
  if (premade !== undefined) return premade;
  return drawable[0];
}

module.exports = {
  ELEVENLABS,
  ELEVENLABS_VOICES_URL,
  MESSAGES,
  chooseDefaultVoice,
  listElevenLabsVoices,
  normalizeStoredVoice,
  parseVoices,
  storedVoiceOf,
  voiceDescriptor,
};
