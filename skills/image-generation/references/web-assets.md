# Web and social images

Read for images sharing a page or post with copy: hero/section background, social or OG card, article illustration. Record with `asset_manifest.py record` (no `--require-alpha` unless cut-out) and route weight/format decisions to `references/optimization.md`.

## Shared recipe

- Every surface is a `subjects[]` entry with `kind: web-surface` (hero, section, card) or a second subject of the same kind for an article illustration; `brief` names the copy space it must leave.
- Hosted routes take no size/ratio (`size` local-only, ignored hosted): compose with the required space, state the ratio in the delta, generate slightly wider than the crop, and crop on the focal point — never the centre by default. For output pixel sizes see `references/optimization.md`.
- **Text safe zone decided before generating**: name the side/band copy occupies (usually left third of hero, lower band of card) and ask for low detail/low contrast change there. Copy over a busy area fails whatever the image looks like.
- **Contrast** is an eye check with the real copy colour (no script computes luminance against type). Pick copy colour first, look at shipping size, report which pair was judged; accessibility targets are in `references/styles-and-direction.md`.
- **Honesty rule owned here**: a generated hero is not a screenshot. Never ship/caption a generated image as the product interface, real session, real data or captured screen; when it stands in, report it as an illustration of the screen and label the page accordingly.
- Opaque (`background: opaque`) for photographic/atmospheric surfaces; cut-out illustration over a page colour uses `native_alpha` or `chroma_key` (`references/alpha-and-formats.md`).

Ratio is durable; pixel sizes change:

| Surface | Ratio | Exact pixels | Note |
| --- | --- | --- | --- |
| Hero/section background | 16:9 | layout decides | widest ratio that crops at every breakpoint |
| Square social card | 1:1 | destination current spec | crop surviving every feed |
| OG card | 1.91:1 | destination current spec (common 1200×630) | platform-rendered; check current spec |

Read the destination's current specification instead of trusting printed pixels; write the number used into the spec and report.

## Hero and section background

**Brief.** Copy and where it sits, page background colour at that band, ratio/crop, mood in one sentence, and what must not appear (face at crop edge, hard horizon through headline, bright corner under text).

**Prompt.** `--asset aster-home-hero --delta "empty calm space across the left third for a headline, light and subject on the right, no text, no interface"`. Generated text is imitation lettering at wrong size and cannot be edited; exclude it and set real copy in the page.

**Size/grid.** 16:9 composed in prompt, generated wider, cropped to ratio/band. One asset per breakpoint only when the crop shows something different, never just different pixels.

**Background.** `opaque`; a transparent hole in a hero shows page colour through it and reads as missing.

**Gates.** `asset_report.py assets/web/aster-home_1600x900.png --expect-size 1600x900 --max-colors 64`. Pass: exact size, no checkerboard, colour cap for surface weight. Eye checks named as eye checks: focal point inside crop and outside safe zone, mid-tone not running through headline band, copy colour separates from every area it covers.

**Failures.** Crop cuts subject/focal point → re-crop on focal point or regenerate with subject away from crop edges. Copy unreadable over part → fix delta safe zone first, type colour second, image last. Reads as photo of a real screen → relabel illustration and report; page must not imply capture. Different at each breakpoint → one crop per layout band; do not generate a second hero per width.

## Social and OG card

**Brief.** Destination and current ratio/pixels, headline band, required logo/mark and where, plate colour, smallest feed viewing size.

**Prompt.** `--asset aster-og-card --delta "the mark in the lower left, a calm band across the upper third for the title, no text, 1.91 by 1, paper colour as plate"`. The mark is a placed file in the project, not redrawn in the render unless a brand delta approved that use (`references/brand-assets.md`).

**Size/grid.** Ratio in delta, crop makes it exact, destination spec supplies pixels. Generate at the largest size the destination renders, not feed thumbnail size, so detail survives. For 1200×630 keep the critical content inside a ~1000×500 safe area.

**Background.** `opaque` with plate colour from palette so a transparent corner never shows the feed background.

**Gates.** `asset_report.py assets/web/aster-og_1200x628.png --expect-size 1200x628 --max-colors 64` and `contact_sheet.py` across web set (`--cell 240 --columns 3`). Pass: exact size/ratio, colour cap, one campaign look on the sheet. Eye checks: title band clear in the platform's actual crop, mark inside safe area not under platform overlay.

**Failures.** Platform crops headline away → safe zone mismatch; move band inside platform centre crop and regenerate. Unreadable as thumbnail → fewer elements, one focal point, judged at thumbnail size. Three cards three moods → one approved card first, rest deltas on it (same palette roles, light direction).

## Article illustration

**Brief.** Article subject in one sentence, placement (full width, inline, floated), ratio, opaque or cut-out, tone. State metaphor as objects: models render nouns, not intentions.

**Prompt.** `--asset aster-article-reading --delta "a single open book seen from above with one lamp beside it, no people, no text, calm, the left column of the frame empty"`. One subject, one light, explicit empty area for the column beside it.

**Size/grid.** Column ratio, cropped from wider generation; floated = cut-out with transparent ground, full-width = opaque.

**Background.** `opaque` for full-width band; `native_alpha` or `chroma_key` + `key_to_alpha.py` for cut-out. A cut-out on a white square is invisible on white and wrong on dark.

**Gates.** `asset_report.py assets/web/aster-article_1200x800.png --expect-size 1200x800 --max-colors 64`; add `--require-alpha` for cut-out. Eye checks named as such: illustration reads at column width before 1:1; light direction matches other page images.

**Failures.** Reads as stock photo → style lock ignored; restate render kind/palette rule and regenerate from baseline. Metaphor arrives as literal wrong scene → name objects/count in delta; a mood word is not a brief. Cut-out edge has white/grey rim → key tolerance/despill (`references/alpha-and-formats.md`) or regenerate on flatter key.
