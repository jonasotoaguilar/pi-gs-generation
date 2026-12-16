# Icon families

Read for a product/UI icon set that must look like one family at every size: one grid, one optical size, one stroke, one state set. Brand app-icon/favicon slots are in `references/brand-assets.md`; game props/items are in `references/game-assets.md`.

## Family contract

Decide once, write into the subject's `brief`/`shape` in `art/art-bible.json`, and repeat byte for byte in every call:

| Decision | What it fixes |
| --- | --- |
| Grid | Square cell, one canvas for the whole family (e.g. 24×24) |
| Optical size | Perceived fill, not one bounding box: a circle and square of the same nominal size do not look equal |
| Stroke weight | One weight per cell (e.g. 2 px at 24), monoline or modulated |
| Terminals/corners | Rounded/butt/square caps, one corner radius or none; never varied for emphasis |
| Construction | Filled or outlined, one or two roles, flat shading rule |
| States | Only states the product uses: normal, hover, active, selected, disabled, destructive |

**The first approved icon is the baseline; every later icon is a delta of it.** The baseline fixes cell, stroke, optical size and palette roles; a later icon re-deciding any of them is a second family. **Judge the family at shipping size**: a beautiful 48 px file whose 16 px render is a smudge is a failed icon.

## One icon: the baseline

**Brief.** Glyph meaning in one noun (arrow, close, search), cell, stroke weight/optical target from the family contract, allowed palette roles, smallest shipping size. Start with a simple frequent glyph — it anchors every later comparison.

**Prompt.** `--asset aster-icons --delta "one monoline arrow glyph, one continuous stroke, round caps, 2 of 24 stroke, the glyph filling two thirds of the square, ink on transparent, no plate"`. An icon is a symbol, not an illustration: name glyph, construction and weight; exclude detail ("no highlights, no gradients, no texture, no shadow").

**Size/grid.** Generate large as a study; what carries over is construction/proportion, not pixels. Ship at cell size, cropped square with optical size preserved.

**Background.** `native_alpha` where available, else `chroma_key` + key-out (`references/alpha-and-formats.md`). Icons on a white plate cannot be recoloured by the UI.

**Gates.** `asset_report.py assets/icon/aster_arrow_48.png --expect-size 48x48 --require-alpha --max-colors 16 --edge-touch forbid --pivot center`. Pass: exact cell, real alpha, glyph inside cell, palette cap, centred pivot. `--max-colors` is the family palette rule with headroom (16 works for a two-role monoline set; anti-aliasing adds colours) and stays identical across the set.

**Failures.** Off-centre beside siblings → optical size matched by bounding box; set `--pivot center` and regenerate at family target. Stroke differs → copy baseline delta words verbatim, change only glyph noun. Shading/highlight → add ban to delta and `locks.exclude` as bible change. No alpha → key out or switch route; re-measure.

## Adding an icon

Repeat the parts; deltas confined to the glyph noun and meaning. Prompt: `--asset aster-icons --delta "one monoline close glyph, same stroke, same round caps, same two-thirds optical size as the arrow, ink on transparent"`. Words are weaker than pixels: where the route reads reference images, pass the baseline file in `referencedImagePaths` with the character/style role; otherwise the words and measured gates are the whole consistency mechanism (`references/prompting.md`). Keep the same cell, crop, background mode/key and tolerance.

**Gates.** Each icon passes its own `asset_report.py` cell gate; then one `contact_sheet.py` (e.g. `--cell 96 --columns 3`) checks same stroke, optical size, caps/corners, roles; run `--cell 24` on a 24 px file as the 1x small-size test. **Readable at shipping size** is the eye check no script replaces; a glyph that is merely a shape goes back as a simpler delta, not a bigger drawing.

**Failures.** Drift after sixth icon → regenerate each from baseline construction words, not previous attempt. Optical sizes differ → compare the 1x strip, not 96 px cells. Unreadable at 24 px → fewer elements: one shape and one distinguishing notch.

## States

**Brief.** Which states ship, what changes in each (one palette role or fill rule), which state is baseline.

**Prompt.** One call per state: `--delta "the disabled state of the close glyph, the mid role, same shape and stroke, no accent"`. Copy baseline shape words; change only role/fill.

**Size/grid.** Same cell and optical size; a state drawn larger/thinner is a different icon.

**Background.** Set mode; a state switching cut-out→filled plate changes layout footprint and is a family decision, not per-state.

**Gates.** Each state passes the icon gate; states of one glyph on one contact sheet for shape consistency; eye check that required pairs still separate (normal vs disabled, selected vs active) at shipping size.

**Failures.** Enabled/disabled look alike → change the mid role in bible, not prompt words. State glyph shifted → regenerate from baseline with role change alone.

## A pixel-grid family

Extra rule: every glyph snapped to the grid, never blended.

**Brief.** Logical cell (e.g. 24×24), palette subset, stroke in logical pixels, whether alpha is binary; bible render is `pixel`.

**Prompt.** `--delta "one arrow glyph on the 24 px grid, 2 px stroke, ink role only, no anti-aliasing, no shading"`. Model places silhouette; grid is post-process.

**Size/grid.** Generate a study at an exact multiple of the cell (768 px for 24) so the regrid block divides the source; regrid nearest-neighbour. One pixel off cell or one anti-aliased edge breaks pixel art.

**Background.** Alpha binarised; semi-transparent edge is a blended edge.

**Gates.** `pixel_normalize.py art/staging/aster_arrow-raw.png --out assets/icon/aster_arrow_24p.png --logical-size 24x24 --colors 2 --binary-alpha 128` then `asset_report.py assets/icon/aster_arrow_24p.png --expect-size 24x24 --require-alpha --max-colors 2 --edge-touch forbid --pivot center`. Pass: exact cell, palette cap, zero fringe, every detail ≥1 whole logical pixel on 1x strip. `--logical-size` must divide raw file; exit 2 means the study size is wrong, not the cell.

**Failures.** Fringe/soft edges → regenerate larger and regrid; never smooth-filter. Stroke 1 px vs 2 px → one regrid block per family derived from one cell/raw size. `--logical-size` refused → study not a multiple; regenerate at divisible size.
