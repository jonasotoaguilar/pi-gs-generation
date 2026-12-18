---
name: video-generation
description: "Trigger: video, short/reel, explainer/presentation, demo, trailer/cinematic, educational, report/update/news, narrative/series, silent b-roll, TTS/stock/local AI; video_assets, video_compose."
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "2.0"
---

## Activation Contract

- Video only (not stills → image-generation); read first; CODEMODE tools.video_assets/tools.video_compose; stills for video: [references/stills-generation.md](references/stills-generation.md) → tools.image_generate (codemode); standalone raster: skills/image-generation/SKILL.md.
- Picker: video Pexels/Pixabay/Wikimedia/NASA/Archive/Wan; tts Piper/Azure/ElevenLabs/Google; music Freesound/synth; engine ffmpeg/HyperFrames; /video-generation (d default, u session); no option param.

## Hard Rules

- preflight first; ok:false stop/report remedy verbatim; fresh ok:true resumes.
- Stock↔Wan exclusive; tools-only media; refusals verbatim; HyperFrames final.
- Gates: narrate sample:true paid/long; Wan confirm; first-frame look test; one change/iter; approve replacement; rights honesty; no manifest/hash/cost ledger; no upload.
- Never invent rights/likeness/claims; record licence/author; no baked text; one master/language; one caption owner (HTML or timeline/SRT, never both).
- Research the real subject first; ask intake/direction questions instead of assuming; read references/stills-generation.md before `image_generate` (image skill for standalone raster).

## Decision Gates

| Situation | Action |
| --- | --- |
| Vague/thin | intake questions + directions |
| Unclear/failed | sample/confirm first; reference; fix; 2 rounds/3 takes |

## Execution Steps

1. Intake ≤5–7: clear/vague/thin; goal+audience; platform+shape/duration; style/tone options; languages+captions; CTA; assets; rights/disclosure. Thin→ask the person (`ask_user_question`) + 3–4 directions; never assume. Research first: real code/settings/commands + web sources for external claims; record in plan/script notes.
2. Direction round if ambiguous: 3–4 (style/grammar/pacing/audio; best/trade-off); recommend; proceed on freedom.
3. Contract+preflight: plan.json + shape 16:9|9:16|1:1|4:5|21:9, duration_class, languages, style/tone/audience/cta, captions mode; artifacts as needed; script.<lang>/timeline.<lang>.
4. Assets+script: 2.5 w/s, 2–7-word beats; hook first; narrate sample:true paid/long + locale; voice never invented (ElevenLabs catalog: `/video-generation` → `Text to speech` → `enter`; stored; `narrate` falls back to it or the catalog default); `music_synthesize` only under `music=synth`, else `music_search`+`music_fetch`; ducking; stills (read references/stills-generation.md first); Wan hero only (3 takes); one change/iter.
5. Compose+captions: ffmpeg stills/clips/overlays vs HyperFrames UI/charts/type; shapes; captions ≤2 lines, ~42 chars, ≤20 chars/s, safe zones; HyperFrames master `captions_mode: none`; `video_compose language` variants.
6. Verify/QC: run `video_compose review` (duration ±1 s vs plan/timeline, size, streams, loudness/clipping, per-narration-window voice, duplicated captions; writes `qc/review.json` + `qc/frames/`); read the returned frames + transitions (recorded≠passed); fix cause once, rerun; 2 rounds/3 takes.
7. Deliver/publish: targets, metadata, thumbnail via `image_generate`, sidecar captions, language variants; no upload.

## Output Contract

Report artifacts, shape/duration/determinism, probe, captions, licences, QC findings, refusals, publish folders.

## References

references/: video-types, direction-and-film-grammar, platforms-and-specs, psychology-and-hooks, audio-and-voice, captions-and-localization, visuals-and-stills, compose-and-render, hyperframes, qc-and-verify, reproducibility; compose/hyperframes/: composition, animation, cli, design; assets/*.json; NOTICE.md.
