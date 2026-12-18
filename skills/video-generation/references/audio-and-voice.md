# Audio, voice and music

Read when: narration, TTS/provider/cues, music, mix/ducking/loudness, audio licences.

## Narration and `narrate`

- ~2.5 words/s (~150 wpm) start; measure via `narrate sample:true`; cut words, not speed. Beats 2–7 words on screen; 12–20 words/spoken sentence; one idea/scene. Numbers/dates/abbrevs as spoken ("four hundred", "thirty-eight percent"), names as they sound. No stage direction in `text`; use `delivery`. Pauses via punctuation (<0.5 s comma, <1.5 s stop, longer ellipsis). Hook first (≤20 words), no greeting/"in this video"; last beat lands no new info.
- `delivery` closed set: `rate` 0–1 (0.5 neutral), `intensity` 0–1, `stress_words`, `lead_in_seconds`/`tail_seconds` ≥0, `markup_text` (non-empty, replaces `text`, escaped); unknown key refused; unsupported cue no-op.
- `narrate` takes `sections` `{id,text,delivery?}`, `voice`, optional `sample`, optional `language` (locale e.g. `es`, `en-US`). `sample:true` narrates first section only; check rhythm/numbers/pauses/fit before paid/long batch, report voice+duration. `language`: Azure SSML `lang`; others voice locale. Long sections split under free-tier cap. Provider set in `/video-generation` (`d` default, `u` session); the picker chooses the provider, not the voice.
- **Voice id (never invented):** Piper uses its three pinned installed ids. Azure/Google voices are named patterns (e.g. `es-ES-ElviraNeural`, `en-US-Neural2-C`). ElevenLabs: with the option ready, `enter` on `Text to speech` → `ElevenLabs` in `/video-generation` opens the account's voice catalog (names + labels from `GET /v1/voices`, never raw ids); `enter` saves the default and `u` uses it in this session, stored under `videoGeneration.ttsVoices`. Omitting `voice` in `narrate` then uses that stored voice, or the catalog default (voice named Rachel, else first `premade`, else first). Never invent an id; a refusal naming HTTP 404/422 when listing or speaking means the voice id is not available in the account — pick another in the panel, do not switch provider to bypass.

| Provider | Access/quota | Voices/locales | Cues | Licence |
| --- | --- | --- | --- | --- |
| `piper` | Local, free | Installed only; pins `es_AR-daniela-high`, `en_US-lessac-medium`, `en_US-amy-medium`; other language = gap | Pauses punctuation; stress splits; rate/intensity/markup ignored | Pinned binary MIT (upstream GPL forks not this pin); voice model own licence; engine resolution installed→`piper` on PATH→`python -m piper_tts`; installers uv/pipx (POSIX) or pip (Windows); macOS binaries unsupported, Linux/Windows only, glibc/Alpine refused |
| `azure` | `/login` `<region>:<key>`; F0 free monthly quota — split under cap | `xx-XX-NameNeural` (e.g. `es-ES-ElviraNeural`); all locales; `language`=SSML `lang` | SSML: rate→prosody 0.7–1.2, intensity→volume ±6 dB, stress→emphasis, pauses→breaks ms, markup escaped; long sections split at sentence boundaries, a single sentence over the 3,000-character cap is refused whole | Azure Speech terms; bad voice/key refused before spend |
| `elevenlabs` | `/login` key; free plan non-commercial + attribution | Opaque letters/digits account id, supplied by the person; pinned `eleven_multilingual_v2` | Plain punctuated text; rate→speed 0.7–1.2; intensity not applied; pauses/stress punctuation; markup ignored | Terms; v3/v4 notes |
| `google` | `/login` key; free monthly/family: Standard/WaveNet 4M chars each; Neural2/Studio/Polyglot/Chirp3-HD 1M each; Gemini/instant custom none | `<language>-<family>-<variant>` e.g. `en-US-Neural2-C` | Plain text; rate/intensity not applied; stress splits; pauses punctuation; markup ignored | Google Cloud TTS terms; ≤5,000 bytes/request split at sentence; longer sentence refused |

- **ElevenLabs v3/v4:** newer models take bracketed audio tags in text (e.g. `[whisper]`), not SSML; pinned `eleven_multilingual_v2` ignores them. Azure/Google use SSML/voice settings; never send SSML to ElevenLabs.
- Provider refusals verbatim, stop; never switch voice/provider to bypass.

## Music

- **Option gate:** `music_synthesize` works only while the `music` section option is `synth`; if the project/global setting is `freesound` it refuses with `The music section is set to freesound, and this operation needs synth: choose synth with /video-generation.` Do not switch the option to bypass: under `freesound` use `music_search` + `music_fetch`.
- **Synth default:** `music_synthesize` key-less, licence-clean, deterministic; records "generated locally". Inputs `cuts` (ascending timeline composed starts, ≤64), `duration` (1–600 s, covers last cut, equals composed length), `mood` (`major|minor`), optional `tempo` (40–240, default 120), optional `seed` (0–4294967295, default 1). Same inputs byte-identical; chord/span + accent/cut.
- **Freesound only with licence + API terms:** free-key API terms non-commercial (check before commercial use); per-sound licence governs. Gate admits only CC0/CC-BY; NC/ND/SA/Sampling/unknown dropped. CC-BY attribution recorded with file and wherever published; record licence/author. If nothing survives, synth.
- **`music_search` how-to:** takes `query`, optional `minDuration`/`maxDuration` seconds (duration filter), optional `limit` 1–20; deterministic order (title, id). Query = mood/genre/instrument words ("calm minimal synth", ~4 words). Each candidate carries `{id, title, duration, author, pageUrl, previewUrl, licence, licenceUrl, licenceNote, attribution}`; pass one unchanged to `music_fetch` (download bound 32 MiB per track). Search first, read licence, then fetch.
- Mood/tempo: calm/editorial major 70–95; corporate/minimal major 90–110; upbeat/playful major 115–140; energetic/launch major 125–150; tense/action minor 100–125; reflective/emotional minor 60–85; ambient/b-roll 60–80. Synth is a chord/accent bed.

## Mix / ducking / loudness / SFX

- `audio`: `narration` `{asset,start}` list; `music` `{asset,volume?,fade_in?,fade_out?,ducking?}`; `loudnorm_target`.
- `volume` −60–0 dB (default −18 under voice); fades ≥0 s, sum ≤ length; bed loops/trims to picture.
- `duck_db` 0–40 (default 12); `attack_ms` 1–2000 (default 200); `release_ms` 1–8000 (default 500); ducks against narration only.
- `loudnorm_target` −24 to −9 LUFS (default −14); true peak −1.5 dBTP. Presets social −14, dialogue/podcast −16, broadcast −23. Measure/listen: no clipping/dead silence, voice clear, last word whole.
- Narration clips sum, not sequence; starts must not overlap; clip past timeline end = plan fix. Track/picture >0.1 s difference refused at mux.
- SFX minimal/motivated (one accent on cut/reveal); no SFX library — own/licensed via `file_import`, record rights, below voice.
