# Captions and localization

Read when: setting captions mode/style/timing, producing sidecar SRT, or delivering the same video in multiple languages.

## Caption standards

- One thought per cue: ≤2 lines, ~42 chars/line, ≤20 chars/s reading speed; shorten the line/scene rather than speeding the read.
- Sync: start with the line, end after it can be read; keep `start < end`, `end ≤ segment.duration`, no overlaps, short hold after last word.
- Copy carries meaning muted: names, numbers, CTA as spoken; fix spelling/punctuation; no paragraph on one cut.
- Legibility: high contrast (light text on darkened bar or dark on light plate), ≤2 lines, never over a face/product or platform UI; read at phone distance at frame size.

## Safe zones per shape

| Shape | Caption area |
| --- | --- |
| `16:9` | lower third, ~40 px side + 60 px bottom at 1080p; keep out of bottom ~10% |
| `9:16` | centered above lower ~20–25% UI, side margins ~8%, top ~10–12% clear; bottom margin ~160–200 px at 1080x1920 |
| `1:1` | lower third above bottom ~18–20%, sides ~6–8% |
| `4:5` | lower third above bottom ~18–20%, sides ~6–8% |
| `21:9` | lower third, bottom ~8–10%, center title-safe |

Verify live platform UI and place captions in the safe area ([platforms-and-specs.md](platforms-and-specs.md)).

## Modes and style

- `captions_mode`: `burn` (default), `sidecar`, `both`, `none`. Burn draws timeline captions into picture (HyperFrames never burns them; captions live in HTML); `sidecar`/`both` write `renders/final.srt` (or `final.<lang>.srt`); `none` writes neither. `render.json` records `captions_mode`, `captions_burned`, `captions` sidecar path, and `language` when localized.
- `caption_style`: subset only — `fontSize`, `fontName`, `alignment`, `marginL`, `marginR`, `marginV`. Defaults Arial 48 px, bottom-center alignment 2, margins 40/40/60 at timeline size.
- Presets: 16:9/21:9 `{"fontSize":48,"fontName":"Arial","alignment":2,"marginL":40,"marginR":40,"marginV":60}`; 9:16 `{"fontSize":56,"fontName":"Arial","alignment":2,"marginL":48,"marginR":48,"marginV":180}`; 1:1/4:5 `{"fontSize":50,"fontName":"Arial","alignment":2,"marginL":48,"marginR":48,"marginV":140}`.
- Caption times are segment-local; compose lifts them to timeline clock. Caption past segment duration or unlisted file/asset is refused.

## One caption owner (no doubled captions)

A caption exists in exactly one place per master; the same words in two places are a defect.

- **HyperFrames master (captions in HTML):** the composition HTML draws the captions as text. Set `captions_mode: "none"` and leave segment `caption` arrays empty. An SRT sidecar next to a master that already draws the captions is auto-loaded by players (VLC and others) and overlays them on top: doubled captions.
- **Localization with HyperFrames:** keep the master as above; a localized `timeline.<lang>.json` that intentionally ships sidecar subtitles must not also render the same caption text in its HTML (`captions_mode: "sidecar"` with captions only in the timeline is allowed for that variant).
- **ffmpeg master:** the timeline `caption` arrays are the single source: `burn` (picture only), `sidecar` (SRT only) or `both` (picture + SRT, intentional). Never repeat the same text in an HTML overlay.
- **Check:** open the render without any `.srt` beside it; if captions are already visible, no SRT with the same words should ship next to that master.

## Multi-language workflow (same visual master)

1. **Plan:** `languages` array of locale strings, e.g. `["en-US","es"]`, primary first.
2. **Artifacts:** `artifact_write`/`artifact_read` accept `script.<lang>` and `timeline.<lang>` (stored `script.<lang>.json` / `timeline.<lang>.json`). Base `script.json`/`timeline.json` stay primary; other locale gets its own text/captions. Keep segment ids, files, timing and visual master identical.
3. **Narrate:** `narrate` with `language` (and a voice for that locale). Azure uses `language` for SSML `lang`; otherwise selects voice locale. Long sections split under free-tier cap; sample first for paid/long.
4. **Render:** base `video_compose render` reads `timeline.json` → `renders/final.mp4` + `render.json`. Localized `render` with optional `language` reads `timeline.<language>.json` → `render.<language>.json` + `renders/final.<language>.mp4`.
5. **Publish:** `publish_package` copies the base sidecar as `captions.srt` and includes localized outputs (`final.<lang>.mp4`, `captions.<lang>.srt`) beside base `final.mp4`; metadata carries language/variant facts. Another shape is a separate production.
6. **No baked text:** visual master stays text-free (no titles/labels/words inside stills or AI video); captions, titles and UI text come from compose/HTML so every language shares the master.
7. **Verify each language:** duration vs plan ±1 s, caption timing/reading/safe zone, audio sync/pronunciation; translated lines may need re-splitting.

## Local transcription

No built-in speech-to-text/forced alignment is exposed. If local transcription (e.g. Whisper) is available and authorized, draft cue timing from it, then read frames/audio and correct timing/text; never claim automatic alignment that was not run. Sidecar SRT can be edited directly and re-rendered with `captions_mode: sidecar`/`both`.

## Related

- Render facts/publish: [compose-and-render.md](compose-and-render.md).
- Voice/locale/cues: [audio-and-voice.md](audio-and-voice.md).
- Beats/word budget: [video-types.md](video-types.md).
