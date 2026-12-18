# Video stills authoring reference and its gate

Owner (L1): stills meant as video frames need their own generation reference inside the video skill,
focused on video use like OpenMontage's image guidance, instead of redirecting to the standalone
image skill; mention the `image_generate` tool (codemode) there. Also audit remaining skill/quality
gaps versus OpenMontage (the stills guidance gap was missed) and research alternatives for ideas.

## Specs

S1. `skills/video-generation/references/stills-generation.md` exists as the video-owned guide for
    generating stills used as video frames: tool contract (`image_generate` in codemode, no
    provider/model params, `saveDir`, `background`, `outputFormat`, `referencedImagePaths`,
    local-only `seed`/`size`), shot planning from the scene list, frame composition per shape and
    safe zones for captions/text overlays, headroom for motion/crop, cross-scene consistency
    (palette/style/character refs via `referencedImagePaths`), prompt structure and avoid-list (no
    baked text/logos/signs, no UI copy, no camera instructions if stills, no likeness/trademarks),
    resolution/fit (`file_import` fit verdicts), iteration (one change per iteration, 3 takes),
    failure→fix table, and when NOT to generate (own screenshots, stock, clips).
    > quizas como son imagenes para video requiera una referencia de generacion de iamgen aparte de la otra skill, dentro de skill video, en vez de redirigir a la otra skill (igual ahi mencionar tool generacion imagen pues esta en codemode igual)

S2. The video skill points to that reference for stills (SKILL.md, visuals-and-stills.md,
    compose-and-render.md thumbnail) and stops requiring the standalone image skill for video
    stills; standalone raster assets keep the image skill. `SKILL.md` stays under its 1,000-token cap.

S3. The `image_generate` gate also opens after a successful read of
    `skills/video-generation/references/stills-generation.md`, so a video agent using the video
    stills reference is not blocked; the refusal message names both files; existing gate rules keep
    holding (image skill SKILL.md still opens it, unrelated/sibling paths do not, session boundary
    drops it, video tools' gate untouched).

S4. Remaining skill coverage gaps from the OpenMontage comparison are closed in references:
    Freesound `music_search` parameters/query/candidate/cap, synth defaults (seed/cuts), Wan local
    install/GPU/confirmation flow and defaults, Wan prompt guidance aligned with the tool's
    "never a camera instruction" rule (skill and direction reference), Piper install/engine
    fallback, Pexels/Pixabay licence names and auto-picked rendition, Azure/Google split and pause
    details, and the image knobs (`background`, `outputFormat`, `referencedImagePaths`).

S5. Tests cover the gate change and the full suite, typecheck and build stay green; the skill budget
    doc is re-measured.

## Tasks

| ID | What | Specs | Commit |
| --- | --- | --- | --- |
| T1 | New video stills reference (`stills-generation.md`) | S1 | `85d648a` |
| T2 | Gate accepts the video stills reference for image_generate + tests | S3 | `85d648a` |
| T3 | Skill pointers + coverage-gap reference fixes (Wan flow/prompt, music_search, Piper, stock licences, TTS detail, stills knobs) | S2, S4 | `ba6fd8f` + this commit |
| T4 | Verification: npm test 1615/1615 (263 suites), typecheck clean, build 73 files; SKILL.md 3,893 B / 985 tok | S5 | this commit |

## Log

### L1 — verbatim (owner requests)

```
quizas como son imagenes para video requiera una referencia de generacion de iamgen aparte de la otra skill, dentro de skill video, en vez de redirigir a la otra skill (igual ahi mencionar tool generacion imagen pues esta en codemode igual)
```
```
para desarrollarla envocada en su uso de video como openmotange que dices que esta mas desarrollado, eso era un defecto que no mencionaste, y te pedi investigar todos los posibles defectos frente a el, queremos calidad
```
```
igual investigar alternativas a openmonage como para sacar ideas
```
