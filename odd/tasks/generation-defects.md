# Generation defects — image tool modules and video panel scopes

Reported by the owner against 0.1.2, from the live panels and the live `image_generate` call.
The two-scope model (`d` = make default, `u` = use in session, no project scope) is the one the
owner settled in `odd/tasks/panel-defects.md` L3; the video side never received it.

## Specs

S1. The video picker answers `d` (make default) and `u` (use in session) on an option row, on the
    real terminal (Kitty CSI-u or raw bytes), and there is no project scope:
    > [Image#2] ya como 5 vez que te reporto lo mismo y sigue sin funcionar, el "d" no "s/ no sirve, no hace nada, para setear las opciones por defecto o por sesion

    - `d` writes the base default (global document) and `u` keeps the choice for this session only
      and writes no settings document, exactly as the image picker already does
      (`lib/image-generation/picker-view.ts`, `odd/tasks/panel-defects.md` L3).
    - The legend reads `d make default` and `u use in session`; `s project` is gone.
    - Both keys work when the terminal delivers KitKeys as CSI-u (for example `\x1b[100u` for `d`,
      `\x1b[117u` for `u`), not only as literal `d`/`u`; a key-release event never acts.
    - The panel shows the result at once: header and rows repaint in place, focus stays put.
    - The video tools (`video_assets`, `video_compose`, preflight) use the session choice when one
      is set, and the default otherwise.

S2. `image_generate` generates through the provider Pi has logged in, in the PUBLISHED package,
    not only from the TypeScript source:
    > [Image#3] denuevo fallo la generacion, no que lo habias verificado y te resulto, no entiendo, tienes el repo a mano de como funciona, se hace bien? /home/jona/dev/upstream/pi-mono.
    > u el login de privder codex, tiene el ejemplo bueno y sigue sin funcionar, no puede ser eso, no sirve de nada si no podemos generar imagenes
    > el provider lo tengo logeado se supone y falla

    - The login is fine (`/login` lists `Codex Images (ChatGPT subscription) ✓ stored` and
      `OpenAI Codex ✓ stored`); the failure is the tool's own message
      `image_generate has no image provider configured: connect one with /login or add an API key in Pi, or install a local model with /image-generation. Nothing was sent.`
    - In `dist/`, the tool must actually load its lazy modules and resolve the stored provider
      (`codex`) instead of refusing before it reads any readiness.

S3. The video picker header shows the model label, the same the list row shows, not the raw option
    id:
    > b[Image#4] no arreglaste lo de los nombres raros que tiene arriba para wan y demas, como id en vez del modelo como sale en el listado

    For example `video: Wan 2.1 1.3B · Q4_K_M` instead of `video: wan21-t2v-1.3b-q4`, with the scope
    suffix the image picker uses (` · default`, ` · session`) and `not chosen` when nothing is stored.

S4. Read-only check: does this plugin contribute to `/resume` slowness?
    > se me demora mucho en reanudar sesiones /resume, quiero que revise si este plugin lo provoca en parte, solo revisa porciacaso.

## Tasks

| ID | What | Specs | Commit |
| --- | --- | --- | --- |
| T1 | `image_generate` loads its lazy modules in the built package; build refuses template-literal requires; dist regression test | S2 | `376c836` |
| T2 | Video picker: `d` make default, `u` use in session, CSI-u keys, session override in video settings + tools, project scope dropped | S1 | `d9e2b3a` |
| T3 | Video picker header shows the option label with the scope suffix | S3 | `d9e2b3a` |
| T4 | `/resume` contribution audit — report only, no code | S4 | none |

## Log

### L1 — verbatim (owner request)

```
se me demora mucho en reanudar sesiones /resume, quiero que revise si este plugin lo provoca en parte, solo revisa porciacaso.

[Image#2] ya como 5 vez que te reporto lo mismo y sigue sin funcionar, el "d" no "s/ no sirve, no hace nada, para setear las opciones por defecto o por sesion

[Image#3] denuevo fallo la generacion, no que lo habias verificado y te resulto, no entiendo, tienes el repo a mano de como funciona, se hace bien? /home/jona/dev/upstream/pi-mono.

b[Image#4] no arreglaste lo de los nombres raros que tiene arriba para wan y demas, como id en vez del modelo como sale en el listado

casi todo esto te lo reporte y se supone que quedo corregido y sigue mal
```

### L2 — verbatim (owner follow-ups)

```
u el login de privder codex, tiene el ejemplo bueno y sigue sin funcionar, no puede ser eso, no sirve de nada si no podemos generar imagenes
```
```
el provider lo tengo logeado se supone y falla
```
```
ya es como 5 vez que treporto el mismo problema y me dices que esta listo y sigue el fallo
```

### EVIDENCE

- T1: `lib/image-generation/tool.ts:939` `require(\`./${name}\`)` is not rewritten by
  `scripts/build-package.mjs` (regex only matches quoted specifiers), so `dist/lib/image-generation/tool.js`
  still requires `./selection.ts`; `optionalModule` swallows `MODULE_NOT_FOUND` and `selectProvider`
  returns the bare `NO_PROVIDER` before reading readiness. Live registry probe: `openai-codex`
  `configured:true, source:"stored", type:"oauth"`; `codex-images` stored. Source-only tests never
  load `dist`.
- T2: `lib/video-generation/command.ts:471-494` resolves `d`/`s` only from literal bytes and has no
  host/pi-tui key matching, so CSI-u (`\x1b[100u`, `\x1b[115u`) resolves to no action; `s` still
  exists and `u` does not. The image picker already uses `matchesKey` and the L3 two-scope model.
- T3: `lib/video-generation/command.ts:568,578` formats the header with `option.id`.
- T4: hook audit — 2 `session_shutdown` + 4 `session_start` handlers per resume, all synchronous and
  light (no spawn, no network, no scan); 2 extension factories run per resume.

### VERIFICATION (worktree `generation-defects`)

- `npm run build`: exit 0, 69 files (CJS 66, ESM 3).
- `npm run typecheck`: exit 0.
- `npm test`: 1491 tests, 237 suites, 1491 pass, 0 fail (includes the new
  `tests/image/image-dist-loading.test.ts` and the video picker real-component tests).
- Built-package check against the live Pi 1.10 registry and stored login: `image_generate` resolved
  `codex`, read the credential and reached the transport (1 request built with a fake `fetchImpl`
  answering 429 → rate-limited message), instead of `no image provider configured`.
- Independent `gentle-ai-verify` for T1 (`Risk: item 5`) was unavailable: the harness refused the
  launch because the worktree held 4 active child workspaces (bound 4). Inline verification above is
  the evidence on file; the independent verifier is a pending gap.
- Slice note: the two commits total ~954 authored lines (the video commit carries 371 lines of
  updated tests); the slice boundary is recorded here for delivery shape.
