# Styles, art direction, and brand direction

Read during intake/direction before the art bible: supplies `style.art_direction`, `locks.style_lock` vocabulary, family defaults and questions. Outputs are rasters; "vector look" is raster flat-vector imitation, not geometry. Brand from scratch or logo discovery → `brand-and-logo.md`; campaigns/ads/social → `marketing-and-campaigns.md`.

## Style taxonomy (25)

| Style | Signature | Best fit | Vocabulary |
| --- | --- | --- | --- |
| Photorealistic | Natural light, lens depth | Product | photorealistic, natural light |
| Cinematic photo | Motivated light, grade | Key art | cinematic still, key light, grade |
| 3D render (Pixar-like) | Rounded CG, soft GI | Mascot | 3D render, stylized CG, soft GI |
| Isometric 3D | Orthographic grid, tiles | Game map | isometric, orthographic, tile grid |
| Low poly | Faceted flat planes | Game world | low poly, flat-shaded facets |
| Flat vector look (raster) | Solid fills, clean | UI/web | flat vector look, solid fills |
| Minimal line icon | Monoline, open space | UI icon | monoline, uniform stroke, round caps |
| Glyph/solid icon | Filled silhouette, negative space | App icon | solid glyph, silhouette, 16 px |
| Cartoon | Exaggerated, bouncy | Sticker | cartoon, exaggerated, clean outline |
| Comic / bande dessinée | Inked contour, halftone | Strip | comic panel, inked contour, halftone |
| Anime/manga (+chibi) | Clean lines, cel; chibi 2–3 heads | Avatar | anime, cel shading; chibi |
| Pixel art (8/16/32-bit) | Grid pixels, limited palette | Game sprite | pixel art, 16-bit, 1 px grid |
| Voxel | Cuboid 3D grid, stepped | Game prop | voxel, cube grid, stepped silhouette |
| Watercolor | Washes, paper grain | Editorial | watercolor, wet-on-wet, paper grain |
| Ink brush (sumi-e) | Expressive strokes, ink | Poster | sumi-e, expressive strokes, bleed |
| Oil painting | Impasto, glazing | Key art | oil painting, impasto, glazing |
| Gouache | Opaque matte, crisp | Children's | gouache, matte paint, flat shape |
| Storybook / children's | Warm, rounded, gentle | Picture book | storybook, warm palette, rounded |
| Retro/vintage poster | Spot colours, grain | Campaign | vintage poster, spot colours, grain |
| Risograph / print | Misregistered inks, grain | Indie | risograph, spot inks, visible grain |
| Art deco | Symmetry, stepped, metallic | Luxury | art deco, symmetry, stepped, gold |
| Cyberpunk / neon | Night contrast, neon rim | Music | cyberpunk, neon rim, wet reflections |
| Dark fantasy | Grim, heavy, worn | Cover | dark fantasy, grim palette, low-key |
| Sticker / emoji | Thick outline, flat fill | Chat sticker | die-cut sticker, thick outline |
| Claymation | Matte clay, fingerprints | Mascot | claymation, matte clay, fingerprint |

Short forms: **paper-cut** (layered card); **double exposure** (two images in silhouette); **blueprint/technical** (single-colour lines, measurement marks, orthographic, no shading); **genre/mood overlay** (one modifier: cozy, noir, solarpunk, gothic; one style + overlay).

## Art-direction dimensions

| Dimension | Decide | Vocabulary |
| --- | --- | --- |
| Subject/focal | One read | single subject, one action |
| Composition | Placement, crop | centred, rule of thirds, left empty |
| Camera | View, lens, angle | eye level, 50 mm, orthographic |
| Lighting | Direction, quality | top-left key, low-key, rim |
| Palette harmony | Roles, 70/20/10 | complementary/analogous/triadic |
| Medium | Raster surface | flat, pixel, gouache, cinematic |
| Texture | Grain | smooth, paper, dither, clay |
| Line | Contour, caps | 1 px contour, 2 px monoline, round caps |
| Shape | Geometry | rounded, blocky, angular, organic |
| Mood | Feeling | calm, hopeful, eerie, energetic |
| Era | Period cues, no copying | 1970s print, mid-century, 16-bit |
| Detail | Ship size | minimal, simple, moderate, detailed |
| Ratio | Ratio, cell | 1:1, 16:9, 1.91:1, 24 px grid |
| Background | Alpha mode | cut-out, key, opaque plate |
| Materials | Made of | aluminium, matte clay, wet stone |

## Per-asset-family defaults

| Family | Default | Size / ratio | Background / gate |
| --- | --- | --- | --- |
| App/brand icon | Bold mark, legible 16–32 px, centred 2/3 | 1024 master; slots per spec | Opaque unless alpha; 1x strip |
| Favicon | Same mark simplified, contrast 16 px | Destination ICO/PNG | Alpha if allowed; no baked mask |
| Logo mark | Raster mark; geometry/type in source | 1024 + crops | Transparent; `render: flat` |
| OG card | Plate, title band, mark in crop | 1200x630, ~1000x500 safe | Opaque; exact crop |
| Hero | Low-detail copy zone, subject opposite | 16:9; layout px | Opaque; contrast eye-check |
| Product shot | Surface, one light, contact shadow | Destination ratio | Opaque; never claim photo |
| Key visual | Fixed mark/palette/mood; movable crop/copy | Campaign ratios | Opaque; label illustration |
| Game art | Pixel-true/painted; one silhouette/light | Cell 8–64 px | Alpha sprite, opaque tile; seam/pivot/palette |
| Story/book | One action, consistent cast | Page/panel ratio | Opaque; blocks + approved ref |
| Sticker | Thick outline, flat fill, die-cut | Square | Transparent cut-out; measured alpha |

## Brand and marketing rules

- **Identity**: one mark + palette roles; each variation is a delta on baseline.
- **Logo/mark/icon**: logo = lockup (mark+type), mark = symbol, icon = small application. Raster mark/icon only; set type in project; geometry goes to design logo workflow.
- **Key visual**: fix mark/palette/light/mood; vary crop, product or copy zone only.
- **Do**: name type, state surface/light, leave copy space. **Don't**: bake text/logos/UI/watermarks or redraw marks.
- **Accessibility**: text contrast 4.5:1 (3:1 large/graphics/UI); subject outside copy zone; alt text gives purpose, not prompt; never colour alone.
- **Legal**: AI images may lack copyright authorship — promise no ownership; never imitate trademarks, brands, celebrities, real likeness or named artists/studios (describe properties); flag likeness.

## Intake question bank

Ask 3–5 pixel-changing questions in one message; give options/defaults when thin.

1. **Purpose/audience**: where used, who sees it? (icon, favicon, hero, store, sticker)
2. **Subject/action/focal**: main subject, action, first read?
3. **Usage/technical**: size/ratio, format, transparent/opaque background when it applies? Never guess transparency for icon/logo/web cut-out.
4. **Style/direction**: which direction fits, or choose?
5. **Must-haves/avoid**: colours, mark, text space, props, bans?

Worked "dog icon": purpose (pet app/favicon/sticker?); usage (512 master + 16–32 px slots, png, transparent?); subject (head/body, breed, collar?); direction (below); avoid (text, bg, gradients?).

## Alternatives menu template

When several interpretations fit, offer 3–4 options (name, signature, best use) before generating. Worked "dog icon":

| Option | Visual signature | Best use |
| --- | --- | --- |
| A. Minimal line icon | 2 px monoline dog head, folded ear | App UI, toolbar, favicon |
| B. Flat vector look (raster) | Rounded shapes, two flat tones + collar | Brand page, onboarding |
| C. Cartoon puppy | Bouncy head, big eyes, thick outline | Mascot, kids app |
| D. 3D clay / Pixar-like | Rounded CG head, studio light | App icon, hero, store |

If given freedom ("you choose"), state chosen option and assumptions in one line.
