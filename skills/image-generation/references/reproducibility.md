# Reproducibility

Read before promising that an asset can be made again exactly, when recording a recipe, or when answering "can you make the same one but…", "why did it change?", "is this the file we approved?". Rule owned here: **a recipe is recorded for reproducing/editing/project/set work, and the report names the determinism tier honestly — never "same seed, same image" outside the local route with a fixed seed.** A prompt file and manifest are not mandatory for one simple image.

## Determinism tiers

| Tier | Route | What repeats | What does not |
| --- | --- | --- | --- |
| 1 `local` | in-process local model with fixed seed, same model files and size | the image, pixel for pixel (the catalog entry fixes sampling steps) | anything when runtime, weights, hardware or model change |
| 2 `gemini` | `google` route | prompt and reference material; a best-effort seed exists behind the provider and this tool does not expose it | the image |
| 3 `subscription` | `codex` route (ChatGPT subscription) | prompt blocks, palette lock, baseline recipe, measured checks | the image: no seed exists, every call is a fresh sample |
| 3 `openai` | `openai` images wire | same as above | same as above |
| 3 `openrouter` | whatever image model Pi lists for it | same as above | same as above |

Tier 2 and 3 differ only in what you may say: on tier 2 a variant is "best effort, provider may or may not honour a seed"; on tier 3 there is no seed, so repeatability comes only from locked blocks, approved baseline, measurements and any reference images the provider actually reads.

## Seeds and parameters

- `seed` and `size` are **local-only** parameters. There is **no steps parameter** on `image_generate`; the local model's catalog entry decides steps (never record or claim a steps value). On hosted routes a passed seed/size is ignored, the call still runs and the answer carries an `ignored:` line.
- On local, omit `seed` only when you do not care which image returns; the tool derives one once and reports it on `seed:`. Copy that number into the recipe — it is the only thing making the asset repeatable.
- Pass a seed only when reproducing a recorded asset or when the person names one. Never invent a seed for a fresh asset or change a recorded seed to get a different result: that is a new asset with a new recipe.
- On tiers 2/3 there is no seed to record; manifest `seed` stays `null`. A guessed seed in a report is a lie.

## The recorded recipe

One entry per asset in `art/asset-manifest.json`, written only by `asset_manifest.py record`. Fields:

| Field | Meaning | Source |
| --- | --- | --- |
| `id`, `kind` | asset identity and kind | `--id`, `--kind` (game kinds `character`, `environment`, `prop`, `tile`, `ui`, `effect`, `icon`, `other`; subject kinds `brand`, `product`, `icon-family`, `web-surface`, `scene`) |
| `path` | described file (relative read against cwd, project root, manifest dir, in that order) | positional path |
| `sha256`, `width`, `height` | exact bytes and measured size | the file itself, never notes |
| `alpha` | `mode`, `has_alpha`, `transparent`, `partial`, `opaque`, `fringe_share`, `colors` | measured at record time |
| `bible_version`, `bible_sha256` | design the asset was made under | read from bible at record time |
| `status`, `approved_by` | `draft`, then `approved` with person's name | `approve --by` |
| `recipe.route` | `local`, `gemini`, `google`, `subscription`, `openai`, `openrouter` | `--route` |
| `recipe.provider` | `codex`, `openai`, `google`, `openrouter`, `local:<id>` | `--provider` |
| `recipe.model` | model as the route REPORTED it | `--model` |
| `recipe.seed` | local seed, else `null` | `--seed` |
| `recipe.tier` | determinism tier | `--tier` or inferred from `--route` |
| `recipe.size` | REQUESTED size; defaults to measured size | `--size` |
| `recipe.prompt`, `prompt_sha256` | exact prompt text and hash | `--prompt-file` |
| `recipe.references` | reference paths actually attached | `--reference` repeatable; empty when route cannot read references |
| `recipe.parent_sha256` | file this asset was derived from | `--parent` |
| `checks` | `ok`, `problems`, `alpha_required` measured at record time; `alpha_required` true only when `--require-alpha` passed | same measurement as `asset_report.py`, with `--require-alpha` only when asset is `native_alpha`/`chroma_key` |

The subscription records as `--route subscription --provider codex`; a provider id alone is not a route name and leaves the tier empty.

Recording rules: record the SHIPPED file (keyed/regridded/packed), not staging — `sha256` is what makes it verifiable later. `record` always writes even when its measurement failed; read `checks.ok` — false means not approvable whatever it looks like. `approve` compares the file's `sha256` and refuses missing/changed files but does not re-measure; re-record (`--force` or new id) after changes. `--force` deliberately replaces one id; two files claiming one id is never acceptable.

## Prompt file and hashing

For reproducing/editing/project/set work, `art_bible.py prompt --json` returns the composed prompt and `prompt_sha256` (for one simple image, a prompt file and manifest are not mandatory). Write the `prompt` field's exact bytes — no added newline, no heading — to `art/staging/<id>.prompt.txt`, pass that file as `--prompt-file`, and confirm `sha256sum art/staging/<id>.prompt.txt` matches the reported hash. The manifest recomputes the same hash from the same bytes.

The hash identifies the recipe and answers three questions without trusting memory:

- **Is this prompt the baseline's?** Equal hash means the composition is identical and the difference between two assets is the delta clause plus nothing else.
- **Did locks move?** A hash changed while the delta did not means a lock, concept block or palette moved — a bible change that must show as a bump.
- **Is the record complete?** A manifest `recipe.prompt_sha256` that does not match `recipe.prompt` was hand-edited; do not trust it.

Never edit a prompt file after generating; write the next attempt as a new file.

## Requested versus returned model

The tool reports the model the route returned on its first line (`image_generate · <model> · <mime> · <bytes>`). That label is what actually ran, not always what you asked for: subscription carries a routing model id, a provider may answer a newer revision, or fall back internally before starting. Record `--model` with the returned value, never the passed value or picker label; if it differs from the stored value, report that fact, never hide it. `recipe.size` is what was requested; `width`/`height` are what came back (hosted routes cannot request size). `details.alpha`, `details.background` and `details.outputFormat` describe the SAVED file; copy them into the report and keep `asset_report.py`'s verdict as the alpha proof (`references/alpha-and-formats.md`).

## Lineage with `parent_sha256`

`--parent <file>` records the sha256 of the file an asset was derived from. It is a chain, not a tree: each entry names one parent, so following it backwards reconstructs how the shipped file came to exist. Use it for every deterministic derivation the tool cannot do itself: staging generation → keyed asset, raw frame → aligned frame, file replaced by regrid. Record both derivation and original so both ends exist; without the parent entry the pointer names a file the manifest does not describe.

`referencedImagePaths` is declared for every provider because the schema is fixed at registration; supplying it is accepted only where the route reads references — `codex`, `openai`, or an `openrouter` model with image input — and refused rather than generated without anywhere else. Where read, an asset can be an edit of the given file and `--reference` records it. An asset that started as a variant without a reference is a regeneration from a baseline, not a child of the last attempt; its parent, when recorded at all, is the raw file it was derived from, never the rejected attempt.

## Reproducing or deliberately regenerating

To try to reproduce a recorded asset:

1. Read its entry: `route`, `provider`, `model`, `seed`, `tier`, `size`, `prompt_sha256`, `bible_sha256`.
2. Confirm design still matches: if `bible_sha256` differs from current bible, the asset is stale — design changed, so recipe alone may not reproduce what the bible now asks.
3. Compose the prompt again and compare hashes; unequal hash means the bible moved — stop and say so.
4. Regenerate with the recorded values the route accepts: on local the same seed, size and model (catalog fixes steps); elsewhere the same prompt, `background`, `outputFormat` and, where the provider reads them, same references — and nothing else, because no seed exists.
5. Measure with same thresholds; compare new file against recorded one by name: equal `sha256` is a reproduction, anything else is a NEW asset even when it looks the same.

To regenerate deliberately — bible bump, rejected asset, new size: note why in the report and, for a design change, in `art_bible.py bump --note`; regenerate from the approved baseline (`references/game-assets.md`/`project-art-bible.md`) into `art/staging`; record with a new id or replace old entry with `--force` once the person has seen the difference; run `asset_manifest.py check` and report stale/missing/changed.

## Honesty rule for reports

Every report states, in these terms: the tier by name (`local`, `gemini`, `subscription`, `openai`, `openrouter`); what repeats — tier 1 "the same prompt, size, seed and model reproduce this file (catalog decides steps)", tier 2 "the prompt and checks repeat, a seed may be honoured by the provider and this tool does not expose it", tier 3 "the prompt, baseline recipe and checks repeat; the image does not"; what is missing from the recipe (no prompt file/model/seed because route has none); whether a reference image was actually attached or consistency rested on locked blocks/recipe/checks; and whether the file was re-measured at shipped size or only staging was.

Never state or imply that a hosted route is seed-deterministic. "It came out the same" after two tier-3 calls is luck plus a stable prompt, and saying so is cheaper than a promise that fails next week.

Sources distilled: create-game-assets, imagegen, agent-sprite-forge, spritesheet-expert-skill, layerai, aseprite-automation and scenario-labs skill collections.
