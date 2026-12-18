# Stills for video

Read when: a beat needs a generated still (background, hero image, illustration, conceptual scene,
product/story frame) before the timeline or HTML composition. This is the video-owned guide: it
directs the frame for the video first and names the tool where it lives. Standalone raster assets
that are not video frames (app icon, favicon, logo mark, standalone illustration) belong to the
`image-generation` skill and its art-bible rules.

## The tool and the route

- `image_generate` is a codemode tool of this package, beside `video_assets` and `video_compose`:
  call `tools.image_generate({ prompt, saveDir?, ... })` from a codemode script.
- It has no provider, model, aspect, count or quality parameter. The provider and model are the
  ones `/image-generation` selected (the ChatGPT subscription `codex`, `openai`, `google`,
  `openrouter`, or an installed local model); a call cannot pick another.
- Parameters:
  - `prompt` verbatim, up to 32,000 characters.
  - `saveDir`: optional absolute/relative directory; omit it to save under Pi's generated-images
    directory. The saved path is absolute and the original is never overwritten.
  - `background`: `transparent`, `opaque` or `auto` (default `auto`). `transparent` works only on a
    route with native alpha (the ChatGPT subscription or the `openai` wire) and only with `png` or
    `webp`; elsewhere it is refused before anything is sent and the remedy is a flat key colour
    (default `#FF00FF`) plus the image skill's `scripts/key_to_alpha.py`.
  - `outputFormat`: `png` (default), `jpeg` or `webp`. Only the ChatGPT subscription and the
    `openai` wire choose a non-png format; other routes return png and refuse another request.
  - `referencedImagePaths`: up to 5 local png/jpeg/webp images, ≤20 MiB each and ≤50 MiB together,
    for editing, restyling, extending or subject/style reference. Only the ChatGPT subscription,
    the `openai` images wire and an openrouter model that accepts image input read them; other
    routes refuse before sending. Pass them only when the person gave you those images or an earlier
    approved still.
  - `seed` (0–4294967295) and `size` (`<width>x<height>`, one of the local model's sizes): local
    models only. A hosted route ignores them and says so; the same prompt/seed/size reproduces on a
    local model, nothing else promises reproducibility.
- After generation, open the image and look at it (the gate says: open every image). Then bring it
  into the production with `video_assets({ operation: "file_import", slug, path })`; `file_import`
  answers its `fit:` verdict against the plan frame and records digest/name/size with no licence
  claim.
- Reading this reference opens the `image_generate` gate for video work; the image skill's gate
  stays a valid alternative read.

## Plan shots before generating

- From `script.json` and the scene list, write one line per still: beat id, what single idea it
  carries, frame shape, where the subject sits, where text/captions will sit, and whether the
  still will move (Ken Burns/zoom/pan) or stay static.
- Generate only stills the edit needs. Prefer the other sources where they fit: real captures for
  real product/UI (`file_import`), stock clips for live footage, Wan clips for one hero beat with
  motion, HyperFrames HTML for typography/diagrams/charts and anything that must be exact text.
- Every generated still is a frozen frame of a shot, not a poster: one idea, one subject/action,
  readable silhouette at thumbnail size.

## Frame composition for video

- **Shape follows the production:** 16:9 (1920x1080), 9:16 (1080x1920), 1:1 (1080x1080), 4:5
  (1080x1350) or 21:9 (2560x1080). Generate at the frame ratio or slightly wider for a planned pan;
  for zoom/pan bring ~2× the target frame pixels.
- **Safe areas for captions and titles** (put the subject and key detail outside them):
  - 16:9 / 21:9: keep the bottom ~10% calm for captions; in this package's default split layout the
    action lives on the right and the left ~55–60% stays dark/calm for the text panel.
  - 9:16: bottom ~20–25% (platform UI + captions) and top ~10–12% stay clear of detail.
  - 1:1 / 4:5: bottom ~18–20%, sides ~6–8%.
- **Crop-safe centre:** landmarks of faces/products stay inside the middle ~90%; a later crop,
  pan or crossfade never amputates them.
- **Lead room and headroom:** leave space where a subject looks or moves; leave a little extra
  above for a zoom-in and room in the travel direction for a pan.
- **Calm where text goes:** low-contrast, uncluttered area behind any planned title/caption
  plate; never a busy or bright face/detail there.
- **Light and depth:** one clear light direction, a readable foreground/subject/background split;
  a dark or soft background is easier to composite text over.
- **No baked words:** say no text, no letters, no logos, no signs, no UI copy, no watermark. Real
  UI comes from a real screenshot capture, never from generation. Text in the video is added in
  compose/HTML so localization and contrast checks work.
- **No motion claims:** a still prompt describes one frozen moment; camera moves and Ken Burns
  belong to the timeline/HTML (`motion`, CSS transforms), never to the still prompt.

## Cross-scene consistency

- **One style line reused verbatim** across every generated still of the piece: medium/rendering
  style, palette (3–5 named colours or hex values), lighting, lens/camera feel, level of detail,
  texture. Change only the per-shot delta (subject/action) — keep the rest byte-identical.
- **Characters/products:** write a fixed identity block (age range, build, hair, wardrobe,
  distinguishing marks, palette) and repeat it verbatim in each prompt. Names or "same character"
  carry nothing; the visible attributes do.
- **References by role:** when using `referencedImagePaths`, state each image's role in the prompt —
  *style reference*, *subject/character reference* or *edit target* — and what must stay invariant
  ("keep the same character, palette and framing; change only the action"). One approved hero
  portrait/hero still is the anchor for a recurring character or product; generate variants as edits
  of that anchor rather than fresh generations.
- **Continuity notes per scene:** screen direction, time of day, light direction, wardrobe, product
  state, palette, lens — repeat them in every prompt of the sequence so adjacent shots match.
- **Seed is not a consistency tool:** seeds exist only on local models and do not transfer across
  routes; reference images plus the fixed style/identity block are the consistency mechanism.
- **One model family per sequence:** mixing providers mid-piece changes the look; if a route fails
  or is refused, report it/ask instead of silently switching mid-sequence.

## Prompt structure

Write the prompt in this order; concrete nouns beat mood adjectives:

1. **Use and frame:** what the frame is for and its shape ("wide editorial still used as a 16:9 video
   background, 1920x1080, subject on the right third, dark calm left half for a title").
2. **Subject and state:** one subject, one visible action/state (a person doing one thing, a product
   sitting one way, a landscape at one moment).
3. **Environment and layout:** setting, spatial relation of subject to frame and negative space.
4. **Style and medium:** illustration/3D/clay/painterly/photographic, palette, texture.
5. **Light and mood:** direction, quality (soft/hard), time of day, mood word backed by visible cues.
6. **Camera/rendering:** angle, height, lens/framing feel, depth of field.
7. **Constraints:** no text/letters/logos/signs/watermarks/UI copy, no extra people/limbs/hands,
   no real likeness or trademark, no busy detail in the calm/safe areas, exact ratio again.

Typical length 80–160 words. For edits: "Edit this image: keep <invariants>; change only <one
delta>." Iterate against the approved baseline with one clause changed per take.

## Quality loop and gates

- **Look first:** open the image before importing it. Check the idea reads, subject sits in the
  planned area, safe zones stay calm, no baked text/logo/watermark, no likeness/trademark, no
  deformities (hands/eyes/limbs), resolution ≥ frame pixels (2× for motion), and consistency with
  the previous approved still.
- **Baseline and takes:** keep the approved still as baseline; one change per iteration; max 3
  takes per shot, then ask the person; never overwrite the approved baseline.
- **Traceability:** record prompt + seed/size (local) + reference paths only when the piece must be
  reproduced/edited/project ([reproducibility.md](reproducibility.md)).
- **No invented provenance:** generated stills are not stock and claim no licence/author; import
  through `file_import` so `assets.json` records them as supplied. Real captures stay real captures.

| What you see | Fix in the next take |
| --- | --- |
| Baked text, signs, UI copy, watermark | Add the no-text/logo negatives; remove words from the prompt; hold lip/board areas generic; move that text to compose/HTML |
| Subject under where captions/title go | Move subject to the named third; restate the calm/empty area with its shape and tone |
| Busy or bright background behind text | Ask for a dark soft gradient / uncluttered wall / shallow depth; place detail on the other side |
| Character looks different from the previous still | Repeat the identity block verbatim, attach the approved anchor as subject reference, state invariants, change one thing |
| Wrong shape or tight crop | Restate the exact ratio and framing; regenerate at the frame ratio; add headroom/crop-safe centre |
| Low resolution or soft upscale | Generate larger (local `size`/ratio); bring ~2× for motion; drop motion if the source cannot reach frame pixels |
| Extra people, limbs, hands, faces | One subject only, simpler pose, fewer props; restate constraints |
| Style drifts between scenes | Reuse the style line verbatim; one model family; use the approved still as style reference |
| Photo-real result where the piece is illustration (or the reverse) | Lead the prompt with the medium and one reference named as style reference |
| Refusal naming key/route/format/transparent | Fix the route in `/image-generation` or drop the unsupported option; never switch provider silently to bypass a refusal |

## When not to generate

- Real product or app UI: take a real capture (`file_import`), never a generated interface pretending
  to be the product.
- Exact diagrams, charts, code, numbers, titles: draw them in HyperFrames HTML or a diagram tool so
  text stays sharp, editable and localizable.
- A real place/person/brand: use own cleared footage, stock, or a described fictional subject;
  never generate a real likeness, trademark or endorsement ([rights and disclosure in
  visuals-and-stills.md](visuals-and-stills.md)).
- A beat that needs true motion (hero action, camera travel): plan a Wan clip or stock clip instead.
- A shot already covered by an approved capture or a better stock still: don't spend generation on it.
