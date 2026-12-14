'use strict';
// Shared loader for the two entries: a test copies an entry to a scratch `.mts` and imports it with a
// fake `pi` object, so an entry may carry TypeScript syntax and Node strips it. The lib override
// points the copied module at this package's own `lib/` directory.
//
// `extensions/` holds exactly two entries, and Pi discovers each as its own extension loaded on its
// own. The loader writes one scratch copy per entry, all against the SAME fake `pi`, in alphabetical
// order of path, and merges what they register in that load order.
//
// Nothing is stubbed out of an entry: this package imports no Pi package and reaches no shell, so the
// only import an entry carries is `../lib/extension-support/lib-seam.ts`, which the rewrite below
// resolves to the real file.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The generation code writes its settings and its generated files under Pi's agent directory, so no
// suite may reach the developer's real one. Every process that loads this fixture gets a scratch one,
// removed when it exits; a suite that needs its own sets `PI_CODING_AGENT_DIR` itself.
const scratchPi = fs.mkdtempSync(path.join(os.tmpdir(), 'pi-studio-generation-fixture-'));
process.env.PI_CODING_AGENT_DIR = path.join(scratchPi, 'agent');
fs.mkdirSync(process.env.PI_CODING_AGENT_DIR, { recursive: true });
process.on('exit', () => {
  try {
    fs.rmSync(scratchPi, { recursive: true, force: true });
  } catch {
    // A scratch directory that cannot be removed is the OS temp directory's to clean.
  }
});

const LIB_DIR = path.resolve(__dirname, '../../lib');
const EXTENSIONS_DIR = path.resolve(__dirname, '../../extensions');
const SRC = path.resolve(EXTENSIONS_DIR, 'image.ts');

// Every file Pi would load from `extensions/`, in the order it loads them. A top-level `*.ts` is an
// extension; so is a directory's `index.ts`. Anything else there is not an entry, and a stray `.ts`
// would otherwise load as one.
function entryPoints() {
  const found = [];
  for (const entry of fs.readdirSync(EXTENSIONS_DIR, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.ts')) found.push(path.join(EXTENSIONS_DIR, entry.name));
    else if (entry.isDirectory()) {
      const index = path.join(EXTENSIONS_DIR, entry.name, 'index.ts');
      if (fs.existsSync(index)) found.push(index);
    }
  }
  return found.sort((left, right) => (left < right ? -1 : left > right ? 1 : 0));
}

// Every RELATIVE import specifier in a scratch copy — `from "../lib/x.ts"`, `import("../lib/y.ts")`,
// `import "../lib/z.ts"` — names a file relative to where the ORIGINAL entry sits, and a copy in a
// temp directory would resolve it against the temp directory instead. Each one is rewritten to the
// absolute `file://` URL of the real file, resolved from the original entry's own location, so the
// entry's imports — the shared `lib/extension-support/` seam among them — resolve wherever the copy
// is written.
//
// The URL carries a per-load id. The host loads each extension with jiti `moduleCache: false`, so no
// load ever shares in-memory module state with another — not with a sibling entry, not with the next
// `/reload`. A real file URL is cached by Node per process, which would hand every later load the
// FIRST load's module and hide exactly the reload behaviour the package is built on (its own
// require-cache purge included), so each load asks for its own copy by a distinct URL.
const RELATIVE_SPECIFIER = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(["'])(\.{1,2}\/[^"'\n]+)\2/g;

let loadCount = 0;

function rewriteRelativeSpecifiers(source, entryPath, loadId) {
  return source.replace(RELATIVE_SPECIFIER, (match, prefix, quote, specifier) => {
    const target = path.resolve(path.dirname(entryPath), specifier);
    if (fs.existsSync(target) === false) {
      throw new Error(`cannot resolve ${specifier} from ${entryPath}: no file at ${target}`);
    }
    return `${prefix}${quote}${pathToFileURL(target).href}?odd-load=${loadId}${quote}`;
  });
}

// The source a test imports, with this load's cache-busting ids. Each CALL is one load, so each call
// rewrites the relative imports against a fresh module graph.
function stubbedSource(entryPath) {
  const source = fs.readFileSync(entryPath, 'utf8');
  loadCount += 1;
  return rewriteRelativeSpecifiers(source, entryPath, loadCount);
}

// Load the entries with the injected `pi` double, all against the same host. Returns the registered
// commands and tools keyed by name, exactly as the host received them.
//
// `libDir` is the `lib/` the load reaches through `libRequire`, for a suite that hands over a
// modified copy; `entries` defaults to every entry Pi would load.
async function loadExtension(pi: any, options: { libDir?: string; entries?: string[] } = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const libDir = typeof opts.libDir === 'string' ? opts.libDir : LIB_DIR;
  const entries = Array.isArray(opts.entries) ? opts.entries : entryPoints();
  process.env.GENTLE_WORKTREE_LIB_DIR = libDir;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pi-studio-generation-ext-'));
  try {
    const commands = new Map();
    const tools = new Map();
    const messageRenderers = new Map();
    const entryRenderers = new Map();
    const entriesSeen = [];
    const hooks = [];
    const host = {
      registerCommand: (name, definition) => { commands.set(name, definition); },
      registerTool: (tool) => { tools.set(tool.name, tool); },
      registerMessageRenderer: (type, renderer) => { messageRenderers.set(type, renderer); },
      registerEntryRenderer: (type, renderer) => { entryRenderers.set(type, renderer); },
      appendEntry: (customType, data) => { entriesSeen.push({ customType, data }); },
      on: (event, handler) => { hooks.push([event, handler]); },
      // Pi's own view of what it holds: the registered tools as they were handed over, `exposure`
      // and `namespace` included. A suite reads the declared list off it, since Pi derives that
      // list from `exposure`.
      getAllTools: () => [...tools.values()],
      ...pi,
    };
    for (const [index, entryPath] of entries.entries()) {
      const copy = path.join(dir, `${String(index).padStart(2, '0')}-${path.basename(entryPath, '.ts')}.mts`);
      fs.writeFileSync(copy, stubbedSource(entryPath));
      const factory = (await import(pathToFileURL(copy).href)).default;
      factory(host);
    }
    return { commands, tools, messageRenderers, entryRenderers, entries: entriesSeen, hooks, host };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

module.exports = {
  LIB_DIR,
  EXTENSIONS_DIR,
  SRC,
  entryPoints,
  loadExtension,
  stubbedSource,
};
