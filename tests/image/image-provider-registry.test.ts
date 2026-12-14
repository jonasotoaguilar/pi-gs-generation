'use strict';
// S17-S18 — the image tool must not report "no provider configured" for a machine that IS configured.
//
// Measured in the real Pi: the `/image-generation` picker showed `provider: codex · global` and
// `Codex (ChatGPT subscription) · ready`, while the same session's `image_generate` answered
// `image_generate has no image provider configured: …`. Both halves call the same predicate, so the
// difference is the registry each one is handed: the picker runs on the command context, the tool on
// its own call context, and there the answer is missing.
//
// Two rules come out of that, and both are tested here:
//   - "Pi could not be asked" is NOT "the person configured nothing". A stored selection is kept when
//     the registry answered nothing, and only a registry that answers `configured: false` counts as a
//     definite absence.
//   - the tool reads readiness from the session's own registry when its call context carries none.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// A scratch agent directory, so the developer's own stored selection and installed local models
// cannot decide what these cases see. The store reads this slot at call time, not at require time.
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'pi-image-registry-'));
process.env.PI_CODING_AGENT_DIR = path.join(scratch, 'agent');
fs.mkdirSync(process.env.PI_CODING_AGENT_DIR, { recursive: true });
process.on('exit', () => {
  try {
    fs.rmSync(scratch, { recursive: true, force: true });
  } catch {
    /* the OS temp directory owns what it would not remove */
  }
});

const providers = require('../../lib/image-generation/providers/index.ts');
const selection = require('../../lib/image-generation/selection.ts');
const { createImageGenerateTool } = require('../../lib/image-generation/tool.ts');

const NO_PROVIDER = /image_generate has no image provider configured/;

// The tool PERSISTS the provider it resolved, so every case that executes it gets its own agent
// directory: sharing one would let the previous case's write decide the next case's answer.
function freshAgentDir() {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pi-image-registry-case-')), 'agent');
  fs.mkdirSync(dir, { recursive: true });
  process.env.PI_CODING_AGENT_DIR = dir;
  return dir;
}

// A registry Pi would build: `getProviderAuthStatus` is the ONE thing readiness reads.
function registryAnswering(statuses) {
  return {
    getProviderAuthStatus(provider) {
      if (typeof statuses[provider] === 'function') return statuses[provider](provider);
      const answer = statuses[provider];
      return answer === undefined ? { configured: false } : answer;
    },
    isUsingOAuth(model) {
      const answer = statuses[model && model.provider];
      return answer !== undefined && answer.oauth === true;
    },
  };
}

// Pi saying nothing at all: the method is there, the answer never is.
const SILENT = { getProviderAuthStatus: () => undefined };
// Pi answering "this provider holds no credential" for everything.
const EMPTY = registryAnswering({});
// The owner's machine: the ChatGPT subscription login is stored and is an OAuth login.
const SIGNED_IN = registryAnswering({ 'openai-codex': { configured: true, source: 'stored', oauth: true } });

test('could not be asked: silence is reported as silence, not as "nothing configured"', () => {
  const report = providers.subscriptionReport(undefined);
  assert.equal(report.answered, false, 'an absent registry is not an answer');
  assert.equal(report.status, providers.STATUS.UNCONFIGURED, 'and it is not reported as ready either');
  assert.equal(providers.subscriptionReport(SILENT).answered, false, 'a registry that answers undefined is not an answer');
  assert.deepEqual(
    selection.externalReadiness(undefined).filter((entry) => entry.answered === false).map((entry) => entry.id).sort(),
    selection.EXTERNAL_ORDER.slice().sort(),
    'every external provider is marked unanswered when there is no registry',
  );
});

test('answered "configured: false": the stored selection is NOT kept, because Pi said so', () => {
  const resolved = selection.resolveSelection({
    storedGlobal: 'codex',
    externals: selection.externalReadiness(EMPTY),
    locals: [],
  });
  assert.equal(resolved.provider, '', 'Pi answered that the logins hold nothing, so nothing can generate');
  assert.equal(providers.subscriptionStatus(EMPTY), providers.STATUS.NO_LOGIN, 'and the status says no login, not unconfigured');
});

test('a registry that throws is treated as "could not be asked", never as "not configured"', () => {
  const throwing = {
    getProviderAuthStatus() {
      throw new Error('registry not ready');
    },
  };
  assert.equal(providers.subscriptionReport(throwing).answered, false, 'a throwing read is silence');
  assert.deepEqual(
    selection.externalReadiness(throwing).filter((entry) => entry.answered === false).map((entry) => entry.id).sort(),
    selection.EXTERNAL_ORDER.slice().sort(),
    'and every external provider is marked unanswered, which is what the refusal then says',
  );
});

test('the tool reads readiness from the session registry when its own context carries none', async () => {
  freshAgentDir();
  // No `modelRegistry` on the call context at all: the shape that produced the owner's failure.
  const tool = createImageGenerateTool({ registry: () => SIGNED_IN });
  const result = await tool.execute('call-1', { prompt: 'a cheerful dog' }, undefined, undefined, { cwd: process.cwd() });
  const text = JSON.stringify(result);
  assert.doesNotMatch(text, NO_PROVIDER, 'the signed-in session is no longer told to connect a provider');
});

test('with nothing configured, the refusal names what was asked and what each id answered', async () => {
  freshAgentDir();
  const tool = createImageGenerateTool({ registry: () => SILENT });
  const result = await tool.execute('call-1', { prompt: 'a cheerful dog' }, undefined, undefined, { cwd: process.cwd() });
  const text = JSON.stringify(result);
  assert.match(text, NO_PROVIDER, 'the configured-nothing case keeps its sentence');
  assert.match(text, /Asked: /, 'and now says what was consulted');
  for (const id of selection.EXTERNAL_ORDER) assert.match(text, new RegExp(id), `${id} was one of the ids asked`);
  assert.match(text, /could not be asked/, 'and an unreadable registry is named as exactly that');
  assert.doesNotMatch(text, /api[_-]?key|Bearer|sk-/, 'no credential value is ever formatted in');
});

test('the subscription route resolves its credential from the registry this call resolved', async () => {
  freshAgentDir();
  // The shape measured on the owner's machine: a stored account login, and a call context that
  // carries no registry at all. Before the fix the resolver read that empty context and answered
  // "needs the subscription login" without ever asking Pi.
  const asked = [];
  const sessionRegistry = {
    ...registryAnswering({ 'openai-codex': { configured: true, source: 'stored', oauth: true } }),
    async getProviderAuth(providerId) {
      asked.push(providerId);
      return undefined;
    },
  };
  const tool = createImageGenerateTool({ registry: () => sessionRegistry, fetchImpl: async () => new Response('{}', { status: 500 }) });
  const result = await tool.execute('call-1', { prompt: 'un perro animado' }, undefined, undefined, { cwd: process.cwd() });
  assert.doesNotMatch(JSON.stringify(result), NO_PROVIDER, 'the stored login names the route, so the call is not refused as unconfigured');
  assert.ok(asked.length > 0, 'and the resolver asked THIS registry, which is the credential source that matters');
});
