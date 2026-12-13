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
