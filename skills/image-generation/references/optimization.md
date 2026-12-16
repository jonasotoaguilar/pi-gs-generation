# Optimization and web delivery

Inspect; convert only when format/budget needs it; keep original if larger or lossier.

## Format decision matrix

| Asset | Format | Rule |
| --- | --- | --- |
| Simple geometrically-built icons, logo marks, line art, diagrams | SVG | Minified, scalable; one vector source. |
| Photos, AI renders, complex illustration, painted art, textures | JPEG, WebP or AVIF | Raster; measure lossy quality. |
| Pixel art, sprites, tiles | PNG or lossless WebP | Never vectorize, never lossy. |
| Screenshots, UI text, flat graphics | PNG or lossless WebP | PNG-8 only for flat art; lossy blurs text. |
| Transparency | PNG, WebP or AVIF | Never JPEG (no alpha). |
| JPEG delivery | Progressive JPEG | Progressive; strip metadata only after baking EXIF orientation. |

Quality mapping: **JPEG 80 ≈ WebP 82 ≈ AVIF 64**, **JPEG 60 ≈ WebP 65 ≈ AVIF 50**. Keep ICC unless
converting to sRGB; warn/refuse stripping non-sRGB. Strip metadata only after baking EXIF
orientation (`ImageOps.exif_transpose`,
[Pillow](https://pillow.readthedocs.io/en/stable/reference/ImageOps.html)). Standards:
[web.dev formats](https://web.dev/learn/design/image-formats), [W3C SVG](https://www.w3.org/TR/SVG2/).

## When not to optimize (optimization hurts)

- **Already tiny SVG:** saves little, risks breakage.
- **SVGO path precision:** number rewriting distorts curves, strokes, joins
  ([SVGO](https://github.com/svg/svgo)); minify conservatively and inspect the render.
- **Source masters:** keep full-quality originals; optimize exports only.
- **Pixel-exact assets:** sprites, tiles, masks, grid favicons, fixtures — no lossy,
  quantization, resampling.
- **Icon fonts:** keep source glyphs; optimize fonts separately.
- **Legal, medical, archival metadata:** EXIF/IPTC/ICC may be required evidence; never strip
  without owner decision.
- **Quantization banding:** gradients, skies, faces, translucent edges band in PNG-8.
- **Lossy on text/UI:** ringing/chroma subsampling blurs text; use PNG/WebP lossless.
- **Output larger than input:** keep original, report `smaller: false`.

## Practical budgets

Set `--max-bytes` from the page goal
([Lighthouse](https://developer.chrome.com/docs/lighthouse/overview)).

| Asset | Budget | Notes |
| --- | --- | --- |
| SVG icon | ~1–10 KB | Minified; no embedded raster/scripts/live text. |
| SVG logo | ~5–20 KB | Outline type; one source. |
| `favicon.ico` | ~5–15 KB | 16/32/48 in one ICO. |
| Favicon PNG | ~1–5 KB | 16/32/48px if ICO unused. |
| `apple-touch-icon.png` | ~10–30 KB | 180×180 opaque; iOS masks. |
| PWA icons | 192×192, 512×512 PNG | Manifest `any` plus padded `maskable`. |
| OG card | 1200×630 JPEG or PNG | Compatible raster + `og:image:width`, `og:image:height`, `og:image:alt` ([OGP](https://ogp.me/)). |
| Hero | 640–2000w set | `srcset`/`sizes`; one crop per layout band. |

## Web delivery

- **Responsive:** `srcset` + `sizes` with real layout width
  ([web.dev responsive](https://web.dev/learn/design/responsive-images)).
- **Formats:** `<picture>` AVIF, WebP `<source>`, compatible JPEG/PNG `<img>` (MDN `<picture>`).
- **No CLS:** explicit `width`/`height` or CSS `aspect-ratio`
  ([web.dev CLS](https://web.dev/articles/cls)).
- **Hints:** `loading="lazy"` below fold, never LCP; `fetchpriority="high"` only LCP;
  `decoding="async"` off-critical
  ([web.dev lazy](https://web.dev/learn/performance/lazy-loading)).
- **Dark mode:** `<picture>` `media="(prefers-color-scheme: dark)"` or inline SVG `currentColor`.
- **Naming/cache:** lowercase hyphenated content-hashed names, immutable caching; keep favicon
  paths stable.
- **Manifest:** `name`, `start_url`, `display`, `background_color`, `theme_color`, `icons` with
  relative `src` ([W3C manifest](https://www.w3.org/TR/appmanifest/)).

## Favicon, Apple and PWA

- **Favicon:** `favicon.ico` with 16×16/32×32/48×48 entries or 16/32/48 PNGs; verify ICO has
  every requested size.
- **Apple:** `apple-touch-icon.png`, 180×180 opaque; transparent master needs `--apple-background`,
  never guess white.
- **PWA:** 192×192 and 512×512 PNGs `purpose: "any"`, plus 512×512 `purpose: "maskable"` on
  solid `--background`, artwork in central 80% safe zone
  ([web.dev maskable](https://web.dev/articles/maskable-icon)).

## Accessibility

- Concise **alt text** for function/content in page language, not "image of…"; decorative images
  `alt=""` (empty, not omitted) ([MDN alt](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/img#alt)).
- Charts/diagrams need short alt plus nearby description; OG cards need `og:image:alt`.
- **Contrast:** text over an image must meet WCAG contrast against the actual band with real copy
  colour ([W3C contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)).

## Script index

All print one sorted JSON object with `--json`, write atomically, never overwrite without `--force`,
use no network, exit 0 ok / 1 failed checks / 2 usage-missing-unreadable / 4 nothing published.
`svg_minify.py` is stdlib-only; the others need Pillow only.

```bash
python3 scripts/image_inspect.py icon.svg --profile icon --json
python3 scripts/image_convert.py hero.png --out hero.webp --format webp --quality 82
python3 scripts/icon_set.py master.png --out-dir icons --apple-background '#FFFFFF' --maskable 512 --background '#FFFFFF'
python3 scripts/svg_minify.py logo.svg --out logo.min.svg --drop-comments --collapse-whitespace
```

- **`image_inspect.py PATH`** (`--profile`, `--max-bytes`, `--require-format`, `--require-alpha`,
  `--expect-size`): raster facts, metadata, ICC, problems, budget (favicon 15 KB, icon 10 KB, logo
  20 KB, og/hero 300 KB; `--max-bytes` wins); SVG `viewBox` and `<image>`/`<script>`/`<text>`
  counts; unknown/missing/invalid XML exit 2, failed checks exit 1.
- **`image_convert.py INPUT --out OUT --format png|webp|jpeg|avif`**: WebP/AVIF lossless by default;
  JPEG needs `--lossy`/`--quality`, refuses `--lossless`; alpha to JPEG needs `--flatten`;
  `--colors` needs `--lossy`, refuses partial alpha unless `--allow-alpha-quantize`; SVG
  input/target refused; auto-orients EXIF; metadata/ICC flags only (non-sRGB ICC strip refused);
  `out == in` refused; existing needs `--force`; over `--max-bytes` exits 1, writes nothing.
- **`icon_set.py MASTER --out-dir DIR`**: master raster, square, >= largest size (no upscale);
  nearest for pixel art; verified `favicon.ico`, `icon-<size>.png`, `apple-touch-icon.png` (180
  opaque), optional maskable PNG and manifest; transparent master without `--apple-background` or
  `--maskable` without `--background` refused; preflights destinations; existing without `--force`
  exits 4, nothing written.
- **`svg_minify.py INPUT.svg --out OUT.svg`**: XML-aware, preserves text/CDATA/attribute semantics
  and structure, re-parses output; invalid XML/non-SVG exits 2; `out == in`/existing without
  `--force` refused; non-smaller exits 4, over `--max-bytes` exits 1, both write nothing; never
  rasterizes.

ImageMagick (`magick`) and `ffmpeg` are optional external fallbacks for other operations
(SVG rasterization, filters, video frames); not dependencies.
