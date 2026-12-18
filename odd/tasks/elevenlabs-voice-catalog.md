# ElevenLabs voice catalog and voice picker

Requested by the owner while fixing the plugin: ElevenLabs voice ids are opaque and unlisted, so a
video picker cannot show or choose a real voice; the TTS panel must list account voices by name and
keep a default voice.

## Specs

S1. The ElevenLabs account voice catalog is read from the API, never invented:
    `GET https://api.elevenlabs.io/v1/voices` with the `xi-api-key` from `/login` returns `voices[]`
    with `voice_id`, `name`, `category` and `labels` (`accent`, `description`, `gender`, `age`,
    `use_case`). The module keeps a voice's id and its human name/descriptor; no raw id is ever drawn
    in the panel. A refusal carries the HTTP status (401/403/429/5xx classes as narration does; any
    other status `ElevenLabs answered HTTP <n> when listing voices.`), and unreachable/invalid body
    have one fixed sentence each. An empty catalog is an empty list, not an error.
    > lo de elevenlabs voiceid no puede obtener catalogo de voices? en opencmontage como lo usaba, o sus skills en openmontage.

S2. The `Text to speech` options screen shows a `Voice` row when the ElevenLabs option is ready:
    it names the selected voice (name, never id) or `not chosen`; `enter` on it (or on the ready
    ElevenLabs option row) opens the voice panel. The voice panel uses the picker's own frame and
    roles: title `Video generation · Text to speech · Voice`; a header line with the selected voice,
    its name and scope; the list shows one row per catalog voice as `Name · descriptor` (accent /
    description / gender labels when present); the voice currently selected does NOT appear in the
    list (it is only above, so it cannot be re-picked); loading, empty and error states are one row
    each and `esc` goes back without closing the picker. `↑↓`/`j k` move, `enter` selects.
    > quizas agregar en elevenlabs al inbresar se configura una voz por defecto siempre, y luego agregar otro panel ahi cuando esta ready, con enter para configure para seleccioanr una voz de todo su catálogo disponible para usar? mostrado ahi igual cual tenemos seleccionada (no puede seleccionar misma claramente, se salta o no aparece, sale solo arriba quizás, ve diseno tui con skill y cque se vea como demas), y que el listado no salga id que no es reconocible por usuario sino nombres o algo.

S3. Selecting a voice persists it per TTS provider in Pi's settings
    (`videoGeneration.ttsVoices.<provider>` = `{ id, name, descriptor }`, byte-preserving splice of the
    rest of the document) and a session override stays in-process; the panel header and the `Video`
    list show the selected name. A stored entry with a missing/blank id or name is ignored on read.

S4. A default voice always exists for ElevenLabs: precedence for `narrate` voice is explicit `voice`
    parameter > stored voice (session over global) > deterministic catalog default (a voice named
    `Rachel` case-insensitive when present, else the first `premade`, else the first catalog voice).
    `narrate` without `voice` therefore narrates instead of refusing "needs a voice" under
    ElevenLabs; if the catalog cannot be read the refusal names the remedy and nothing is sent.
    > y no haremos el video, estamos arreglando el plugin

S5. The pipeline stays quiet on first frame: the voice list is fetched only when the voice panel is
    opened (not in render), cached for the process session; the options screen renders from stored
    data only. The `ui.select` fallback keeps working.

S6. Tests cover the voices module (catalog parse, descriptors, default choice, status refusals), the
    settings voice store (global write + session override + read validation), narrate resolution
    (explicit > stored > default) and the picker screen (Voice row only under ready ElevenLabs,
    screen frame, selected voice in header and excluded from list, loading/error rows, enter
    selects and persists, esc goes back). Focused suite + typecheck + build green.

## Tasks

| ID | What | Specs | Commit |
| --- | --- | --- | --- |
| T1 | Voices module + voice settings store + tests | S1, S3 | `b18fec1` |
| T2 | Narrate voice resolution (explicit > stored > default) + tests | S2, S4 | `130612a` |
| T3 | Picker: Voice row, voice screen, selection persistence + tests | S2, S3, S5 | `eea4b62` |
| T4 | Docs (skill audio-and-voice, SKILL.md, README) + full verification: npm test 1597/1597 (257 suites), typecheck clean, build 72 files | S1–S6 | this commit |

## Log

### L1 — verbatim (owner request)

```
lo de elevenlabs voiceid no puede obtener catalogo de voices? en opencmontage como lo usaba, o sus skills en openmontage. [Image#1] quizas agregar en elevenlabs al inbresar se configura una voz por defecto siempre, y luego agregar otro panel ahi cuando esta ready, con enter para configure para seleccioanr una voz de todo su catálogo disponible para usar? mostrado ahi igual cual tenemos seleccionada (no puede seleccionar misma claramente, se salta o no aparece, sale solo arriba quizás, ve diseno tui con skill y cque se vea como demas), y que el listado no salga id que no es reconocible por usuario sino nombres o algo. Nose que me parece ese enfoque?
```

```
y no haremos el video, estamos arreglando el plugin
```

### L2 — verbatim (owner decision)

```
implement-with-default
```
