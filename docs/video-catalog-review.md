# Video options catalog review (free/local/free-tier only)

Review of the four picker sections (`video`, `tts`, `music`, `engine`), their free basis, the
free-tier facts that needed correcting, and candidate additions kept out unless they earn a row.
Policy: only options that are **local or have a free tier/quota**; no paid-only providers. Pickers
choose providers/sources; production configuration (shape, duration class, languages, style/tone/
audience/CTA, captions, mix, stills source) lives in the deterministic `plan`/`timeline` documents
and the skill, not in more picker sections.

## Current options

| Section | Option | Kind / service | Free basis | Limits / notes |
| --- | --- | --- | --- | --- |
| `video` | `pexels` | api / `video-pexels` | Free API key; Pexels License | ~200 req/h, 20k/mo; licence forbids resale/redistribution; credit/link in API use |
| `video` | `pixabay` | api / `video-pixabay` | Free API key; Pixabay Content License | 100 req/60 s; cache responses 24 h; credit; no standalone redistribution |
| `video` | `wan21-t2v-1.3b-q4` | local | Apache-2.0, SHA-256 pinned files; Vulkan | ~2.7 GB; 81 frames @16 fps (~5 s); 832×480/480×832 |
| `video` | `wan22-ti2v-5b-q3/q4/q8` | local | Apache-2.0, digest-pinned | Text+image; 121 frames @24 fps (~5 s); `from_asset` image-to-video on 5B; Q4 recommended (~16 GB VRAM class) |
| `tts` | `piper` | local | Pinned `rhasspy/piper` 2023.11.14-2 binaries + 3 pinned MIT voices | Offline WAV; pinned voices `es_AR-daniela-high`, `en_US-lessac-medium`, `en_US-amy-medium`; other locales need a new pinned voice + licence check. The maintained PyPI `piper-tts` is the GPL-3.0 fork — the pinned binary/voices stay MIT |
| `tts` | `azure` | api / `video-azure` | Speech F0 free tier: 0.5M neural chars/month | SSML rate/volume/breaks/emphasis; `<region>:<key>`; SSML `xml:lang` comes from `language` or the voice locale; sections split under the F0 3,000-char/request cap |
| `tts` | `elevenlabs` | api / `video-elevenlabs` | Free tier ~10k chars/month | `eleven_multilingual_v2`; **free tier is non-commercial and requires attribution**; licence string says so |
| `tts` | `google` | api / `video-google` | Per-family monthly free allowance (Standard/WaveNet/Chirp3/Neural2) | 700+ voices, 50+ languages; 5,000-byte sentence split; Gemini/custom TTS refused |
| `music` | `freesound` | api / `video-freesound` | Free API token; CC0/CC-BY previews | **Freesound API terms are non-commercial** (commercial API use needs an agreement); per-sound licence/attribution kept; NC/ND/SA dropped |
| `music` | `synth` | local, always ready | Pure-JS 48 kHz stereo WAV, no binary/key | Cut-aligned chord bed (major/minor), seeded; the licence-clean default |
| `engine` | `ffmpeg` | local | Free/open binary | Deterministic MP4; profiles 16:9, 9:16, 1:1, **4:5**, 21:9; motion, crossfade/cut, captions burn/sidecar, audio mix, ducking, loudnorm −14 LUFS / −1.5 dBTP |
| `engine` | `hyperframes` | local (`npx`, pinned 0.10.42) | Apache-2.0 package; Node + ffmpeg | HTML/CSS/GSAP editable compositions (UI/charts/typography); captions live in the HTML; render not byte-reproducible |

## Free-tier fixes applied in this overhaul

- Azure narration: SSML `xml:lang` no longer hardcoded to `en-US`; uses `language` or the voice
  locale; long sections split at sentence boundaries under the F0 per-request cap.
- ElevenLabs free tier: licence/free-tier note (non-commercial, attribution) in narration licence
  metadata and skill reference.
- Piper: pinned MIT binary vs GPL fork noted; install skips already-installed voices and lists
  only missing files; voice licences are per voice.
- Freesound: API non-commercial and per-sound licence notes kept in metadata and reference.
- Pexels/Pixabay: licence constraints restated in the stock reference (no standalone
  redistribution, attribution/credit rules).

## Language coverage of current TTS routes

| Route | Locale selection | Notes |
| --- | --- | --- |
| Azure | `language` or voice locale (voice name carries locale) | Broad locale set; best deterministic `xml:lang` |
| Google | voice id is `<language>-<family>-<variant>` | Broad language set |
| ElevenLabs | `eleven_multilingual_v2`; `language` recorded when explicit | Multilingual; free tier non-commercial |
| Piper | per installed pinned voice | Only `es-AR`, `en-US` voices pinned today; adding a locale requires a pinned voice + digest + licence |

## Candidates

| Candidate | Category | Free/local basis | Verdict |
| --- | --- | --- | --- |
| Wikimedia Commons (MediaWiki API) | stock video/photo | Keyless API; per-file `extmetadata` licence; filter CC0/PD/CC-BY, warn on share-alike | **ADD NOW (next optional row)**: one keyless `video` option, publish-safe licences only; needs a keyless option kind in `sections.ts`, readiness probe, `stock.ts` adapter, panel row and tests. Not implemented in this overhaul |
| Internet Archive | stock video | Keyless metadata API; uploader-supplied licence must be checked | LATER: noisy rights metadata, many HTTP calls per search |
| Openverse | stock images/audio | Anonymous API (images only, no video) | LATER: no video endpoint, per-item licence metadata unverified |
| NASA / ESA | stock video/photo | NASA public domain (third-party caveat); ESA terms restrict commercial unless marked CC BY-SA IGO | LATER: niche |
| Kokoro-82M | local TTS | Apache-2.0 weights, CPU/ONNX friendly, 9 language groups | LATER: another install/download path; Piper covers offline today |
| whisper.cpp / faster-whisper | local transcription | MIT; word/segment timings, language ID | LATER: useful for captions from any audio and QC re-transcription; not needed while captions come from `timeline.caption`/narration text |
| LTX-Video 2B local | local video model | OpenRAIL-M (use restrictions); different text encoder; ~12 GB floor | LATER/SKIP: licence + new binding; Wan local stays |
| HunyuanVideo 13B / CogVideoX 5B / SVD / FramePack | local video models | 45 GB+ / custom licence / community licence / CUDA-centric | SKIP on a 16 GB AMD Vulkan machine |
| edge-tts | cloud TTS | Unofficial Edge endpoint, GPL client, no commercial guarantee | SKIP: ToS/instability risk |
| Coqui XTTS v2 / F5-TTS / Chatterbox | local TTS | CPML non-commercial (incl. output) / CC BY-NC weights / retired | SKIP: licence or lifecycle mismatch |
| auto-editor CLI | editing helper | Unlicense; silence cutting | LATER optional tool, never automatic |
| Remotion / Motion Canvas / Revideo / Editly / MoviePy / Manim | composition | Remotion custom licence (company fee); others MIT but duplicate HyperFrames+FFmpeg | SKIP as dependency; reference only |
| FFmpeg/Whisper/ComfyUI MCP servers | agent plumbing | MCP wrappers around local tools | SKIP: native plugin tools/CLI are simpler and smaller |
| Azure/Google/ElevenLabs/Piper/stock/music/synth | current catalog | — | Keep: no paid-only row added |

## Language, captions and configuration dimensions (mapping)

- **Languages**: `plan.languages` (locale array), `script.<lang>`/`timeline.<lang>`, `narrate`
  `language`, `video_compose render language` → `final.<lang>.mp4` + `captions.<lang>.srt`;
  `publish_package` copies language variants beside the base. Visual master is shared; never bake
  text into generated stills/AI video.
- **Captions**: `plan.captions` (`burn|sidecar|both|none`), `timeline.captions_mode` +
  `caption_style`; sidecar `final.srt`; standards ≤2 lines, ~42 chars/line, ≤20 chars/s.
- **Shape/platform**: `plan.shape` (`16:9|9:16|1:1|4:5|21:9`), `duration_class` (`short|long`), new
  `4:5` profile and `instagram`/`facebook`/`x`/`pinterest`/`web` publish targets; platform names map
  to allowed shapes in `file-import`.
- **Stills source**: own photos/screenshots via `file_import`; generated stills via
  `image_generate` → `file_import`; stock images via `stock_search kind=image`; local Wan for hero
  beats only (availability/seed rules in `visuals-and-stills.md`).
