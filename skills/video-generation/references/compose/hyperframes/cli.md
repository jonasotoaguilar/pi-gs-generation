# Steps, flags and project files

Read when: running or debugging a HyperFrames step, reading a flag, or reading the workspace files it writes.

## Pipeline order

| Step | Cost | Catches |
| --- | --- | --- |
| `lint` | Static, fast, no browser | Markup/style the engine will not accept |
| `validate` | Runtime, in a browser | Checks that fail while the page runs |
| `inspect` | Sampled render over time | Rendered layout: collapsed box, overlap |
| `snapshot` | Frames at chosen midpoints | Nothing by itself; frames for your eye |
| `preview` | Local server | Nothing by itself; for watching |
| `render` | Full encode | Nothing; produces the file |

A layout defect escapes `lint`/`validate` (a zero-height child is valid HTML); only `inspect`/snapshot or your eye finds it.

## Exact surface

```text
npx hyperframes lint [dir] [--verbose] [--json]
npx hyperframes validate [dir] [--json] [--timeout ms] [--no-contrast]
npx hyperframes inspect [dir] [--json] [--samples n] [--at t1,t2]
npx hyperframes snapshot
npx hyperframes preview [--port n]
npx hyperframes render [dir] [-o|--output file] [--fps 24|30|60] [--quality draft|standard|high] [--format webm] [--docker]
```

Pass only these; read `--json`.

## What our render runs

`video_compose render` with `engine: hyperframes` runs `doctor`, writes the workspace, then runs `lint --json`, `validate --json`, `inspect --json` and `render --output <file> --fps <n> --quality <quality>` once each under its own bound, with the workspace as cwd. `inspect` clears only on an explicitly empty finding set; any finding stops the render. `snapshot` and `preview` are not run by our engine: never claim a snapshot was seen. A failure returns `step` and one fixed `sentence`.

## Workspace written

`materializeWorkspace` writes `index.html` (composition, byte for byte), `hyperframes.json`, `meta.json` (sorted keys), `package.json` (private, versioned), and `assets/` (copy of referenced files, digest-verified against `assets.json`). Nothing in these files carries a clock.

`hyperframes.json` is the engine's project manifest: it carries no version of ours — the pin is the `npx` package spec alone. `init --non-interactive --example <template> --resolution landscape|portrait|square|4k` writes the same frame-size bytes:

| Key | Holds |
| --- | --- |
| `$schema` | Schema address the engine validates against |
| `registry` | Where a block would be fetched from |
| `paths.blocks` | `compositions` |
| `paths.components` | `compositions/components` |
| `paths.assets` | `assets` |

`blocks` holds compositions, `components` shared pieces, `assets` media. Set `HYPERFRAMES_SKIP_SKILLS=1` whenever the CLI runs so it does not install its own skills.
