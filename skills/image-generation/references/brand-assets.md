# Brand assets: the raster side

Read when turning one approved mark into the raster files a brand ships: mark variations, app-icon/favicon slots, mascot poses, lockups and colour variations. Brand from scratch (discovery, logo concepts, direction alternatives) is owned by `brand-and-logo.md`; this file is the raster production reference for an ALREADY approved mark. This file owns raster brand work only; exact geometry, equal stroke weight, wobble-free curves or a source-generated logo are out of scope — use the design skill's logo workflow (see `SKILL.md` Decision Gates).

## Shared recipe before any shape

- The mark is a `subjects[]` entry with `kind: "brand"`, a one-sentence `brief`, `shape` for geometric language, `palette` roles as hex, and an `identity_recap` reused verbatim in every call. A mascot is a second subject; a lockup is a third. Never compose a brand mark from a game environment or another subject.
- One approved mark is the baseline; every variation is one delta clause on it (`references/project-art-bible.md`), never a fresh drawing.
- **One approved file per visual; every slot is that file rendered at its slot.** Regenerating a "smaller version" makes a second mark, and two marks with one name cost a rebrand.
- The tool takes no size/ratio on hosted routes (`size` is local-only; hosted returns what it returns). Reach a slot by generating the largest slot, cropping the returned square on the mark's centre, and letting the destination's build create smaller pixel slots; measure each file at its own slot.
- A flat-vector *look* is a raster: `style.render` is `"flat"` (never `vector`); a true path mark belongs in source. Transparency is measured (`references/alpha-and-formats.md`), decided (`native_alpha` or `chroma_key`) before generating.

## Mark variations

**Brief.** Subject id, what the variation changes (weight, construction, monogram vs full mark, one- vs two-colour), largest slot, smallest readable size. A variation has one stated difference; everything else is the baseline's.

**Prompt.** `--asset aster-mark --delta "one-colour version, the same curve and accent dot, ink on transparent, no outline change"`. Repeat the anchor so the model does not redesign the mark while following the delta.

**Size/grid.** Generate the largest slot (1024 px square is a reasonable hosted ceiling) with the mark centred and generous margin; crop to the square on the mark's centre. Smaller slots come from the destination build; measure each at its own slot.

**Background.** `native_alpha` on `codex`/`openai` with png; otherwise `chroma_key` with the key colour in the delta and `key_to_alpha.py`. A mark on a painted white square is not transparent and fails on a dark page.

**Gates.**

```bash
python3 "$SKILL/scripts/asset_report.py" assets/brand/aster-mark_1024.png \
  --expect-size 1024x1024 --require-alpha --max-colors 256 --edge-touch forbid --pivot center
python3 "$SKILL/scripts/contact_sheet.py" assets/brand/aster-mark_1024.png assets/brand/aster-mark_180.png assets/brand/aster-mark_32.png assets/brand/aster-mark_16.png \
  --out art/staging/aster-mark-slots.png --cell 96 --columns 4
```

Pass: exit 0 at the shipped slot with real alpha, mark inside the cell, colour count within spec. `--max-colors` is a drift alarm on a flat mark, not a palette law: set the cap as palette roles + accepted anti-alias headroom and keep it identical across the set. Run `--expect-size` on every slot. The contact sheet is the family check: same weight, curve, accent; no slot became another mark.

**Failures.** Slots disagree → a slot was regenerated instead of cropped; rebuild from the approved baseline. Mark cut by edge → regenerate largest slot with more margin, never crop tighter. Opaque where transparent needed → switch to `chroma_key` + `key_to_alpha.py`; a painted white/grey square is not alpha. Uneven curves/stroke drift → raster is the wrong medium; geometry belongs in source. Colour count over cap → gradient/shadow crept in; name it in delta/exclusions, do not raise the cap mid-set.

## App-icon and favicon sets

**Brief.** Slots and exact sizes from the destination's current specification (store/OS specs change — never copy a list from here); plate rule (does the platform draw the rounded square?), maskable variant, smallest readable slot (usually 16 or 32 px).

**Prompt.** `--asset aster-app-icons --delta "one icon: the mark centred on the paper colour, the same accent dot, nothing else in the square, no text"`. Maskable variant is its own delta: `--delta "the same icon with the whole mark inside the middle two thirds of the square, flat paper colour to the edges"`.

**Size/grid.** Generate the largest slot once and crop to square. Maskable and non-maskable are one file only when the mark already sits inside the middle two thirds; an adaptive mask can crop everything outside a centred circle, so add the 33% margin to the maskable file. Never bake rounded corners or a platform plate into the raster.

**Background.** App icons are a filled tile: `background: opaque` for the plate, `native_alpha` only when the destination accepts transparent icons. Decide once for the set.

**Gates.**

```bash
python3 "$SKILL/scripts/asset_report.py" assets/brand/aster-mark_1024.png \
  --expect-size 1024x1024 --require-alpha --max-colors 256 --edge-touch forbid --pivot center
python3 "$SKILL/scripts/asset_report.py" assets/brand/aster-mark_16.png \
  --expect-size 16x16 --require-alpha --max-colors 256 --edge-touch forbid --pivot center
python3 "$SKILL/scripts/contact_sheet.py" assets/brand/aster-mark_16.png --out art/staging/aster-mark_1x.png --cell 16
```

Pass: every slot exact, mark inside the cell, and the small-size test — `--cell 16` on a 16 px file renders 1:1 on a checkerboard. A blob at 16 px means fewer parts in the design, not a smaller drawing. Maskable variant also passes by eye: whole mark inside the middle two thirds. Drop `--require-alpha` when the destination wants an opaque plate and state which set shipped.

**Failures.** Illegible 16 px → simplify the mark (one delta on baseline) or ship the monogram; never hand-trace a second drawing. Cut by round mask → missing maskable margin; regenerate that variant. Slot sizes wrong → read destination's current spec; regrid/re-crop. Rounded corners baked → regenerate flat square and let platform mask.

## Mascot renders

**Brief.** Mascot subject, poses/expressions (`required_views`), context (on paper/site/cut-out), largest display size; one behaviour per pose, not an adjective.

**Prompt.** One call per pose: `--asset aster-mascot --delta "waving with the left hand, three-quarter view, whole body, no props, ink on transparent"`. Reuse `identity_recap` byte for byte; a reworded recap is a second mascot (`references/illustration-and-story.md` explains hosted drift).

**Size/grid.** Largest display size, cropped square or to the surface ratio. A mascot set is not a sprite sheet: each pose is its own file, judged on a contact sheet.

**Background.** `native_alpha` when placed over a page, else `chroma_key` + `key_to_alpha.py`. A page-coloured square is unusable elsewhere.

**Gates.** `asset_report.py` with `--expect-size`, `--require-alpha`, `--max-colors`, `--edge-touch forbid`; then `contact_sheet.py` on the poses (`--cell 200 --columns 3`). Pass: exact size, real alpha, subject inside cell, colour cap, and same proportions/line weight/palette roles with one expression changed per file.

**Failures.** Poses look like different characters → `identity_recap` reworded or palette roles changed; one recapped approved pose first, later poses delta on it. Cut at ankles → add framing words ("whole body, breathing room on all sides"). Unasked prop → add the noun to `locks.exclude` as a bible change.

## Lockups

**Brief.** Which mark, which type, clearance, placement. Type is not generated: a model-drawn wordmark changes length, spacing and spelling on the next call.

**Prompt.** Generate only the raster part: `--asset aster-mark --delta "the mark alone with clear space equal to the accent dot's diameter on every side"`. The lockup is the approved mark beside type set in the project (code/design decision).

**Size/grid.** Mark's own slot sizes; clearance measured in the mark's units so it survives every slot.

**Background.** As the mark's set; a lockup that only works on paper colour is not a lockup.

**Gates.** Mark slot gates above plus an eye check that clear space is present in the shipped file; no script measures design clearance — report it as an eye check and say what you looked at.

**Failures.** Misspelled/airy wordmark → never trust generated type; set it in the project. Clear space gone at small slot → regenerate that slot from baseline with the clear-space sentence, or drop the slot.

## Colour variations

**Brief.** Which palette role changes to what, light-on-dark pairing, where it ships; one role per variation, stated as hex or role name.

**Prompt.** `--asset aster-mark --delta "accent dot in the light role, curve in the paper role, inverted ground, same shape and weight"`. Copy shape words from the approved mark's delta verbatim.

**Size/grid.** Same slots as the approved mark; a single-size variation is not a set.

**Background.** As approved mark; an inverted variant is still transparent, not a filled dark square, unless the destination requires a tile.

**Gates.** Slot gates with that variation's own `--max-colors`; compare against approved mark on one sheet: same silhouette, only colour values moved.

**Failures.** Accent lost in inversion → two roles changed in one delta; one role per iteration. Contrast fails in placement → design decision: pick the role pair in the bible and re-measure, do not prompt "more contrast".

## When the mark is geometry, not a raster

If the mark must be exact — equal stroke weight at any size, curves that never wobble, clean monochrome reversal, a pixel-exact favicon, or a build regenerated from source — a raster is the wrong deliverable. Build paths in the project with the design skill's logo workflow; this skill still owns raster tone/texture studies, mascot, store and social imagery around it.
