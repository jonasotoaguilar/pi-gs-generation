# Video studio overhaul — OpenMontage audit, video domain research, plugin/skill audit

Owner request against `0.3.0`, modeled on the image-studio-overhaul. Verbatim request in L1.

## Specs

S1. Audit `/home/jona/dev/apps/OpenMontage` thoroughly (all its versioned skills, `.agents`,
    functions and material) and research video generation broadly — not only AI generation:
    filmmaking, presentations (PPT-like), animated shorts, trailers, cinematics, marketing,
    posts, series, narrative, educational, report, update and news videos — to see the different
    video types and formats.
    > /home/jona/dev/apps/OpenMontage ahora quiero que realizes el mismo analisis pero para video generation, el cual nos basamos en /home/jona/dev/apps/OpenMontage ahi revisalo bien todo lo que tienme, tienem mucho, muchas skills versionadas y en .agents dentro, todo esos es material y demas, ademas de funciones y otros.
    > quiero que tambien investigue todo sobre generacion de video, no solo con ia, sino de videometrajes en general, presentaicion (tipo ppt), cortos animados, trailers, cinemenatcas, de marketing, post, series, narrativo, de presentacion, educativos, de informes, de updates, noticias, etc. Para ver los diferentes tipos de video que hay

S2. Research the destination medium and sizes: IG, TikTok, YouTube, YouTube Shorts, etc.; see
    whether they can be reduced to full/long vs short classes; check whether image generation
    already covers per-social-network sizes or multiple sizes per platform.
    > igual tambien para el medio que va, puede ir a ig, tiktok, youtube, tyoutbe shortos, igual eso afecta o avaria el tamnao del video necesita, mcuhas son parecidos, se podria reducir a tamano completo/shorto quizas, igual para image generation nose si contemplo ya lo del tamnao para lo de marketing segun red social o si son varias en varios tamanos para cada una.

S3. Research visual direction and style of videos, psychology (social media/marketing studies and
    techniques such as the first-5-seconds hook, short videos, per content type consumption),
    among other aspects.
    > ivnestigar la dirrecion, estilo visual de videos, psicologia (el redes social, marketing hay sobre estos estudios o tecnica como de enganche los primeros 5 seg, videos cortos, cosas asi por el tipo de contenido que se consume), entre otros muchos aspectos.

S4. Audit everything the plugin uses — TTS, HyperFrames, ffmpeg, music, engine, video model, etc.:
    how they are used, whether they are well implemented, tested/verified (owner has ElevenLabs
    connected to try, plus local engines).
    > Igual todo lo que utiliza como tts, hyperframes, ffmeg, music, engine, video model, etc. Ver como se usan, funcionan y demas, si esta bien implementados, se probaron/verificaron (ya tengo algunos conetados como elvenlabs para probar, o los locales).

S5. Audit the video skill and references: token consumption per request/path (what it reads per
    request), workflows/steps, remove unnecessary bureaucracy while keeping quality, and add an
    initial question round for undefined or multi-interpretation variables (style, direction)
    like image generation has.
    > Igual ver la skill y referencias, cuanto consume en tokens cada pedidos, camino (lo que leerla segun el pedido), los workflow o paso, quitar burocrasia demas si tiene pero mantener calidad, si hay ronda de preguntas al inicio para despejar dudas o encamianr estilo, dirrecion u otras variables no definidas o con multipoles interpretacion similar que con image generation.

S6. Consider using existing resources — app images, example photos — or generating own images with
    the image-generation tool when a video needs it or it improves it.
    > Si considera lo usar recursos preexistente como imagenes, fotos de ejemplo de la app, o generar imagenes propias con la otra tool de imagen generation para usar en el video si es que necesita o lo mejora.

S7. Run a broad multidisciplinary research and audit everything in OpenMontage without leaving
    anything out; audit our video skill and plugin/tools.
    > Hay hacer una amplia investigacion multidicplina y enfoques, revisar docs, guias, skills, repos, ariticulos, estudios, revistas, psicologia, etc. revisar todo openmotange sin dejar nada, y auditar nuestro skill y plugin/tools de video generation

## Specs (continued)

S8. Beyond the four picker sections (`video`, `engine`, `music`, `tts`), the missing configuration
    dimensions are carried by the deterministic production documents and skill, not by more picker
    sections: platform/shape/duration class (16:9, 9:16, 1:1, 4:5, 21:9), narration language(s),
    captions mode/style/safe zone, style/art direction + tone + audience + CTA, music ducking/
    loudness, and stills source (own media, generated via `image_generate`, stock).
    > de momento para generacion de video tenemos video, engine, music, tss, nose si eso es todo o nos falto algo mas para hacer un video, mas opciones de configuracion.

S9. Language / localization: a production declares one or more languages; narration/captions are
    per-language layers that can be swapped over the same visual master (two videos, same visuals,
    different languages); text is never baked inside generated stills/AI video; each render carries
    language metadata.
    > igual los videos un punto a considerar es el idioma, en que idiomas e hara el video, o si se hara en varios, como la pista puede ser aparte, podria generarse 2 versiones para 2 idiomas y con ello generar 2 videos iguales pero en 2 idiomas, son idea.

S10. Catalog review under the free/local/free-tier-only rule: keep options that earn their row,
     fix free-tier limits/licence notes (Azure locale + long-section split, ElevenLabs free
     non-commercial/attribution, Piper pinned MIT vs GPL fork + voice licences, Freesound API
     non-commercial + per-sound licence, Pexels/Pixabay terms), and suggest (or add if minimal)
     only free/local candidates that fill a real gap.
     > igual ve nuestro catalgo actual de opciones haber si sugieres agregar mas opciones si es que encuentras o si faltaron de openmontage considerando que de momento solo incluimos opciones gratuitas como locales o que tienen una cuota gratutia

S11. Research other plugins/repos/solutions/MCPs/free tools for video beyond OpenMontage, including
     Pi plugins; clones explored in `/home/jona/dev/upstream` are inspiration only and are not cited
     or depended on in repo docs.
     > igual investiga si hay mas plugins o repos, soluioones para lo mismo, no solo openmontage, o si hay plugins de pi para ello, si necesitas clonar algo lo puedes clonar y explorar en /home/jona/dev/upstream , haber si sacas ideas, inspiraciones de otras opciones/rivales (no las menmciones si en docs o repos, es solo par aexplorar)
     > igual puede que haya tools o programa, mcp u otros gratuitos que un agente pueda usar para generar videos, algun repo o algo, algun plugin, ideas

S12. Fix the plugin/tool defects the audit found: asset manifest paths vs compose bare filenames,
     preflight offline, Piper reinstall, shared settings path extraction, stale no-image-tool note,
     generate size semantics, and the captions/HyperFrames profile validation.

S13. Overhaul the video skill: lean SKILL.md (~≤1,000 tokens), consolidated references routed by
     case, intake + direction alternatives, video types and templates, platform classes/specs,
     psychology/hooks, audio/TTS/music direction, captions/localization, image reuse, QC; record
     per-scenario token/turn budget in `docs/video-skill-budget.md`; run the skill-diet pass.

## Tasks

| ID | What | Specs | Commit |
| --- | --- | --- | --- |
| T1 | OpenMontage full audit: skills/.agents, pipelines, tools, styles, docs, what to adopt | S1, S7 | none |
| T2 | Video domain research: types, formats/medium classes, visual styles, film grammar, psychology, structure | S1, S2, S3 | none |
| T3 | Audit our video plugin/tools (TTS, engines, HyperFrames, ffmpeg, music, models, stock, publish, readiness) and image-resource reuse | S4, S6 | none |
| T4 | Audit video skill/references: token paths, workflow/bureaucracy, missing intake/direction/specs | S5 | none |
| T2b | Landscape: other plugins/repos/MCPs/free tools; cloned Pi plugins audited for inspiration only | S11 | none |
| T2d | Catalog review: current options + free/local candidates, languages and config dimensions | S8, S10 | none |
| T5a | Tool fixes + contracts: asset basename, offline preflight, Piper reinstall, shared settings doc, publish note, 4:5 profile, platform→shape mapping, plan fields, language support (narrate language, localized script/timeline, compose language param, publish), captions mode/sidecar/style, HyperFrames profile validation | S6, S8, S9, S10, S12 | `6117840` |
| T5b | Skill overhaul: lean SKILL.md, consolidated references, templates, `docs/video-skill-budget.md` + `docs/video-catalog-review.md` | S5, S13 | `8d2a5de` |
| T5c | Catalog review recorded in `docs/video-catalog-review.md`; Wikimedia keyless row recommended as the next optional addition (not implemented) | S10 | `8d2a5de` |
| T6 | Verification: full suite, typecheck, build, skill-diet, template validation, token audit | S4, S5, S13 | `8d2a5de` |

## Log

### L1 — verbatim (owner request)

```
/home/jona/dev/apps/OpenMontage ahora quiero que realizes el mismo analisis pero para video generation, el cual nos basamos en /home/jona/dev/apps/OpenMontage ahi revisalo bien todo lo que tienme, tienem mucho, muchas skills versionadas y en .agents dentro, todo esos es material y demas, ademas de funciones y otros.

quiero que tambien investigue todo sobre generacion de video, no solo con ia, sino de videometrajes en general, presentaicion (tipo ppt), cortos animados, trailers, cinemenatcas, de marketing, post, series, narrativo, de presentacion, educativos, de informes, de updates, noticias, etc. Para ver los diferentes tipos de video que hay, igual tambien para el medio que va, puede ir a ig, tiktok, youtube, tyoutbe shortos, igual eso afecta o avaria el tamnao del video necesita, mcuhas son parecidos, se podria reducir a tamano completo/shorto quizas, igual para image generation nose si contemplo ya lo del tamnao para lo de marketing segun red social o si son varias en varios tamanos para cada una.

ivnestigar la dirrecion, estilo visual de videos, psicologia (el redes social, marketing hay sobre estos estudios o tecnia como de enganche los primeros 5 seg, videos cortos, cosas asi por el tipo de contenido que se consume), entre otros muchos aspectos.

Igual todo lo que utiliza como tts, hyperframes, ffmeg, music, engine, video model, etc. Ver como se usan, funcionan y demas, si esta bien implementados, se probaron/verificaron (ya tengo algunos conetados como elvenlabs para probar, o los locales). Igual ver la skill y referencias, cuanto consume en tokens cada pedidos, camino (lo que leerla segun el pedido), los workflow o paso, quitar burocrasia demas si tiene pero mantener calidad, si hay ronda de preguntas al inicio para despejar dudas o encamianr estilo, dirrecion u otras variables no definidas o con multipoles interpretacion similar que con image generation.

Si considera lo usar recursos preexistente como imagenes, fotos de ejemplo de la app, o generar imagenes propias con la otra tool de image generation para usar en el video si es que necesita o lo mejora.

Hay hacer una amplia investigacion multidicplina y enfoques, revisar docs, guias, skills, repos, ariticulos, estudios, revistas, psicologia, etc. revisar todo openmotange sin dejar nada, y auditar nuestro skill y plugin/tools de video generation
```

### L2 — verbatim (owner follow-ups)

```
igual investiga si hay mas plugins o repos, soluioones para lo mismo, no solo openmontage, o si hay plugins de pi para ello, si necesitas clonar algo lo puedes clonar y explorar en /home/jona/dev/upstream , haber si sacas ideas, inspiraciones de otras opciones/rivales (no las menmciones si en docs o repos, es solo par aexplorar)
```
```
igual ve nuestro catalgo actual de opciones haber si sugieres agregar mas opciones si es que encuentras o si faltaron de openmontage considerando que de momento solo incluimos opciones gratuitas como locales o que tienen una cuota gratutia
```
```
de momento para generacion de video tenemos video, engine, music, tss, nose si eso es todo o nos falto algo mas para hacer un video, mas opciones de configuracion.

igual los videos un punto a considerar es el idioma, en que idiomas e hara el video, o si se hara en varios, como la pista puede ser aparte, podria generarse 2 versiones para 2 idiomas y con ello generar 2 videos iguales pero en 2 idiomas, son idea.

igual puede que haya tools o programa, mcp u otros gratuitos que un agente pueda usar para generar videos, algun repo o algo, algun plugin, ideas
```

### EVIDENCE (initial)

- OpenMontage `/home/jona/dev/apps/OpenMontage`: 31,288 files, 1.1 GB, 142 `SKILL.md` files, plus
  `.agents/skills`, `.claude`, `.codex`, `.cursor`, `pipeline_defs/`, `styles/`, `schemas/`,
  `tools/`, `scripts/`, `lib/providers/`, `backlot/`, `ink-theater/`, `remotion-composer/`, `docs/`,
  `PROMPT_GALLERY.md` and `projects/`.
- Our video surface (before): `skills/video-generation/SKILL.md` (3,238 B) + 28 reference files
  (~78 KB), `lib/video-generation/**` (30 modules) and `extensions/video.ts`, tests in `tests/video/**`.

### VERIFICATION (worktree `video-studio-overhaul`, branch of the same name; commits 6117840, 8d2a5de)

- `npm run typecheck`: exit 0. `npm run build`: exit 0 (71 files: CJS 68, ESM 3).
- `npm test`: 1577 tests, 253 suites, 1577 pass, 0 fail (includes real ffmpeg compose tests,
  video_assets→timeline→video_compose e2e, localized renders, captions modes, settings isolation).
- `node /home/jona/dev/upstream/skill-diet/skills/skill-diet/scripts/eval.mjs check skills/video-generation`:
  `SKILL.md 3640 bytes`, `links ok (17 files)`; SKILL.md measured 956 cl100k tokens (cap 1,000;
  before 810 tokens / 3,238 B with 28 refs at ~19.6k tokens; after 15 refs at 15,136 tokens,
  library 17,442 tokens total).
- Skill templates `plan/script/scene_plan/timeline/publish` validate with `artifacts.validateArtifact`
  (and timeline with `compose/timeline.validateTimeline`).
- Per-file tokens and per-scenario loads/turns recorded in `docs/video-skill-budget.md`;
  catalog terms/free-tier fixes/candidates in `docs/video-catalog-review.md`.
- Known gap: live provider calls (Azure/Google/ElevenLabs/Freesound/Wan GPU) were verified only via
  injected transport tests; local ffmpeg compose tests ran for real. The optional keyless Wikimedia
  row is a recommendation, not implemented.
- Slice note: 2 code commits total ~4,368 authored changed lines (skill consolidation + 15 rewritten
  references + tool contracts). Delivery shape decided at publish time.
