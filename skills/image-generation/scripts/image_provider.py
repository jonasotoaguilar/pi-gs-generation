#!/usr/bin/env python3
"""image_provider.py — report the configured image route profile (T12, S6, S7).

Read-only: reads the `imageGeneration` block of `<agent dir>/settings.json`, where the agent dir is
`PI_CODING_AGENT_DIR` when non-empty and `~/.pi/agent` otherwise, and prints the route profile the
agent applies mechanically without branching on provider names. No network, no credentials and no
Pi registry: auth files are never opened and no secret is printed.

The profile table below is the single source of truth. Exit codes: 0 when a valid configured
provider was found; 1 when none is stored or valid (still prints the universal profile with
`configured: null`); 2 on a usage error or an unreadable/malformed settings document.
"""

import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import _common  # noqa: E402

TOOL = "image_provider"
SETTINGS_SENTENCE = "The image settings document could not be read or is not valid JSON."
PROVIDER_PATTERN = re.compile(r"(?:codex|openai|google|openrouter|local:[A-Za-z0-9][A-Za-z0-9._-]*)")
MODEL_KEYS = {
    "codex": "codexModel",
    "openai": "openaiModel",
    "google": "googleModel",
    "openrouter": "openrouterModel",
}

# Route profiles, keyed by the stored provider id (`local` stands for any `local:<id>`).
PROFILES = {
    "codex": {
        "route": "subscription",
        "capabilities": {
            "references": True,
            "transparent": True,
            "formats": ["png", "jpeg", "webp"],
            "seed": False,
            "size": False,
        },
        "prompt": {
            "shape": "structured",
            "negatives": "positive-opposite",
            "text": "quoted",
            "reference_labels": "1-based-role",
            "boilerplate": "avoid",
        },
    },
    "openai": {
        "route": "provider",
        "capabilities": {
            "references": True,
            "transparent": True,
            "formats": ["png", "jpeg", "webp"],
            "seed": False,
            "size": False,
        },
        "prompt": {
            "shape": "structured",
            "negatives": "positive-opposite",
            "text": "quoted",
            "reference_labels": "1-based-role",
            "boilerplate": "avoid",
        },
    },
    "google": {
        "route": "provider",
        "capabilities": {
            "references": False,
            "transparent": False,
            "formats": ["png"],
            "seed": False,
            "size": False,
        },
        "prompt": {
            "shape": "structured",
            "negatives": "positive-opposite",
            "text": "quoted",
            "reference_labels": "none",
            "boilerplate": "avoid",
        },
    },
    "openrouter": {
        "route": "provider",
        "capabilities": {
            "references": "model-dependent",
            "transparent": False,
            "formats": ["png"],
            "seed": False,
            "size": False,
        },
        "prompt": {
            "shape": "structured",
            "negatives": "positive-opposite",
            "text": "quoted",
            "reference_labels": "1-based-role",
            "boilerplate": "avoid",
        },
    },
    "local": {
        "route": "local",
        "capabilities": {
            "references": False,
            "transparent": False,
            "formats": ["png"],
            "seed": True,
            "size": True,
        },
        "prompt": {
            "shape": "compact",
            "negatives": "positive-only",
            "text": "avoid",
            "reference_labels": "none",
            "boilerplate": "avoid",
        },
    },
    "universal": {
        "route": "universal",
        "capabilities": {
            "references": "unknown",
            "transparent": False,
            "formats": ["png"],
            "seed": False,
            "size": False,
        },
        "prompt": {
            "shape": "compact",
            "negatives": "positive-opposite",
            "text": "quoted",
            "reference_labels": "none",
            "boilerplate": "avoid",
        },
    },
}


def _agent_directory():
    configured = os.environ.get("PI_CODING_AGENT_DIR")
    if isinstance(configured, str):
        configured = configured.strip()
    if configured:
        return configured
    return os.path.join(os.path.expanduser("~"), ".pi", "agent")


def _read_block():
    path = os.path.join(_agent_directory(), "settings.json")
    if not os.path.exists(path):
        return {}
    try:
        with open(path, "rb") as handle:
            data = handle.read()
        text = data.decode("utf-8")
    except (OSError, UnicodeDecodeError):
        _common.fail(SETTINGS_SENTENCE, _common.USAGE)
    if text.strip() == "":
        return {}
    try:
        document = json.loads(text)
    except ValueError:
        _common.fail(SETTINGS_SENTENCE, _common.USAGE)
    if not isinstance(document, dict):
        _common.fail(SETTINGS_SENTENCE, _common.USAGE)
    block = document.get("imageGeneration")
    return block if isinstance(block, dict) else {}


def _stored_provider(block):
    value = block.get("provider")
    if isinstance(value, str) and PROVIDER_PATTERN.fullmatch(value):
        return value
    return None


def _nonblank(value):
    return isinstance(value, str) and value.strip() != "" and "\x00" not in value


def _model_for(provider, block):
    if provider.startswith("local:"):
        return provider.split(":", 1)[1]
    value = block.get(MODEL_KEYS[provider])
    if _nonblank(value):
        return value
    legacy = block.get("model")
    if _nonblank(legacy):
        return legacy
    return None


def _profile_key(provider):
    if provider is None:
        return "universal"
    if provider.startswith("local:"):
        return "local"
    return provider


def _caveats(provider, model, universal):
    caveats = [
        "Readiness and the session choice (u) are resolved by image_generate at call time; its result names the route and model actually used."
    ]
    if universal:
        caveats.append(
            "No valid image provider is stored, so this is the universal fallback profile; the route and model are decided at call time."
        )
        return caveats
    if model is None:
        caveats.append("A null model means the route's default model applies.")
    if provider == "openrouter":
        caveats.append("The openrouter prompt shape depends on the underlying model.")
    if provider.startswith("local:"):
        caveats.append("Local models use fixed CFG and sampler settings with catalog steps.")
        if model == "pixel-art-xl":
            caveats.append('The pixel-art-xl local model automatically prefixes the prompt with "pixel art".')
    return caveats


def _word(value):
    if isinstance(value, bool):
        return "true" if value else "false"
    return str(value)


def _human(provider, model, profile, caveats, universal):
    if universal:
        lines = [
            "provider: none (universal fallback)",
            "model: (route default)",
        ]
    else:
        lines = [
            "provider: %s" % provider,
            "model: %s" % (model if model is not None else "(route default)"),
        ]
    capabilities = profile["capabilities"]
    prompt = profile["prompt"]
    lines.append("route: %s" % profile["route"])
    lines.append(
        "capabilities: references=%s transparent=%s formats=%s seed=%s size=%s"
        % (
            _word(capabilities["references"]),
            _word(capabilities["transparent"]),
            ",".join(capabilities["formats"]),
            _word(capabilities["seed"]),
            _word(capabilities["size"]),
        )
    )
    lines.append(
        "prompt: shape=%s negatives=%s text=%s reference_labels=%s boilerplate=%s"
        % (
            prompt["shape"],
            prompt["negatives"],
            prompt["text"],
            prompt["reference_labels"],
            prompt["boilerplate"],
        )
    )
    lines.extend("caveat: " + caveat for caveat in caveats)
    return lines


def build():
    block = _read_block()
    provider = _stored_provider(block)
    if provider is None:
        key = "universal"
        profile = PROFILES[key]
        model = None
        configured = None
        universal = True
        code = _common.CHECK_FAILED
    else:
        key = _profile_key(provider)
        profile = PROFILES[key]
        model = _model_for(provider, block)
        configured = {
            "provider": provider,
            "model": model,
            "route": profile["route"],
        }
        universal = False
        code = _common.OK
    caveats = _caveats(provider, model, universal)
    payload = {
        "capabilities": profile["capabilities"],
        "caveats": caveats,
        "configured": configured,
        "prompt": profile["prompt"],
        "universal": universal,
    }
    human = _human(provider, model, profile, caveats, universal)
    return payload, human, code


def main(argv):
    parser = _common.Parser(prog="image_provider.py", description="Report the configured image route profile.")
    parser.add_argument("--json", action="store_true", help="print exactly one sorted JSON object")
    args = parser.parse_args(argv)
    try:
        payload, human, code = build()
    except _common.Failure as failure:
        sys.stderr.write(failure.sentence + "\n")
        return failure.code
    except BrokenPipeError:
        return _common.USAGE
    except KeyboardInterrupt:
        return _common.USAGE
    except Exception as error:  # never a traceback
        sentence = _common.single_line("%s failed: %s: %s" % (TOOL, type(error).__name__, error))
        sys.stderr.write(sentence + "\n")
        return _common.USAGE
    if args.json:
        sys.stdout.write(json.dumps(payload, sort_keys=True) + "\n")
    else:
        sys.stdout.write("\n".join(human) + "\n")
    return code


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
