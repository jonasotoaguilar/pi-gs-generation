---
name: image-generation
description: "Trigger: raster image, app icon, favicon, brand mark, web hero, OG, product, illustration, comic, sprite, pixel art. No vector/logo geometry."
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "3.0"
---

## Activation Contract

- Raster images/edits (Decision Gates); not vector geometry (design logo workflow) or `read`-viewing.
- CODEMODE `image_generate`: await tools.image_generate({prompt, saveDir, ...}); route from `/image-generation`; no provider/model/steps/quality/count/aspect; seed/size local-only (hosted ignores); skill gates tool.

## Hard Rules

- Open every image; transparency measured (asset_report.py --require-alpha), not extension/prompt/header.
- `art/art-bible.json` style/direction required; compose `art_bible.py prompt`, validate `--strict`.
- Baseline: one change/iteration, failed=failed, never overwrite; drafts art/staging, finals assets/<kind>, heroes assets/references/; art/ no finals.
- No named artists/studios, trademarks/brands, celebrities/likeness; render≠photo, screen≠screenshot; no unobserved claims.

## Decision Gates

| Situation | Read / action |
| --- | --- |
| Vague/thin ("dog icon") | intake + 3–4 directions → styles-and-direction.md |
| Brand from scratch / logo discovery | brand intake + 3–4 mark directions → brand-and-logo.md (black-first symbol concepts; raster limits) |
| Campaign/ad/social creative | marketing-and-campaigns.md (product shots → product-and-marketing.md) |
| Edit/reproduce/transparency/optimize | prompting.md, reproducibility.md, alpha-and-formats.md, optimization.md |
| Vector | out of scope |

## Execution Steps

1. **Triage + intake.** Clear vs vague/thin ("dog icon"). Thin → options/defaults; ask ≤3–5 pixel questions: purpose/audience; subject/action/focal; usage+size/ratio+format+transparent/opaque (icon/logo/web); must-haves/avoid. Never guess transparency; freedom → assumptions.
2. **Direction.** Ambiguous → 3–4 options (name + signature + best use; pixel art, flat-vector, cartoon, anime/chibi, semi-realistic/3D/clay, painterly); pick/refine.
3. **Contract + prompt.** art/art-bible.json (minimal one image; full sections only set/sequence/game/brand): style art_direction, medium, composition, detail_level, palette+palette_scheme, lighting/shading/shape/line (texture/mood optional), locks.style_lock/exclude, technical canvas/format/background; validate --strict. art_bible.py prompt --asset <id> --delta "<one change>"; order scene→subject→details→constraints/avoid→output intent; refs edit-target/style/character/composition.
4. **Generate one.** tools.image_generate({prompt, saveDir:"art/staging", background?, outputFormat?}); look.
5. **Inspect + verify.** Look; verify: dimensions, alpha if required (asset_report.py --expect-size/--require-alpha), weight/format (image_inspect.py), kind checks if needed (palette cap, pivots, tile seam, contact sheet); one change vs baseline; honest report, eye checks.
6. **Deliver.** Finals assets/<kind>; optimization.md when weight/format/conversion/favicon applies, never forced; keep masters. Reproduce/edit/project/set only: prompt file+sha256 art/staging/<id>.prompt.txt; asset_manifest.py record (--require-alpha if required), read checks.ok, approve on go, check.

## Output Contract

- Report: paths, draft/approved, size+ratio+how, direction+bible, route/model/tier, prompt hash, seed, alpha verdict+script, checks+skips, eye checks, honesty, risks+next.

## References

- Routing (case→file): references/styles-and-direction.md thin/direction;references/prompting.md prompt/route profile;references/project-art-bible.md bible;references/brand-and-logo.md brand from scratch;references/brand-assets.md approved mark;references/marketing-and-campaigns.md campaigns/ads/social;references/web-assets.md web;references/icon-families.md icons;references/product-and-marketing.md product;references/illustration-and-story.md story;references/game-assets.md game;references/alpha-and-formats.md alpha/formats;references/reproducibility.md reproduce/edit;references/optimization.md weight/format.
