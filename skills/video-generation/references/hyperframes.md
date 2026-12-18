# HyperFrames

Read when: choosing the HyperFrames engine, handling its refusal/pin, or composing editable UI, charts, typography or presentation motion.

## When it beats a cut

Choose HyperFrames when the piece needs what a timeline cut cannot express: layers over one picture, moving type, one layout held across several sources, charts/diagrams drawn as markup, presentation-style scenes, live editable text. Everything else stays on `ffmpeg` ([compose-and-render.md](compose-and-render.md)).

It is not a call parameter: it is the `engine` section's option, set with `/video-generation`, and the render then requires `html` (a non-empty string). Captions and titles live in the HTML as text, not baked into pictures — the composition owns caption placement/contrast; the master sets `captions_mode: "none"` and leaves timeline `caption` arrays empty so no sidecar duplicates the captions on screen ([captions-and-localization.md](captions-and-localization.md)). The HTML must load GSAP itself (inline; remote scripts are refused and only timeline-referenced assets are copied); `data-composition-id` lives only on the root; bundled fonts, `fromTo` and the lint fixes are in [compose/hyperframes/composition.md](compose/hyperframes/composition.md).

## Version pin and finality

- `hyperframes@0.10.42`, reached as `npx --yes hyperframes@0.10.42 <step>` on Node 22+ with ffmpeg installed. Never type a version, ask for `latest`, or name a package argument: the pin lives in the engine module.
- A refusal is final: report `step` and `sentence` verbatim and stop. No fallback to `ffmpeg`, no rewrite to slip past a check, no retry of the same input, no second engine.
- A layout defect can pass lint/validate (a collapsed box is valid HTML); inspect/snapshot or your eye must catch it. Never claim a snapshot/preview you did not run.

## Read next (one need, one file)

| Need | Load |
| --- | --- |
| Composition contract: root, clips, layout, ids, media | [compose/hyperframes/composition.md](compose/hyperframes/composition.md) |
| Motion, determinism bans, scene timing | [compose/hyperframes/animation.md](compose/hyperframes/animation.md) |
| Steps, flags, project files, what render runs | [compose/hyperframes/cli.md](compose/hyperframes/cli.md) |
| Palettes, type scale, captions, contrast | [compose/hyperframes/design.md](compose/hyperframes/design.md) |
