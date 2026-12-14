# Panel defects — image and video pickers

Reported by the owner against 0.1.2, from the live panels. Every entry is his own words.

## Specs

S1. In the image picker, `s` MUST set the provider for the project. Today pressing it moves the person
    somewhere else ("local projects") and the project default cannot be set.

S2. The keys and their texts are about SCOPE, not about files:
    `d` = "make default" (the default, not "global"), `u` = "use in session". The legend says
    `d global · s project` today and must say what those two key do instead.

S3. The local model catalog keeps the lightest (`sd15`) and the specialised one (`pixel-art-xl`);
    `sdxl-base-1.0` and `z-image-turbo` are dropped: they weigh almost the same and are similar.

S4. The video download panel's frame closes: its border is cut in half today.

S5. After a download finishes, a configured option becomes the default automatically when it is the
    only configured one. When the last configured option is removed, the default goes back to none.
    Setting `d`/`u` must work for EVERY video option, HyperFrames included.

S6. In the image local-model download, the progress bar is its OWN panel, like the video one — not a
    line under the list.

S7. Cancelling a download leaves nothing behind, in image and in video: no `.partial`, no half file, no
    scratch directory.

S8. After setting a default, the panel that is open shows it at once (header and rows), and focus stays
    where the person is: setting a default must not move the cursor into the local list.

S9. The `· current: <model>` suffix on a provider row is gone: the header already states the model. A
    row that is the PROJECT default carries a small marker so it is clear the default shown is that
    project's, not the global one. A GLOBAL default carries NOTHING: the absence of the mark is what
    says global.

S10. Each of these is fixed with a check that renders the REAL component at 80 and 120 columns, presses

S11. Opening either panel (image or video) MUST NOT break the host's footer, and closing it MUST
    restore the screen. The panel lives in Pi's input slot inside the host dock
    (`chat-viewport.js`: pendingMessages, status, widgets, editor, widgets, footer), allocated exactly
    `terminal.rows`; a panel asking for the whole terminal shrinks the footer to zero rows, and Pi
    restores the editor after a close with an incremental diff render, so the panel's cells survive.
    The panel therefore reserves the host's two rows (footer + transcript minimum) and its close
    forces ONE full repaint (`tui.requestRender(true)`), the way Gentle Shell's `withOverlayRepaint`
    does. A check renders the real component at short and tall terminals and asserts the panel never
    asks for the host's rows and that the close asks for the full repaint.
    the real keys, and asserts both the frame and the state that results — not just a state change.

S12. EVERY download panel cancels with esc. The cancel key is resolved through the host's own
    keybindings (`tui.select.cancel`) with the raw `esc`/`ctrl+c` bytes as fallback, and a key-release
    event is never a cancel: comparing the raw byte alone left the video download panel stuck (owner
    report, 15% and climbing). One download panel serves them all — the image local model and every
    video install — so no download can drift back to painting under a list or ignoring esc.

## Tasks

| ID | What | Specs |
| --- | --- | --- |
| P1 | `s` sets project scope; it no longer navigates away. | S1 |
| P2 | Legend and keys: `d` make default, `u` use in session, everywhere they appear. | S2 |
| P3 | Catalog: drop `sdxl-base-1.0` and `z-image-turbo`. | S3 |
| P4 | Video install frame closes at every width. | S4 |
| P5 | Auto-default on install, none on removal; `d`/`u` work for every video option. | S5 |
| P6 | Image local download gets its own panel. | S6 |
| P7 | Cancel cleans up partial artifacts, image and video. | S7 |
| P8 | Frame and focus update at once when a default changes. | S8 |
| P9 | Drop `· current:`; mark the project default. | S9 |
| P10 | Real-component verification for each. | S10 |
| P11 | The panels keep the host footer: reserve its rows on open, full repaint on close. | S11 |
| P12 | One download panel for every download; cancel resolved through the host keybindings. | S12 |

## Log

### L1 — verbatim

```
apreto "s" y me mueve a local projects, nose que mieda hiciste, no me deja setear como modelo para el projeto especifico, ademas que no tiene sentido, la teclas tampto no seria "d" deberia ser default (defaul no global) (make default) y "u" (use in sesssion), esos textos.
```
```
y sacaria el sdcl base o z image turbo, pesan casi lo mismo, y me imagino que son similares, no tiene sentido, el primero se deja porque es mas liviando y el ultimo porque es especializado, pero esos 2 me parecen identicos.
```
```
el dowloiading de video funciona bien pero mira el diseno, el circculo o borde quedo a medias, quedo mal, pero funciona la descarga bien, solo revisar y corregir eso, verificar que quedara bien.
```
```
otro defecto es que tras descargar en video no se configuro, si solo tengo una opcion configrada deberia quedar esa automatico como default, si la elimino y pasa a 0 o es cero ahi queda ninguna denuevo, igual ahi tambioen pasa lo mismo que default y project no funciona, pero como dije el nomre es "d" (make default), "u" (use in session)"
```
```
otro bug es en descarga de local en modelos en imagen, su barra de descarga queda abahjo y deberia ser panel aparte como en video, igual revisa que en ambos que cancelar descarga no deje archivos a media o basura, que se cancle y borre si dejo algo a medias.
```
```
ahi me sale que cambio el default pero en el mismo panel no se actualizo ademas que tras eso me mueve a local ni idea, esta todo muy bugeado.
```
```
y eso esta demas, si dentro del panel sale el activo es repetir info que ya tiene su lugar, en el caso de que la opcuion mostrada fuera de project se le pone una (s) o algo asi, solo un indicador que la defautl que sale es la de ese projecto no la default global base.
```
```
en video no me deja ni cambiar default o project a hyperframe por ejemplos, hay muchos que corregir, y que nose como verificas que te pasan tantos errores
```

### L2 — the owner clarifies S9 (verbatim)

```
eos, si es glboal no sale nada, solo si es priject sale algo como "(u)" o un icono, que lo distinga
```

### L3 — the owner settles the scope model (verbatim)

```
majke default es el global, solo que se llama default, es el default base para todos
```
```
use un sesion in session seria el default de la sesion, el de projet no va te dije, es default por defecto y se sobrescribe por el de usar en sesion
```

THE MODEL, as decided: TWO scopes and no more.
- `d` = **make default**: the base default for everyone (what the code calls the global document). Its
  text is "make default", never "global".
- `u` = **use in session**: the session's own default, which overrides the base default for the life of
  that session. It writes no settings document.
- There is NO project scope any more. It leaves the panels, the legends, the headers and the selection
  reads: `s project` goes with it.

So S1/S2/S9 are rewritten by this entry: S2's texts are `d make default` and `u use in session`, S1 is
"`s` is gone; there is no project default to set", and S9's project marker is gone with the scope.

### L4 — the owner reports the panels break the host footer (verbatim)

```
[Image#1] los panels sigue bugs quedaron peor, al abrirlo rompe el fotter base de la tui [Image#2] [Image#3] los esta pintando mal o no restaura
```
```
con ambos panels pasa
```
```
/home/jona/dev/upstream/gentle-shell tienes ejemplos de panels inferiores en gentle shell, igual el fotter ese de ahi, pero es un bug que podria afectar a cualquier footeer
```

EVIDENCE, from the host's own code and allocator:

- Both panels mount through `ctx.ui.custom(factory)` with NO options object, so Pi puts them in the
  input slot (`interactive-mode.js` `showExtensionCustom` -> `pushExtensionDialog` ->
  `editorContainer`), one child of the dock built in `modes/interactive/chat-viewport.js`:
  `pendingMessages(min 0), status(min 0), widgetsAbove(min 0), editor(shrink 1, min 3),
  widgetsBelow(min 0), footer(shrink 1, min 0)`, inside a root allocated `terminal.rows`.
- The row budget was `Math.min(terminal.rows, 24)` in both (image `panelRows`, video
  `overlayRows`): the panel asked for the WHOLE terminal. Allocating that dock with the host's own
  `allocateStackSizes` (`@earendil-works/pi-tui`) starves the footer (0 rows) at every terminal
  height up to 24; with a 2-row reserve the footer keeps its row at every height from 8 up.
- The close path called `done()` with no repaint, and the host's `restoreEditor` repaints with an
  incremental diff (`ui.requestRender()`), so the panel's cells stay on screen and the footer is not
  restored. Gentle Shell wraps every `ui.custom` close with `withOverlayRepaint`
  (`lib/overlay-repaint.ts`: `done(result)` then `tui.requestRender(true)`) for exactly this.

### L5 — the owner reports S6 still open: the download block is still under the list (verbatim)

```
como hacer para volver a meter cosas que ya habiamos corredigo? [Image#4] te dije que eso era un panel aparte com oen video y lo dejas abajo denuevo
```

The screenshot shows the image local list with the progress block (`↓ SDXL Base 1.0 · 73.1 MB of
7.11 GB · 1%`, the `1%` bar and `esc cancel`) painted INSIDE the same frame, under the two rows.

EVIDENCE — S6 never had code, so it is not a revert:

- `git log --all -S progressBlock -- lib/image-generation/picker-view.ts` answers only 50fa640
  ("feat: image and video generation, without a host plugin"): the block has been inline under the
  list since the first commit and no later commit changed it.
- `git log --all -S createInstallProgress -- lib/image-generation/` is empty: the image side never
  mounted a second panel. The video side does — `createInstallProgress` in
  `lib/video-generation/command.ts` (~780-840) mounts its own `ui.custom` panel and paints
  `framedProgressRows`.
- What does exist is the spec itself (S6, verbatim owner words in L1) and the video implementation
  to mirror. P6 is therefore open work, not a regression to restore.

HOW TO RESTORE WORK THAT DID EXIST (the general answer to the question): find the commit that
carried it (`git log -S "<symbol>" -- <path>` or `git log --oneline -- <path>`), then
`git revert <sha>` when a later commit removed it, `git checkout <sha> -- <path>` for a file, or
`git cherry-pick <sha>` for a commit that never landed on this branch. Here the spec outlived the
code only in the document, so the answer is to implement it.

The panel this task adds is a panel like the other two and inherits S11: it takes the host chrome
reserve (`panelRowsFor`) for its row budget and closes through `repaintOnClose`.

### L6 — the owner reports the image download is still painted under the list (verbatim)

```
como hacer para volver a meter cosas que ya habiamos corredigo? [Image#4] te dije que eso era un panel aparte com oen video y lo dejas abajo denuevo
```
```
[Image#6] asi deberia ser, como en panel video, para toda descarga es asi
```

### L7 — the owner reports esc does not cancel the video download (verbatim)

```
[Image#7] hablando de video, no me funciona esc, no me deja cancelar, nose si es porque cambie de panel, saque focus o que, pero es otro bug, pued eestar en los demas igual
```

EVIDENCE:

- The download panel's `handleInput` compared the raw byte (`data !== '\u001b'`), so a terminal that
  delivers escape as a keybinding sequence (CSI-u, `\u001b[27u`) never matched; every picker
  resolves its keys through the host's keybindings instead.
- One shared module, `lib/shared/download-panel.ts`, now owns the frame, the facts, the cancel key
  and the close (`repaintOnClose`). Image mounts it for a local model install; video keeps it for
  every install; the image picker no longer paints any progress row.
- S6 was never implemented in code: `git log --all -S progressBlock` answers only the first commit
  (50fa640), and the image side never mounted a second panel.
