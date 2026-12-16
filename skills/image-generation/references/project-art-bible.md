# The project art bible

Read when there is no `art/art-bible.json`, when a subject/character/environment/style decision enters the project, when consistency across images matters, or when two assets look like they came from different projects.

The file is `art/art-bible.json` in the person's project — never this package. Schema: `skills/image-generation/assets/art-bible.schema.json`. Templates: `art-bible.template.minimal.json` (one simple image), `art-bible.template.json` (game project), `art-bible.template-brand.json` (brand/project). A document must carry at least one asset-bearing list — `characters`, `environments` or `subjects` — and `art_bible.py validate` refuses one that carries none; the game sections are optional.

Script convention: `python3 "$SKILL/scripts/<name>.py"` run from the project root; exit 0 passes, 1 fails a check, 2 is usage/missing file, 4 ran but published nothing. `art_bible.py` has `init`, `validate`, `prompt`, `bump`; `validate --strict` turns a missing `hero_ref` into an error; exit 1 means fix the bible, not the prompt. Never use `--force` to make a failure disappear.

## Minimal single image vs project contract

| Contract | What it carries | When |
| --- | --- | --- |
| Minimal | `version`, `revisions`, `concept`, `style` required fields, `technical` canvas/format/background, `locks`, one `subjects[]` entry | One simple image; no game sections, `key_colour` only if `chroma_key`, no naming/pivots |
| Project | The same plus real character/environment/subject lists, game `architecture`/`animation` when relevant, `technical.naming`/`pivots` for a game, `hero_ref` once approved | A set, sequence, game or brand project |

A manifest and prompt file are only needed for reproducing/editing/project/set work, not for one simple image (`references/reproducibility.md`). Style and art direction are required in both contracts so an image cannot be generated without a direction.

## Order of work

concept → visual style/art direction → asset-bearing list → game sections (when any) → technical contract → locks. Each step constrains the next; a style decision after ten assets costs ten regenerations. The closer a decision sits to what a person sees every frame (silhouette, palette, scale), the earlier it is fixed; details a model can vary freely stay out of the bible on purpose.

| Project | Lists it carries | Sections it skips |
| --- | --- | --- |
| Not a game: brand, site, icon set, product, illustration | `subjects[]` | `characters`, `environments`, `architecture`, `animation` |
| A game | `characters[]` + `environments[]`, plus `subjects[]` for objects that are their own subject | none |
| A game whose objects are all composed from places | `characters[]` + `environments[]` | `subjects` |

## Concept and pillars

Ask: what is this project in one sentence, genre/category and camera, three feelings a finished image should produce, three closest reference works and what is borrowed from each, and what must it never look like.

Decide: one-line `pitch`; `tone` in adjectives; three `pillars` each a rule a future asset can fail; explicit `avoid` naming failure modes ("photorealistic skin", "lens flare"), not genres — avoid becomes half of every exclusion block.

Fields: `concept.pitch`, `genre`, `tone`, `pillars[]`, `reference_works[]`, `avoid[]`. Example: pitch "a lamplighter climbs a dark tower one lamp at a time"; pillars "climb the light", "readable silhouettes", "two flat tones and one highlight".

## Visual style and art direction (required)

Ask: which named style/direction (`references/styles-and-direction.md`), medium, composition, detail level, palette roles and scheme, shape language, line weight, shading, lighting direction, texture, mood, projection/camera, pixel grid/resolution and scale unit. These are the deterministic direction; the schema refuses a bible without the required ones.

| Field | Required | What it holds |
| --- | --- | --- |
| `style.render` | yes | Raster family: `pixel`, `hd`, `painted`, or `flat` (raster flat-vector look — never `vector` geometry) |
| `style.art_direction` | yes | Named style from the taxonomy, e.g. `minimal line icon`, `pixel art (16-bit)`, `cinematic photo`, `cartoon` |
| `style.medium` | yes | Medium in prompt words, e.g. "flat vector-look raster on a 24 px grid", "digital gouache" |
| `style.composition` | yes | Framing, focal placement, negative space, safe zones |
| `style.detail_level` | yes | Detail budget at shipping size, e.g. "minimal: one silhouette, three signature details" |
| `style.palette[]` | yes | Named roles + hex (`ink`, `shadow`, `mid`, `light`, `accent`); a role survives a hue change, a hex alone does not |
| `style.palette_scheme` | yes | Harmony/distribution: complementary, analogous, triadic, limited ramp, 70/20/10 dominance |
| `style.shape_language` | yes | Geometric character of solids ("blocky, chunky, one clear silhouette") |
| `style.line_weight` | yes | Contour/stroke ("1 px outer contour, no inner contour"; "2 px monoline, round caps") |
| `style.shading` | yes | Shading rule that respects the render family ("two flat tones plus one highlight, no gradients") |
| `style.lighting_direction` | yes | One light direction ("top-left", "flat front-on, no directional light") |
| `style.texture` | no | Surface grain or its absence |
| `style.mood` | no | Feeling the result should produce |
| `style.materials[]`, `projection`, `camera`, `pixel_grid`, `target_resolution`, `scale_unit` | no | Project-level fields; include when the work needs them |

Example: `render: "pixel"`, `art_direction: "pixel art (16-bit)"`, `medium: "pixel art on a 1 px grid"`, `composition: "side-on view, one silhouette per cell"`, `detail_level: "minimal: silhouette first"`, palette five roles `#12121C`–`#F2C14E`, `palette_scheme: "cool 5-role ramp with 10% warm accent"`, `line_weight: "1 px outer contour"`, `shading: "two flat tones plus one highlight"`, `lighting_direction: "top-left"`.

## Subjects (kind-neutral)

`subjects[]` holds a brand's mark, a product, an icon family, a web surface or a scene. A non-game project starts here; a game records an object that carries its own palette/light here. `art_bible.py prompt --asset <subject-id>` resolves a subject like a character: same blocks, locks and delta discipline.

| Field | Required | Where it goes |
| --- | --- | --- |
| `id` | yes | `--asset` value; ASSET reads `<id> (<kind>)` |
| `kind` | yes | `brand`, `product`, `icon-family`, `web-surface`, `scene`; routes to its kind reference |
| `brief` | yes | First sentence of SUBJECT: thing, parts, read |
| `shape` | no | Appended as `shape: ...` — silhouette/composition rule |
| `materials` | no | Appended as `materials: ...` — renderable words |
| `identity_recap` | no | Appended verbatim after brief; write once, never reword |
| `required_views` | no | VIEW block; default `single view` |
| `palette` | no | Not in prompt (colours come through style lock); keep consistent with project palette by hand |
| `hero_ref` | no | Approved file under `assets/references/`; missing warns, `--strict` errors |

Example: `aster-mark`, `kind: "brand"`, brief "the Aster mark: a single page turned into an open curve, one accent dot", `shape: "one continuous stroke, equal thickness, generous margin"`, `identity_recap: "the Aster mark"`.

## Game sections (optional)

Read only for a game; carry `subjects[]` otherwise.

- **Characters** (`characters[]`): `id`, `role`, `silhouette` (testable against shape), `palette[]` subset, `signature_details[]` (must appear every view), `proportions`, `required_views[]` (only what the camera renders), `identity_recap` (reused verbatim; reads after "The same"), `hero_ref` once approved. Example: `lamplighter`, silhouette "short flared cloak, one arm holding a lantern away from the body, round cap", proportions "two heads tall, wide hands, no visible face", `required_views: ["front","side"]`, recap "the lamplighter: a two-heads-tall figure in a torn blue cloak, holding a brass hook lantern in the right hand". Two characters that must not be confused at gameplay scale need distinct silhouettes, not distinct colours — colour is the first thing a small sprite loses.
- **Environments and architecture**: one `environments[]` entry per place (`id`, `mood`, `palette[]`, `lighting`, `tile_size`, ordered `layers[]` back-to-front); one shared `architecture` block (`styles[]`, `materials[]`, `modular_kit` in tile counts, `scale_unit`). Example: `tower-hall`, mood "cold and quiet with one warm lamp in reach", `tile_size: 16`, `layers: ["floor","wall","props","light"]`. Layer order is a design decision: it fixes what parallax/depth may do later and is the order the engine draws.
- **Animation** (`animation`): `fps`, `directions` (4 or 8), `actions[]` as `{id, frames, loop_policy}` (`cycle`/`pingpong`/`oneshot`), default `loop_policy`, shared `anchor` (`bottom-center`/`center`), `timing` note for weight ("1 px step per frame, hold the contact frame one extra tick"). Example: 10 fps, 4 directions, idle 4 cycle, walk 6 cycle, climb 4 cycle, anchor `bottom-center`. Frame count is a budget: six frames of a walk that reads beat sixteen frames of drift.

## Technical contract

Ask canvas per cell, import format, background mode, key colour if keyed, naming convention, pivots (game). Decide `canvas` `WxH`, `format: "png"`, one project `background` (`native_alpha`, `chroma_key`, `opaque`), `key_colour` **required only when `background` is `chroma_key`** (default `#FF00FF`; see `references/alpha-and-formats.md`), `naming` pattern with placeholders (`<kind>_<id>_<view>_<action><index>.png`), and `pivots.character`/`pivots.environment`. `technical.naming` and `technical.pivots` are required only for a game project (when `characters`/`environments` exist); a single-image minimal bible omits them. The project mode is intent: a route without native alpha still generates on the key colour, so the per-asset spec records what the asset really used and the manifest's measured alpha is the evidence.

Example: canvas `64x64`, `chroma_key` with `#FF00FF`, naming above, character pivot `bottom-center`, environment pivot `center`.

## Locks

Write two strings once and copy them byte for byte into every prompt: `locks.style_lock` is a positive paragraph a model can follow — art direction, render family, grid, shading, lighting, palette rule, render bans ("no anti-aliasing, no gradients, no text"); it must carry the required style fields into the prompt. `locks.exclude` is the comma-separated suppression list: photorealism, 3D render, gradients, lens flare, drop shadows, blur, watermark, text, extra limbs, scenery behind the subject. Locks are the cheapest consistency: they are the only prompt part a hosted model receives unchanged every call. Changing one word of the style lock is a bible change and bumps the version.

## Consistency ladder

| Rung | What holds | Cost | Use when |
| --- | --- | --- | --- |
| Locked prompt blocks | Palette roles, art direction, framing words, exclusions | none | always — the floor |
| Palette + measured checks | A house look a script enforces | none | icons, UI, tiles |
| Approved hero reference | Identity and world | tool must accept `referencedImagePaths` | subscription, `openai`, or openrouter model with image input reads it; other routes refuse before sending |
| Local model, fixed seed and model files | One recipe exactly (no steps parameter; catalog decides steps) | slow | exact repeat needed |
| Trained/fine-tuned model | House style at scale | high | references stop scaling |

Where the provider reads references, the hero reference is rung three and the report names the paths used; otherwise consistency rests on locked blocks, recorded recipe and measured checks, and the report says so. Never describe a reference as attached unless the call carried it.

## Baseline-plus-delta and drift

A baseline is one approved asset plus the exact prompt that produced it. Every later image in that family is a regeneration from the baseline with ONE delta clause: approve the baseline (manifest carries prompt, `prompt_sha256`, tier); compose with the same `--asset <id>` and a single `--delta`; change nothing else (seed on local, locks, size); re-run the same measurements/thresholds; a wrong delta is discarded for a different delta, never edited into a hybrid. A change every asset in the family must carry (new cloak colour, outline rule) is not a delta: run it once as the hero's change, approve the new hero, then anchor the family to it.

Drift signals to check before showing: palette gained an unlisted colour; light came from another corner than `lighting_direction`; outline weight changed in a family; proportions/scales moved; camera/view changed; style lock picked up a synonym; generated from previous attempt instead of baseline; background mode switched within one set; bible version differs between assets shipping together (`asset_manifest.py check`).

## Versioning and stale assets

- `version` starts at 1; only `art_bible.py bump --note "<what changed and why>"` raises it and appends `revisions[]` (design history a person can read).
- Every manifest entry records `bible_version` and `bible_sha256` at record time.
- `asset_manifest.py check` lists stale entries (bible hash no longer matches), missing files and changed bytes (`sha256`).
- A stale asset is older than the decisions, not broken: regenerate deliberately or accept with the reason written down; never leave the check red and never re-record an old file just to silence it.
- Bump for palette role, lock, grid/scale, new required view/action changes; do not bump for a new character/environment entry, layer list, or mood tweak no shipped asset depends on. Either way the whole-file sha256 changes, so every earlier entry is listed stale — read with the revision note and decide per asset (re-recording with `record --force` refreshes `bible_sha256`).

## Admission gate for a hero reference

Before the first image of a new subject/character/environment, run the interview owned by its kind and put answers in the bible. An asset becomes a reference only when: (1) it exists in `art/staging` and was looked at; (2) its measurements pass at its own spec (`asset_report.py` plus `tile_check.py`/`sheet_tool.py loop-check` where needed); (3) it moves to `assets/<kind>` as a new file, never over an existing one; (4) `asset_manifest.py record` was run FROM that path and `checks.ok` is true (opaque assets record without `--require-alpha` and say `alpha_required: false`); (5) the person approved it with `asset_manifest.py approve --id <id> --by <person>`; (6) only now may it be named as `hero_ref` or used as another asset's reference. A draft that failed a check is never a reference, `hero_ref` or baseline: reference the last approved thing, not the newest.
