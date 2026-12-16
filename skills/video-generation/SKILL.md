---
name: video-generation
description: "Trigger: video, short/reel, explainer/presentation, demo, trailer/cinematic, educational, report/update/news, narrative/series, silent b-roll, TTS/stock/local AI; video_assets, video_compose."
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "2.0"
---

## Activation Contract

- Video only (not stills → image-generation); read first; CODEMODE tools.video_assets/tools.video_compose; stills: skills/image-generation/SKILL.md → tools.image_generate.
- Picker: video Pexels/Pixabay/Wan; tts Piper/Azure/ElevenLabs/Google; music Freesound/synth; engine ffmpeg/HyperFrames; /video-generation (d default, u session); no option param.

## Hard Rules

- preflight first; ok:false stop/report remedy verbatim; fresh ok:true resumes.
- Stock↔Wan exclusive; tools-only media; refusals verbatim; HyperFrames final.
- Gates: narrate sample:true paid/long; Wan confirm; first-frame look test; one change/iter vs baseline; approve replacement; rights honesty. No manifest/prompt hash/log/cost ledger; no upload.
- Never invent rights/likeness/claims; record licence/author; no baked text; one master/language.

## Decision Gates

| Situation | Action |
| --- | --- |
| Vague/thin | intake + directions |
| Unclear/failed | sample/confirm first; reference; fix; 2 rounds/3 takes |

## Execution Steps

1. Triage/intake ≤5–7: clear/vague/thin; goal+audience; platform+placement, duration/ratio; style/direction+tone (options); languages+captions; CTA; assets (own app images/photos/screenshots, generate stills, stock); must-haves/avoid/rights/disclosure; thin→defaults, freedom→assumptions.
2. Direction round if ambiguous: 3–4 (style/grammar/pacing/audio; best/trade-off); recommend; proceed on freedom.
3. Contract+preflight: plan.json required + shape 16:9|9:16|1:1|4:5|21:9, duration_class short|long, languages, style/tone/audience/cta, captions burn|sidecar|both|none; artifacts as needed (stills+voice→script+timeline; no manifest/hash unless reproduce/edit/project); script.<lang>/timeline.<lang> if multi-language.
4. Assets+script: 2.5 w/s, 2–7-word beats; hook first (1–3 s short/5 s long); narrate sample:true paid/long + language/locale; music synth default/Freesound licence+API non-commercial; ducking; stills own/generate/stock; Wan hero only (seed/size, 3 takes); stills/Ken Burns/motion rest; one change/iter vs baseline; first-frame look test.
5. Compose+captions: ffmpeg stills/clips/overlays/narration; HyperFrames UI/charts/type/presentation; shapes L/V/S/F+21:9; captions ≤2 lines, ~42 chars/line, ≤20 chars/s, safe zones; sidecar SRT; captions_mode/caption_style; video_compose language (same master, per-language audio/captions, no baked text).
6. Verify/QC: probe ±1 s vs plan, streams/audio, loudness/clipping/silence, caption timing/legibility/safe zone; sample first/mid/end + segment/transition; read frames (recorded≠passed); 2 rounds, 3 takes/shot.
7. Deliver/publish: targets, metadata, thumbnail via image_generate, sidecar captions, language variants final.<lang>.mp4/captions.<lang>.srt; no upload; optimize if needed.

## Output Contract

Report artifacts, shape/duration/determinism, probe, captions, licences, QC findings, refusals, publish folders.

## References

references/: video-types.md, direction-and-film-grammar.md, platforms-and-specs.md, psychology-and-hooks.md, audio-and-voice.md, captions-and-localization.md, visuals-and-stills.md, compose-and-render.md, hyperframes.md, qc-and-verify.md, reproducibility.md; compose/hyperframes/: composition.md, animation.md, cli.md, design.md. assets/*.json; NOTICE.md.
