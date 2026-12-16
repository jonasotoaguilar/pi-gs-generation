# Motion and timing

Read when: choreographing HyperFrames motion, picking easing/stagger, or timing scenes.

## What may animate

Closed allowlist: `opacity`, `x`, `y`, `scale`, `rotation`, `color`, `backgroundColor`, `borderRadius`, and transform helpers built on them. Show/hide with `opacity`, never animate `display` or `visibility` (layout changes depend on tween order and hidden elements still occupy boxes). Move with transforms; let a timed clip be visible only while its window is open.

## Determinism bans

- **Render-time clocks:** no `Date.now()`/`performance.now()` in anything the render reads; drive values from the timeline position.
- **Unseeded randomness:** no `Math.random()`; use a seeded PRNG with the seed written in the file.
- **Network at render time:** no `fetch`, font or image loading while frames draw; everything is in the workspace before render.
- **Interaction state:** no hover, scroll, pointer or focus state deciding a frame.
- **Infinite repeats:** no `repeat: -1`; compute a finite count from the root's `data-duration` and tween length.
- **One property, one writer:** never drive one property of one element from two timelines; GSAP overwrite picks a winner per render. One owner per property.

## Three-scene blueprint (30 s)

| Scene | Window | On screen |
| --- | --- | --- |
| Hook | 0–3 s | One idea, one line, one picture, readable before it moves |
| Body | 3–27 s | One claim per scene, cutting on narration beats |
| Close | 27–30 s | Title again, then one CTA; fade finishes inside the window |

Captions live in the lower safe area, high contrast, never across the subject's face; captions are HTML text, consistent with the timeline/sidecar ([captions-and-localization.md](../../captions-and-localization.md)).

## Easing and stagger rules

- Enter fast, leave slow: entrance 0.3–0.5 s with ease-out; exit under 0.2 s.
- One direction of travel per scene; reverse only to say an element is going back.
- Stagger siblings 0.05–0.12 s in reading order; more reads as a second event.
- Hold a finished state at least 0.6 s before the next change.
- Ease transforms/opacity; never animate a property that reflows layout.
- Delete motion that does not reveal, direct attention or show a change of state.
