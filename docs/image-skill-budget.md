# Image-generation skill: token budget and workflow cost per request

Measured on the `image-studio-overhaul` worktree against `0.2.1`. Tokens are `cl100k_base`
(`tiktoken`); bytes are UTF-8. Re-measure after editing the skill:

```sh
node /home/jona/dev/upstream/skill-diet/skills/skill-diet/scripts/eval.mjs check skills/image-generation
python3 - <<'EOF'
import tiktoken
enc = tiktoken.get_encoding('cl100k_base')
print(len(enc.encode(open('skills/image-generation/SKILL.md').read())))
EOF
```

## What is always loaded

- `skills/image-generation/SKILL.md` — **981 tokens / 4,142 B** (was 3,579 tokens / 15,244 B):
  always read; it carries the whole workflow and the routing table.
- Every other file in `references/` is read **only when the case routes to it**. The total
  library is 30,563 tokens across 15 files, but no single request loads more than a few.

| Reference | Tokens | Bytes | Read when |
| --- | ---: | ---: | --- |
| `SKILL.md` | 981 | 4,142 | always |
| `styles-and-direction.md` | 1,912 | 7,429 | vague/thin request or direction undecided |
| `prompting.md` | 1,166 | 5,421 | prompt construction, references, route profile |
| `project-art-bible.md` | 3,608 | 14,888 | art-bible fields, project/set contract |
| `alpha-and-formats.md` | 2,320 | 9,709 | transparency/alpha/keying/format rules |
| `optimization.md` | 1,972 | 7,155 | weight, format choice, conversion, favicons |
| `brand-and-logo.md` | 1,662 | 7,104 | brand from scratch / logo discovery |
| `brand-assets.md` | 2,399 | 10,220 | raster slots of an approved mark |
| `marketing-and-campaigns.md` | 1,702 | 7,121 | campaigns, ads, social posts |
| `web-assets.md` | 1,523 | 6,684 | hero, OG/link card, web delivery |
| `icon-families.md` | 1,550 | 6,511 | icon/app-icon families |
| `product-and-marketing.md` | 1,293 | 5,887 | product shots, mockups, store images |
| `illustration-and-story.md` | 1,586 | 7,117 | illustration, panels, cast consistency |
| `game-assets.md` | 4,416 | 18,419 | sprites, tiles, game UI, environments |
| `reproducibility.md` | 2,473 | 10,460 | reproduce/edit, manifest, lineage |

## Per-request budget

"Loaded" = `SKILL.md` + the references a routed agent reads for that request (including
`prompting.md` when it builds the prompt with the route profile). Optional additions are named
so the cost stays visible.

| Request | Loaded files | Loaded tokens | Optional adds |
| --- | --- | ---: | --- |
| Simple icon (clear brief) | SKILL + icon-families + prompting | 3,697 | alpha (+2,320), optimization (+1,972) |
| Vague "dog icon" | SKILL + styles-and-direction + prompting + icon-families | 5,609 | — |
| Favicon / app-icon set (brand mark) | SKILL + icon-families + brand-assets + alpha + optimization | 9,222 | — |
| OG / link card | SKILL + web-assets + optimization | 4,476 | marketing (+1,702) |
| Hero / landing | SKILL + web-assets + prompting | 3,670 | styles (+1,912) |
| Product shot / mockup | SKILL + product-and-marketing + prompting | 3,440 | optimization (+1,972) |
| Marketing campaign / social post | SKILL + marketing-and-campaigns + prompting | 3,849 | web-assets (+1,523) |
| Brand from scratch / logo discovery | SKILL + brand-and-logo + prompting | 3,809 | styles (+1,912), brand-assets (+2,399) after approval |
| Illustration / story | SKILL + illustration-and-story + prompting | 3,733 | project-art-bible (+3,608) for a set |
| Game sprite / tileset | SKILL + game-assets + prompting | 6,563 | project-art-bible (+3,608), alpha (+2,320) |
| Reproduce / edit / project set | SKILL + reproducibility + project-art-bible + prompting | 8,228 | — |
| Weight/format/favicons only | SKILL + optimization | 2,953 | — |

Budget rules: `SKILL.md` stays ≤ 1,000 tokens (hard cap); a typical single-image request stays
under ~4,000 tokens; only project/set/game/approved-mark paths go higher, and only when those
cases actually apply. If a reference pushes a common path over budget, trim that reference or
split it; never grow `SKILL.md` past the cap.

## Before vs after

| Metric | Before | After |
| --- | ---: | ---: |
| `SKILL.md` | 3,579 tok / 15,244 B | 981 tok / 4,142 B |
| Simple icon path | ~6,085 tok (SKILL + icon-families) and often + project-art-bible (4,379) or reproducibility (3,053) | 3,697 tok (with prompting), 2,531 without |
| Whole library | ~35,200 tok across 9 refs | 30,563 tok across 15 files (3 new references + expanded scope) |

## Agent steps and turn cost

A "turn" is one model round trip. Tool calls batched in a turn are cheap relative to turns:
each extra turn re-reads the whole conversation context, so **rounds cost more than reference
tokens**. Reference tokens are paid once per task, on the turn the file is read.

| Path | Expected turns | What adds turns |
| --- | ---: | --- |
| Clear, complete request (one image) | 2–3 | turn 1: read skill, run provider profile / art-bible, generate; turn 2: inspect, verify, optimize, report |
| Vague or thin request ("dog icon") | 4–6 | +1 intake round (≤3–5 questions), +1 direction round (3–4 style options) |
| One-delta iteration | +1 per change | each iteration is its own round against the baseline |
| Brand from scratch / logo | 5–8 | intake +1, mark directions +1, black-and-white concepts +1, refine selected +1 per delta, applications after approval |
| Campaign / social creative | 3–5 | brief +1 if vague, concept variants +1, ratio variants |
| Reproduce / edit / project set | +1–2 | manifest record/approve/check, prompt hash |
| Verification / optimization / provider profile scripts | +0 turns | batched tool calls in the same turn; only their output tokens are added |

Guidance kept in the workflow: skip the intake round when the request is complete; skip the
direction round when the style is pinned; do not add manifest/prompt-hash steps for a single
image; do not force optimization. Each of those would add a round without improving the image.
