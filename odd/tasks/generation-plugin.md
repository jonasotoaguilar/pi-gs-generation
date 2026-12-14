# pi-gs-generation — image and video generation for Pi

New package at `/home/jona/dev/projects/pi-gs-generation`: everything the `pi-odd-worktree` monolith had for **image and video
generation**, and nothing else. No Gentle Shell: no `pi-gentle-shell-api`, no sidebar, no customize page, no card styles, no
`Tools+` gate. The panels are Pi's own `ctx.ui.custom` overlays, which is what they already were.

## Specs

S1. The package ships two entries, `extensions/image.ts` and `extensions/video.ts`, and no third entry. Loading either one
registers its commands and tools exactly as today: `image_model`, `image_generate`; `video_model`, `video_assets`, `video_compose`.
Verbatim from the owner: "todo lo que habia aca de generacion de imagen y video".

S2. The package has no runtime dependency on Gentle Shell or on anything it publishes. No import of `lib/shell-api/`,
`pi-gentle-shell-api`, `issuesSidebarShellApi()`, a sidebar section, a customize row, a card style, a tool design or a message
design. Verbatim from the owner: "(este no depende o tiene nada de gentle-shell)".

S3. Every generation panel keeps working as a Pi-native overlay: the image picker (`entry` → `external` → model list, and `local` →
`confirm`) and the video panel (sections `video`, `tts`, `music`, `engine` → their options), with the same keys — `↑↓`/`j k` move,
`enter` open/install/remove, `d` global default, `s` project default, `esc` back or close, and `esc` as the only cancel during a
download — and the same fallback through `ctx.ui.select` when `ui.custom` is unavailable. Verbatim from the owner: "las ui panels
diseno y demas".

S4. The skill-trigger reminders for image and video travel with the feature: the same `hooks/triggers.json` manifest and the same
per-session trigger state machine, registered by this package's own entries, because they are what makes the model reach for the
skill. Losing them silently is a regression, not a simplification.

S5. `image_generate` keeps a renderer of its own: `pi.registerToolRenderer` with a self-contained `renderCall`/`renderResult`, with
no dependency on a shell card style. Losing the panel look of the card is acceptable; losing the tool output is not.

S6. Dropped on purpose, and never copied: CodeGraph, ODD, issues/PRs, worktrees, comments, identity, the `Cards` and `Tools`
customize surface, and the `resolveToolDesignSelection` gate.

S7. The suite travels with the feature. Tests that only assert a Gentle Shell seam (`issuesSidebarShellApi()` gating the entry, the
image card rendered through the shell substrate, the `Skills+` switch wiring) are dropped and that loss is declared in the report,
never silently.

## Tasks

| ID | Spec | Route | What |
| --- | --- | --- | --- |
| T1 | S1, S2, S6 | worker | Seed the package: manifest, tsconfig, build script, the two entries without the shell gate, and the generation lib closure. |
| T2 | S3 | worker | Adapt the panels to run without the shell seams: `lib-seam`, `stripAnsi`, the ANSI saneador that replaced `cardText`. |
| T3 | S4 | worker | Wire the image and video skill triggers from the package's own handlers. |
| T4 | S5 | worker | Give `image_generate` its own tool renderer. |
| T5 | S7 | worker | Port the tests for both features and drop the shell-only ones, declared. |
| T6 | S1–S7 | parent | Verify in the real Pi in tmux: both panels open and respond, no shell anywhere, gates and suite numbers. |

## Log

L1 (owner, verbatim): "ahora creemos este plugin /home/jona/dev/projects/pi-gs-generation el cual tendra todo lo que habia aca de
generacion de imagen y video (este no depende o tiene nada de gentle-shell). Deberia ser algo mas sencillo, pero verifica bien que
no se te pase nada y que funcione todo correctamente, las ui panels diseno y demas"

L2 (owner, verbatim, after the package shipped 0.1.1): "pero porque esta activo, eso no era de otro proyecto, de
skills+? porque mierda esta aca, si esto es solo generation?" / "borra eso hooks de la skill y el codigo que lo activa,
nada que ver esdo, no metas cosas que no corersponde al proyecto"

DECISION: the skill-trigger REMINDERS (S4 as it was written here) are REMOVED, and with them the piece that was
carried over from the monolith's `lib/skills/skill-triggers.ts` slice: `lib/skill-triggers/{register,triggers}.ts`,
both `skills/*/hooks/triggers.json` manifests and `tests/skills/skill-triggers.test.ts`. It was generic machinery for
any package with skills — prompt-phrase matching that reminded the model to read one — and this package generates
images and video, so that engine was scope it never owned.

WHAT REPLACES IT: nothing, on purpose. `lib/skill-gate/register.ts` (S9) already enforces the reason the reminders
existed: a generation tool is refused at `tool_call` until the session read its own `SKILL.md`, and the refusal names
the file. A reminder that can be ignored is now redundant next to a refusal that cannot.

NOTE FOR THE PUBLISHED ARTIFACT: `0.1.0` and `0.1.1` on npm still carry `dist/lib/skill-triggers/*`, because a
published version is immutable. The next version is the first one without it.
