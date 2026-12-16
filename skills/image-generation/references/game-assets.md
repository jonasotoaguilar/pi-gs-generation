# Game assets

Read after the kind is named and the art bible validates. This file holds the eight game-kind recipes; other kinds live in their own references (`brand-assets.md`, `web-assets.md`, `icon-families.md`, `product-and-marketing.md`, `illustration-and-story.md`).

## Shared recipe

1. `art_bible.py prompt --asset <id> --delta "<one clause>"` composes eight fixed blocks: USE CASE, ASSET, VIEW, STYLE LOCK, SUBJECT, LOCKS, DELTA, EXCLUDE. Style lock and exclusion list are copied byte for byte from `locks`; USE CASE from `concept`; LOCKS from `technical` and `animation`.
2. Vary only ASSET, VIEW, SUBJECT (by id) and DELTA. If a locked block needs editing to make a run work, the bible is wrong — stop and take it to the person.
3. Generate one approved hero first, verify by eye against the bible, then produce the set; every asset records its own recipe.
4. The bible carries `characters[]`, `environments[]` and `subjects[]`. An object that is its own subject — a prop with its own palette, icon, UI element, effect — gets its own `subjects[]` entry (`kind: product` or `scene`) and is composed with `--asset <subject-id>`. The host-environment route (`--asset <environment-id>`) is only for a prop whose palette and light genuinely belong to that place, with a delta naming the object, its size and view; the measured gates keep it on spec.
5. `size` and `seed` are local-only and ignored on hosted routes (`ignored:` line); the tool has **no steps parameter** (the local model catalog decides steps, never pass `--steps`). Hosted routes return whatever they return; reach pixel sizes by regridding afterwards (`pixel_normalize.py`), never by asking.

## 1. Character sprite and turnaround

**Brief.** Character id, views from `required_views`, final logical size (e.g. 32x32/64x64), pivot (`pivots.character`), whether this is the family hero, and game scale (e.g. "16 px tall on a 320x180 screen").

**Prompt.** `--asset <character-id>`; one call per view (VIEW comes from `required_views`), never one wide image of three views. DELTA carries pose/facing/frame ("standing, facing right, full body, no cropping, lantern arm away from body"). `identity_recap` must not be reworded between views.

**Size/grid.** Decide logical size first, generate much larger, regrid: `pixel_normalize.py art/staging/<file> --out assets/character/<id>_front.png --logical-size 32x32 --scale 4`. A model cannot place a pixel grid; judge silhouette, palette and light before regridding. Keep raw staging (regrid is lossy).

**Background.** Alpha required: `native_alpha` where available, else `chroma_key` with the project key (`references/alpha-and-formats.md`).

**Gates.** `asset_report.py assets/character/<id>_front.png --expect-size 32x32 --require-alpha --max-colors 16 --edge-touch forbid --pivot bottom-center` and the raw staging file with `--require-alpha`. Pass: exit 0, empty `problems`, exact size, real alpha, no checkerboard, palette cap, no edge touch, bottom-center pivot inside the cell. Turnarounds pass per view plus `contact_sheet.py assets/character/<id>_*.png --out art/staging/<id>_turnaround.png --cell 128`.

**Failures.** Unreadable silhouette → delta about shape/outline width, regenerate. Views differ → same `identity_recap`, one view/call, same palette roles. Edge cut → delta framing words ("full body, breathing room"); never crop to pass. Colours over cap → `pixel_normalize.py --palette` if composition right; regenerate if palette wrong. Opaque transparent request → `chroma_key` + `key_to_alpha.py`. Pivot failure with centred art → wrong cell; fix canvas.

## 2. Animation

**Brief.** Action from `animation.actions[]`, frame count, `loop_policy`, fps, camera directions, anchor, and one line of timing where the weight sits.

**Prompt.** One call per frame is honest: `--asset <character-id> --delta "walk cycle frame 3 of 6, contact pose, facing right, body 2 px lower than frame 2"`. A single strip then sliced is the cheap route (`--delta "one horizontal strip of 6 evenly spaced frames on a flat key colour, equal gaps, same character, same scale, walking right"`); it drifts because each redraw is uncontrolled, so use only for short fast actions and measure/align every frame. Drift fighters: locked blocks, same `identity_recap` verbatim, approved hero first, shared anchor. `size`/`seed` only help on local (no steps parameter anywhere).

**Size/grid.** One cell size for the action from `technical.canvas`; equal cells so the sheet slices and the anchor is shared. Generate larger and cut down.

**Background.** Alpha as a sprite; never a painted checkerboard (`asset_report.py` names it).

**Gates.**

```bash
python3 "$SKILL/scripts/sheet_tool.py" slice art/staging/<strip>.png --rows 1 --cols 6 --frames 6 --out-dir art/staging/<id>-walk-frames
python3 "$SKILL/scripts/sheet_tool.py" align art/staging/<id>-walk-frames/*.png --anchor bottom-center --out-dir art/staging/<id>-walk-aligned
python3 "$SKILL/scripts/sheet_tool.py" loop-check art/staging/<id>-walk-aligned/*.png --max-ratio 1.5
python3 "$SKILL/scripts/sheet_tool.py" pack art/staging/<id>-walk-aligned/*.png \
  --name <id>-walk --clip walk --duration-ms 100 --loop-policy cycle --anchor bottom-center --out-dir assets/character
```

Pass: `slice` produced exact `--frames`; `align` wrote one shared canvas per frame; `loop-check` exit 0 (seam last→first ≤ 1.5× average frame delta); `pack` wrote `<name>.png` + `<name>.sheet.json` with matching `frames`, `anchor`, `cell`, `clips{walk:{frames,duration_ms,loop_policy}}`. `duration_ms` is one frame (10 fps = 100 ms). A `oneshot` action skips `loop-check`: compare frames for drift with `contact_sheet.py` and report the skip reason.

**Failures.** Frames are different characters → one call/frame, same recap/palette, then `align`. Feet/lantern move → shared `align --anchor bottom-center`, never crop per frame. Loop jumps → fix closing frame delta or `--loop-policy pingpong`. `loop-check` over cap twice → redesign key poses/timing in bible. Frame count wrong → slice explicit `--rows/--cols/--frames` or drop strip. Cells differ → regenerate on one canvas (`pack` pads, never rescales).

## 3. Props, items and icons

**Brief.** Object in one noun phrase, gameplay read at final size, cell (8x8/16x16/24x24), view (usually three-quarter or straight-on icon read), family rule ("all consumables are round-capped bottles with coloured liquid").

**Prompt.** Prefer the object's own `subjects[]` id; otherwise host environment id, with DELTA naming one object, material and read: `--delta "the only subject is one 16x16 brass key seen straight on, thick bow, readable at 16 px, no background apart from the flat key colour"`. Never invent props outside a bible entry.

**Size/grid.** Generate large, regrid, quantise: `pixel_normalize.py ... --logical-size 16x16 --colors 8 --binary-alpha 128`. Icon set: one family, first approved is baseline, later icons are deltas on the same host/view words.

**Background.** Alpha (native or keyed). A sheet with grey behind cells is not a set of icons.

**Gates.** `asset_report.py assets/prop/key_iron.png --expect-size 16x16 --require-alpha --max-colors 8 --edge-touch forbid --pivot center` and `contact_sheet.py assets/prop/*.png --out art/staging/props.png --cell 96`. Pass: exit 0; family eye check: same light direction, outline weight, cell size, readable at 2x.

**Failures.** Unreadable at 16 px → fewer details, one shape, one accent in delta. Soft glow/shadow → lock bans it; if already banned, wrong render kind — change route not words. Key-colour fringe → see `references/alpha-and-formats.md`. Set drifts after fifth icon → baseline discipline: regenerate from approved first recipe, one delta each.

## 4. Tiles, tilesets and tilemaps

**Brief.** Tile size/grid from `environments[].tile_size` and `architecture.modular_kit`, material set per tile (floor, wall, edge, corner), camera (top-down/side-on/isometric), and whether plain fill, transition set or manual autotile.

**Prompt.** One material tile at a time: `--delta "one seamless 16x16 wet stone floor tile seen from directly above, texture continues past every edge, no border, no shadow at the edge"`. Transitions/autotile masks are topology: generate the material, cut masks in the project's tileset tool, or generate each edge variant as a delta. "A full autotile set" produces a picture of a set, not interchangeable tiles.

**Size/grid.** Exact cell: `--expect-size 16x16`; regrid with `pixel_normalize.py --logical-size 16x16`; never smooth-filter (pixels snap, never blend, or the tile stops tiling).

**Background.** Opaque for ground/wall fills (a hole shows the void); alpha for overlays, decals, path pieces.

**Gates.** `tile_check.py assets/tile/tower_floor_16.png --threshold 0.03 --proof art/staging/tower_floor_16_proof.png` and `asset_report.py ... --expect-size 16x16 --max-colors 8`. Pass: `tile_check` exit 0 (mean opposite-edge difference ≤ 0.03 and 3x3 proof shows no seam) plus exact size and palette; look at the proof — it shows all four edges, so a one-axis seam is caught.

**Failures.** Visible seam → regenerate with wrap sentence, or mirror-wrap in project tool and re-measure. Metric passes but eye sees grid → repetition: 2–4 approved variants per material shuffled in map; never rotate a directional-light tile. 17x16 cell → regrid exact cell and re-measure. Autotile edges don't meet → hand-build 16/47-tile masks from one approved material. Palette drift → one palette subset, `pixel_normalize.py --palette` whole set.

## 5. Environments and parallax backgrounds

**Brief.** `environments[]` entry, `layers` back-to-front, screen/region logical size, horizon line, gameplay-safe zone, whether a layer repeats horizontally.

**Prompt.** `--asset <environment-id>` with one DELTA per layer: `--delta "the far wall layer only, no floor, no character, horizon two thirds up, repeating seamlessly to left and right"`. One image per layer; a whole scene cannot be split into layers without inventing content at the cut.

**Size/grid.** Largest asset in the project; grid generous (one logical pixel may be 4 screen pixels), regrid to exact repeat width. A layer 3 px off repeat width shows a seam every screen.

**Background.** Opaque; nothing exists behind the back layer, and a transparent sky shows the engine clear colour.

**Gates.** `asset_report.py assets/environment/tower-hall_far.png --expect-size 320x180 --max-colors 24`; for `repeat_x`, `tile_check.py ... --threshold 0.03`. Pass: exact size, palette cap, horizontal repeat proof. Depth order, horizon continuity and safe zone are eye checks on a composite; view the composite before showing.

**Failures.** Layers don't line up → crop to exact repeat width and re-measure. Horizon jumps → one horizon number in bible; regenerate offending layer, never nudge in editor. Gameplay unreadable → darken far layer via palette and keep safe zone clear. Character/text leaks in → add noun to `locks.exclude` as bible change.

## 6. UI kits and HUD

**Brief.** Surfaces (panel, button states, bar frame, icon slot), nine-slice margins, content-safe area per panel, text colour and contrast target, screen resolution.

**Prompt.** Host environment id plus one surface/state: `--delta "one flat 48x16 button in its normal state, one pixel dark outline, no text, corners square, colour from the accent role"`. One surface per call; a generated "UI kit sheet" is a reference picture, not a deliverable.

**Size/grid.** Integer multiples of the nine-slice (16x16 corner needs ≥32x32 panel); stretchable middle flat and colour-uniform so slicing cannot smear; regrid before slicing.

**Background.** Alpha including inner frame hole: a panel with opaque middle cannot show the scene behind it. Nine-slice margins must be whole-pixel fully opaque or fully transparent, never semi-transparent.

**Gates.** `asset_report.py assets/ui/panel_plate.png --expect-size 48x32 --require-alpha --max-colors 6 --edge-touch allow` and `contact_sheet.py assets/ui/*.png --out art/staging/ui-kit.png --cell 144`. Pass: exact size, real alpha, palette, states readable side by side with same outline/light. `--edge-touch allow` is correct for frames reaching cell edges.

**Failures.** Sliced panel smears → middle not flat; regenerate "flat uniform middle, no texture, no gradient" or move margins outward. Unreadable text → contrast: pick palette role pair and re-measure. States drift → one baseline button, deltas on it. Semi-transparent frame edge → `pixel_normalize.py --binary-alpha 128`, check fringe share.

## 7. VFX and effects

**Brief.** What the effect communicates (impact/pickup/ambient), frame count/lifetime, engine blend (normal/additive), cell size, loops or plays once.

**Prompt.** Host environment id plus effect/phase: `--delta "one frame of a small dust puff, three-quarter view, light from top left, no ground, no character, flat key colour behind"`. Effects are the one kind where a generated strip is usually acceptable: abstract shapes diverge less than characters.

**Size/grid.** Cell size from animation entry; effect must not exceed its cell or the engine clips the flash. Regrid: a glow survives as a dithered ring, never a blur (soft edge fails fringe).

**Background.** Alpha. Additive blending sometimes needs a black background instead; decide in bible before generating and say it in report (manifest records measurement, not blend).

**Gates.**

```bash
python3 "$SKILL/scripts/sheet_tool.py" slice art/staging/<strip>.png --rows 1 --cols 4 --frames 4 --out-dir art/staging/<effect>-frames
python3 "$SKILL/scripts/asset_report.py" art/staging/<effect>-frames/<frame>.png --expect-size 16x16 --require-alpha --edge-touch forbid
python3 "$SKILL/scripts/sheet_tool.py" loop-check art/staging/<effect>-frames/*.png --max-ratio 2.0
```

Pass: frame count, cell size, real alpha per frame, seam ratio ≤ 2× motion baseline for loops; a one-shot effect is checked for identity drift, not closure.

**Failures.** Solid blob at 16 px → fewer larger shapes; delta names core shape and brightest pixel. Frames out of order → fix order in delta or reorder after slicing (order is data). Glow fills cell → reduce effect or grow cell. Additive looks rectangular → background baked; key it or regenerate on black if engine blend requires.

## 8. Portraits, key art and concept art

**Brief.** Purpose (dialogue portrait, storefront hero, undecided design exploration), framing/camera, display resolution, character/expression for portraits.

**Prompt.** `--asset <character-id>` with framing delta: `--delta "waist-up dialogue portrait, three-quarter view, neutral expression, plain dark background"`. Concept exploration is the one case where the bible is amended afterwards: generate, look, decide, then write the decision into the bible and bump if a lock changed.

**Size/grid.** No pixel grid unless the project is pixel art: these are `hd`/`painted` renders and `pixel_normalize.py` must not be run. Publish at display size.

**Background.** `opaque` explicitly, because `auto` on a native-alpha route may return transparency where a painted backdrop is wanted. No `--require-alpha`, no key colour.

**Gates.** `asset_report.py assets/character/lamplighter_portrait.png --expect-size 512x512`. Pass: expected size, no baked checkerboard; the rest is judged by the person against the bible — name rubric lines checked by eye and which were not.

**Failures.** Portrait doesn't match sprite → `identity_recap` reworded; use verbatim and palette roles as names. Transparent where backdrop wanted → `background: opaque`; never post-fill and call it a backdrop. Concept invents new palette → fine as exploration; write decision into bible, bump, regenerate delivered asset. Details unreadable when scaled down → design at display size.

## Pixel art, honestly

A diffusion model can place silhouette, hold a given palette, obey light direction, produce material texture and iterate composition. It cannot place a pixel grid, hold exact cell size, produce binary alpha, keep a character across independent calls, or wrap a tile. Those are post-process or measurement, never prompt instructions.

Pipeline: (1) ask for composition/silhouette/palette/light in a large image; (2) regrid with `pixel_normalize.py <in> --out <out> --logical-size 32x32 --scale 4`; (3) quantise `--palette art/palette.hex` or `--colors N`; (4) binarise if needed `--binary-alpha 128`, re-measure fringe; (5) re-measure final size with `asset_report.py --expect-size` — checks are on shipped file.

Fake-pixel-art test (a real pixel-art asset passes all four): no more colours than palette rule; every edge fully transparent or opaque (fringe near zero); every visible detail ≥1 whole logical pixel; reads at 1x without resampling blur. A downscaled HD illustration usually fails colours and fringe; `asset_report.py` prints the numbers.

## Drift signals and baseline regeneration

Check before showing; name any signal: palette gained a colour not in the bible; light came from another corner than `lighting_direction`; outline weight changed in a family; proportions moved (taller character, smaller head, thinner prop); scale moved (subject fills more/less of cell); camera/view angle changed; style lock picked up a synonym; asset was generated from previous attempt instead of approved baseline; background mode switched inside one set (`chroma_key` vs `native_alpha`); bible version differs between assets shipping together (`asset_manifest.py check`).

When any of these is true — a check failed twice, drift appeared, the bible bumped, or the person asked for a variant — regenerate from the approved baseline, never from the last attempt:

1. Read the baseline's recipe in `art/asset-manifest.json`: `prompt`, `prompt_sha256`, route, model, seed, tier, size.
2. Re-compose from the bible with the baseline's `--asset` and ONE delta clause.
3. Generate into `art/staging` with only recipe values the route accepts (same seed on local; never seed elsewhere).
4. Re-run the same measurements with the same thresholds and order.
5. Record as a new entry or replace the id deliberately with `asset_manifest.py record --force`; never leave two files claiming one id. The previous attempt is evidence, kept in staging only so the person can see what was rejected.
