// Image generation as its own extension: the `/image-generation` command and the `image_generate`
// tool, and the login event that serves it.
//
// Pi loads each entry as an independent module instance, so no two entries share in-memory module
// state. Everything this slice registers is its own: no shell surface, no card style and no switch
// takes part in it, so what the host is asked for is exactly the list below — the command, the tool,
// the tool's renderer, the skill reminders and the login event.
import { libRequire } from "../lib/extension-support/lib-seam.ts";

// Image generation registers on its own, unconditionally: it is this package's own surface, and no
// object another plugin publishes decides whether it loads.
//
// Its login is Pi’s own `/login` entry — the auth-only provider `codex-images` — so the person signs
// in from Pi’s menu and no command of this package exists. The TOOL reads that existing login; it
// never signs in.
//
// WHY THE TWO WRITES HAPPEN AT DIFFERENT MOMENTS (Pi 1.8, confirmed from its public source and
// docs): `pi.registerProvider` called in the FACTORY is only QUEUED and applied blindly once the
// runner initialises — a duplicate id silently merges/overwrites whichever extension registered it
// first — `ExtensionAPI` exposes no registry to ask, a deferred flush failure is not observable from
// the factory, and `pi.unregisterProvider` deletes another extension’s entry without any owner
// check. So the factory must NOT write a provider, and must not try to undo one either. What Pi does
// offer is `ctx.modelRegistry.getProvider(id)` in a session_start context, and a
// `registerProvider` called after the initial load “ takes effect immediately”.
//
// So:
// - THE TOOL REGISTERS AT THE FACTORY, exactly once, and it is the half a host refusal removes.
// - THE LOGIN ENTRY REGISTERS FROM ONE session_start EVENT, and only when the factory actually left
//   a tool behind: an entry with no surface is the half-state worth avoiding. The handler asks the
//   REAL registry first and writes only when that lookup positively shows the id is absent —
//   synchronously, with no await between the check and the write. A composed provider or another
//   extension’s registration is left exactly as it is, and a lookup that cannot establish absence
//   (throwing, no `getProvider`, no registry) registers nothing rather than guess.
// - NOTHING IS EVER REMOVED. If the host lacks the lifecycle or the provider API, if the tool was
//   refused, or if the registration throws, the tool keeps serving from the ChatGPT/Codex account
//   login Pi already stores.
// - This is NOT a transaction: Pi 1.8 cannot offer one, so nothing here claims atomicity, and
//   nothing here can protect the entry from a third-party write that lands later.
//
// Beside the command and the tool, this entry registers the two pieces that belong to the feature
// rather than to the shell it came from: the `image_generate` renderer (S5) and the
// `image-generation` skill reminders (S4). Both are self-contained and neither adds a switch.
//
// Nothing here is per turn: the model enum and the description are fixed by the tool module when it
// registers, the login is resolved only when the tool is invoked, and the one lifecycle hook
// registers a provider and nothing else.
const IMAGE_LOGIN_EVENT = "session_start";

// What image generation asks of the host: the lifecycle hook the login event rides, and the provider
// write the login makes once the registry showed the id absent. Everything else it does with `pi` it
// hands whole to `lib/`, which is untyped like every lib module.
interface ImageHost {
  on?: (event: string, handler: (event: unknown, ctx: ImageLoginContext | null | undefined) => void) => void;
  registerProvider?: (provider: unknown) => void;
  // The renderer hook `image_generate`'s card is registered through; absent on an older host, which
  // keeps drawing its own box.
  registerToolRenderer?: (resolver: (toolName: string, next: unknown) => unknown) => void;
}

// The one host member the login itself writes through, and it writes only after the factory found it.
interface ImageLoginHost {
  registerProvider: (provider: unknown) => void;
}

// The `session_start` context, narrowed to the registry the absence check is made against.
interface ImageLoginContext {
  modelRegistry?: { getProvider?: unknown } | null;
}

// The one session-start registration. Synchronous from the lookup to the write: an `await` here
// would open the window this whole design exists to keep shut, so there is none.
function registerImageLoginOnce(pi: ImageLoginHost, ctx: ImageLoginContext | null | undefined) {
  let providerId = "codex-images";
  let provider = null;
  try {
    const authModule = libRequire("image-generation/auth.js");
    if (authModule === null || typeof authModule !== "object") return;
    if (typeof authModule.PROVIDER_ID === "string" && authModule.PROVIDER_ID !== "") providerId = authModule.PROVIDER_ID;
    if (typeof authModule.createImageAuthProvider !== "function") return;
    provider = authModule.createImageAuthProvider();
  } catch {
    // An unloadable auth module registers nothing; the stored account login still serves the tool.
    return;
  }
  if (provider === null || typeof provider !== "object") return;
  const registry = ctx === null || typeof ctx !== "object" ? null : ctx.modelRegistry;
  if (registry === null || typeof registry !== "object" || typeof registry.getProvider !== "function") return;
  let existing;
  try {
    existing = registry.getProvider(providerId);
  } catch {
    // Fail closed: a lookup that cannot establish absence never overwrites what it cannot see.
    return;
  }
  // A composed provider, or another extension’s registration, is served as it is. The resolver asks
  // the REGISTRY for this id, so either registrant serves the tool.
  if (existing !== undefined && existing !== null) return;
  try {
    pi.registerProvider(provider);
  } catch {
    // A refused write leaves the tool on the account login Pi already stores; nothing is removed.
  }
}

function registerImageGeneration(pi: ImageHost) {
  // `/image-generation` is its own surface beside the tool — the picker that writes the chosen model
  // and its effort into Pi’s own settings document, and the local model catalog with its install and
  // remove. It registers first and on its own, because it needs no provider registration and no host
  // tool: a host that refuses the tool still gets the picker.
  try {
    libRequire("image-generation/command.js").registerImageModelCommand(pi);
  } catch {
    // An unloadable command module leaves the tool and the login exactly as they were.
  }
  // THE TOOL: the only registration that happens before a session exists, and the only one whose
  // refusal makes the login entry pointless.
  // THE REGISTRY THE TOOL READS READINESS FROM. Pi hands a registry to the `session_start` context,
  // and the tool registers before any session exists, so the session's own registry is remembered
  // here and handed over as an accessor. It is the fallback only: a call whose own context carries a
  // registry keeps using that one. Without it, a host whose tool context answers no registry made a
  // signed-in machine report `image_generate has no image provider configured`.
  let sessionRegistry: unknown = null;
  const registryForTool = () => (sessionRegistry === null ? undefined : sessionRegistry);
  let toolRegistered = false;
  try {
    toolRegistered = libRequire("image-generation/tool.js").registerImageGenerateTool(pi, { registry: registryForTool }) === true;
  } catch {
    // An unloadable tool module leaves the package exactly as it was.
  }
  // THE CARD (S5): `image_generate` has no renderer of its own, so it is registered through Pi's own
  // hook and drawn by `lib/image-generation/card.ts` with `pi-tui` primitives. It is cosmetic: a host
  // without the hook, one that refuses it, or a module that cannot load keeps Pi's own boxed row, and
  // a tool the host refused needs no card.
  if (toolRegistered) {
    try {
      libRequire("image-generation/card.js").registerImageCard(pi);
    } catch {
      // The card is cosmetic.
    }
  }
  // THE SKILL REMINDERS (S4): the `image-generation` manifest's `prompt` phrases, delivered at
  // `before_agent_start` while this session has not read the skill. It is its own registration beside
  // the card and the login: no switch, no store and no shell decides whether it runs, and a host that
  // refuses a hook loses the reminder and nothing else.
  try {
    libRequire("skill-triggers/register.js").registerSkillTriggers(pi, { skill: "image-generation" });
  } catch {
    // An unloadable trigger module costs the reminder, never the tool or the command.
  }
  // THE SKILL GATE (S9): a call to `image_generate` that arrives before this session read
  // `skills/image-generation/SKILL.md` is refused at `tool_call`, before the tool runs. It rides the
  // tool's own registration — a host that refused the tool has nothing to gate — and, like every
  // other piece here, a gate that cannot load costs the refusal and never the tool.
  if (toolRegistered) {
    try {
      libRequire("skill-gate/register.js").registerSkillGate(pi, { skill: "image-generation", tools: ["image_generate"] });
    } catch {
      // An unloadable gate module leaves the tool serving as it did before.
    }
  }
  // A refused tool never attaches the login event: an entry nothing can use is exactly the
  // half-state to avoid. A host without the lifecycle or the provider API keeps the tool, which then
  // serves from the account login Pi already stores.
  if (!toolRegistered) return;
  if (typeof pi.on !== "function" || typeof pi.registerProvider !== "function") return;
  // Held from the narrowed member: the hook's handler is a closure, and narrowing of a property does
  // not reach into one.
  const registerProvider = pi.registerProvider;
  try {
    pi.on(IMAGE_LOGIN_EVENT, (_event, ctx) => {
      // Remembered before the login check: the tool needs the registry whether or not the provider
      // write is needed this time, and a context without one leaves the previous answer alone.
      if (ctx !== null && typeof ctx === "object" && typeof ctx.modelRegistry === "object" && ctx.modelRegistry !== null) {
        sessionRegistry = ctx.modelRegistry;
      }
      registerImageLoginOnce({ registerProvider }, ctx);
    });
  } catch {
    // A host that refuses the hook keeps the tool on the stored account login; nothing is removed.
  }
}

export default function (pi: ImageHost) {
  registerImageGeneration(pi);
}
