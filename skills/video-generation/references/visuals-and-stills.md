# Visuals, stills and clips

Read when: sourcing pictures/clips, importing own media, generating stills, using stock, generating local Wan clips, or checking fit/rights/motion on stills.

## Source policy

| Source | Route | Rights / limits |
| --- | --- | --- |
| Own app photos/screenshots/footage | `video_assets({operation:'file_import', slug, path})` | Person's own; manifest records digest/name/size, claims no licence/author/provider. Keep real capture; never send product screenshot to a video model as generation input |
| Generated stills | Read [stills-generation.md](stills-generation.md) first (video stills; standalone raster assets use [skills/image-generation/SKILL.md](../../image-generation/SKILL.md)), call `tools.image_generate({prompt, saveDir?, ...})` in codemode, then `file_import` the saved file | Video frame rules in stills-generation.md; local `seed`/`size` only (hosted ignores); no readable text/logos in generated pixels |
| Stock Pexels/Pixabay | `stock_search`, then `stock_fetch` with candidate unchanged | Provider licence/author/page recorded; free stock terms apply; only when `video` section is Pexels/Pixabay |
| Local Wan clips | `video_generate` with confirmation | Only when `video` section is a Wan entry; hero beats only; no licence/author claim; stock↔Wan exclusive |

- Stock vs Wan are exclusive: stock options (Pexels, Pixabay, Wikimedia Commons, NASA Image and Video Library, Internet Archive) refuse `video_generate`; Wan refuses `stock_search`/`stock_fetch`. Own media and generated stills work under either. Never mix stock and generated clips; a piece is all stock or all generated.
- Keyless stock options need no key and no install: **Wikimedia Commons** (`wikimedia`), **NASA Image and Video Library** (`nasa`) and **Internet Archive** (`archive`). Pick them in `/video-generation` → `Video`; they answer `ready` without `/login`.
- Stills + Ken Burns/motion graphics fill most beats; reserve slow/expensive AI video for a hero beat where motion matters.

## Generated stills

- Read [stills-generation.md](stills-generation.md) first: it owns the video-frame tool contract, shot planning, composition/safe zones, cross-scene consistency, prompt structure, failure→fix table and when not to generate. Standalone raster assets stay with the `image-generation` skill.
- Frame ratio/crop headroom, calm areas where captions/titles go, no baked titles/captions/signs/UI words/logos, no camera instructions in a still; a generated interface is an illustration, not a real screenshot — import real app captures for product.
- Save the generated image, look at it, then `file_import`. Record prompt/style/seed only for reproduce/edit/project ([reproducibility.md](reproducibility.md)).

## Stock

- `stock_search` takes `kind` (`video`|`image`), `query`, optional `orientation` (`landscape|portrait|square`), optional `limit` 1–20. Deterministic order (provider, id, page URL); do not re-sort.
- Query = in-frame content: subject, action, setting, light, lens (~12 words, one idea); no brand/camera model/f-stop/shutter ([direction-and-film-grammar.md](direction-and-film-grammar.md)).
- Orientation: `16:9`/`21:9` landscape (crop 21:9), `9:16` portrait, `1:1` square, `4:5` portrait. Pexels filters all three; Pixabay images horizontal/vertical only, videos no orientation — filter width/height yourself. Keyless sources are asked without an orientation filter.
- **Keyless sources and their rules:**
  - **Wikimedia Commons**: open MediaWiki API (no key; sends an identifying User-Agent). Videos arrive as `webm`/`ogv` (kept with their real extension), images as `jpeg`/`png`/`webp`. Licence is per file from Commons metadata; only Public Domain/CC0/CC BY/CC BY-SA are offered, NC/ND and unknown are dropped; the author is recorded.
  - **NASA Image and Video Library**: open API (no key). Videos resolve through the asset list to an `mp4` rendition (`~large`/`~medium`/`~orig`), images to the largest linked picture; licence is `NASA Media Usage Guidelines`, author `NASA`. Video width/height/duration may be unstated until the file is probed.
  - **Internet Archive**: open advanced-search + metadata APIs (no key). Only items whose `licenseurl` is a free Creative Commons/public-domain mark are offered (NC/ND dropped); the chosen file is an `mp4`/h.264 derivative under the 64 MiB cap (or the largest jpeg/png/webp for images); downloads redirect to archive data hosts, which stay pinned to `*.archive.org`.
- Choose: duration covers segment + in-point; width/height ≥ target frame; read licence/licenceUrl/author/bytes. One pick per segment; share only a real repeat.
- `stock_fetch` downloads candidate unchanged (≤64 MiB) and records digest/source/licence/licenceUrl/author/size/duration in `assets.json` under stable `<kind>-<NN><ext>`. Pass candidate exactly as returned.
- Licences are the providers' own named ones: **Pexels License** (`https://www.pexels.com/license/`) and **Pixabay Content License** (`https://pixabay.com/service/license/`); both are free stock terms, no resale of unaltered copies. The download is the best usable rendition: Pexels video's largest `video/mp4` (photo original or `large2x`/`large`), Pixabay video's `large` (photo `largeImageURL`/`webformatURL`).
- Refusals (missing/wrong key, 403, 429, 5xx, non-https/host, oversize, redirect) reported verbatim and stop; no retry with another provider or generation. Licence/author stay with file wherever published.

## Own media and fit

- `file_import` copies one file (≤64 MiB) after probing; needs no configured section. Answers `fit:` against plan frame:
  - `fits`: both sides reach frame.
  - `upscaled <factor>`: capture larger, set motion `none`, or accept softness and say so.
  - `padded`: shape differs so bars appear; capture at frame shape or choose intentional bars over matching background.
  - `not checked`: write `plan` first or import a file with probed picture size.
- Bring ≥ frame pixels; for zoom/pan bring ~2× frame pixels. Screenshot goes directly into shot, never through video model as generation input. Reuse one capture/crop/grade as consistency anchor.
- Device frame/floating window is HyperFrames-only (draw frame markup, place still inside); on ffmpeg still goes full frame ([hyperframes.md](hyperframes.md)).

## Local Wan clips

- Pool: `wan21-t2v-1.3b-q4` (text only, 832x480/480x832, max 81 frames @16 fps ≈5.06 s); `wan22-ti2v-5b-q3/q4/q8` (text+image, 1280x704/704x1280, max 121 frames @24 fps ≈5.04 s). One call = one clip; never chain generations; split the scene.
- `video_generate` takes `prompt`, optional `seed`, `seconds`, `size`, `from_asset`, `confirm`. First call returns `confirmation_required` (model, frames, size, slowness), spends nothing; call again with `confirm:true` after approval.
- **Install and GPU:** the row only becomes ready after the local runtime is prepared: GPU detection first, then a confirmation naming the pinned downloads (binding/model file sizes, free-disk headroom ~1.05×, Apache-2.0 declared, shared components), then the pinned binding npm install and model download; Vulkan loader+driver (or the platform GPU layer) must already exist — the plugin never installs system packages. Pool rows state download size and `fits`/`may-not-fit` from a memory lower-bound estimate (`wan22-ti2v-5b-q4` is the recommended default). Defaults when omitted: `seconds=5`, the model's first size preset; internal `flowShift=5` is not a caller knob.
- `seconds` converts at model fps and snaps to `4k+1` frames (min 5); `size` one of model presets, sides snap to 16; `seed` 0–4294967295, omitted → drawn/reported. 5B accepts `from_asset` (recorded image) for image-to-video; 1.3B text-only refuses it.
- Prompt: 80–150 words (target, unconfirmed) in four slots — subject, one slow action in frame, scene/light, spatial relation; one background movement; no readable text, multi-face dialogue, real likeness or exact beat timing. `video_generate` takes `what the clip shows, never a camera instruction`: camera moves belong to the timeline/HTML motion ([direction-and-film-grammar.md](direction-and-film-grammar.md)).
- Real product uses person's photo (`file_import`) then `from_asset` on 5B; never claim generated invented product. Failures stop/verbatim, never replaced with stock/stills; same seed/prompt/size/frames asks same clip but bytes not promised identical.
- Look test first: inspect first frame/hero clip before long/expensive renders; check deformity, flicker, extra subject, invented text, wrong camera, frozen frame. Max 3 takes/shot, then ask; one change/take.

## Rights and disclosure

- Never invent rights/consent/likeness/endorsements/product claims. Do not name real people/celebrities for generation; use described strangers or own cleared footage.
- Record licence/author/source/attribution in `assets.json`; CC-BY attribution in publish notes/metadata; generated/own media claim no licence they lack. Disclose AI-generated media where platform/store/law requires; keep source rights notes in `publish.notes`.
