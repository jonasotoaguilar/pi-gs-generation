'use strict';
// Narrate voice resolution: explicit `voice` > stored ElevenLabs voice > catalog default.
// Dependencies are injected; no network, credential or provider is reached.

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');

const { WorkspaceError } = require('../../lib/video-generation/errors.ts');
const voices = require('../../lib/video-generation/voices.ts');
const { resolveNarrateVoice } = require('../../lib/video-generation/assets-tool.ts');

const CATALOG = Object.freeze([
  Object.freeze({ voice_id: 'aaa111', name: 'Adam', category: 'premade', labels: { accent: 'american', description: 'deep' } }),
  Object.freeze({ voice_id: 'bbb222', name: 'Rachel', category: 'premade', labels: { accent: 'american', description: 'calm' } }),
]);

function fakeFetch(response) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    return response;
  };
  impl.calls = calls;
  return impl;
}

describe('narrate voice resolution', () => {
  const stored = { elevenlabs: { id: 'stored-id', name: 'Stored', descriptor: '' } };
  const listed = voices.parseVoices({ voices: CATALOG });

  function wire(overrides = {}) {
    return {
      voices: stored,
      getKey: async () => 'synthetic-key',
      fetch: fakeFetch({ status: 200, json: async () => ({ voices: CATALOG }) }),
      ...overrides,
    };
  }

  test('an explicit voice wins over the stored one', async () => {
    assert.equal(await resolveNarrateVoice({ input: { voice: 'explicit-id' }, option: 'elevenlabs', wire: wire() }), 'explicit-id');
  });

  test('without a voice the stored one is used and no catalog is fetched', async () => {
    const w = wire({ fetch: fakeFetch({ status: 500, json: async () => ({}) }) });
    assert.equal(await resolveNarrateVoice({ input: {}, option: 'elevenlabs', wire: w }), 'stored-id');
  });

  test('without a stored voice the catalog default (Rachel) is used', async () => {
    const w = wire({ voices: {} });
    assert.equal(await resolveNarrateVoice({ input: {}, option: 'elevenlabs', wire: w }), 'bbb222');
    assert.equal(w.fetch.calls.length, 1);
  });

  test('without a stored voice or usable catalog voices it refuses naming the cause', async () => {
    const w = wire({ voices: {}, fetch: fakeFetch({ status: 200, json: async () => ({ voices: [] }) }) });
    await assert.rejects(
      () => resolveNarrateVoice({ input: {}, option: 'elevenlabs', wire: w }),
      (error) => error instanceof WorkspaceError && error.message === 'ElevenLabs answered no usable voices, so no default voice could be chosen.',
    );
  });

  test('other providers keep requiring their own voice', async () => {
    assert.equal(await resolveNarrateVoice({ input: {}, option: 'azure', wire: wire() }), undefined);
  });
});
