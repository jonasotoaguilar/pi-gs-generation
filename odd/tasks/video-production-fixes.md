# Video production defects — audio mix, captions, HyperFrames contract and skill gaps

Reported by the owner after a live explainer video was produced with this package (0.4.0). The session
exposed one tool bug (narration lost after the first clip), doubled captions, an opaque ElevenLabs
failure, missing HyperFrames facts in our own reference, and a skill that never asked for research,
intake or per-segment verification.

## Specs

S1. Mixing several narration clips together with a ducked music bed keeps every narration clip audible
    at its start. Root cause observed: `lib/video-generation/compose/audio.ts` `mixGraph` feeds the
    `[narration]` bus to `sidechaincompress` and again to the final `amix` without `asplit`, so only
    the first clip (4.5 s) carried voice and the rest was music only. A regression test covers the
    multi-narration + ducked-music graph and fails on the unfixed code.

S2. One caption owner, never two. When the engine is `hyperframes`, captions live in the HTML and the
    master render uses `captions_mode: "none"`; `sidecar`/`both` are only for deliberate localization
    variants that do not also draw the same text in the HTML. The video skill and HyperFrames
    reference state this rule, so a rendered master plus an auto-loaded SRT cannot double captions.

S3. Narration voice handling is actionable and never guessed:
    > otro fue que creo que no lesite nuestra skill de hyperframes sino que fuiste a leer otra, nose donde la sacastre si mencionaba la skill, y si lo nuestro de hypergrames estaba demas si no se usa.
    > subitulos replicados/dobles, el audio quedo mal, solo el primer slice tiene el audio tts (igual salio error creo que me pregutaste como generarlo, otro defecto deberias saber usar elevenlabs).

    - The narration failure for a bad ElevenLabs voice id reports what the provider answered (status
      class or code) instead of only the fixed "answered a status narration does not accept" sentence.
    - The video skill documents where an API voice id comes from and requires asking the human for
      one when it is not known; a voice is never invented.

S4. The music section rule is documented: `music_synthesize` requires the `music` option set to
    `synth`; when the project or global setting is `freesound`, `music_search` + `music_fetch` are the
    path. The refusal sentence in the tool is unchanged; the skill states the rule before the call.

S5. The image-generation gate is in the main path: `skills/video-generation/SKILL.md` Execution Steps
    says to read `skills/image-generation/SKILL.md` before any `image_generate` still, not only in a
    reference table.

S6. Our HyperFrames reference carries the full contract the render enforces, so no external package
    docs are needed:
    - the composition HTML must load GSAP itself; remote script URLs are refused and only
      timeline-referenced media is copied into the workspace, so GSAP must be inlined in the HTML
      (banner comment + inline source) and `<script src>` cannot be used;
    - `data-composition-id` appears only on the standalone root element, never also on `<html>`;
    - bundled font names and the `font_family_without_font_face` rule; `fromTo` not `from`; host id,
      scene root id and timeline key must match; using `gsap.fromTo` for entry states;
    - the lint errors met in practice and their fixes (`missing_gsap_script`,
      `duplicate_composition_id`, `studio_missing_editable_id`, clip element animation rule).

S7. The video skill has a research step before concept and script: explore the subject in the real
    repository (code, commands, settings, views) and, when the subject is external or claims need
    grounding, run web research and record sources; never describe a plugin from its README alone.
    The skill also requires the intake and direction round (goal, audience, duration/ratio, style/
    tone, language, CTA) with the human before production when the brief is thin, and the agent asks
    those questions instead of assuming.

S8. The QC step names the checks that catch the session's failures, with the bounded rounds already
    in the skill (2 review rounds, 3 takes per shot):
    - probe duration and size against plan/timeline (±1 s) — already present;
    - per-segment audio check: every narration window has voice above the music bed, not only a
      global volume; report the per-segment mean/max or silence runs;
    - sampled frames per scene (first/mid/end) read by eye;
    - caption ownership check: no second copy of the same caption on screen (HTML + sidecar);
    - when a check fails, fix the cause once and rerun only the affected check; no blind loops.

S9. After the tool and skill fixes, a new explainer video for pi-studio-generation is produced with
    the fixed package: intake/direction questions answered by the human, research of the plugin,
    script grounded in real surfaces, audio with narration in every section, no duplicated captions,
    and QC evidence per scene.

## Tasks

| ID | What | Specs | Commit |
| --- | --- | --- | --- |
| T1 | Fix `mixGraph` narration bus with `asplit`, add regression test | S1 | `c024eaf` |
| T2 | Actionable ElevenLabs failure + voice setup guidance | S3 | `3fcbb86` |
| T3 | Skill/reference corrections: captions owner, music synth rule, image gate, HyperFrames contract, research/intake, QC | S2, S4–S8 | `28d1c93` |
| T4 | Verification: npm test 1578/1578 pass (new real-ffmpeg narration window regression included), typecheck clean, build 71 files | S1–S8 | this commit |
| T5 | Rerun the explainer video with intake/direction, research and per-scene QC | S9 | dropped by owner (L3), no video now |

## Log

### L1 — verbatim (owner request)

```
lo revisaste, verificaste, esta horrible, hay subtitulos replicados. 

Y durante su construccion tuviste multiples bloqueos y errores, nose si es defecto de la skill o tool. Por ejemplo uno fue que intensta generar iamgenss sin leer la skill de imagen. Y otrosm uchos mas, tambien te tomo mucho tiempo, nose si por burocrasia, errores o pasos no claros.

otro fue que el video quedo mal, muy general o poco preciso con lo que se pidio, como si lo hicieras sin conocer todo lo que necestias, en este caso el plugn, quizas falto al inicio fase de exploracion/investigacion web, creo que no hiciste ninguna.

subitulos replicados/dobles, el audio quedo mal, solo el primer slice tiene el audio tts (igual salio error creo que me pregutaste como generarlo, otro defecto deberias saber usar elevenlabs).

Otro fue que creo que no lesite nuestra skill de hyperframes sino que fuiste a leer otra, nose donde la sacastre si mencionaba la skill, y si lo nuestro de hypergrames estaba demas si no se usa.

Nose si usante o como usaste wan, o si falto tools para "ver el video" "verificar el video" y luego si encuentra error "editar video" y corregirlo, sin entra en bucle de correciones claro. Creo que tiene muchos defectos, el video fue terrible, ni me pregunte dudas si tenia o diseno/dirrection/estilo.

/home/jona/dev/apps/OpenMontage se supone que nos basamos en openmotnage pero ni se acerca a los videos que genero con el, esta muy deficiente comparada con ese u otros (investiga otros) asi que le falta mucho, muchas correcioens qeu tu mismo experimentaste en esta sesion
```

### L2 — verbatim (owner decision)

```
fix-all-then-video
```

### L3 — verbatim (owner redirect: no video now, plugin fixes continue)

```
y no haremos el video, estamos arreglando el plugin
```
