# Video review tools — frames, structured review and caption-owner check

Queen request (L1): add what is missing versus OpenMontage so the plugin reaches that quality. The
rejected explainer failed because the plugin had no way to sample frames, check audio per narration
window, or verify captions; QC lived only in prose.

## Specs

S1. `video_compose` gains a `frames` operation: extracts PNG frames from one production file (default
    `renders/final.mp4`) at chosen `times` (optional numbers of seconds) or, when omitted, at each
    timeline segment's midpoint and edges, writing them under the production `qc/frames/` directory
    and returning their absolute paths and times so a reviewer can read them with the eye. No
    network; ffmpeg must be ready; a missing file or bad time is a fixed refusal.

S2. `video_compose` gains a `review` operation: a structured post-render review of one production
    file (default `renders/final.mp4`), comparing against `plan.json` and `timeline.json` when
    present, and returning pass/fail findings with evidence:
    - duration vs `plan.target_duration` ±1 s and vs composed timeline length ±1 s;
    - picture size vs the timeline's width/height;
    - audio stream present when narration/music is declared;
    - whole-file `volumedetect` mean/max and a clipping finding (max above −0.5 dB);
    - per-narration-window `volumedetect` mean/max; a window whose mean is below −32 dB is a
      `narration_missing` finding (this is exactly the bug the first render shipped with);
    - frame sampling as in S1;
    - caption owner check for hyperframes renders: if a sidecar SRT ships beside a render whose
      composition HTML draws the same cue text, a `captions_duplicated` finding is raised.
    It writes `qc/review.json` with the round number (previous round + 1), the checks, findings and
    frames, and the text result states `round N of 2` with each check's verdict.

S3. Render keeps the composition HTML: a hyperframes render writes `renders/composition.html`
    (the exact string it rendered) so `review` can inspect it later without the caller passing it
    again. The render's `render.json` shape is unchanged.

S4. The skill and references document the two operations as the QC path (frames must be read,
    review findings fixed once and rerun, rounds capped at 2, takes at 3), replacing the prose-only
    ffmpeg check lists; `SKILL.md` stays under its 1,000-token cap.

S5. Tests cover `frames` and `review` (argv and parsing through the injected runner seam, fixed
    refusals, schema/description updates), update the pinned schema assertions, and the suite,
    typecheck and build stay green.

## Tasks

| ID | What | Specs | Commit |
| --- | --- | --- | --- |
| T1 | Review module: frame sampling, audio windows, review document and result text | S1, S2 | `edc6bdc` |
| T2 | Wire `frames`/`review` ops into `video_compose`, schema/messages/dispatch; store composition HTML on hyperframes render | S1–S3 | `edc6bdc` |
| T3 | Tests for frames/review + schema updates | S5 | `edc6bdc` |
| T4 | Skill/reference docs + verification: npm test 1608/1608 (260 suites), typecheck clean, build 73 files, SKILL.md 3,690 B / 944 tok | S4, S5 | this commit |

## Log

### L1 — verbatim (owner request)

```
bien, ahi hay que agregar lo que nos falta frente a openmontage para obtener su calidad
```
