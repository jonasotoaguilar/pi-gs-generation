# Installers and panel design — defects reported by the owner

Opened by the session that ported this package out of `pi-odd-worktree`. It hands the work over with the evidence it gathered,
not with a fix: the installer code here is **byte-identical** to the monolith's, so these failures do not come from the port.

## What the owner saw (Gentle Shell, real Pi, 2026-12-13)

| Surface | Symptom |
| --- | --- |
| Image → `Local models` → install a model | The panel froze with no progress bar. Afterwards: `Error: The local image runtime could not be installed, so no model was downloaded: run npm install --prefix /home/jona/.pi/agent/npm stable-diffusion-cpp-node-api@0.15.0 --ignore-scripts and try again.` |
| Video → `Video` → Wan 2.1 1.3B → install | `The piper install directory could not be created or used.` No Wan model was installed. |
| Video → `Text to speech` → Piper → install | The download bar filled to 100% (26.46 MB of 26.46 MB, `Finishing Piper · piper_linux_x86_64.tar.gz`), then: `The piper source redirected to a host the catalog does not pin; nothing was downloaded.` |
| Video → `Engine` → HyperFrames → install | `Installing HyperFrames` / `npx --yes hyperframes@0.7.17 doctor --json`, then `HyperFrames could not be installed; nothing was installed.` |
| All of them | The progress/install panels do not look like Gentle Shell's: borders, colour and layout differ from the other panels. The owner wants the TUI design of these panels done properly. |

## Evidence gathered before the handoff

- `lib/image-generation/local/runtime-install.ts`, `lib/image-generation/local/download.ts`, `lib/video-generation/piper/{install,download}.ts`, `lib/video-generation/wan/{install,download}.ts` and `lib/video-generation/compose/hyperframes.ts`: `diff` against `/home/jona/dev/projects/odd-worktree` reports **identical**. The port did not rewrite them.
- `/home/jona/.pi/agent/npm` exists, is writable by the user, and its `node_modules` already holds two `stable-diffusion*` entries — so "could not be installed" is not a plain permissions story and needs a live repro with the command the message prints.
- Where each message is raised:
  - `lib/image-generation/local/runtime-install.ts:84` — the runtime could not be installed.
  - `lib/video-generation/piper/store.ts:55` — `install_root_unavailable`. Expected root is `<agent dir>/video/models` (`lib/video-generation/roots.ts`, `agentDirectory()` reads `PI_CODING_AGENT_DIR` else `~/.pi/agent`).
  - `lib/video-generation/piper/download.ts:53` and `lib/video-generation/wan/download.ts:88` — the source redirected to a host the catalog does not pin. **This one smells like upstream drift**: the catalog pins hosts, GitHub release assets now redirect elsewhere, and the guard refuses by design.
  - `lib/video-generation/command.ts:258` — the generic `<label> could not be installed`.
- The panels paint themselves (`lib/shared/tui-paint.ts` plus each module's own render); nothing here came from Gentle Shell's card substrate, which was deliberately not copied.

## Where to start

1. Reproduce each install with the exact command the message prints, in the same order the panel runs it, capturing stdout and stderr. Decide per surface whether the cause is the environment, upstream drift (host pinning), or our own detection.
2. For the piper/wan redirect: check whether the pinned hosts in the catalog still serve the assets; if GitHub moved them, updating the catalog is the fix, not removing the guard.
3. For `install_root_unavailable`: log the resolved root and the `mkdir` error instead of only the fixed sentence; the current message hides the cause.
4. For the image runtime: the suggested `npm install --prefix …` is the first thing to run; if it succeeds by hand, the failure is in how the installer invokes it.
5. Then the design work: the install and progress panels must match the rest of the package (and what the owner expects from a TUI panel), with the same borders, colour roles and key legend as the other panels, and a progress bar that appears immediately when a download starts.

## Specs

S1. Every installer either completes, or fails with a message that names the real cause and the exact command that would fix it — never a fixed sentence that hides the error.

S2. A download paints a progress bar within the first frame of starting, and it keeps updating until the transfer ends or the user cancels with `esc`.

S3. The install and progress panels share one visual language with the other panels of this package: same borders, same colour roles, same key legend.

S4. The host pinning guard stays: an asset from a host the catalog does not pin is refused, and the catalog is updated when upstream moves.

S5. The suite covers each installer's failure paths with the real error surfaced, and the panels' first-frame rendering.

## Tasks

| ID | What | Specs | Route |
| --- | --- | --- | --- |
| T1 | Reproduce the four installs with the exact commands the panels run, in isolated roots (`PI_CODING_AGENT_DIR` + scratch npm prefix), capturing stdout/stderr per surface. Evidence into the Log. | S1 | parent, inline |
| T2 | Image local runtime install: surface the real npm error, and paint the bar on the first frame. | S1, S2 | inline |
| T3 | Piper/wan install root: report the resolved root and the real `mkdir`/`lstat` error instead of the fixed sentence. | S1 | inline |
| T4 | Redirect guard vs catalog drift: compare the real served host with the pinned one per platform; keep the guard, fix the catalog if upstream moved. | S4, S1 | inline |
| T5 | HyperFrames install: surface why `doctor --json` failed (exit code, stderr, timeout) instead of the fixed sentence. | S1 | inline |
| T6 | Install and progress panels: same borders, colour roles and key legend as the package's other panels; bar appears within the first frame. | S2, S3 | inline |
| T7 | Suite: each installer's failure path with the real error surfaced, and the panels' first-frame rendering. | S5 | inline |
| T8 | Generation tools exposed as `codemode` (no direct declaration) with a test that pins the declared list and `getAllTools()`. | S6, S7, S8 | inline |
| T9 | Skill gate: each generation tool is blocked until its own SKILL.md was read with `read`; the refusal names the file and writes nothing. | S9, S10, S11 | inline |
| T10 | Work-unit commits on a feature branch; last slice closes the feature. | — | parent |

## Tool exposure — the generation tools must be codemode-only (owner's request)

The owner's words, translated: "the image and video generation tools should be with codemode, only there, not direct — I don't know if that is how it is. Because they are tools discovered after reading the skills."

Today `extensions/image.ts` registers `image_generate` and `extensions/video.ts` registers `video_assets` and `video_compose` with `pi.registerTool`, which defaults to `direct`: they are declared to the model on every turn, before any skill has been read.

Pi already has the seam for what he wants, and it is one field (`docs/extensions.md`, "Tool Exposure"):

- `codemode` — callable whenever registered and listed in the `codemode` prompt section; NOT declared to the model unless activated explicitly.
- `deferred` — like `codemode`, but the section lists only the namespace, and `tool_search` can find and activate it.
- `namespace: { name, aliases, description, instructions }` — groups related tools into one line, as MCP servers do.

So the change is `exposure: "codemode"` plus one namespace for the generation surface (the image and video tools together, if their parameters and guides read well that way), and the tools stay reachable as `tools.image_generate(...)` in a script while leaving the direct tool list.

### Specs for this part

S6. The image and video generation tools are not declared as direct tools. They are registered with an exposure that only makes them callable from a codemode script, and the codemode section names them (or their namespace) so a script can find them.

S7. The tools stay fully usable through codemode: the same parameters, the same result shape, and the skill triggers still point the model at the skill before it reaches for a tool.

S8. Whatever the exposure choice, a test fixes it: the tool list Pi declares to the model does not contain them, and `pi.getAllTools()` still reports them with the chosen exposure.

## Log

### L1 — the handoff request, verbatim

```
Session message from 01a2674b-e9c7-7564-99f1-4b7b913ee748 (correlation 9d271eae97e89cf3b116c00f5eed4621): Handoff from the session that created this repo (it is closing).

Read `odd/tasks/installer-defects.md` in full first; it holds the whole task, in two parts.

Part 1 — the installers the owner hit in the real Pi. All six installer modules are byte-identical to the monolith at /home/jona/dev/projects/odd-worktree, so these are NOT port bugs; reproduce and diagnose them:
- image local model install: no progress bar at all, then "The local image runtime could not be installed, so no model was downloaded: run npm install --prefix /home/jona/.pi/agent/npm stable-diffusion-cpp-node-api@0.15.0 --ignore-scripts and try again."
- video Wan install: "The piper install directory could not be created or used."
- video Piper: the bar reached 100% (26.46 MB), then "The piper source redirected to a host the catalog does not pin; nothing was downloaded."
- video HyperFrames: npx --yes hyperframes@0.7.17 doctor --json, then "HyperFrames could not be installed; nothing was installed."
- the install and progress panels do not share the visual language of the package's other panels (borders, colour roles, key legend); the owner wants the TUI done properly.

Part 2 — the generation tools must be codemode-only. The owner wants image_generate, video_assets and video_compose reachable from a codemode script instead of declared as direct tools, because they are tools the model should discover after reading the skills. Pi already has the seam (docs/extensions.md, Tool Exposure): exposure "codemode" plus an optional namespace, with deferred + tool_search as the findable variant. Specs S6-S8 are in the document.

Repo state: main at e00d091, clean, suite green 1466/1466, CI green on Node 22 and 24. pi-gs-generation 0.1.0 is already on npm; the repo has no tag yet, so a later v0.1.1 would be the first release through the OIDC workflow. Do not publish unless the owner asks.
```

### L2 — the owner adds the skill gate (verbatim)

```
otro puntos es que las tools solo se pueden usar si leyo antes su respectiva skill, con tool read. Sino la leyo e intenta usarla se bloquea la tool hasta que la lea
```

Reading: each generation tool verifies, before doing any work, that ITS skill was read in this
session with the `read` tool (`skills/image-generation/SKILL.md` for `image_generate`,
`skills/video-generation/SKILL.md` for `video_assets` and `video_compose`). If it was not, the
tool does no work and answers with the instruction to read it; the gate opens the moment the
skill is read, with no other step.

### L3 — the owner restates the gate scope (verbatim)

Pending. L2 is the current wording.

### Specs for the skill gate

S9. A generation tool does no work until its own skill was read in this session with the `read`
    tool: `skills/image-generation/SKILL.md` for `image_generate`, `skills/video-generation/SKILL.md`
    for `video_assets` and `video_compose`. The skill triggers still point the model at the skill
    first.

S10. A call that arrives before the skill was read is refused, not silently allowed: it changes
    nothing on disk, moves no counter, and the answer names the skill file and says the tool is
    blocked until it is read. Reading the skill opens the gate for the rest of the session, with no
    other step.

S11. A test fixes both halves: the refusal before the read (and that it wrote nothing), and the same
    call succeeding after the skill was read.

### L4 — the owner reports image generation failing while logged in (verbatim)

```
y la generacion de imagen esta fallando, al menos con codex y si estoy logeado
"image_generate has no image provider configured: connect one with /login or add an API key in Pi, or install a local model with /image-generation. Nothing was sent."
otro fallo, recuerda el ejemplo que nos basamos, lo teniamos en upstream
```

Evidence from the owner's screenshots (Gentle Shell, real Pi): the `/image-generation` picker shows
`provider: codex · global`, `model: gpt-6.1-terra · global`, and the row
`Codex (ChatGPT subscription) · ready · current: gpt-6.1-terra` — so the picker believes the
subscription route is READY — while `image_generate` answers that no image provider is configured.
The two halves of the same feature disagree. Upstream is what the port was based on, so the
deviation is looked for there first.

### L5 — the owner requires the skills to say the tools are codemode (verbatim)

```
y las skills deben mencionarlas, que estan en codemode, ahi nose como es el formato si es codemode.imagegeneration o algo asi, ahi revisa, pi igual esta en upstrewam, su repo oficial si necesitas
```

Reading: both `SKILL.md` files must state, in the exact spelling Pi accepts, that the generation tools
are reached from a codemode script — not from memory, not as a direct tool. The spelling is taken
from Pi's own source at `/home/jona/dev/upstream/pi-mono`, not invented.

S12. Both `SKILL.md` files state, in Pi's own spelling (`tools.<name>(args)`, `docs/codemode.md`),
     that the generation tools are codemode tools: not in the declared list, reached from a script.

### L6 — the four installers: reproduced, with the cause of each

Measured on this machine (Node 26.8.1, npm 11.19.0), nothing written outside `/tmp/repro`.

1. **Wan / `install_root_unavailable` — REPRODUCED, our bug.**
   `ensurePlainDir(base, target)` (`piper/store.ts:214-238`) starts its walk at `root` and never
   creates `root` itself: the first `fs.mkdirSync(current, { mode: 0o700 })` has no parent to land in
   and throws `ENOENT`, which becomes the fixed sentence. Reaching the same call with the root
   already present succeeds. So ANY first install into a root that does not exist yet fails, and the
   message names nothing. Wan only borrows that function, which is why a Wan failure says "piper".
2. **Piper voice / `redirect_unpinned` — REPRODUCED, catalog drift (S4).**
   `huggingface.co/rhasspy/piper-voices/resolve/...` answers `302` to **`us.aws.cdn.hf.co`**, and
   `piper/catalog.ts:237-243` pins only the five `lfsDomains`. `wan/catalog.ts:47-70` already carries
   the full `cdnDomains` + `lfsDomains` list. The guard is right; the list is short. The binary itself
   (GitHub) redirects to `release-assets.githubusercontent.com`, which IS pinned — hence the bar to
   100% and the failure on the voice that follows.
3. **Image local runtime — NOT reproduced here, and the message hides why.**
   The exact npm argv from `sd-binding.ts:45-47` installs into a scratch prefix in ~2s and the binding
   then loads; the same probe against the real `~/.pi/agent/npm` also loads. The installer never keeps
   the child's stderr or exit code (`runtime-install.ts:98-107`), so the real cause is unavailable; and
   `chooseLocal` awaits `ensureRuntime()` with no progress seam, which is the frozen panel.
4. **HyperFrames — REPRODUCED, the pinned version cannot install.**
   `npm install hyperframes@0.7.17` fails building `sharp@0.34.5` from source on Node 26
   ("Please add node-addon-api to your dependencies"), so `npx --yes hyperframes@0.7.17 doctor --json`
   exits `1` with empty stdout and only an npm deprecation warning on stderr. The current release
   installs and its `doctor --json` answers `{ ok: true, ... }`.

### Specs for the installer causes

S13. `ensurePlainDir` creates the root itself when it is missing, and a refusal names the path and the
     errno code instead of a fixed sentence. A Wan root failure never says "piper".
S14. `piper/catalog.ts` pins the same Hugging Face hosts `wan/catalog.ts` already pins; a hop to any
     host outside that list is still refused.
S15. The image runtime install keeps the child's exit code and stderr tail, and the panel paints a
     frame as soon as the install starts.
S16. HyperFrames installs through a version that installs on a supported Node, and a failure names the
     exit code and the stderr tail.

### Specs for the image provider

S17. Provider readiness is read from a registry the SESSION has: `ctx.modelRegistry` when it answers,
     otherwise the one the extension captured from its own `session_start`. A registry that cannot
     answer is never collapsed into "nothing is configured", so a stored `codex` selection plus an
     unanswerable registry is not the same thing as an unconfigured machine.
S18. When nothing resolves, the refusal names what was asked and what each id answered — no key, no
     token, no credential value is ever formatted in.

## Tasks (installer causes, added with L6)

| ID | What | Specs |
| --- | --- | --- |
| T11 | Image provider: readiness from the session's own registry, never "unanswerable = unconfigured". | S17, S18 |
| T12 | `ensurePlainDir` creates the root and names the cause; Wan never says "piper". | S13 |
| T13 | Piper pins the full Hugging Face host list; the guard stays. | S14 |
| T14 | Image runtime install keeps exit code and stderr tail, and paints on the first frame. | S15 |
| T15 | HyperFrames moves to a version that installs, and a failure names exit code and stderr tail. | S16 |

### L7 — state after the fixes (evidence, not a claim)

Done and committed on `feat/codemode-generation-tools` (suite 1486/1486, typecheck clean, every
commit below verified green before it landed):

| Commit | What | Specs |
| --- | --- | --- |
| `63a4439` | codemode-only exposure, the skill gate, both skills naming the call form | S6-S12 |
| `07dad06` | the install root is created; messages name path and errno; Wan never says "piper"; piper pins the full Hub host list | S13, S14 |
| `7344c96` | image readiness from the session registry; silence is not a verdict | S17, S18 |
| `33bbdeb` | a failed install names its exit code | S16 (diagnostic half) |
| `35fde38` | the runtime install paints first and names its cause (exit code, errno, timeout) | S15 |
| `bc481dc` | the install overlay runs inside the package's frame, with roles and a legend | S3 |

Still open, and why:

1. **The HyperFrames version is a decision, not a patch.** The pinned `0.7.17` cannot install on
   Node 26: its `sharp@0.34.5` builds from source and fails, so `npx` exits 1 with empty stdout.
   `0.10.42` installs and its `doctor --json` answers `ok: true`, but it DEPRECATES `validate` and
   `inspect` — two of the verbs the render path runs and parses — so moving the pin is a port of the
   compose engine, not a one-line bump. Until it moves, the install fails with the exit code named.
2. **The overlay's colour roles are delegated, not separately asserted.** The frame, the legend and
   the border rows are pinned by `assertFramed`; the bar's accent/dim split is drawn through the same
   `lib/shared/tui-paint.ts` every other panel uses, and no test renders it with a theme that would
   prove the roles. That is the one gap left in S3.
3. **The piper/pipeline defect was never reproduced.** The exact npm argv succeeds in a scratch
   prefix and the binding loads, also in the real `~/.pi/agent/npm`. What was fixed is that the
   failure now names its cause; the original npm failure's cause is unknown and no longer hidden.

### L8 — what was actually verified, and what broke my earlier claims

Measured with the real thing, not with stubs: real network for installs, and Pi's own `ModelRuntime` +
`ModelRegistry` built over the owner's real credentials for the image route.

1. **The piper voice still failed after the catalog fix, for a different reason.** Recorded hops:
   `huggingface.co → us.aws.cdn.hf.co` (model, 200, 114 MB) and then `huggingface.co → huggingface.co`
   with a `307` for the small config file. The guard refused a hop back to the row's OWN source host.
   `acceptedResponse` now pins the source host too; the guard keeps refusing anything else. Verified:
   binary + voice install from an empty root, real network, 114 206 259 bytes, 105 s.
2. **`image_generate` refused a signed-in machine because the resolved registry never reached the
   resolver.** The subscription route calls `resolveCredentials(settings, ctx, …)` with the RAW call
   context, so the fallback registry added for readiness was not the one the credential resolution
   read. `contextWith` now hands the resolved registry to that path. Verified with Pi's real runtime:
   with a registry on the context AND with only the session fallback, the call reaches the backend
   (a request is attempted); the only refusing shape left is "no registry anywhere", which is correct.
3. **HyperFrames:** the pin moved to `0.10.42`. Measured: `npx --yes hyperframes@0.10.42 doctor --json`
   exits 0 with `{ ok: true, blockers: [] }`, and `lint`/`check`/`validate`/`inspect` all exist, as do
   the `render` flags the module passes. `parseReportedVersion` reads `_meta.version` as well.

What this does NOT prove: the HyperFrames RENDER path end to end (no composition was rendered here),
and the owner's live Pi case where the registry answers without the login being marked as OAuth.

### L9 — the two generation routes, generated for real

Not stubs, not assertions about intent: an actual image from each route, on the owner's machine, with
Pi's own `ModelRuntime`/`ModelRegistry` over the real credentials.

| Route | Model | Result | Time |
| --- | --- | --- | --- |
| ChatGPT subscription | `codex:gpt-6.1-terra` | PNG 1536×1024, 537 927 bytes (`/tmp/gen-proof/`) | 13 s |
| Local | `local:sd15` | PNG 512×512, 289 999 bytes (`/tmp/gen-local/`) | 12 s |

The local route was verified end to end too: `sd15` downloaded (4 265 146 304 bytes, checked by
`hash` against the catalog), stored at `<agentDir>/image-models/sd15.safetensors`, and then generated
with the runtime that `ensureRuntime()` reports ready.

So the answer to "was the codex provider fixed" is a produced image, and the answer to "was a local
model tried" is the same. Still not verified: the HyperFrames RENDER path (no composition rendered).
