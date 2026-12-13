// Video generation as its own extension: the `/video-generation` command, the `video_assets` and
// `video_compose` tools and the login event that serves `video_assets`.
//
// Pi loads each entry as an independent module instance, so no two entries share in-memory module
// state. Everything this slice registers is its own: no shell surface and no switch takes part in it.
import { libRequire } from "../lib/extension-support/lib-seam.ts";

// The SECOND model-facing slice of this package, beside image generation and wired in exactly the same
// two moments for exactly the same reasons. It registers on its own, unconditionally: no object
// another plugin publishes decides whether it loads, and no `Worktrees+`-style switch takes it away.
//
// What it adds, and what none of it changes:
// - `/video-generation` is its own surface and registers FIRST and on its own, like `/image-generation`:
//   it needs no provider registration and no host tool, so a host that refuses a tool still gets
//   the picker that configures the four sections.
// - THE TWO TOOLS (`video_assets`, `video_compose`) register at the FACTORY, each on its own: one
//   refusal leaves the other, the command and every other surface of this package exactly as it was.
// - THE SIX LOGIN ENTRIES (`video-pexels`, `video-pixabay`, `video-freesound`, `video-azure`,
//   `video-elevenlabs`, `video-google`) register from ONE `session_start` event, with `ctx.modelRegistry` handed on,
//   because `registerVideoAuth` establishes absence through that registry before it writes anything
//   — Pi 1.8 applies a factory provider write blind, and `unregisterProvider` deletes without an
//   owner check, so the factory must write no provider at all and nothing is ever removed.
// - The entries serve `video_assets` (the stock, music and narration sections) and nothing else, so
//   a host that refused THAT tool attaches no login event: an entry nothing can use is the
//   half-state worth avoiding, exactly as with the image login.
//
// Every step is its own guard: a missing `registerCommand`, `registerTool`, `on` or
// `registerProvider` is a silent false, a module that fails to load is a silent skip, and none of
// them can take the rest of the package down or change what an existing command, tool or login does.
// Beside the command, the two tools and the login, the `video-generation` skill reminders (S4) are
// registered from here: they are what makes the model reach for the skill, and they travel with the
// feature instead of with the shell it came from.
const VIDEO_LOGIN_EVENT = "session_start";

// What the video slice asks of the host: the two members the login event is attached with. Everything
// else it does with `pi` it hands whole to `lib/`, which is untyped like every lib module.
interface VideoHost {
  on?: (event: string, handler: (event: unknown, ctx: VideoLoginContext | null | undefined) => void) => void;
  // Checked for presence only: the auth module behind `lib/` is what writes a provider.
  registerProvider?: (...args: unknown[]) => unknown;
}

// The `session_start` context, narrowed to the registry a login entry is established against.
interface VideoLoginContext {
  modelRegistry?: { getProvider?: unknown } | null;
}

// The one session-start registration of this slice. Synchronous from lookup to write, like the image
// one: `registerVideoAuth` asks the registry before each id and skips the ids another extension
// already serves, so a repeated session only reads and a foreign entry is left exactly as it is.
function registerVideoLoginOnce(pi: VideoHost, ctx: VideoLoginContext | null | undefined) {
  const registry = ctx === null || typeof ctx !== "object" ? null : ctx.modelRegistry;
  if (registry === null || typeof registry !== "object" || typeof registry.getProvider !== "function") return;
  try {
    libRequire("video-generation/auth.js").registerVideoAuth(pi, { registry });
  } catch {
    // An unloadable auth module registers nothing; both tools keep every operation that needs no key.
  }
}

function registerVideoGeneration(pi: VideoHost) {
  // The picker: its own surface, registered before the tools so a host that refuses one keeps it.
  try {
    libRequire("video-generation/command.js").registerVideoGenerationCommand(pi);
  } catch {
    // An unloadable command module leaves both tools exactly as they were.
  }
  // `video_assets`: the half that resolves a credential, and therefore the half the login serves.
  let assetsTool = false;
  try {
    assetsTool = libRequire("video-generation/assets-tool.js").registerVideoAssetsTool(pi) === true;
  } catch {
    // An unloadable tool module leaves the command, the other tool and the package exactly as they were.
  }
  // `video_compose`: no credential of its own (the engine is ffmpeg, or HyperFrames through npx),
  // so it registers whatever happened to its sibling. Its refusal is kept for the gate below: a
  // slice with neither tool has nothing to gate.
  let composeTool = false;
  try {
    composeTool = libRequire("video-generation/compose-tool.js").registerVideoComposeTool(pi) === true;
  } catch {
    // An unloadable tool module leaves the command, the other tool and the package exactly as they were.
  }
  // THE SKILL REMINDERS (S4): the `video-generation` manifest's `prompt` phrases, delivered at
  // `before_agent_start` while this session has not read the skill. Registered beside the command and
  // the tools, with no switch and no shell in between, and independently of them: a host that refuses
  // a tool or a hook loses the reminder and nothing else.
  try {
    libRequire("skill-triggers/register.js").registerSkillTriggers(pi, { skill: "video-generation" });
  } catch {
    // An unloadable trigger module costs the reminder, never a tool or the command.
  }
  // THE SKILL GATE (S9): both tools of this slice are documented by the ONE `video-generation` skill,
  // so both are refused at `tool_call` until this session read `skills/video-generation/SKILL.md`.
  // Registered only when at least one tool exists — a slice the host refused has nothing to gate —
  // and a gate that cannot load costs the refusal, never a tool.
  if (assetsTool || composeTool) {
    try {
      libRequire("skill-gate/register.js").registerSkillGate(pi, {
        skill: "video-generation",
        tools: ["video_assets", "video_compose"],
      });
    } catch {
      // An unloadable gate module leaves both tools serving as they did before.
    }
  }
  // A refused `video_assets` never attaches the login event; a host without the lifecycle or the
  // provider API attaches none either. Both tools keep serving every operation that needs no key.
  if (!assetsTool) return;
  if (typeof pi.on !== "function" || typeof pi.registerProvider !== "function") return;
  try {
    pi.on(VIDEO_LOGIN_EVENT, (_event, ctx) => registerVideoLoginOnce(pi, ctx));
  } catch {
    // A host that refuses the hook keeps both tools on the operations that need no key.
  }
}

export default function (pi: VideoHost) {
  registerVideoGeneration(pi);
}
