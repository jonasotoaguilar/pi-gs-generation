# pi-studio-generation

Image and video generation for [Pi](https://pi.dev): pick a provider, generate an image, assemble a video. Two extensions, no host
plugin, nothing to install but this.

This package has **no dependency on Gentle Shell**. It draws with Pi's own overlays, stores its settings where Pi stores them, and
reads credentials only through `/login`.

## Install

```sh
pi install npm:pi-studio-generation
```

Requires Node `^22.19.0 || >=23.6.0` and an `ffmpeg` on `PATH` for video assembly.

## What you get

| Surface | What it does |
| --- | --- |
| `/image-generation` | Pick the image provider and model: `External providers` (codex, OpenAI, Google Gemini, OpenRouter) or `Local models`. |
| `image_generate` | Generate one image with the chosen model and save it under the session's generated-images directory. |
| `/video-generation` | Pick the video sections: `Video`, `Text to speech`, `Music`, `Engine`, with their readiness at a glance. With `ElevenLabs` ready, `enter` opens the account's voice catalog by name (never raw ids); `enter` saves the default voice and `u` uses it in this session. `narrate` without a `voice` uses the stored voice or the catalog default. |
| `video_assets` | Fetch the assets a video needs (stock footage, narration, music). |
| `video_compose` | Compose the assets into a finished video, sample frames into `qc/frames/`, and run the structured post-render review into `qc/review.json`. |

`codex-images` and the `video-*` providers are registered on `session_start`; credentials come from `/login`, never from an
environment variable.

## The panels

Both are Pi overlays: `↑↓` or `j k` move, `enter` opens, installs or removes, `d` sets the global default, `s` the project default,
`esc` goes back or closes, and during a download `esc` is the only cancel. Without `ui.custom` (a non-interactive host), the same
choices are offered through `ui.select`.

## Settings

| What | Where |
| --- | --- |
| Providers, models, defaults | `imageGeneration` and `videoGeneration` blocks in `<agent dir>/settings.json`, and in `<cwd>/.pi/settings.json` for a trusted project. `<agent dir>` is `PI_CODING_AGENT_DIR` or `~/.pi/agent`. |
| Chosen narration voice | `videoGeneration.ttsVoices.<provider>` = `{ id, name, descriptor }` in the same settings document, set from `/video-generation` → `Text to speech` → `enter` on `ElevenLabs` (default with `enter`, session-only with `u`). |
| Local image models | the `image` models directory inside `<agent dir>` |
| Generated images | `<agent dir>/generated-images/<session id>/` |
| Video roots and cache | `<cwd>/.pi/video`, `<agent dir>/video/{cache,models}` |

## External tools

`image_generate` and the local model path use `stable-diffusion-cpp-node-api` installed under `<agent dir>/npm`; video uses
`ffmpeg`/`ffprobe`, `piper` for narration, and `npx hyperframes` for compositing. Each surface reports what is missing instead of
failing silently.

## Not included

CodeGraph, ODD, worktrees, issues and pull requests, comments, identity, and every Gentle Shell surface: sidebar sections,
customize rows, card styles, tool and message designs. This package is generation only.

## Tests

```sh
npm test
```
