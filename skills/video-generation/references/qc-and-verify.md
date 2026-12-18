# QC and verification

Read when: before delivering a render, reviewing frames/captions/audio/rights, or deciding a fix/another round.

## Pre-ship checklist

1. **Probe actual file:** duration and `width x height`; compare duration to `plan.target_duration` within **±1 s** and to composed timeline length (sum segment durations − crossfade overlaps); compare size/shape to plan/timeline. Mismatch is a failed phase, not rounding.
2. **Streams/audio:** picture exists; audio present when narration/music declared (silent expected when none). Check integrated loudness target, true peak ≤−1.5 dBTP, no clipping/dead silence, voice clear, music ducked, last word whole, narration cues not overlapping. **Per-segment voice check:** a global mean hides lost narration; `video_compose({operation:'review'})` measures each narration window against a −32 dB voice floor and reports `narration_missing` with the window's mean/max (manual fallback: `ffmpeg -ss START -to END -i renders/final.mp4 -af volumedetect -f null -`). If any window is bed-only, the mix is failing.
3. **Captions:** timing/sync, reading speed ≤20 chars/s, ≤2 lines, legibility/contrast, safe zone, no overlap/edge touch, per-language fit; check burned and sidecar for `both`. **Single owner:** confirm the captions have one owner (HTML text or timeline/SRT, never both); a master with captions drawn in the picture must not ship an SRT with the same words beside it ([captions-and-localization.md](captions-and-localization.md)). `review` raises `captions_duplicated` when a HyperFrames sidecar's cue text also appears in the saved composition HTML.
4. **Frame sampling:** actually read frames — first, middle, end, each segment midpoint, each transition, generated clip first frame. Run `video_compose({operation:'review'})` (or `frames` for chosen times) and open the returned PNG paths under `qc/frames/`; on an HTML composition a layout fix re-renders and is re-sampled. Look for black/empty frames, collapsed layout, text overflow, wrong ratio/pillarbox, soft upscaled stills, jitter/flicker, deformities, extra subjects, invented text/signs, frozen clips, cut-off faces/CTAs.
5. **Generated clips:** duration vs asked (frame-count snap honest; report both), size vs plan, model fps vs timeline conversion; sample/look test is visual check.
6. **Rights/licences/disclosure:** manifest entry has licence/author/source; stock has licence + licenceUrl + author; CC-BY attribution recorded; synth "generated locally"; own media claims no licence; generated clip no licence/author; AI disclosure noted.
7. **Script checks vs eye/ear:** probe/manifest/validators prove existence, shape, metadata only — not that frames look right or mix sounds right. State modalities actually reviewed and which not. A recorded check is not a passed check.

## Honest review rules

- Read frames yourself; never infer pass from `render.json`, `probe`, or absence of error. State unreviewed modalities (e.g. "audio not listened").
- Director notes: ≤**3** concrete notes per review, each naming clip/time + concrete fix. No fix = not a finding.
- Max **2** review rounds; remaining critical issue is reported with evidence, not looped. `qc/review.json`'s `round` counts them; round 2 still failing is the stop line.
- Max **3 takes** per shot; fourth is person's decision.
- One change per iteration vs approved baseline; never overwrite baseline without approval; never switch engine/option/provider to make a check pass.
- **Bounded fix loop:** `review` writes `qc/review.json` with `round` (1, 2, …); stop at round 2 and report remaining findings with evidence instead of looping. When a check fails, name the cause from evidence, make one fix, re-render, and rerun `review`; rerun a single check only when nothing but that check changed. If the same failure recurs after a real fix without a new hypothesis, stop and report it as incomplete with evidence.

## Failure → fix

| What you see | Fix in |
| --- | --- |
| Duration off plan/timeline, size wrong | Timeline durations/overlaps/width/height/plan shape |
| Black frame, text overflow, collapsed layout | Composition HTML/layout ([hyperframes.md](hyperframes.md)) |
| Captions out of safe zone/long/overlapping | Caption times/text, `caption_style`, `captions_mode` |
| Caption/narration disagree/wrong locale | Script/`script.<lang>` then timeline/`timeline.<lang>` |
| Music misses cuts/stops mid-phrase | Re-synth from timeline cuts; audio fade/mix |
| Voice buried/bed loud/clipping/silence | Volume/ducking/loudness target; re-check mix |
| Narration missing after the first clip | Check the mix graph narration bus (split before ducking); rerun per-segment voice check |
| Captions doubled on screen | Enforce one caption owner: HyperFrames master `captions_mode: "none"`, no duplicate SRT beside drawn captions |
| Licence/author missing | Re-record source (`stock_fetch`/`music_fetch`/import) |
| Generated clip wrong length/size/deformity | `video_generate` seconds/size/seed/prompt; simplify/freeze camera |
| HyperFrames step refused | Fix composition only; refusal final |
| Probe no duration | Check file in assets/renders; do not invent number |

## Report

Output path, duration/size, probe numbers, determinism line, captions mode/sidecars, language variants, licences/authors/attributions, findings with time/fix, refusals verbatim, unreviewed modalities, risks, publish folder/targets (nothing uploaded).
