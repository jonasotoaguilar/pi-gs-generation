# Brand and logo: discovery to mark concepts

Read when a brand, product or project gets a brand mark or logo FROM SCRATCH: brand discovery, mark-type directions, black-and-white symbol concepts. Raster production of an ALREADY approved mark (slots, favicons, lockups, colour variants) is `brand-assets.md`. This package outputs rasters: exact vector geometry, optical correction and clean type belong to a design/source workflow.

## Brand intake (one message, ≤6 questions)

1. What is it? Name and exact spelling, one-sentence offer, stage.
2. Who is it for? Audience and where they will see it first.
3. What should it feel like? 3 adjectives + one competitor or anti-reference + category clichés to avoid.
4. What should the mark say? Metaphor/symbol/initials, or "you propose"; must-haves and hard avoids.
5. Where does it live? Header, app icon/favicon (16–32 px test), social avatar, README, print; transparent or opaque.
6. Scope? Exploration only / usable raster concepts / production identity needing vector source.

Missing answers: state 1–2 assumptions and continue; never guess transparency. Thin or generic request → offer the direction alternatives below before generating.

## Brand brief (8 fields, existing art-bible — no new schema)

| Field | Lands in the art bible |
| --- | --- |
| name (verbatim spelling) | `subjects[].brief` (`kind: "brand"`) |
| offer (one sentence) | `concept.pitch` |
| audience | `concept.pitch` / notes |
| adjectives[3] | `concept.tone`, `style.mood` |
| positioning / differentiator | `concept.pillars`, `reference_works` |
| mark_type | `subjects[].brief`, `locks.style_lock` |
| metaphor / symbol | `subjects[].brief`, `locks.exclude` |
| palette roles + usage + avoid | `style.palette`, `locks.exclude` |

The required `style` fields (`art_direction`, `medium`, `composition`, `detail_level`, palette, lighting, shading, shape, line) still apply; `render` is `"flat"` for a flat-vector look (a raster, never `vector`).

## Mark types

| Type | What it is | Best for | Main risk |
| --- | --- | --- | --- |
| Wordmark | Name as styled lettering | Short distinctive names | Weak type looks generic; image models fail lettering |
| Lettermark / monogram | Initials | Long names, small spaces | Generic stock initials |
| Pictorial | Recognizable symbol | Clear product or metaphor | Literal, cliché |
| Abstract | Non-literal geometry | Broad or tech brands | Meaningless, resembles existing marks |
| Emblem / badge | Mark + text enclosed | Heritage, badges | Poor at small sizes |
| Mascot | Character | Playful, community brands | Inconsistent across poses |
| Combination | Symbol + wordmark | Most small brands; symbol alone in small slots | Needs lockup rules |

Stylistic approaches: minimalist/geometric, negative space, monoline, flat, vintage/retro, gradient, 3D/dimensional, hand-drawn/calligraphic, sticker/emblem.

## Trend note (evidence, not fashion)

Simplification means removing literal clutter while keeping ONE recognizable silhouette — not adding trend effects. Docker's Nov 2026 refresh (agency Motto) is the current example: a simpler rounded Moby without containers and a lighter lowercase wordmark; other 2026 refreshes (Stack Overflow, BrickLink) follow the same logic. Gradients, glows or 3D never rescue a weak form; the brief decides, the trend only informs.

## What makes a logo work

- Simple, unified (Gestalt), clear hierarchy, appropriate, distinctive against the category, timeless, scalable to 16 px, works in one colour and reversed.
- Build black-and-white first: if it fails monochrome, colour will not save it.
- Construction (source/vector work, not raster): one idea, grid and geometry with optical corrections, clear space measured from a mark element, minimum sizes, variants (primary, horizontal, stacked, symbol-only, wordmark-only; full-colour, one-colour, reversed, black, white) and misuse rules.
- Antipatterns: literal clip-art, category clichés (blue arrows, globes, beans), stock-font initials, more than 3 colours without reason, gradients/shadows hiding a weak form, hairlines under ~1/48 of the mark, text drawn by image models, near-miss angles, marks resembling existing logos.

## Direction alternatives round (3–4 options)

When the person gives freedom or the brief has several valid readings, offer 3–4 named directions before generating: mark type + metaphor + signature + best use + trade-off. Example:

| Option | Type / style | Signature | Trade-off |
| --- | --- | --- | --- |
| A | Abstract geometric | Few shapes, works at 16 px | Less literal story |
| B | Pictorial / negative space | Memorable metaphor | Cliché risk |
| C | Lettermark / monogram | Strong for long names | Type set in source |
| D | Combination / emblem | Name + symbol together | Needs lockups; text not generated |

## Mark concept recipe (raster limits)

1. **Symbol only**: never generate lettering or wordmarks — letters distort and restyle between calls; the wordmark is set in project/source.
2. **Black and white first**, `render: "flat"`, one symbol per concept; `background` from the transparency answer (`native_alpha` on codex/openai; otherwise `chroma_key` + `key_to_alpha.py`; opaque plate when asked).
3. 1024 px master, mark centred with generous margin; hosted routes ignore `seed`/`size` (no reproducibility promise).
4. `contact_sheet.py` over the 3–4 concepts, cull, then refine the chosen one with one-delta iterations against the approved baseline.
5. Only after approval: palette, applications and the small brand kit.

## Identity system (small brand kit)

- Approved mark + variants: one approved file per visual; every slot comes from it (`brand-assets.md`).
- Colour: 1 primary, 1–3 secondary, neutrals, optional accent; roles + HEX; WCAG contrast 4.5:1 text / 3:1 large and UI; never colour alone.
- Typography: display + body, 5–8 step scale, weights, fallbacks, licence note; type is set in project, never generated.
- Imagery direction: subject, light, colour treatment, illustration style, what to reject (`styles-and-direction.md`).
- Iconography: filled/outline, 16/24 px grid, stroke/radius rules (`icon-families.md`).
- Layout: grid, margins, copy-safe zones (`web-assets.md`, `marketing-and-campaigns.md`).
- Applications as their own `subjects[]` sharing `identity_recap`/palette: favicon/app icon/avatar, social avatar, OG card, hero/campaign key visual.

## Raster, vector and legal

- Outputs are PNG/JPEG/WebP rasters, not SVG paths. Exact geometry, equal stroke weight, clear space, pixel-exact 16 px favicon and monochrome reversal need a vector/source workflow.
- No trademark search or clearance here: check availability with a professional before adopting a mark.
- AI-generated output copyright is uncertain (human authorship); font licences must cover logo use; likeness/right of publicity applies to real people; never claim exclusivity or clearance.
- See also: approved-mark slots → `brand-assets.md`; campaigns → `marketing-and-campaigns.md`; style vocabulary → `styles-and-direction.md`; weight/format → `optimization.md`.
