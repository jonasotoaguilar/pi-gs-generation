# The composition document

Read when: writing or fixing the HyperFrames composition HTML (root, clips, layout, ids, media).

## Two root forms, never mixed

- **Standalone:** `<div data-composition-id="X" data-width data-height data-duration [data-fps]>` placed directly in `<body>`. Never inside `<template>` (a root in a template is never mounted).
- **Sub-composition:** root goes INSIDE `<template>`; the host slot in the parent loads it with `data-composition-src`. The host slot's id must match the inner id character for character; a mismatch renders empty.
- **One id, one place:** `data-composition-id` goes on the standalone root element (or the sub-composition root) only, never also on `<html>`. A duplicate trips lint `duplicate_composition_id`.
- `data-start`/`data-duration` on the root; children that are timed pieces are `.clip` (below).

Render length comes from the root's `data-duration`, never from how long the timeline happens to be. `data-fps` is optional and only states what the caller already renders at.

## Clips

Every timed piece is `<section class="clip">` with `data-start` (seconds from zero), `data-duration` (its own length), `data-track-index` (layer stack). Media clips add `data-media-start` (in-point), `data-volume`, `data-has-audio` (`true`/`false`), `data-layer` and `data-end`.

## Sized root and the silent collapse

The sized root must be an explicitly sized pixel box. Every ancestor down to an element using `height: 100%` must resolve a height of its own; one missing link collapses flex/percentage children to zero — a valid document with an empty frame that lint/validate will not report. Check the chain by reading it.

## One timeline, built synchronously

- **The composition loads GSAP itself.** The page has no global `gsap` unless the HTML loads it. Remote script URLs are refused, and the workspace copies only files the timeline references into `assets/`, so a `<script src>` cannot bring a library from outside: inline the GSAP source in an inline `<script>` with its banner comment (`/*! * GSAP 3.14.2 */`) before the script that uses it. A composition using `gsap.*` with no GSAP loaded fails lint `missing_gsap_script`; keep the whole HTML under the 1 MiB cap.
- Exactly one GSAP timeline per composition: `gsap.timeline({paused: true})`.
- Build it synchronously in the page-load path, never in a promise, async function, timer or fetch handler.
- Use `gsap.fromTo` for entry states, not `gsap.from`: the host re-seeks the composition and `from` records its start state once.
- Register as `window.__timelines["<data-composition-id>"]`, matching the root id. Tweens go on that paused timeline; never start a render-critical move with `play()`. An animation needed at time zero starts there.

## Layout contract

- The frame is a fixed pixel box; nothing responsive.
- A scene container covers the frame edge to edge and uses `box-sizing: border-box`.
- Lay out with padding, flex, grid and `max-width`; absolute positioning is for layers/decoration, never for flow that decides reading order.
- Text stays inside its container and its block keeps a `max-width`. Measure text with `window.__hyperframes.pretext` before placing it.
- **Fonts:** the engine bundles Inter, Montserrat, Outfit, Nunito, Oswald, League Gothic, Archivo Black, Space Mono, IBM Plex Mono, JetBrains Mono, EB Garamond, Playfair Display, Source Code Pro, Noto Sans JP, Roboto, Open Sans, Lato and Poppins by name (a few weights each). Any other family needs `@font-face` in the file that uses it or lint refuses it (`font_family_without_font_face`); remote `@import`/font URLs are refused.
- A full-bleed fill goes on a child with `position: absolute; inset: 0`. Putting it on the composition root can render black.

## Ids and media

- Every `id` is unique across the assembled page, sub-compositions included; prefix sub-composition ids with the composition id. A duplicate id on `<video>`/`<img>` renders blank.
- Every `<video>`/`<audio>` element belongs directly inside the host root, never wrapped inside a sub-composition template.
- Composition is self-contained: no remote `src`/`href`/`srcset`/CSS `url()`/`@import`, no `data:` script, no `file:` URL, no `..` segment, at most 1 MiB of HTML. Asset names are bare file names relative to the workspace's `assets/`; only files the timeline already references are copied. A `<script src>` may be a relative path under `assets/` only.
- Text is authored as text, not baked into a picture: sharp, scalable, size-bound.
- Caption ownership: when the HTML draws captions, the timeline keeps its `caption` arrays empty and `captions_mode: "none"` — an SRT with the same words beside the master duplicates them in players ([captions-and-localization.md](../../captions-and-localization.md)).

## Lint errors met first

| Rule | Fix |
| --- | --- |
| `missing_gsap_script` | Inline GSAP before the timeline script; a banner comment (`/*! * GSAP 3.x */`) lets lint recognize it |
| `duplicate_composition_id` | Keep `data-composition-id` only on the root element, not on `<html>` |
| `studio_missing_editable_id` | Give every timeline-visible element a stable `id` (warning only, but keeps the timeline editable) |
| `gsap_animates_clip_element` | Animate a child of the `.clip` (or its opacity only via the clip window), never the clip element's transform/opacity |
| `clip_ends_past_root_duration` | Raise the root's `data-duration` to cover the clip's end |
| `sweep_static` | Add visible change across the piece, or mark a still composition `data-no-timeline` |
