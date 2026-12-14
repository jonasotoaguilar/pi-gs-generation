#!/usr/bin/env node
// Loads each BUILT entry the way Pi does and reports what it registered, with no Pi present.
//
// This is a smoke, not a suite: it answers one question the tarball has to answer — does every
// `pi.extensions` entry load and register on a host that offers nothing but the members the entries
// use, or does one of them throw before its first registration? The `pi` it hands over is a Proxy, so
// a host member nobody listed is still answered (and recorded) instead of failing the load.
//
// Run it after `node scripts/build-package.mjs`: it reads `dist/`, never `lib/`.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

// The generation code writes settings and generated files under Pi's agent directory, so this run
// must not reach the developer's real one. It is a scratch directory, removed when the run ends.
const AGENT_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "pi-studio-generation-smoke-"));
process.env.PI_CODING_AGENT_DIR = AGENT_DIR;

// The entry files `pi.extensions` names, in the order a directory listing gives them: the two
// glob patterns are expanded here exactly as Pi expands them, against the package root.
function entryFiles() {
  const patterns = (MANIFEST.pi && MANIFEST.pi.extensions) || [];
  const found = [];
  for (const pattern of patterns) {
    const dir = path.join(ROOT, path.dirname(pattern));
    const suffix = path.basename(pattern).replace(/^\*/, "");
    for (const name of fs.readdirSync(dir).sort()) {
      if (name.endsWith(suffix) && !found.includes(path.join(dir, name))) found.push(path.join(dir, name));
    }
  }
  return found;
}

// Everything the host is asked for, keyed by the call that asked for it. `registerTool` records the
// tool's NAME, because that is what a person types into a prompt.
function recordingHost() {
  const calls = { registerCommand: [], registerTool: [], on: [], other: [] };
  const writers = {
    registerCommand: (name) => calls.registerCommand.push(name),
    registerTool: (tool) => calls.registerTool.push(tool && tool.name),
    registerMessageRenderer: (type) => calls.other.push(`registerMessageRenderer(${type})`),
    registerEntryRenderer: (type) => calls.other.push(`registerEntryRenderer(${type})`),
    registerProvider: (provider) => calls.other.push(`registerProvider(${provider && provider.id})`),
    unregisterProvider: (id) => calls.other.push(`unregisterProvider(${id})`),
    appendEntry: (type) => calls.other.push(`appendEntry(${type})`),
    on: (event) => calls.on.push(event),
  };
  const touched = new Set();
  const host = new Proxy(writers, {
    get(target, member) {
      touched.add(String(member));
      return Reflect.get(target, member);
    },
    has: () => true,
  });
  return { host, calls, touched };
}

const failures = [];
const report = [];
for (const file of entryFiles()) {
  const { host, calls, touched } = recordingHost();
  try {
    const factory = (await import(pathToFileURL(file).href)).default;
    if (typeof factory !== "function") throw new Error("the entry has no default export function");
    factory(host);
    report.push({ entry: path.relative(ROOT, file), calls, touched: [...touched].sort() });
  } catch (error) {
    failures.push(`${path.relative(ROOT, file)}: ${error && error.message ? error.message : String(error)}`);
  }
}

for (const line of report) {
  console.log(line.entry);
  console.log(`  registerCommand: ${line.calls.registerCommand.join(", ") || "(none)"}`);
  console.log(`  registerTool:    ${line.calls.registerTool.join(", ") || "(none)"}`);
  console.log(`  on:              ${line.calls.on.join(", ") || "(none)"}`);
  console.log(`  other:           ${line.calls.other.join(", ") || "(none)"}`);
  console.log(`  host members read: ${line.touched.join(", ")}`);
}

try {
  fs.rmSync(AGENT_DIR, { recursive: true, force: true });
} catch {
  // The OS temp directory cleans what it cannot.
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`smoke-entries: ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`\n${report.length} entries loaded, none threw.`);
}
