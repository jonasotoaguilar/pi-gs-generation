# Direction and film grammar

Read when: vague/multi-interpretation request needs 3–4 directions, or defining style, shot grammar, continuity or generated-video prompts.

## Direction round (ambiguous)

Offer 3–4 concrete directions in one message; each names style/direction, film grammar (shots/camera/edit), pacing, audio feel, best for, trade-off. Recommend one; proceed if freedom. Never invent rights/likeness/claims.

Template:
1. **<Name>** — look/style; shots/camera; pacing; audio; best for; trade-off.
2. …
Recommendation: <pick> because <fit>.

## Visual directions

| Direction | Look | Best for | Trade-off |
| --- | --- | --- | --- |
| Documentary realism | Natural light, location sound, handheld/locked, plain type | Testimonials, news, case studies, reports | Less control; footage rights |
| Editorial clean | White/neutral, one ink/accent, space, restrained motion | Explainers, product, reports, decks | Generic if type/layout weak |
| Bold kinetic social | High contrast, saturated accent, fast cuts, big type, beat sync | Reels, ads, hooks, teasers | Tires fast; legibility risk |
| Cinematic premium | Low-key, rim/backlight, shallow focus, slow push/pan, minimal type | Trailers, key-art, brand films | Slow build; stills soften |
| Warm human | Paper/warm neutrals, soft window light, real faces/hands, gentle pace | Education, testimonials, community | Soft/slow without promise |
| Playful animation | Flat/2.5D/3D shapes, bright palette, squash/stretch, snappy easing | Animated shorts, tutorials, kids | Asset/style consistency |
| Retro/archival | Grain, faded palette, paper textures, period type, projector feel | History, brand story, recaps | Clarity; verify rights |
| Tech/product UI | Dark/clean slate, crisp type, screen recordings, callout zooms | Demos, explainers, changelogs | Screenshots must be real captures |
| News/report gravity | Neutral field, strong headline, lower thirds, maps/charts | News, updates, briefings, education | Type-heavy; verified facts |
| Typographic/data | Type/charts hero, limited palette, simple transitions | Presentations, data stories, quotes | No people/emotion; copy-dependent |

## Grammar vocabulary

- **Shots:** extreme wide, wide, full, medium, medium close-up, close-up, extreme close-up.
- **Angle/height:** eye level, low, high, overhead/bird's-eye, Dutch tilt, over-the-shoulder; state height (knee/chest/eye/over head).
- **Camera (one move/shot):** static; slow push/dolly in; dolly out; pan (pivot); truck (slide); tilt (aim); crane (rise/fall); tracking; handheld; aerial (height, not auto top-down). Confusable: dolly changes perspective, zoom lens only; pan pivots, truck slides; tilt aims, crane lifts; bird's-eye straight down, aerial any height; static = zero move.
- **Composition/optics:** placement, negative space, leading lines, foreground/background depth, shallow/deep focus, focus target; lens ~24 mm wide, 50 normal, 85 short tele, 135 tele, macro; leave headroom/caption space.
- **Light:** golden/blue hour, overcast, hard sunlight, soft window, backlit, rim, practicals, one key falloff, high/low key; name direction/quality.
- **Color/grade:** warm/cool, desaturated, high contrast, pastel, monochrome+accent, brand roles; one grade across shots. Write visible cause, not mood word (low angle, backlight, slumped posture, one hard lamp).
- **Transitions:** hard cut, crossfade, match cut, whip pan, speed ramp, cut on action/beat, J/L cut; cut on idea, not fixed interval; hold first/last frame.
- **Type:** 1–2 families; hierarchy; 2–7-word titles; lower safe area; body 4.5:1, large title 3:1; text in captions/overlays/HTML, never baked into stills/AI video.
- **Pacing:** short cuts 1–3 s where info lands; longer 3–6 s; hold payoff ≥0.6 s; avoid >3 similar shots; every cut changes info/energy.
- **Sound:** diegetic ambience, accent on cut, music build/drop, silence contrast, duck under voice, room tone; support beat, never compete with speech.

## Per-type defaults

| Type | Direction / grammar | Pacing / audio |
| --- | --- | --- |
| Presentation/PPT | Editorial clean or typographic/data; title + one visual/claim | Steady; calm bed, clear voice |
| Animated short | Playful animation; expressive character shots, snappy transitions | Fast; accents/full music |
| Trailer/teaser | Cinematic premium; wide establishing, slow push, hard cuts on hits | Slow build → montage → silence/drop |
| Cinematic/key-art | Cinematic premium; 21:9, shallow focus, minimal type | Slow; low bed + motif |
| Marketing ad/spot | Bold kinetic or product UI; hook, product hero, CTA card | Energetic; beat-matched, CTA accent |
| Social/reel/short | Bold kinetic/editorial; vertical, face/result first, big captions | Fast; tight synth, ducked voice |
| Series/episodic | Consistent brand/titles/theme | Recurring rhythm/audio sting |
| Narrative film | Cinematic/documentary; motivated camera, coverage/cuts | Scene rhythm; dialogue/ambience/score |
| Educational/tutorial | Editorial clean/tech UI; steps, diagrams, callouts | Moderate; voice-first, quiet bed |
| Report/update/changelog | News gravity or product UI; headline, proof, next | Clear; restrained bed, chapter stamps |
| News/explainer journalism | Documentary/news; evidence, maps/charts, lower thirds | Measured; authoritative voice, minimal bed |
| Product demo/screencast | Tech/product UI; clean screen, zoom on action, real captures | Steady; minimal/quiet, captions lead |
| Testimonial/case study | Warm human/documentary; real face, quote, result card | Human pace; voice, subtle bed |
| Event recap | Bold kinetic/documentary; energy montage, crowd/ambience | Beat-matched fast; upbeat bed |
| Silent b-roll/ambient | Cinematic/editorial; slow motion, motion on stills, mood sequence | Slow; music/ambience only |

## Generated-video prompts

Universal: one shot/continuous move per clip; one subject action + ≤1 background movement; positive phrasing ("a quiet street", not "no cars"); visible cause over mood adjectives; state shot size, angle/height, lens, light, grade; no readable text, multi-face dialogue, real likeness; explicit audio/dialogue only if supported. One clip = one moment; do not chain; cut timing in timeline.

| Family | Dialect / rules |
| --- | --- |
| Sora / Veo | Natural-language paragraph; light/framing/angle/color tags then plain sentences; explicit dialogue/audio/shot count when supported; refs as first-frame/style/character/composition; avoid long negative lists; verify current docs |
| Kling / Seedance | Short structured prompt: subject + action + setting + camera + light; strong image-to-video/first-frame; one action + one camera move; audio usually post unless supported |
| Wan local | 80–150 words (target, unconfirmed) in four slots: subject → one slow action in frame → scene/light → spatial relation; one background movement; no camera instruction (the tool prompt never takes one; camera moves live in timeline/HTML motion); no text/audio/multi-face; 5B accepts `from_asset`, 1.3B text-only; one generation ≈5 s |

- **Reference roles:** first frame (image-to-video/`from_asset`), style/grade, character identity, setting/product, composition/key-art, last frame where supported; use only supported roles; never feed a real product screenshot expecting exact text (composite/import).
- **Continuity bible:** 3–6 visible attributes per recurring person/place/product (clothing, hair, mark, material, palette), verbatim every prompt; repeat lens/light/grade words; lock size/aspect; one approved hero ref. Pronouns/names/"same character" carry nothing.
- **Look test/takes:** self-review against every slot; generate hardest beat first as look test before long/expensive renders; start simple, add one element/take; on misfire simplify/freeze camera; keep good seed; max 3 takes/shot then ask.
