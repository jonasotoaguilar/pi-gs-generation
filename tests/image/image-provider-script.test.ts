'use strict';
// T12 (S6, S7) — image_provider.py reports the configured image route profile without network,
// credentials or Pi's registry. Behaviour a person observes: exit codes, the one sorted JSON object
// `--json` prints, human lines, the fixed sentence for an unreadable/malformed settings document,
// and the agent-dir environment isolation. Fixtures live in a temp directory and are removed.

const { test, describe, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'skills', 'image-generation', 'scripts');
const SCRIPT = 'image_provider.py';
const PY = process.env.PYTHON || 'python3';
const SETTINGS_SENTENCE = 'The image settings document could not be read or is not valid JSON.';
const TOP_KEYS = ['capabilities', 'caveats', 'configured', 'prompt', 'universal'];

const probe = spawnSync(PY, ['-c', 'import sys'], { encoding: 'utf8' });
const SKIP = probe.error
  ? PY + ' is not available: ' + probe.error.message
  : probe.status !== 0
    ? PY + ' failed to start: ' + String(probe.stderr || '').trim().split('\n').slice(-1)[0]
    : false;

function it(name, fn) {
  test(name, { skip: SKIP || false }, fn);
}

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'odd-image-provider-script-'));
after(() => {
  fs.rmSync(work, { recursive: true, force: true });
});

let fixtureCount = 0;

function scratch(prefix = 'case') {
  fixtureCount += 1;
  const dir = path.join(work, (prefix || 'case') + '-' + fixtureCount);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function agentWithBlock(block) {
  const agent = scratch('agent');
  fs.writeFileSync(
    path.join(agent, 'settings.json'),
    JSON.stringify({ imageGeneration: block }) + '\n',
    'utf8',
  );
  return agent;
}

function agentWithText(text) {
  const agent = scratch('agent');
  fs.writeFileSync(path.join(agent, 'settings.json'), text, 'utf8');
  return agent;
}

function baseEnv(agent, extra = null) {
  return Object.assign(
    {
      PATH: process.env.PATH,
      HOME: path.dirname(agent),
      PI_CODING_AGENT_DIR: agent,
    },
    extra || {},
  );
}

function run(args, options = null) {
  const settings = options || {};
  const result = spawnSync(PY, [path.join(SCRIPTS, SCRIPT)].concat(args), {
    cwd: settings.cwd || work,
    encoding: 'utf8',
    env: settings.env || baseEnv(scratch('empty-agent')),
  });
  return {
    code: result.status,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    signal: result.signal,
    spawnError: result.error,
  };
}

function runJson(agent, extraArgs = null, extraEnv = null) {
  const result = run(['--json'].concat(extraArgs || []), { env: baseEnv(agent, extraEnv) });
  assert.notEqual(result.stdout.trim(), '', SCRIPT + ' printed no JSON object');
  assert.equal(result.stdout.trim().split('\n').length, 1, SCRIPT + ' prints exactly one JSON object');
  let data;
  try {
    data = JSON.parse(result.stdout);
  } catch (error) {
    assert.fail(SCRIPT + ' did not print one JSON object: ' + result.stdout.slice(0, 400));
  }
  assert.deepEqual(Object.keys(data), TOP_KEYS, SCRIPT + ' has the exact sorted top-level keys');
  assert.equal(typeof data.universal, 'boolean', 'universal is boolean');
  assert.equal(Array.isArray(data.caveats), true, 'caveats is an array');
  assert.equal(data.caveats.every((line) => typeof line === 'string' && line.length > 0), true, 'caveats are strings');
  assert.doesNotMatch(result.stderr, /Traceback/, SCRIPT + ' wrote a traceback to stderr');
  return Object.assign(result, { data: data });
}

const CODEX_CAPABILITIES = {
  references: true,
  transparent: true,
  formats: ['png', 'jpeg', 'webp'],
  seed: false,
  size: false,
};
const CODEX_PROMPT = {
  shape: 'structured',
  negatives: 'positive-opposite',
  text: 'quoted',
  reference_labels: '1-based-role',
  boilerplate: 'avoid',
};
const GOOGLE_CAPABILITIES = {
  references: false,
  transparent: false,
  formats: ['png'],
  seed: false,
  size: false,
};
const GOOGLE_PROMPT = {
  shape: 'structured',
  negatives: 'positive-opposite',
  text: 'quoted',
  reference_labels: 'none',
  boilerplate: 'avoid',
};
const OPENROUTER_CAPABILITIES = {
  references: 'model-dependent',
  transparent: false,
  formats: ['png'],
  seed: false,
  size: false,
};
const LOCAL_CAPABILITIES = {
  references: false,
  transparent: false,
  formats: ['png'],
  seed: true,
  size: true,
};
const LOCAL_PROMPT = {
  shape: 'compact',
  negatives: 'positive-only',
  text: 'avoid',
  reference_labels: 'none',
  boilerplate: 'avoid',
};
const UNIVERSAL_CAPABILITIES = {
  references: 'unknown',
  transparent: false,
  formats: ['png'],
  seed: false,
  size: false,
};
const UNIVERSAL_PROMPT = {
  shape: 'compact',
  negatives: 'positive-opposite',
  text: 'quoted',
  reference_labels: 'none',
  boilerplate: 'avoid',
};

describe('image_provider.py route profiles', () => {
  it('reports each configured provider profile', () => {
    const cases = [
      [
        'codex',
        { provider: 'codex', codexModel: 'gpt-6.2-sol' },
        { provider: 'codex', model: 'gpt-6.2-sol', route: 'subscription' },
        CODEX_CAPABILITIES,
        CODEX_PROMPT,
      ],
      [
        'openai',
        { provider: 'openai', openaiModel: 'gpt-image-1' },
        { provider: 'openai', model: 'gpt-image-1', route: 'provider' },
        CODEX_CAPABILITIES,
        CODEX_PROMPT,
      ],
      [
        'google',
        { provider: 'google', googleModel: 'gemini-3-pro-image-preview' },
        { provider: 'google', model: 'gemini-3-pro-image-preview', route: 'provider' },
        GOOGLE_CAPABILITIES,
        GOOGLE_PROMPT,
      ],
      [
        'openrouter',
        { provider: 'openrouter', openrouterModel: 'openrouter/auto' },
        { provider: 'openrouter', model: 'openrouter/auto', route: 'provider' },
        OPENROUTER_CAPABILITIES,
        { shape: 'structured', negatives: 'positive-opposite', text: 'quoted', reference_labels: '1-based-role', boilerplate: 'avoid' },
      ],
      [
        'local:pixel-art-xl',
        { provider: 'local:pixel-art-xl' },
        { provider: 'local:pixel-art-xl', model: 'pixel-art-xl', route: 'local' },
        LOCAL_CAPABILITIES,
        LOCAL_PROMPT,
      ],
    ];

    for (const [label, block, configured, capabilities, prompt] of cases) {
      const result = runJson(agentWithBlock(block));
      assert.equal(result.code, 0, label + ' exited ' + result.code + ': ' + result.stderr);
      assert.equal(result.stderr, '', label + ' wrote stderr: ' + result.stderr);
      assert.equal(result.data.universal, false, label + ' is configured');
      assert.deepEqual(result.data.configured, configured, label + ' configured');
      assert.deepEqual(result.data.capabilities, capabilities, label + ' capabilities');
      assert.deepEqual(result.data.prompt, prompt, label + ' prompt');
    }
  });

  it('detects the model from the per-provider key, then legacy model, else null', () => {
    const perProvider = runJson(agentWithBlock({
      provider: 'google',
      googleModel: 'gemini-per-provider',
      model: 'legacy-ignored',
    }));
    assert.equal(perProvider.code, 0, perProvider.stderr);
    assert.equal(perProvider.data.configured.model, 'gemini-per-provider');

    const legacy = runJson(agentWithBlock({ provider: 'openai', model: 'legacy-openai-model' }));
    assert.equal(legacy.code, 0, legacy.stderr);
    assert.equal(legacy.data.configured.model, 'legacy-openai-model');

    const blankPerProvider = runJson(agentWithBlock({
      provider: 'openai',
      openaiModel: '   ',
      model: 'legacy-fallback',
    }));
    assert.equal(blankPerProvider.code, 0, blankPerProvider.stderr);
    assert.equal(blankPerProvider.data.configured.model, 'legacy-fallback');

    const none = runJson(agentWithBlock({ provider: 'codex' }));
    assert.equal(none.code, 0, none.stderr);
    assert.equal(none.data.configured.model, null);
  });
});

describe('image_provider.py universal profile and errors', () => {
  it('exits 1 with the universal profile when no settings file exists', () => {
    const agent = scratch('missing-settings');
    const result = runJson(agent);
    assert.equal(result.code, 1);
    assert.equal(result.data.configured, null);
    assert.equal(result.data.universal, true);
    assert.deepEqual(result.data.capabilities, UNIVERSAL_CAPABILITIES);
    assert.deepEqual(result.data.prompt, UNIVERSAL_PROMPT);
    assert.equal(result.data.caveats.length > 0, true);
  });

  it('exits 1 with the universal profile for invalid or missing provider values', () => {
    for (const block of [
      {},
      { provider: '' },
      { provider: 'bogus', bogusModel: 'x' },
      { provider: 'local:' },
      { provider: 'local:bad/id' },
      { provider: 'local:.bad' },
      { provider: 7 },
    ]) {
      const result = runJson(agentWithBlock(block));
      assert.equal(result.code, 1, JSON.stringify(block) + ' exited ' + result.code);
      assert.equal(result.data.configured, null);
      assert.equal(result.data.universal, true);
      assert.deepEqual(result.data.capabilities, UNIVERSAL_CAPABILITIES);
      assert.deepEqual(result.data.prompt, UNIVERSAL_PROMPT);
    }
  });

  it('exits 2 with one fixed sentence and nothing else for malformed or unreadable settings', () => {
    for (const agent of [agentWithText('{not json'), agentWithText('[]'), agentWithText('null')]) {
      for (const args of [['--json'], []]) {
        const result = run(args, { env: baseEnv(agent) });
        assert.equal(result.code, 2, 'malformed settings exited ' + result.code);
        assert.equal(result.stdout, '', 'malformed settings stdout is empty: ' + result.stdout);
        assert.equal(result.stderr, SETTINGS_SENTENCE + '\n');
        assert.doesNotMatch(result.stderr, /Traceback/);
      }
    }

    const directorySettings = scratch('unreadable-settings');
    fs.mkdirSync(path.join(directorySettings, 'settings.json'));
    const unreadable = run(['--json'], { env: baseEnv(directorySettings) });
    assert.equal(unreadable.code, 2);
    assert.equal(unreadable.stdout, '');
    assert.equal(unreadable.stderr, SETTINGS_SENTENCE + '\n');
  });

  it('exits 0 for --help and 2 for a usage error without a traceback', () => {
    const help = run(['--help']);
    assert.equal(help.code, 0, help.stderr);
    assert.match(help.stdout, /usage/i);

    const usage = run(['--unknown-option']);
    assert.equal(usage.code, 2);
    assert.equal(usage.stdout, '');
    assert.notEqual(usage.stderr.trim(), '');
    assert.doesNotMatch(usage.stderr, /Traceback/);
  });

  it('prints short human-readable lines, not JSON, by default', () => {
    const configured = run([], { env: baseEnv(agentWithBlock({ provider: 'codex', codexModel: 'gpt-6.2-sol' })) });
    assert.equal(configured.code, 0, configured.stderr);
    assert.notEqual(configured.stdout.trim(), '');
    assert.match(configured.stdout, /provider:\s*codex/);
    assert.match(configured.stdout, /model:\s*gpt-6\.2-sol/);
    assert.match(configured.stdout, /route:\s*subscription/);
    assert.match(configured.stdout, /shape=structured/);

    const universal = run([], { env: baseEnv(scratch('universal-human')) });
    assert.equal(universal.code, 1);
    assert.notEqual(universal.stdout.trim(), '');
    assert.match(universal.stdout, /route:\s*universal/);
  });

  it('reports only the caveats that apply to the route and model', () => {
    const codex = runJson(agentWithBlock({ provider: 'codex' }));
    const codexCaveats = codex.data.caveats.join('\n');
    assert.match(codexCaveats, /readiness/i);
    assert.match(codexCaveats, /image_generate/);
    assert.match(codexCaveats, /session choice \(u\)/i);
    assert.match(codexCaveats, /names the route/i);
    assert.match(codexCaveats, /model/i);
    assert.match(codexCaveats, /default/i);
    assert.doesNotMatch(codexCaveats, /openrouter/i);
    assert.doesNotMatch(codexCaveats, /pixel-art-xl/i);

    const openrouter = runJson(agentWithBlock({ provider: 'openrouter' }));
    assert.match(openrouter.data.caveats.join('\n'), /underlying model/i);

    const localPixel = runJson(agentWithBlock({ provider: 'local:pixel-art-xl' }));
    const localCaveats = localPixel.data.caveats.join('\n');
    assert.match(localCaveats, /CFG/);
    assert.match(localCaveats, /sampler/i);
    assert.match(localCaveats, /catalog steps/i);
    assert.match(localCaveats, /pixel-art-xl/);
    assert.match(localCaveats, /"pixel art"/);
    assert.doesNotMatch(localCaveats, /default model applies/i, 'a local model never reports a null model default');

    const localPlain = runJson(agentWithBlock({ provider: 'local:sd15' }));
    const plainCaveats = localPlain.data.caveats.join('\n');
    assert.match(plainCaveats, /CFG/);
    assert.doesNotMatch(plainCaveats, /pixel art/i);

    const universal = runJson(scratch('universal-caveats'));
    assert.match(universal.data.caveats.join('\n'), /readiness/i);
  });

  it('never reads auth or secret files and uses an isolated agent directory', () => {
    const agent = agentWithBlock({ provider: 'google', googleModel: 'gemini-isolated' });
    const secretMarker = 'SHOULD_NEVER_LEAK_7f1c';
    for (const name of ['auth.json', 'credentials.json', 'secret.env']) {
      fs.writeFileSync(path.join(agent, name), JSON.stringify({ token: secretMarker }) + '\n', 'utf8');
    }
    const home = scratch('decoy-home');
    const decoyAgent = path.join(home, '.pi', 'agent');
    fs.mkdirSync(decoyAgent, { recursive: true });
    fs.writeFileSync(
      path.join(decoyAgent, 'settings.json'),
      JSON.stringify({ imageGeneration: { provider: 'codex', codexModel: 'decoy' } }) + '\n',
      'utf8',
    );

    const wrapper = [
      'import runpy, sys',
      'script = sys.argv[1]',
      'sys.argv = sys.argv[1:]',
      'def _hook(event, args):',
      '    if event == "open":',
      '        name = str(args[0]).rsplit("/", 1)[-1]',
      '        if name in ("auth.json", "credentials.json", "secret.env"):',
      '            raise RuntimeError("forbidden secret read: " + name)',
      'sys.addaudithook(_hook)',
      'runpy.run_path(script, run_name="__main__")',
    ].join('\n');
    const result = spawnSync(PY, ['-c', wrapper, path.join(SCRIPTS, SCRIPT), '--json'], {
      cwd: work,
      encoding: 'utf8',
      env: baseEnv(agent, { HOME: home }),
    });
    assert.equal(result.status, 0, result.stderr);
    const data = JSON.parse(result.stdout);
    assert.deepEqual(Object.keys(data), TOP_KEYS);
    assert.equal(data.universal, false);
    assert.equal(data.configured.provider, 'google');
    assert.equal(data.configured.model, 'gemini-isolated');
    assert.equal(result.stdout.includes(secretMarker), false);
    assert.equal((result.stderr || '').includes(secretMarker), false);
  });

  it('falls back to HOME/.pi/agent/settings.json when PI_CODING_AGENT_DIR is unset', () => {
    const home = scratch('home-fallback');
    const agent = path.join(home, '.pi', 'agent');
    fs.mkdirSync(agent, { recursive: true });
    fs.writeFileSync(
      path.join(agent, 'settings.json'),
      JSON.stringify({ imageGeneration: { provider: 'openai', openaiModel: 'home-model' } }) + '\n',
      'utf8',
    );
    const result = run(['--json'], { env: { PATH: process.env.PATH, HOME: home } });
    assert.equal(result.code, 0, result.stderr);
    const data = JSON.parse(result.stdout);
    assert.deepEqual(data.configured, { provider: 'openai', model: 'home-model', route: 'provider' });
  });
});
