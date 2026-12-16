# Illustration and story

Read for narrative pictures — editorial illustration, a multi-subject scene, a comic panel or a sequence — where the difficulty is holding one world and cast across images. Record with `asset_manifest.py record` (no `--require-alpha` unless a section says cut-out) and no forced optimization.

## Shared recipe

- A one-subject illustration is a `subjects[]` entry with `kind: scene`: `brief` names subject, action and setting; `shape` the composition (where weight sits, where frame stays open); `palette` roles used; `identity_recap` the sentence reused in every related image.
- A recurring cast member gets its own `subjects[]` entry (`kind: scene`): `brief`/`shape` describe the figure, `palette` its roles, `required_views` its working angles, `identity_recap` the sentence every panel reuses verbatim. A panel is a second subject whose `brief` names which figures appear.
- Generate one approved hero first (the clearest panel or the character reference), look at it, get approval, then make every later image a delta on its recipe (`references/project-art-bible.md`). Never invent a second description of the same character mid-sequence.
- Size comes from composing for the panel and cropping to it. A sequence keeps one cell for every panel; a page assembled from five sizes is five pages.
- Consistency ladder (`references/project-art-bible.md`): locked blocks, palette plus measured checks, approved hero reference, local fixed seed, trained model. A story project lives on the first two and, where the provider reads images, the third. Pass the hero via `referencedImagePaths` only on `codex`, `openai`, or an `openrouter` model with image input; any other provider refuses before sending. On a route with no reference support, the cast is held by words plus measurement — say in the report that such a route redraws from description, never claim a consistent cast it cannot guarantee.

## Editorial illustration: one subject

**Brief.** Article idea in nouns/verbs (what happens, to whom, where), placement/ratio, opaque or cut-out, tone, the one metaphor. One subject, one action: an image explaining two ideas explains neither.

**Prompt.** `--asset aster-reading-scene --delta "one reader at a desk, seen from behind, the lamp the only warm light, no text, the right third of the frame empty"`. Name the count of everything ("one reader, one lamp, one chair"); "a reading corner" gets furnished.

**Size/grid.** Placement ratio, generated slightly wider and cropped with subject off-centre when copy sits beside it.

**Background.** `opaque` full illustration; cut-out uses `native_alpha` or `chroma_key` + `key_to_alpha.py` (`references/alpha-and-formats.md`).

**Gates.** `asset_report.py art/staging/aster-scene_2400x1600.png --expect-size 2400x1600 --max-colors 96`. Pass: exact size, no checkerboard, colour cap. Eye checks named as such: metaphor reads in one second at shipping size, silhouette not lost against background, light has one direction.

**Failures.** Mood not idea → brief had adjectives where it needed nouns/verbs; rewrite delta with action and count. Subject lost in scenery → state weight placement and empty area in `shape`/delta. Reads as a photograph → restate render kind and palette rule from the style lock; regenerate from baseline.

## A scene with several subjects

**Brief.** Every subject with count and position, focal point, what each does, and separation rule ("the cat on the chair, never on the desk"). Each recurring cast member comes from its own subject entry with verbatim `identity_recap`.

**Prompt.** `--asset aster-reading-scene --delta "the reader at the desk and the cat on the chair behind, reader the focal point, one lamp, no other figures"`. Counts and positions are the brief; "several people talking" produces an unframed crowd.

**Size/grid.** Frame ratio; state each subject's zone in delta so the crop cannot decapitate one.

**Background.** `opaque` — a scene is a place; transparent scenes are composites waiting to fail.

**Gates.** Same size/colour gates plus layered eye checks: each subject identifiable at shipping size, focal point unambiguous, no two subjects merging into one outline. Compare against each cast member's approved reference by eye and name the comparisons made.

**Failures.** Two cast members merge → zones overlap; add a separation rule and light between them. Character changed face/outfit → `identity_recap` reworded; copy approved bytes verbatim. Crowded frame → fewer subjects or wider frame; do not introduce new cast here.

## Comic panels and a sequence

**Brief.** Panel count, shared cell size, what changes per panel (camera, action, expression), establishing panel, who appears in each, reading order. A sequence is a rhythm: state what each panel shows that the previous one did not.

**Prompt.** One call per panel, one delta: `--asset aster-panel-scene --delta "panel 2 of 3, closer on the reader's hands and the book, same lamp light from the left, same palette"`. A single strip of panels drifts: each redraw has nothing forcing agreement and frames cannot be corrected independently. Reuse locked blocks and approved `identity_recap` verbatim.

**Size/grid.** One cell for the whole sequence, cropped identically; gutter and page assembly belong to project layout, not the generated file.

**Background.** `opaque` per panel; different grounds cannot be assembled into one page.

**Gates.** `asset_report.py art/staging/aster-panel-01.png --expect-size 800x1000 --max-colors 96` per panel at shared cell/colour cap; then `contact_sheet.py art/staging/aster-panel-01.png art/staging/aster-panel-02.png art/staging/aster-panel-03.png --out art/staging/aster-sequence.png --cell 200 --columns 3`. Pass: panels at shared cell and colour cap; sequence reads in order — same cast/palette/light, camera or action changes between panels rather than world. Eye checks: reading order unambiguous, no panel repeats previous, crossing character keeps identifying details.

**Failures.** Cast drifts → per-panel delta re-described character; use approved `identity_recap` verbatim, change only camera/action. Panels don't assemble → cell sizes differ; regenerate at shared cell, never rescale into place. Sequence repeats one image → no beat change; redesign beats before generating more.

## Limits of sequence consistency

A single image survives on locked blocks. A sequence on a route that reads no reference is the weakest case today: panel three cannot see panel one, so every call starts from a description, and a description of a face is not a face. That is why the rules lean on an approved hero, verbatim recaps and identical cells. Where a provider reads images, attach the approved hero in `referencedImagePaths` (role: character/composition reference) and say so in the report; a reference is a guide to identity, not a guarantee. Where it does not, a project needing exact continuity has one honest option: fewer subjects per panel, one approved hero, and a report stating the tier and limits rather than promising a cast it cannot guarantee.
