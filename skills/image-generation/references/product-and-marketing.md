# Product and marketing images

Read for images of a thing rather than a world — product shots, mockups, ad creatives, store imagery — where the picture must look believable as a product and honest enough that nobody mistakes it for a photograph of the real one. Record with `asset_manifest.py record` (no `--require-alpha` unless cut-out) and no forced optimization.

## Shared recipe

- The product is a `subjects[]` entry with `kind: product`: `brief` names object, form and finish; `materials` lists what it is made of in renderable words ("brushed aluminium", "matte black plastic", "frosted glass"); `identity_recap` is reused in every shot. Two products are two subjects; a product in a room is a third subject (`kind: scene`).
- **One change per iteration**: a baseline plus one delta each — surface, then light, then camera, never all three in one run. Three variables in one image is three images you cannot compare.
- **Honesty rule owned here**: a render is never presented as a photograph of a real product. It is a design illustration of a product that may not exist yet; never caption it as photographed, never use it as evidence of a delivered unit, and label it as a rendering in stores/catalogues where the destination allows. Report line: *Generated render, not a photograph of the real product.*
- Surfaces are `background: opaque`. Only a cut-out pack shot uses `native_alpha` or `chroma_key` + key-out (`references/alpha-and-formats.md`).

**Believability is setup, not a style word** — decide and prompt these four:

| Decision | What it prevents |
| --- | --- |
| Light direction | One source, stated ("top-left" or degrees) matching `style.lighting_direction`; two unranked lights read as a diagram |
| Surface | What the object stands on, its material/colour; floating on grey void reads as catalogue cut-out |
| Shadow | One contact shadow in the light's direction, soft edge; missing = pasted, two directions = impossible |
| Camera | Lens feeling and height ("eye level, 50 mm equivalent, no wide-angle distortion"); a wide lens bends straight edges |

## Product shot

**Brief.** Product, shot purpose (hero, detail, scale, packaging), surface and light from setup, framing (full/crop/three-quarter), destination ratio, and what the object must not gain (logo it lacks, wrong port, colour not sold).

**Prompt.** `--asset aster-desk-lamp --delta "on a pale oak surface, one soft light from top-left, one contact shadow to the right, eye level, no props, no text"`. Materials/surface do the work: "matte black metal" and "pale oak" give something to shade; "premium" gives nothing.

**Size/grid.** One ratio per placement, generated wider and cropped on the object; exact pixels are the destination's.

**Background.** `opaque` with surface filling frame. A transparent pack shot is a separate file, never this file with the surface removed.

**Gates.** `asset_report.py art/staging/aster-desk-lamp_shot.png --expect-size 1440x1080 --max-colors 64`. Pass: exact size, no checkerboard, colour cap for surface weight. Eye checks named as eye checks: object physically possible (parts attach, nothing floats, shadow agrees with light, reflections agree with light/each other, surface meets object), no script tests geometry/lighting.

**Failures.** Object pasted on → restate contact shadow and light in one delta. Straight edges bent → "50 mm equivalent, eye level, no distortion"; regenerate. Part doesn't attach → name joints ("one seam under the shade, arm fixed to base"); never retouch into place and call it generated. Logo/port gained → add exclusion nouns; don't invent product features. Reads as stock photo of another product → use bible `materials`/palette and anchor one distinctive detail from brief.

## Mockup

**Brief.** Real surface represented (device, package, shelf, page), what is placed and at what scale, ratio, and whether placed content is real (approved export) or illustrative.

**Prompt.** Generate the setting, not content: `--delta "a matte grey device lying on a pale desk, the screen off, one light from upper left, no interface on the screen"`. Project composites the real export onto screen/print with its own step. A generated interface on a generated screen ships nothing.

**Size/grid.** Placement ratio; keep screen/print area clear and geometrically plausible — state corners in delta ("rectangular screen, square corners, filling three quarters of the face") so the placement lands.

**Background.** `opaque` with setting; transparent device cut-out only when project composites it onto its own surface.

**Gates.** Setting passes shot gate; after compositing, eye checks: content in perspective with device, edges don't glow/blur against screen, reflection matches light. No script checks perspective; report says composite judged by eye and by whom.

**Failures.** Content sits like a sticker → perspective/scale mismatch: project compositing fix, not regeneration. Generated screen already has UI → regenerate "screen off, no interface". Impossible device → name construction in brief and regenerate.

## Ad creative and store image

Campaign, ad and social-creative strategy (brief, psychology, platform specs, testing) lives in `marketing-and-campaigns.md`. Store and placement imagery stays here: one creative per placement ratio cropped from a wider generation with the copy zone protected; copy and logos are placed by the project (generated lettering is a drawing of letters; a generated logo is a second mark — `references/brand-assets.md`); store imagery follows the current store spec; a generated image of an interface is an illustration, never a screenshot of the app. Gates: `asset_report.py ... --expect-size <placement>` plus `contact_sheet.py` over baseline + single-delta variations; copy zone clear at shipping size; the same product, angle and palette across placements.
