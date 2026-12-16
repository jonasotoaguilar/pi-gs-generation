# Prompting and reference images

Read when composing a prompt or attaching a reference. The bible supplies locked blocks and style words; this file owns prompt order, route profile application, reference roles, iteration and seed honesty.

## Route profile

When the route matters, run `python3 skills/image-generation/scripts/image_provider.py --json` before assembling the prompt (read-only; no network or credentials). Apply its fields mechanically, without branching on provider names:

- `prompt.shape`: `structured` → canonical labeled blocks below; `compact` → one front-loaded paragraph (subject + style first, no labels, essentials only, ~≤70 words for a CLIP window).
- `prompt.negatives`: `positive-opposite` → write exclusions as positive visual opposites, adding a short explicit "no X" only when essential; `positive-only` → never rely on negatives.
- `prompt.text`: `quoted` → verbatim copy in quotes plus typography/placement; `avoid` → avoid asking for rendered text.
- `prompt.reference_labels`: `1-based-role` → label references by index and role; `none` or `capabilities.references` false/`unknown` → do not pass `referencedImagePaths` unless the route can accept them (unsupported routes refuse before sending).
- `capabilities.seed` / `capabilities.size`: pass them explicitly only when `true`; never promise reproducibility where `false`.
- Reconcile after generation: the tool result names the actual route/model and any `ignored:` values. If it differs from the configured profile (provider not ready or session choice `u`), use the actual route's profile for the next prompt. If the script exits `1`, apply its `universal` profile; never block generation on the script.

## Construction order

Write: **scene/context → subject → details → constraints/avoid → output intent**.

1. **Scene/context**: purpose, setting, era, mood.
2. **Subject**: one main subject + action; secondary subjects with counts.
3. **Details**: materials, shape, palette roles, composition, camera/view, lighting, texture, style vocabulary from `style.art_direction` and `locks.style_lock`.
4. **Constraints/avoid**: exclusions + negative wording; never prompt named artists/studios, brands, trademarks, celebrities or real likeness — describe visual properties.
5. **Output intent**: ratio, framing, safe zones, background mode, what the image must prove.

Pull vocabulary from the bible style fields and `locks.style_lock`, never memory. Compose with `scripts/art_bible.py prompt --asset <id> --delta "<one change>"`; locked blocks copy byte for byte — never edit one for a run, change the bible. Provider is not a call option: never retry, swap route or offer another login; report a refusal unchanged and change provider with `/image-generation`.

## Reference images

`referencedImagePaths`: 1–5 local png/jpeg/webp paths, ≤20 MiB each and 50 MiB together, relative to call cwd. Only `codex`, the `openai` wire and an `openrouter` image-input model read them; others refuse before sending, nothing spent. Pass paths only for a person-given image or an approved hero reference.

Label role in prompt: **edit target** (change only delta), **style reference** (borrow look, not subject), **character reference** (keep identity; change pose/camera only), **composition reference** (keep layout, not content). A reference guides, never guarantees: report attached paths, say when none were read, and rest consistency on locked blocks, `identity_recap`, baseline and measurements.

## Exclusions and negative guidance

Positive constraints first, then exclusions: "flat solid #FF00FF background, no shadow on background, no gradient, no text, no watermark, no extra limbs, no scenery behind subject". Keep concrete nouns/observables, avoid vague "bad quality". Use the key-ban sentence (`references/alpha-and-formats.md`) and the kind's honesty exclusions.

## Iteration discipline

- Generate one image first; look before another.
- Approve a baseline, then change ONE clause per iteration (`--delta "<the one change>"`), regenerating from baseline, never the last attempt; locked blocks restate unchanged constraints.
- Repeat same measurements/thresholds; a failed script verdict is a failed asset; route failures via the kind reference and `references/alpha-and-formats.md`.
- A rubric line failing twice under different fixes means the approach is wrong: stop and change direction or report.
- Drafts stay in `art/staging`; never overwrite an approved final.

## Sets and cast consistency

Generate one approved hero first, record its recipe and prompt hash (`references/reproducibility.md`), then make each asset/panel a delta on it. Reuse `identity_recap` verbatim, palette roles, view/light words, cell size and background mode. Attach the hero in `referencedImagePaths` only where the route reads references; otherwise report consistency resting on locked blocks and measurements — never claim unobserved cast consistency.

## Seed and size honesty

`seed` and `size` are optional **local-model only**: local applies and echoes the seed; hosted routes (`codex`, `openai`, `google`, `openrouter`) ignore them (`ignored:` line) and still run. There is **no steps parameter** — the local catalog decides steps, so never claim or record one. Never promise "same seed, same image" outside local with fixed model files; record the tier honestly (`references/reproducibility.md`).
