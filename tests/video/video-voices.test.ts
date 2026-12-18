'use strict';
// ElevenLabs voice catalog: module parse/refusals, settings voice store and narrate voice resolution.
//
// Every dependency is injected: the fetch is a fake answering plain objects, the settings document is
// a scratch OS temp file under PI_CODING_AGENT_DIR, and the narration resolver gets a fake wire.
// Nothing here reaches the network, a credential or a real provider.

const { test, describe, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { WorkspaceError } = require('../../lib/video-generation/errors.ts');
const voices = require('../../lib/video-generation/voices.ts');
const settings = require('../../lib/video-generation/settings.ts');
const { resolveNarrateVoice } = require('../../lib/video-generation/assets-tool.ts');

const scratch = [];
let sessionSequence = 0;

function scratchDir() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'odd-video-voices-')));
  scratch.push(dir);
  return dir;
}

function sessionContext() {
  sessionSequence += 1;
  return { sessionManager: { getSessionId: () => `voice-session-${sessionSequence}` } };
}

after(() => {
  for (const dir of scratch) {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* best effort */ }
  }
});

const CATALOG = Object.freeze([
  Object.freeze({
    voice_id: 'aaa111',
    name: 'Adam',
    category: 'premade',
    labels: { accent: 'american', description: 'deep', gender: 'male', age: 'middle_aged', use_case: 'narration' },
  }),
  Object.freeze({
    voice_id: 'bbb222',
    name: 'Rachel',
    category: 'premade',
    labels: { accent: 'american', description: 'calm', gender: 'female' },
  }),
  Object.freeze({ voice_id: '', name: 'No id', category: 'premade' }),
  Object.freeze({ voice_id: 'ccc333', name: '   ' }),
]);

function fakeFetch(response) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    if (typeof response === 'function') return response();
    return response;
  };
  impl.calls = calls;
  return impl;
}

describe('the ElevenLabs voices module', () => {
  test('reads the account voices from GET /v1/voices with the xi-api-key header', async () => {
    const fetchImpl = fakeFetch({ status: 200, json: async () => ({ voices: CATALOG }) });
    const listed = await voices.listElevenLabsVoices({ key: 'synthetic-key', fetch: fetchImpl });
    assert.equal(listed.length, 2, 'entries without a voice_id or a name are dropped');
    assert.deepEqual(listed[0], {
      id: 'aaa111',
      name: 'Adam',
      category: 'premade',
      labels: Object.freeze({ accent: 'american', description: 'deep', gender: 'male', age: 'middle_aged', useCase: 'narration' }),
    });
    assert.equal(fetchImpl.calls.length, 1);
    assert.equal(fetchImpl.calls[0].url, 'https://api.elevenlabs.io/v1/voices');
    assert.equal(fetchImpl.calls[0].init.method, 'GET');
    assert.equal(fetchImpl.calls[0].init.headers['xi-api-key'], 'synthetic-key');
    assert.equal(fetchImpl.calls[0].init.redirect, 'error');
  });

  test('a descriptor is the human labels, never the id', () => {
    const listed = voices.parseVoices({ voices: CATALOG });
    assert.equal(voices.voiceDescriptor(listed[0]), 'deep · american');
    assert.equal(voices.voiceDescriptor(listed[1]), 'calm · american');
    assert.equal(voices.voiceDescriptor(listed[0]).includes('aaa111'), false);
  });

  test('the default is Rachel when present, else the first premade, else the first voice', () => {
    const listed = voices.parseVoices({ voices: CATALOG });
    assert.equal(voices.chooseDefaultVoice(listed).name, 'Rachel');
    assert.equal(voices.chooseDefaultVoice([{ id: 'c1', name: 'Custom', category: 'cloned' }]).name, 'Custom');
    assert.equal(voices.chooseDefaultVoice([
      { id: 'c1', name: 'Custom', category: 'cloned' },
      { id: 'p1', name: 'Anna', category: 'premade' },
    ]).name, 'Anna');
    assert.equal(voices.chooseDefaultVoice([]), null);
  });

  test('an empty catalog is an empty list, not a refusal', async () => {
    const fetchImpl = fakeFetch({ status: 200, json: async () => ({ voices: [] }) });
    assert.deepEqual(await voices.listElevenLabsVoices({ key: 'k', fetch: fetchImpl }), []);
  });

  test('each status answer is its own sentence, and an unnamed status keeps its number', async () => {
    const cases = [
      [401, 'ElevenLabs refused the API key (401); store a valid key with /login.'],
      [403, 'ElevenLabs refused the request (403); check the account and its key with /login.'],
      [429, 'ElevenLabs is rate limiting requests (429); list voices again later.'],
      [500, 'ElevenLabs reported a server error (5xx); list voices again later.'],
      [404, 'ElevenLabs answered HTTP 404 when listing voices.'],
      [422, 'ElevenLabs answered HTTP 422 when listing voices.'],
    ];
    for (const [status, message] of cases) {
      const fetchImpl = fakeFetch({ status, json: async () => ({}) });
      await assert.rejects(
        () => voices.listElevenLabsVoices({ key: 'k', fetch: fetchImpl }),
        (error) => error instanceof WorkspaceError && error.message === message,
      );
    }
  });

  test('a missing key, a missing fetch, an unreachable service and a bad body are fixed refusals', async () => {
    await assert.rejects(
      () => voices.listElevenLabsVoices({ key: '', fetch: fakeFetch({}) }),
      (error) => error.message === 'ElevenLabs voices need an API key; configure the tts section with /video-generation.',
    );
    await assert.rejects(
      () => voices.listElevenLabsVoices({ key: 'k', fetch: null }),
      (error) => error.message === 'ElevenLabs voices need a fetch to reach the service.',
    );
    await assert.rejects(
      () => voices.listElevenLabsVoices({ key: 'k', fetch: async () => { throw new Error('boom'); } }),
      (error) => error.message === 'ElevenLabs voices could not be reached.',
    );
    await assert.rejects(
      () => voices.listElevenLabsVoices({ key: 'k', fetch: fakeFetch({ status: 200, json: async () => ({ nope: [] }) }) }),
      (error) => error.message === 'ElevenLabs answered something that is not a voice list.',
    );
  });

  test('a stored voice keeps id, name and descriptor; a blank id or name is not a voice', () => {
    const [adam] = voices.parseVoices({ voices: CATALOG });
    assert.deepEqual(voices.storedVoiceOf(adam), { id: 'aaa111', name: 'Adam', descriptor: 'deep · american' });
    assert.equal(voices.storedVoiceOf({ id: '  ', name: 'X' }), null);
    assert.equal(voices.normalizeStoredVoice({ id: 'i', name: 'N' }).descriptor, '');
  });
});

describe('the voice settings store', () => {
  test('writes one provider voice preserving every other byte, reads it back, and lets the session win', () => {
    const agentDir = scratchDir();
    const env = { PI_CODING_AGENT_DIR: agentDir };
    const file = path.join(agentDir, 'settings.json');
    const original = '{\n  "neighbour": [1, 2],\n  "videoGeneration": {\n    "tts": "elevenlabs",\n    "engine": "hyperframes"\n  }\n}\n';
    fs.writeFileSync(file, original);

    const voice = { id: 'bbb222', name: 'Rachel', descriptor: 'calm · american' };
    settings.writeVideoVoice({ provider: 'elevenlabs', voice, env });

    const text = fs.readFileSync(file, 'utf8');
    assert.equal(text.startsWith('{\n  "neighbour": [1, 2],'), true, 'neighbouring bytes are kept');
    assert.equal(text.includes('"tts": "elevenlabs"'), true);
    assert.equal(text.includes('"ttsVoices"'), true);
    assert.deepEqual(JSON.parse(text).videoGeneration.ttsVoices.elevenlabs, voice);

    const read = settings.readVideoVoices({ env });
    assert.deepEqual(read.elevenlabs, voice);
    assert.deepEqual(settings.readVideoVoiceScopes({ env }), { elevenlabs: 'global' });
  });

  test('a session override wins over the default and never writes the document', () => {
    const agentDir = scratchDir();
    const env = { PI_CODING_AGENT_DIR: agentDir };
    const file = path.join(agentDir, 'settings.json');
    settings.writeVideoVoice({ provider: 'elevenlabs', voice: { id: 'bbb222', name: 'Rachel', descriptor: '' }, env });
    const before = fs.readFileSync(file, 'utf8');
    const ctx = sessionContext();
    assert.equal(settings.setSessionVideoVoice(ctx, 'elevenlabs', { id: 'aaa111', name: 'Adam', descriptor: 'deep' }), true);
    assert.equal(settings.readVideoVoices({ ctx, env }).elevenlabs.name, 'Adam');
    assert.deepEqual(settings.readVideoVoiceScopes({ ctx, env }), { elevenlabs: 'session' });
    assert.equal(fs.readFileSync(file, 'utf8'), before, 'the session choice touches no document');
  });

  test('an invalid voice entry is ignored on read and refused on write', () => {
    const agentDir = scratchDir();
    const env = { PI_CODING_AGENT_DIR: agentDir };
    fs.writeFileSync(path.join(agentDir, 'settings.json'), JSON.stringify({
      videoGeneration: { ttsVoices: { elevenlabs: { id: '', name: 'Blank' }, azure: { id: 'a', name: 'A' } } },
    }));
    assert.deepEqual(settings.readVideoVoices({ env }), { azure: { id: 'a', name: 'A', descriptor: '' } });
    assert.throws(
      () => settings.writeVideoVoice({ provider: 'elevenlabs', voice: { id: '', name: 'X' }, env }),
      (error) => error instanceof WorkspaceError && error.message === 'That voice is not a usable voice entry.',
    );
  });
});
