# Image studio overhaul — cancel cleanup, skill workflow, art direction, optimization

Owner report against 0.2.1 and the `image-generation` skill. Verbatim request in L1.

## Specs

S1. Cancelling a download leaves nothing behind: no `.partial`, no half file, no scratch directory;
    restarting starts from zero.
    > [Image#9] otro detalle es que cancelar descarga no borra lo que descargo, la cancele y cuando le di descargar denuevo emepzo de donde lo deje, o sea, que deja archivos residuales, no la cancela/borra.

S2. The skill's workflow asks for the design first: it guides the person when the request is too
    simple/abstract or some parts are deficient, and asks format questions when they apply (for
    example transparent or not for an icon).
    > Otro tema es la skill, diria que parte del worflow, seria preguntar diseno, encaminarlo si no es muy claro o hay apartados defeicientes (se le dio algo muy simple y abastratco) y preguntar cosas de formato si corresponde como si debe ser transparecente o no (como por ejemplo le pido un icono).

S3. Review the whole image skill and its references and research image design broadly (not only AI
    generation): art/design guides, marketing/brand, web assets, existing skills and solution repos.
    > Pero antes revisa toda la skill y referencias e invetiga mucho sobre el diseno de imagenes (no solo de ia, arte en general) vamos a potencias las referencias que tenemos, ahi busca skills, repos de soluciones, docs, articulos, guias de arte/diseno, marketing/marca, assets webs.

S4. Add an optimization section (web assets and others): weight, formats (SVG vs raster when each
    applies), when to optimize or not, size reduction, conversion; research it; add scripts if useful.
    > Otro apartado seria la optimizacion, eso quizas mas de assets web u otros, el tema del peso, formato (creo que svg es mejor), cuando requiere o no optomizar, reducir tamano, convetir, es otra investigacion eso, haber si quizas agregamos scripts para esto.

S5. After the content changes, pass over the whole skill and references using `skill-improver` and
    `/home/jona/dev/upstream/skill-diet`, plus research on how to write good skills.
    > Igual luego de todos los cambios, le haria una pasada a toda la skill y referncia basada en skill impriver y /home/jona/dev/upstream/skill-diet ese repo, ademas de investigar como hacer buenas skills.

S6. Rework the workflow so generating an image is not huge or bureaucratic: keep determinism only
    where needed, stay focused, keep generation quality and style/art direction. Ambiguous requests
    get an intake question round, and a round offering design/art/style/direction alternatives. Add
    the style/art direction requirement to the deterministic JSON so it cannot be skipped.
    > Igual veria el workflows, que generar una imagen no sea entenor o muy extenso, que no requiera tanta burocrasia, se mantenga lo determinista pero solo lo necesario y enfocado, no complejisarlo demas o tanto, pero manteniedo la calidad de generacion y estilo/arte, la direccion mas bien, igual para eso es la ronda de pregunta inicial para los pedidso difucos, n ocalro. Igual algo que es variable o tiene varias intepretacion quizas en esa ronda de preguntas o luego de ella otra ofreciendo altenativas de diseno/arte/estilo/dirrecion. Como por ejemplo le pido icono de perro, nada mas, es super ambiguo, que estilo pixelart, animado, anime, carrotn, realista. Para eso investigar mucho mas, ver los estilos que existen, quizas hasta en el determinsito agregarlo para que se exiga un estilo,arte,direccion, ene l json. O que mas faltaria, para eso investigar sobre todo que te pedi, no solo sobre generacion de arte imagenes de ia que igual debes hacerlo es imporante.

S7. Goal: better generation quality, less bureaucracy, and a leaner skill with the same knowledge.
    > Asi que auditemos y mejores esta genereracion y optimizemos la misma, mejor calidad, menos burocrasia y skill mas optomizada (mismo conocimientos, menos tokens, mejor workflow).

## Tasks

| ID | What | Specs | Commit |
| --- | --- | --- | --- |
| T1 | Cancel removes partial artifacts in image local downloads (and any other download path) so restart begins at zero | S1 | |
| T2 | Research: art/design/styles taxonomy, brand/marketing assets, web optimization, skill authoring (skill-diet, skill-improver, good-skill docs) | S3, S4, S5, S6 | |
| T3 | Skill workflow: intake + guidance questions, format questions, style/direction alternatives, lean deterministic flow | S2, S6, S7 | |
| T4 | Art direction in the deterministic art bible: style/direction fields, schema, templates, reference taxonomy | S6 | |
| T5 | Optimization reference + scripts for asset weight/format/conversion decisions | S4 | |
| T6 | Skill pass with skill-improver and skill-diet, token-lean, verify scripts and schemas | S5, S7 | |

## Log

### L1 — verbatim (owner request)

```
[Image#9] otro detalle es que cancelar descarga no borra lo que descargo, la cancele y cuando le di descargar denuevo emepzo de donde lo deje, o sea, que deja archivos residuales, no la cancela/borra.

Otro tema es la skill, diria que parte del worflow, seria preguntar diseno, encaminarlo si no es muy claro o hay apartados defeicientes (se le dio algo muy simple y abastratco) y preguntar cosas de formato si corresponde como si debe ser transparecente o no (como por ejemplo le pido un icono).

Pero antes revisa toda la skill y referencias e invetiga mucho sobre el diseno de imagenes (no solo de ia, arte en general) vamos a potencias las referencias que tenemos, ahi busca skills, repos de soluciones, docs, articulos, guias de arte/diseno, marketing/marca, assets webs.

Otro apartado seria la optimizacion, eso quizas mas de assets web u otros, el tema del peso, formato (creo que svg es mejor), cuando requiere o no optomizar, reducir tamano, convetir, es otra investigacion eso, haber si quizas agregamos scripts para esto.

Igual luego de todos los cambios, le haria una pasada a toda la skill y referncia basada en skill impriver y /home/jona/dev/upstream/skill-diet ese repo, ademas de investigar como hacer buenas skills.

Igual veria el workflows, que generar una imagen no sea entenor o muy extenso, que no requiera tanta burocrasia, se mantenga lo determinista pero solo lo necesario y enfocado, no complejisarlo demas o tanto, pero manteniedo la calidad de generacion y estilo/arte, la direccion mas bien, igual para eso es la ronda de pregunta inicial para los pedidso difucos, n ocalro. Igual algo que es variable o tiene varias intepretacion quizas en esa ronda de preguntas o luego de ella otra ofreciendo altenativas de diseno/arte/estilo/dirrecion. Como por ejemplo le pido icono de perro, nada mas, es super ambiguo, que estilo pixelart, animado, anime, carrotn, realista. Para eso investigar mucho mas, ver los estilos que existen, quizas hasta en el determinsito agregarlo para que se exiga un estilo,arte,direccion, ene l json. O que mas faltaria, para eso investigar sobre todo que te pedi, no solo sobre generacion de arte imagenes de ia que igual debes hacerlo es imporante.

Asi que auditemos y mejores esta genereracion y optimizemos la misma, mejor calidad, menos burocrasia y skill mas optomizada (mismo conocimientos, menos tokens, mejor workflow).
```

### EVIDENCE

- S1: `lib/image-generation/local/download.ts` header states a cancel "REMOVES NOTHING — every byte
  received is a valid prefix, which is what makes the partial resumable", so the `.partial` survives
  the cancel and the next install resumes from it. `odd/tasks/panel-defects.md` S7 already required
  "Cancelling a download leaves nothing behind, in image and in video".
- S2-S7: `skills/image-generation/SKILL.md` (15 KB) plus `references/*.md` (~140 KB total) and
  `scripts/*.py`; the deterministic art bible schema is `skills/image-generation/assets/art-bible.schema.json`;
  skill-diet lives at `/home/jona/dev/upstream/skill-diet`; skill-improver at
  `/home/jona/.pi/agent/git/github.com/Gentleman-Programming/gentle-shell/skills/skill-improver/SKILL.md`.
