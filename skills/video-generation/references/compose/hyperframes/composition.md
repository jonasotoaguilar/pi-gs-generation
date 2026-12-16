# The composition document

Read when: writing or fixing the HyperFrames composition HTML (root, clips, layout, ids, media).

## Two root forms, never mixed

- **Standalone:** `<div data-composition-id="X" data-width data-height data-duration [data-fps]>` placed directly in `<body>`. Never inside `<template>` (a root in a template is never mounted).
- **Sub-composition:** root goes INSIDE `<template>`; the host slot in the parent loads it with `data-composition-src`. The host slot's id must match the inner id character for character; a mismatch renders empty.

Render length comes from the root's `data-duration`, never from how long the timeline happens to be. `data-fps` is optional and only states what the caller already renders at.

## Clips

Every timed piece is `<section class="clip">` with `data-start` (seconds from zero), `data-duration` (its own length), `data-track-index` (layer stack). Media clips add `data-media-start` (in-point), `data-volume`, `data-has-audio` (`true`/`false`), `data-layer` and `data-end`.

## Sized root and the silent collapse

The sized root must be an explicitly sized pixel box. Every ancestor down to an element using `height: 100%` must resolve a height of its own; one missing link collapses flex/percentage children to zero — a valid document with an empty frame that lint/validate will not report. Check the chain by reading it.

## One timeline, built synchronously

- Exactly one GSAP timeline per composition: `gsap.timeline({paused: true})`.
- Build it synchronously in the page-load path, never in a promise, async function, timer or fetch handler.
- Register as `window.__timelines["<data-composition-id>"]`, matching the root id. Tweens go on that paused timeline; never start a render-critical move with `play()`. An animation needed at time zero starts there.

## Layout contract

- The frame is a fixed pixel box; nothing responsive.
- A scene container covers the frame edge to edge and uses `box-sizing: border-box`.
- Lay out with padding, flex, grid and `max-width`; absolute positioning is for layers/decoration, never for flow that decides reading order.
- Text stays inside its container and its block keeps a `max-width`. Measure text with `window.__hyperframes.pretext` before placing it.
- A full-bleed fill goes on a child with `position: absolute; inset: 0`. Putting it on the composition root can render black.

## Ids and media

- Every `id` is unique across the assembled page, sub-compositions included; prefix sub-composition ids with the composition id. A duplicate id on `<video>`/`<img>` renders blank.
- Every `<video>`/`<audio>` element belongs directly inside the host root, never wrapped inside a sub-composition template.
- Composition is self-contained: no remote `src`/`href`/`srcset`/CSS `url()`/`@import`, no `data:` script, no `file:` URL, no `..` segment, at most 1 MiB of HTML. Asset names are bare file names relative to the workspace's `assets/`; only files the timeline already references are copied. A `<script src>` may be a relative path under `assets/` only.
- Text is authored as text, not baked into a picture: sharp, scalable, size-bound.
