# Looks: palette, type, captions

Read when: choosing a HyperFrames palette, type scale, caption styling or contrast.

## Four palette directions

A palette is one decision: background, one ink, one accent, one surface. Pick one direction and use nothing outside it in that piece.

| Direction | Background | Ink | Accent | Surface |
| --- | --- | --- | --- | --- |
| Dark premium | `#0B0B0F` | `#F4F1EA` | `#C9A227` | `#1A1A22` |
| Clean corporate | `#FFFFFF` | `#101828` | `#1D4ED8` | `#F2F4F7` |
| Bold energetic | `#12002B` | `#FFFFFF` | `#FF2E63` | `#2B0B4A` |
| Warm editorial | `#FBF7F0` | `#241E19` | `#C2410C` | `#EFE5D8` |

- **Dark premium:** near-black with one gold line reads expensive — product/premium/trailer.
- **Clean corporate:** saturated blue on white survives small type — claims look audited, not advertised.
- **Bold energetic:** violet/electric pink holds contrast on a bright feed — first frame shouts.
- **Warm editorial:** paper/ink/burnt accent keeps a long narration readable without a second colour competing.

## Type scale per frame shape

Sizes in pixels at the frame's own width: title, body, smallest allowed (floor). One scale, four shapes; no text below the floor.

| Frame | Title | Body | Floor |
| --- | --- | --- | --- |
| 1920x1080 | 96 | 48 | 28 |
| 1080x1920 | 110 | 56 | 34 |
| 1080x1080 | 88 | 44 | 28 |
| 1080x1350 | 96 | 48 | 30 |
| 2560x1080 | 112 | 56 | 32 |

One weight per scale step, at most two type families per piece. A body line stays under about 42 characters; a title that needs two lines is two titles — cut it.

## Captions

- Lower safe area: bottom tenth is out of bounds; keep about 6% of the shorter side as margin above it.
- One line, one thought; two lines only when a name or number must stand alone.
- High contrast always: light ink on a darkened bar, or dark ink on a light plate; never mid-grey over a busy picture.
- Read at arm's length on a phone; if it fails, the size is wrong, not the text.

## Contrast floor

Every text/background pair clears 4.5:1 for body text and 3:1 for a title larger than 32 px. When a pair is close, change the surface and keep the ink. `validate` runs the engine's contrast check unless the render passed `noContrast`; a failing pair stops the render instead of shipping dim text.
