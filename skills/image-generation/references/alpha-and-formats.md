# Transparency and file formats

Read before generating when transparency, keying, a build format, or an exact size matters, and again when verifying the saved file. One rule every file defers to: **transparency is a measured property of the saved file, never of its name, prompt or header.**

## Why the shortcuts fail

- A `.png` can hold opaque RGB, fully opaque alpha, or a painted checkerboard where transparency was asked for; the extension names the container, not the pixels.
- "transparent background" is a request; a model without alpha answers by painting a fake transparency checkerboard — opaque grey pixels that survive conversion and show as a grid around a sprite.
- The tool's `alpha` field reads the saved file's header only: `present` (PNG colour type 4/6 or `tRNS`, WebP `VP8X` alpha flag / `VP8L` bit), `absent` (JPEG or no alpha chunk), `unverified` (unreadable). `present` means a channel exists, never that one pixel is transparent.

Proof is the script on the shipped file:

```bash
python3 "$SKILL/scripts/asset_report.py" <file> --require-alpha
```

It passes only when an alpha channel exists and at least one pixel is fully transparent; it reports a baked checkerboard separately. Exit 0 passes, 1 fails, and `problems` names the cause.

## Per-route capability

The tool dispatches through the provider `/image-generation` selected. Capabilities are fixed per route and a call cannot change them:

| Route / provider | Native alpha | Chooses format | Formats really returned | Reference images | `background: transparent` | Determinism tier |
| --- | --- | --- | --- | --- | --- | --- |
| `codex` — ChatGPT subscription | yes | yes | png, webp, jpeg | yes | dispatched with png/webp | `subscription` |
| `openai` — images wire | yes | yes | png, webp, jpeg | yes | dispatched with png/webp | `openai` |
| `google` | no | no | png | no | refused before sending | `gemini` |
| `openrouter` | no | no | png | model with image input | refused before sending | `openrouter` |
| `local:<id>` — in-process | no | no | png | no | refused before sending | `local` |

- On `google`, `openrouter` and local models, `background: transparent` is refused with one fixed sentence naming the remedy: generate on a flat key colour with `background` omitted and run `scripts/key_to_alpha.py`. Nothing is sent and no route is swapped.
- `transparent` with `jpeg` is refused everywhere (JPEG has no alpha). `opaque` and `auto` are accepted on every route; a route without the option is simply not sent one.
- `seed`/`size` are local-only; hosted routes ignore them (`ignored:` line) and have no steps parameter.

## The three ways to real alpha

1. **Native request** — on `codex` or `openai`, pass `background: "transparent"` with `outputFormat: "png"` (or `webp`), then still run `asset_report.py --require-alpha`: a route with the capability is not a guarantee the render used it.
2. **Flat key colour, then key out** — for every other case, generate on a flat saturated colour that appears nowhere on the subject, with `background` omitted (never `transparent`) and the key-ban sentence in the prompt, then:

```bash
python3 "$SKILL/scripts/key_to_alpha.py" art/staging/<file>.png \
  --out assets/character/<id>_front.png --key '#FF00FF' --tolerance 40 --max-residue 0
python3 "$SKILL/scripts/asset_report.py" assets/character/<id>_front.png --require-alpha --expect-size 32x32
```

`key_to_alpha.py` makes pixels within `--tolerance` (default 40 RGB distance) fully transparent, despills touched soft pixels, and refuses to publish while any visible key-coloured pixel remains: over `--max-residue` (default 0) it exits 4, prints how many remain and writes nothing. Keep the staging original; keying is lossy and tolerance may need changing.

3. **Matte removal (external, opt-in)** — for a subject on a busy or photographic background with no flat key: the person may install and run a background-removal tool in their own environment (`rembg` or similar ONNX segmentation). This package ships and runs none of it automatically; never install packages or download weights without explicit approval. Name the external step in the report and verify its output with `asset_report.py --require-alpha` and the fringe share.

## Choosing the key colour

Default `#FF00FF` (magenta). Change it when the subject or palette uses magenta/pink/purple/violet; the key is a project decision (`technical.key_colour` in the bible, required when `background` is `chroma_key`) so a set keys consistently. Keep it out of palette roles.

| Subject or palette | Key |
| --- | --- |
| default, no magenta/pink | `#FF00FF` |
| magenta, pink, purple, violet | `#00FF00` (green) |
| green foliage or clothing | `#0000FF` (blue) |
| green and blue both present | `#FF00FF` and remove magenta from the palette, or use matte removal |

## The key-ban sentence

The key colour must not appear on the subject, and the background must be one flat colour with nothing on it. State both in the delta or exclusion list:

> flat solid #FF00FF background, no shadow on the background, no gradient, and no #FF00FF anywhere on the subject

*Flat solid* forbids gradient/texture behind the subject; *no shadow on the background* prevents the grey puddle that keying turns into a halo; *no key colour on the subject* protects an accent that would be keyed out. If the subject genuinely contains the key colour, change the key, not the sentence.

## Halos, fringes and despill

- **Halo**: a light rim where the subject met the background; `key_to_alpha.py` despills the soft pixels it keys. A rim after that means the render put a soft shadow on the background — regenerate with the key-ban sentence.
- **Fringe share**: percentage of visible pixels neither fully transparent nor fully opaque; `asset_report.py` prints it. Pixel art wants it near zero; use `pixel_normalize.py --binary-alpha 128` and re-measure rather than accept a soft edge the engine blends.
- **Premultiplied alpha and edge bleed**: an engine filtering straight alpha pulls colour from transparent pixels into the edge (dark/coloured outline). Two file-level defences: keep transparent pixels' RGB near the nearest opaque colour, and keep logical size so the engine uses nearest-neighbour. Premultiplied import is the engine's setting; state the intended filter (`nearest` for pixel art, linear for painted) in the handoff.
- **Baked checkerboard**: two alternating grey fills at full alpha; `asset_report.py` reports `baked checkerboard: N px blocks of #X and #Y cover D% of the image`. Keying it is unreliable — regenerate on a key colour with `background` omitted.

## Formats

| Format | Use for | Never use for | Route behavior |
| --- | --- | --- | --- |
| `png` | sprites, tiles, icons, UI, sheets, anything with alpha | — | default; the only format on `google`, `openrouter`, local |
| `webp` | large opaque backgrounds/key art at lossless settings | pixel-art sprites unless the pipeline is verified lossless | `codex` and `openai` only; asking elsewhere is refused |
| `jpeg` | opaque backgrounds, concept art, portraits | any asset with transparency | refused with `background: transparent` |

Refused formats are refused before anything is sent, with one sentence naming what the route returns. Nothing is converted or relabelled: the saved file's extension and MIME are the real format, which is why the alpha header read means something. For weight, compression and format-conversion choices, use `references/optimization.md`.

## Size, grid and filtering

- **Power of two** is an atlas requirement, not an art rule: if the engine needs it, make the sheet total a power of two rather than padding every frame.
- **Exact cell sizes** matter more than canonical sizes: every frame of an action and every icon in a set share one cell; `asset_report.py --expect-size` checks it.
- **Nearest-neighbour everywhere** for regrid, preview and upscale; a smooth filter turns pixel art into a blurred photograph of it and is irreversible.
- **Filtering at import** is the engine's setting; state intended filter in the handoff instead of assuming it.
- **Logical pixel scale**: with "1 logical pixel = 4 screen pixels", ship the logical-size file and let the engine scale rather than shipping a 4x file it will blur again.

## Verification and failure routing

```bash
python3 "$SKILL/scripts/asset_report.py" <file> --require-alpha --expect-size 32x32 --max-colors 16
```

| Script says | Meaning | Fix |
| --- | --- | --- |
| `no alpha channel; a painted checkerboard or a missing key-out is not transparency` | no alpha at all | key it (`key_to_alpha.py`) or use a native-alpha route |
| `alpha channel is fully opaque; ...` | channel exists, nothing transparent | key-out not run or wrong key colour |
| `baked checkerboard: ...` | transparency painted, not made | regenerate on flat key colour with `background` omitted |
| `size is AxB but WxH was expected` | wrong cell | regrid to exact size or fix the bible canvas |
| `N colours, over the M allowed by --max-colors` | palette drift | `pixel_normalize.py --palette`/`--colors`, or regenerate if composition is off |
| `the subject touches the left/right/top/bottom edge` | framing cut | regenerate with breathing room; never crop to pass |
| `the bottom-center pivot does not fall inside the WxH cell` | wrong cell for the art | fix the canvas, not the art |
| `problems: none` and fringe share well under 1% | measured transparency | record and deliver |

`key_to_alpha.py` exit 4 with `N key-coloured pixels remain visible (#HEX)` is a failed asset, not a warning: change the key, raise tolerance only when the subject legitimately contains a near-key colour, or regenerate.
