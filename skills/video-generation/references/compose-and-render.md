# Compose, render and publish

Read when: writing `timeline.json`, captions mode/style, rendering/probing, choosing ffmpeg vs HyperFrames, or packaging for publish.

## Timeline contract

`timeline.json` (base) or `timeline.<lang>.json` (localized):

- Required `width`, `height`, `fps` positive integers; `segments` non-empty. Size must match profile: `16:9` 1920x1080, `9:16` 1080x1920, `1:1` 1080x1080, `4:5` 1080x1350, `21:9` 2560x1080; fps 30. Keep `plan.shape`/`plan.platform` and timeline size equal.
- Optional `captions_mode` (`burn|sidecar|both|none`, default `burn`; HyperFrames masters use `none` because captions live in the HTML — one owner only, see [captions-and-localization.md](captions-and-localization.md)), `caption_style` subset `fontSize|fontName|alignment|marginL|marginR|marginV`, `audio`.
- Segment: `id` unique non-empty; `kind` `image|video`; `file` one name in `assets.json`; `duration` >0; `in_seconds` video only ≥0; `motion` `{type, strength?}` (`none|zoom_in|zoom_out|pan_left|pan_right`; strength >1 ≤2 default 1.15); `transition_in` `{type, duration?}` (`cut`: zero/omitted; `crossfade`: >0 ≤ both segments); `caption` `{text,start,end}` segment-local (`end > start`, `end ≤ duration`).
- First segment omits `transition_in`. Crossfade overlaps prior segment and shortens picture: composed length = sum durations − sum crossfades. Caption times local; compose lifts to timeline clock.
- `audio`: `narration` `{asset,start}` list; `music` `{asset,volume?,fade_in?,fade_out?,ducking?}`; `loudnorm_target`. `asset` must be an `assets.json` id; ranges in [audio-and-voice.md](audio-and-voice.md). Unlisted asset/digest mismatch refused.
- Motion crops upscaled copy: use `none` on small still. Video `in_seconds + duration` past probed length refused before render; clip fps converts to timeline fps. Minimal example: `assets/timeline.json`.

## Engine selection and refusals

- `engine` is picker option, never a parameter: `ffmpeg` default for stills/clips/overlays/narration; `hyperframes` for editable UI/charts/type/presentation ([hyperframes.md](hyperframes.md)).
- `render` validates before touching files: engine ready; ffmpeg ready (both engines encode/mux); `html` only for HyperFrames; timeline/audio valid; every referenced asset listed/digest-verified.
- Refusals final: report verbatim, stop; never switch engine/option/provider or retry input. HyperFrames `step`/`sentence` failure final — no ffmpeg fallback.
- ffmpeg: one filter graph — scale/pad Lanczos, deterministic motion, xfade, in-graph concat of normalized streams (no extra re-encode generation), ASS burn last; silent picture then 48 kHz stereo mix, music ducked against narration, loudness target, fixed −1.5 dBTP ceiling, mux picture copy + AAC 192 kbit/s. Determinism `guaranteed` ffmpeg, `not guaranteed` HyperFrames.

## Render and probe

- `video_compose({operation:'render', slug, html?, quality?, noContrast?, language?})`: base reads `timeline.json` → `renders/final.mp4` + `render.json` (`engine`, `output`, `duration`, captions facts). `quality` `draft|standard|high` and `noContrast` apply to HyperFrames only; `html` required for HyperFrames.
- Localized `render` with `language`: reads `timeline.<language>.json` → `render.<language>.json` + `renders/final.<language>.mp4`; base unchanged ([captions-and-localization.md](captions-and-localization.md)).
- `video_compose({operation:'probe', slug, file})`: `file` one name in `assets/` or `renders/`; answers duration + `width x height`; still duration may be "not stated by ffprobe".
- `video_compose({operation:'frames', slug, file?, times?})`: samples PNG stills into the production `qc/frames/` directory and answers each frame's time and absolute path so it can be read with the eye. `file` defaults to `renders/final.mp4`; `times` is an optional list of non-negative seconds (max 24) and defaults to each timeline segment's edges and midpoint on the composed clock.
- `video_compose({operation:'review', slug, file?, times?})`: the structured post-render review. Checks duration against `plan.target_duration` and the composed timeline (±1 s), picture size, audio stream presence, whole-file `volumedetect` mean/max and clipping risk (peak above −0.5 dB), each narration window's mean/max against the voice floor (−32 dB), sampled frames, and caption ownership (for a HyperFrames render with sidecar SRT, cue text found in the saved `renders/composition.html` is `captions_duplicated`). Writes `qc/review.json` with `round` (previous + 1), `ok`, `checks`, `findings` and `frames`, and returns pass/fail findings with evidence and the frame paths. A HyperFrames render keeps the exact composition string as `renders/composition.html` for that check; `render.json` is unchanged.
- `render.json` records engine, output, duration, `captions_mode`, `captions_burned`, sidecar path (`captions`) and `language` when localized; QC compares these facts, and no unrecorded file is renamed.

## Publish package

- `publish.json` (`video_assets artifact_write/read`): `targets` ids, `title` ≤100 chars, `description`; optional `tags`, `chapters`, `thumbnail` concept, `notes` (credits/licences/caveats).
- Targets: `youtube`, `youtube-shorts`, `tiktok`, `reels`, `instagram`, `facebook`, `x`, `pinterest`, `linkedin`, `trailer`, `web`, `generic`; mapping in [platforms-and-specs.md](platforms-and-specs.md). Package never crops/re-frames: multiple targets only if same shape; another shape = second production. YouTube requires chapters from 60 s; profile cap enforced.
- `publish_package` writes `publish/<target>/`: copied render, `metadata.json` (target/title/description/duration/shape/size/captions/chapters facts), `description.txt`, plus `tags.txt`/`chapters.txt`/`thumbnail.json` when present; includes sidecar captions + localized outputs (`final.<lang>.mp4`, `captions.<lang>.srt`) beside base `final.mp4`.
- Thumbnail: write concept in `publish.thumbnail`; generate actual image with `image_generate` (read [stills-generation.md](stills-generation.md) first for the video frame rules; standalone raster uses the image skill); keep concept/notes with package.
- Nothing uploaded/scheduled/posted: person posts from `publish/<target>/`. Optimize/compress only if needed; keep masters.
