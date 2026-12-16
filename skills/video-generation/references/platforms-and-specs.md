# Platforms, shapes and specs

Read when: shape, duration class, platform/placement, publish target, cutdowns, safe zones, loudness or files. Verify current destination spec at build time and record it.

## Shapes

| Class | Shape | Pixels | fps | Cap | Use |
| --- | --- | --- | --- | --- | --- |
| L | `16:9` | 1920x1080 | 30 | none | YouTube, web, presentation, explainer, trailer |
| V | `9:16` | 1080x1920 | 30 | 180 s | Shorts, Reels, TikTok, Stories |
| S | `1:1` | 1080x1080 | 30 | 60 s | Square/LinkedIn/cross-post |
| F | `4:5` | 1080x1350 | 30 | none | Instagram/Facebook feed |
| Cinematic | `21:9` | 2560x1080 | 30 | none | Trailer, key-art, hero/ambient |

Timeline size selects profile; keep `plan.shape`, `plan.platform`, timeline size equal ([compose-and-render.md](compose-and-render.md)).

## Platform → shape / target

| Platform | Shape | Target |
| --- | --- | --- |
| Instagram feed | `4:5`/`1:1` | `instagram` |
| Instagram Reels/Stories | `9:16` | `reels` |
| TikTok | `9:16` | `tiktok` |
| YouTube | `16:9`/`21:9` | `youtube`/`trailer` |
| YouTube Shorts | `9:16` | `youtube-shorts` |
| Facebook feed/Reels | `16:9`/`1:1`/`4:5`/`9:16` | `facebook` |
| X | `16:9`/`1:1`/`9:16` | `x` |
| LinkedIn | `16:9`/`1:1`/`4:5` | `linkedin` |
| Pinterest | `4:5`/`9:16` | `pinterest` |
| Web/embed/ambient | `16:9`/`9:16`/`1:1` | `web` |
| Cinematic hero / other | `21:9` / chosen | `trailer` / `generic` |

Publish ids: `youtube`, `youtube-shorts`, `tiktok`, `reels`, `instagram`, `facebook`, `x`, `pinterest`, `linkedin`, `trailer`, `web`, `generic`. Shape mismatch = second production (recompose/crop, never stretch/letterbox).

## Duration, cutdowns, variants

- Short 7–60 s, hook 1–3 s, one idea/CTA, loop friendly. Long 1–15 min, hook 3–5 s, chapters/recap/callback.
- Cutdowns 15/30/60 s: reselect beats, re-land hook+CTA; never speed master/cut mid-word; separate timeline/render.
- Ratio variants recompose/crop around subject, re-check captions/safe zones; never stretch; impossible crop = second production.

## Safe zones (verify live UI)

| Shape | Keep text/faces/CTA from | Captions |
| --- | --- | --- |
| `9:16` | top 10–12%, bottom 20–25%, right 10–15% | centered above lower UI, ~8% side margins |
| `4:5`/`1:1` | bottom 18–20%, sides 6–8% | lower third above safe area |
| `16:9` | bottom 10%, title-safe 5% | lower third, 40 px side at 1080p |
| `21:9` | bottom 8–10%, center clear | lower third, minimal lines |

Autoplay muted: first frame + captions carry hook. Burn captions default; sidecar SRT for upload/localization ([captions-and-localization.md](captions-and-localization.md)).

## Loudness / files

- Integrated social/feed −14 LUFS; dialogue/podcast −16; broadcast −23 (EBU R128). True peak −1.5 dBTP; no clipping/dead silence. `loudnorm_target` −24 to −9 (default −14); measure finished mix.
- Video H.264 `yuv420p` MP4, 30 fps timeline, profile CRF; audio AAC 192 kbit/s 48 kHz stereo; silent valid when no voice/music.
- Upload limits/bitrate/re-encode/format rules change; read at destination. Package enforces only declared shape/cap/title/metadata/chapters.
