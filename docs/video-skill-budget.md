# Video-generation skill: token budget and workflow cost per request

Measured on the `video-studio-overhaul` worktree (T5b). Tokens are `cl100k_base` (`tiktoken`);
bytes are UTF-8. Re-measure after editing the skill:

```sh
node /home/jona/dev/upstream/skill-diet/skills/skill-diet/scripts/eval.mjs check skills/video-generation
python3 - <<'EOF'
import tiktoken, pathlib
enc = tiktoken.get_encoding('cl100k_base')
for p in pathlib.Path('skills/video-generation').rglob('*.md'):
    b = p.read_bytes()
    print(f'{len(enc.encode(b.decode())):5d} tok {len(b):6d} B {p}')
EOF
```

## Before vs after

| Metric | Before (28 refs, base 0.3.0) | After (15 refs, T5b) |
| --- | ---: | ---: |
| `SKILL.md` | 3,238 B / 810 tok | **3,640 B / 956 tok** |
| `references/` | 78,334 B / ~19,582 tok across 28 files | **59,237 B / 15,136 tok across 15 files** |
| Total skill text/files | ~85,885 B / ~21,471 tok | **67,782 B / 17,442 tok** (incl. NOTICE + 5 assets) |

`SKILL.md` stays under the 1,000-token hard cap; references were consolidated from 28 routed files
to 15 (one meaning in one place), cutting ~4,400 reference tokens and ~19 KB while adding video
types, direction/prompt dialects, platform specs, psychology, localization, image reuse, QC and
budget routing.

Re-measured after `video-production-fixes`, `elevenlabs-voice-catalog`, `video-review-tools`,
`video-stills-reference` and `keyless-stock` (new rules routed to references instead of growing
`SKILL.md`): `SKILL.md` **3,893 B / 985 tok**; `references/` + `assets/` **85,620 B / 21,688 tok**;
total **90,979 B / 22,984 tok**. The hard cap still holds.

## Files after (measured)

| File | Bytes | Tokens | Read when |
| --- | ---: | ---: | --- |
| `SKILL.md` | 3,640 | 956 | always (workflow + case→file routing) |
| `references/video-types.md` | 5,454 | 1,466 | type/template/beats |
| `references/direction-and-film-grammar.md` | 7,763 | 1,873 | vague/thin direction round; style/grammar; generated-clip prompts |
| `references/platforms-and-specs.md` | 3,148 | 1,030 | shape/platform/target/safe zones/loudness/cutdowns |
| `references/psychology-and-hooks.md` | 3,568 | 786 | hook/retention/claims/ethics |
| `references/audio-and-voice.md` | 4,823 | 1,347 | narration/TTS/music/mix/licences |
| `references/captions-and-localization.md` | 4,405 | 1,174 | captions mode/style/safe zones; multi-language artifacts/renders |
| `references/visuals-and-stills.md` | 6,322 | 1,563 | own media, generated stills, stock, Wan clips, fit/rights |
| `references/compose-and-render.md` | 4,834 | 1,269 | timeline schema, captions mode/style, render/probe, publish |
| `references/hyperframes.md` | 1,997 | 469 | HyperFrames choice/pin/finality/captions-in-HTML |
| `references/compose/hyperframes/composition.md` | 3,146 | 746 | composition root/clips/layout/ids/media |
| `references/compose/hyperframes/animation.md` | 2,265 | 543 | motion/allowlist/determinism bans/blueprint |
| `references/compose/hyperframes/cli.md` | 2,709 | 685 | steps/flags/workspace/manifest |
| `references/compose/hyperframes/design.md` | 2,297 | 666 | palettes/type scale/captions/contrast |
| `references/qc-and-verify.md` | 3,728 | 861 | pre-ship QC/fix map/honest review/rounds |
| `references/reproducibility.md` | 2,778 | 658 | determinism tiers/seeds/manifests/lineage |
| `assets/plan.json` | 351 | 110 | plan template (new optional fields included) |
| `assets/script.json` | 431 | 131 | script template |
| `assets/scene_plan.json` | 852 | 244 | scene-plan template (motion objects aligned) |
| `assets/timeline.json` | 1,343 | 439 | timeline template (`captions_mode`/`caption_style`/audio) |
| `assets/publish.json` | 462 | 115 | publish template |
| `NOTICE.md` | 1,466 | 311 | attribution |

Templates and NOTICE are copied/consulted, not loaded as prose. No file in the skill exceeds 50 KB
(largest: `direction-and-film-grammar.md`, 7,763 B).

## Per-request budget

"Loaded" = `SKILL.md` (956 tok) + the routed references a request reads to build its cut; optional
adds are named separately. Verification adds `qc-and-verify.md` (+861 tok) on every delivered path.
Heavy paths read more than one knowledge file because the format genuinely needs it; read only the
references the case routes to.

| Scenario | Loaded files (besides SKILL) | Loaded tokens | Optional adds |
| --- | --- | ---: | --- |
| Clear social short (stills + voice/synth + burn) | platforms, audio, compose | 4,602 | +QC 861; +captions 1,174 for sidecar/style |
| Vague/thin short (intake + direction) | direction, platforms, audio, compose | 6,475 | +QC 861; +video-types 1,466 |
| Explainer / educational | video-types, platforms, audio, compose | 6,068 | +QC 861; +captions 1,174 |
| Presentation / HyperFrames | hyperframes, composition, animation, cli, design, compose | 5,334 | +QC 861; +platforms 1,030 |
| Trailer / cinematic | video-types, direction, platforms, audio, compose | 7,941 | +QC 861; +psychology 786 |
| Report / update | video-types, platforms, compose | 4,721 | +QC 861; +audio 1,347 if voiced |
| Product demo | video-types, visuals, compose | 5,254 | +QC 861; +platforms 1,030; +audio if voiced |
| Marketing campaign | psychology, platforms, video-types, compose | 5,507 | +QC 861; +audio 1,347; +visuals 1,563 |
| Narrative / series | video-types, direction, audio, compose | 6,911 | +QC 861; +visuals 1,563 |
| Silent b-roll | platforms, audio, compose | 4,602 | +QC 861 |
| Local Wan hero | visuals, audio, compose | 5,135 | +QC 861; +video-types 1,466 if template unclear |
| TTS-only | audio, compose | 3,572 | +QC 861; +captions 1,174 if sidecar |
| Multi-language localization | captions, audio, compose | 4,746 | +QC 861; +platforms 1,030 |
| Reproduce / edit | reproducibility, compose | 2,883 | +QC 861 = 3,744; +prompt/manifest files only if reproducing/editing/project |

## Agent steps and turn cost

A turn is one model round trip; tool calls batched in a turn are cheap relative to turns because
each turn re-reads conversation context. Reference tokens are paid once, on the turn the routed
file is read.

| Path | Expected turns | What adds turns |
| --- | ---: | --- |
| Clear complete request, one cut | 3–5 | turn 1 preflight + plan/contract; turn 2 assets/script (batched); turn 3 compose/render/probe; turn 4 QC/publish |
| Vague or thin request | 5–8 | +1 intake round (≤5–7 questions), +1 direction round (3–4 options), +1 look/approval if render is long |
| Presentation / HyperFrames | 4–7 | +1 composition write; +1 validate/inspect repair if refused; +1 first-frame look test |
| Product demo / screencast | 3–5 | +1 concept/stills look test when screenshots or generated stills are ambiguous |
| Marketing campaign / variants | 4–7 | +1 direction round if vague; +1 per ratio/cutdown variant production |
| Narrative / series | 5–8 | +1 continuity/style bible; +1 per episode/script artifact |
| Local Wan hero | 4–7 | +1 Wan `confirmation_required` approval per clip; +1 per take (max 3); +1 look test |
| Multi-language localization | base +1–2 per extra language | per-locale `script.<lang>`/`timeline.<lang>` artifact, `narrate language`, localized render, per-language QC; visual master is shared |
| Reproduce / edit / project | base +1–2 | prompt/manifest/hash recording only for reproduce/edit/project; +1 per delta iteration |
| Paid/long narration | +1 | `narrate sample:true` approval before batch |
| Iteration against baseline | +1 per change | one change per round; approval before replacing baseline |
| Final QC / review | +1, +1 if a second round | read frames; max 2 review rounds, max 3 takes/shot |

Not gates on a simple path: plan/script/timeline approval ceremonies, mandatory prompt hash,
decision log, cost ledger, or multi-artifact manifest. They remain only where reproducing, editing
or project/team work needs them.

## Budget rules

- **`SKILL.md` stays ≤ 1,000 cl100k tokens (hard cap).** Current: 956 tokens / 3,640 B. Aim for
  ~700–900 on the next edit and cut before adding; never grow past the cap.
- **Typical build path target ~2–4k tokens.** Light paths are inside it (reproduce/edit 2.9k,
  TTS-only 3.6k); paths that combine several knowledge refs (social short 4.5k, explainer 6.0k,
  trailer 7.9k, narrative 6.9k) are heavier and should load only the routed files the case needs.
  If a common path grows past these numbers, trim or split the heaviest refs first
  (`direction-and-film-grammar.md`, `visuals-and-stills.md`, `video-types.md`,
  `audio-and-voice.md`) instead of growing `SKILL.md`.
- **One meaning, one place.** Case→file routing lives in `SKILL.md`; each reference owns its
  knowledge and links siblings instead of repeating them. Templates and NOTICE are not loaded prose.
- **Measure, don't estimate.** Re-run the commands above and `eval.mjs check` after editing; record
  any over-budget path and the trim that fixed it.
