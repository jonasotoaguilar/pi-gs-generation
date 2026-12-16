# Reproducibility and lineage

Read when: reproducing/editing a video, recording recipe/manifest/seed, or answering "why did it change?", "is this the approved file?", or quota/determinism claims.

## Rule

- Manifest, prompt file or recorded seed is required only for reproducing/editing/project/series — not one simple video. No prompt-hash/decision-log/cost-ledger ceremony on a simple path.
- Name determinism tier honestly; never promise "same seed, same bytes" outside the tier that promises it.

## Tiers

| Operation | Repeats | Does not |
| --- | --- | --- |
| `video_compose render` (ffmpeg) | Same timeline + verified assets → same bytes (`guaranteed`) | — |
| `video_compose render` (HyperFrames) | Composition/inputs; browser render (`not guaranteed`) | Bytes between runs |
| `file_import`, `stock_fetch`, `music_fetch` | Same bytes by content digest | — |
| `stock_search` | Same list, fixed order | — |
| `music_synthesize` | Same cuts/duration/mood/tempo/seed → byte-identical WAV | — |
| `narrate` (TTS) | Stored digest/entry; script/prompt | Audio may differ; not seeded |
| `video_generate` (Wan) | Same prompt/seed/size/frames/model files asks same clip (`seeded`) | Bytes may differ by driver/backend/binding |
| `image_generate` | Local seed + model files can repeat; hosted ignores seed/size | Hosted fresh image; no seed to record |

## Seeds and parameters

- `seed`/`size` are local-only for generated media; hosted image routes ignore them (answer says so); no steps parameter to record.
- Wan `seed` integer 0–4294967295; omitted → drawn/reported. Read it back; change only seed for different take. Never invent a seed in a report.
- Music synth seed deterministic for recorded inputs; include cuts/duration/mood/tempo/seed to reproduce.
- A failed take is failed: never rename/overwrite as approved baseline; record delta.

## Manifests and lineage

- For reproduce/edit/project: keep prompt + style/seed/model facts with asset; `assets.json` is tool-written manifest (digest/source/licence/author); do not hand-edit. Record approved baseline vs drafts; never silently replace approved file.
- Changes: one delta per iteration vs approved baseline; re-render/QC changed path; get approval before replacing baseline and note why.
- Lineage: `assets.json` digest + `render.json`/`render.<lang>.json` output/duration/engine/captions facts tie delivery to sources. Publish copies render byte-for-byte; metadata has no timestamp/path.
- Quota/licence claims: state observed facts only (provider refusal, recorded licence, tool answer). Quota/licence notes in [audio-and-voice.md](audio-and-voice.md); never promise free quota/commercial right provider does not state. Unmeasured speed/quality/size remains unverified until a real run.
