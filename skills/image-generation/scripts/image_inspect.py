#!/usr/bin/env python3
"""image_inspect.py — measure one web asset before choosing a format or budget (S4, T5).

Raster facts come from Pillow; SVG facts come from the standard library XML parser, so an SVG is
never rasterized here. A failed check exits 1 with named problems, an unreadable or unknown file
exits 2, and `--json` prints exactly one sorted object.
"""

import io
import os
import re
import sys
import xml.etree.ElementTree as ET

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import _common  # noqa: E402

TOOL = "image_inspect"
SIZE = re.compile(r"^([0-9]+)[xX]([0-9]+)$")
PROFILE_BYTES = {
    "favicon": 15 * 1024,
    "icon": 10 * 1024,
    "logo": 20 * 1024,
    "og": 300 * 1024,
    "hero": 300 * 1024,
}
MIME = {
    "png": "image/png",
    "jpeg": "image/jpeg",
    "webp": "image/webp",
    "avif": "image/avif",
    "ico": "image/x-icon",
    "gif": "image/gif",
    "svg": "image/svg+xml",
}


def parse_size(text):
    match = SIZE.match(text.strip())
    if not match:
        _common.fail("--expect-size takes WxH, for example 192x192: %s" % text)
    width = int(match.group(1))
    height = int(match.group(2))
    if width < 1 or height < 1:
        _common.fail("--expect-size needs positive dimensions: %s" % text)
    return (width, height)


def looks_like_svg(data):
    head = data[:4096].lstrip(b"\xef\xbb\xbf \t\r\n")
    if not head.startswith(b"<"):
        return False
    lowered = data[:4096].lower()
    return b"<svg" in lowered


def sniff_format(data):
    if looks_like_svg(data):
        return "svg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if data.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    if data[:4] in (b"\x00\x00\x01\x00", b"\x00\x00\x02\x00"):
        return "ico"
    if len(data) >= 12 and data[4:8] == b"ftyp":
        if data[8:12] in (b"avif", b"avis") or b"avif" in data[:64] or b"avis" in data[:64]:
            return "avif"
    if data.startswith(b"GIF87a") or data.startswith(b"GIF89a"):
        return "gif"
    return None


def budget_result(args, size_bytes):
    if args.max_bytes is not None:
        limit = args.max_bytes
        source = "max-bytes"
    elif args.profile:
        limit = PROFILE_BYTES[args.profile]
        source = "profile"
    else:
        return None, []
    within = size_bytes <= limit
    budget = {
        "profile": args.profile,
        "max_bytes": limit,
        "within": within,
        "over_by": max(0, size_bytes - limit),
        "source": source,
    }
    problems = [] if within else [
        "file is %d bytes, over the %d-byte budget (over by %d)" % (size_bytes, limit, size_bytes - limit)
    ]
    return budget, problems


def parse_local(tag):
    return tag.split("}")[-1]


def svg_facts(path, data, args):
    try:
        root = ET.fromstring(data)
    except Exception as error:
        _common.fail("cannot parse SVG %s: %s" % (path, _common.single_line(error)))
    if parse_local(root.tag) != "svg":
        _common.fail("cannot parse SVG %s: root element is %s, not svg" % (path, parse_local(root.tag)))
    counts = {"image": 0, "script": 0, "text": 0}
    for element in root.iter():
        local = parse_local(element.tag)
        if local in counts:
            counts[local] += 1
    view_box = root.get("viewBox") or None
    width_attr = root.get("width")
    height_attr = root.get("height")
    problems = []
    if view_box is None:
        problems.append("svg has no viewBox; it will not scale predictably")
    if counts["script"]:
        problems.append("svg contains %d <script> element(s); remove scripts from shipped assets" % counts["script"])
    if counts["image"]:
        problems.append(
            "svg contains %d embedded <image> element(s); ship the raster separately or redraw as vectors" % counts["image"]
        )
    if counts["text"]:
        problems.append(
            "svg contains %d <text> element(s); outline text to paths for portable icons and logos" % counts["text"]
        )
    if args.require_format and args.require_format != "svg":
        problems.append("format is svg but %s was required" % args.require_format)
    if args.expect_size:
        expected = parse_size(args.expect_size)
        actual = None
        if width_attr and height_attr:
            try:
                actual = (int(float(width_attr.rstrip("px"))), int(float(height_attr.rstrip("px"))))
            except ValueError:
                actual = None
        if actual is None and view_box:
            parts = view_box.replace(",", " ").split()
            if len(parts) == 4:
                try:
                    actual = (int(float(parts[2])), int(float(parts[3])))
                except ValueError:
                    actual = None
        if actual is None:
            problems.append("svg has no numeric size to compare with %dx%d" % expected)
        elif actual != expected:
            problems.append("size is %dx%d but %dx%d was expected" % (actual[0], actual[1], expected[0], expected[1]))
    budget, budget_problems = budget_result(args, len(data))
    problems.extend(budget_problems)
    payload = {
        "path": path,
        "bytes": len(data),
        "format": "svg",
        "mime": MIME["svg"],
        "viewBox": view_box,
        "width": width_attr,
        "height": height_attr,
        "embedded_image": counts["image"],
        "script": counts["script"],
        "text": counts["text"],
        "problems": problems,
        "budget": budget,
    }
    human = [
        "%s: %d bytes, svg, viewBox %s, image %d, script %d, text %d"
        % (path, len(data), view_box or "(none)", counts["image"], counts["script"], counts["text"])
    ]
    if budget:
        human.append("budget: %d of %d bytes (%s)" % (len(data), budget["max_bytes"], "within" if budget["within"] else "over"))
    human.extend(("problem: " + problem) for problem in problems) if problems else human.append("problems: none")
    return payload, human, _common.OK if not problems else _common.CHECK_FAILED


def raster_facts(path, data, fmt, args):
    from PIL import Image

    try:
        image = Image.open(io.BytesIO(data))
        image.load()
    except Exception as error:
        _common.fail("cannot read image %s: %s" % (path, _common.single_line(error)))
    width, height = image.size
    frames = getattr(image, "n_frames", 1)
    try:
        exif = image.getexif()
        orientation_value = exif.get(274) if exif else None
        orientation = int(orientation_value) if orientation_value is not None else None
    except Exception:
        orientation = None
    try:
        icc = image.info.get("icc_profile") or b""
        icc_bytes = len(icc) if hasattr(icc, "__len__") else 0
    except Exception:
        icc_bytes = 0
    metadata_keys = sorted(str(key) for key in image.info.keys())
    has_alpha = _common.has_alpha(image)
    problems = []
    if args.require_format and args.require_format != fmt:
        problems.append("format is %s but %s was required" % (fmt, args.require_format))
    if args.require_alpha and not has_alpha:
        problems.append("no alpha channel; this format or mode cannot carry transparency")
    if args.expect_size:
        expected = parse_size(args.expect_size)
        if (width, height) != expected:
            problems.append("size is %dx%d but %dx%d was expected" % (width, height, expected[0], expected[1]))
    budget, budget_problems = budget_result(args, len(data))
    problems.extend(budget_problems)
    payload = {
        "path": path,
        "bytes": len(data),
        "format": fmt,
        "mime": MIME[fmt],
        "width": width,
        "height": height,
        "mode": image.mode,
        "has_alpha": has_alpha,
        "frames": frames,
        "exif_orientation": orientation,
        "metadata_keys": metadata_keys,
        "icc_bytes": icc_bytes,
        "problems": problems,
        "budget": budget,
    }
    human = [
        "%s: %d bytes, %s, %dx%d %s, %d frame(s)%s"
        % (path, len(data), fmt, width, height, image.mode, frames, "" if has_alpha else " (no alpha channel)")
    ]
    if orientation is not None:
        human.append("exif orientation: %d" % orientation)
    if metadata_keys:
        human.append("metadata: %s" % ", ".join(metadata_keys))
    human.append("icc profile: %d bytes" % icc_bytes)
    if budget:
        human.append("budget: %d of %d bytes (%s)" % (len(data), budget["max_bytes"], "within" if budget["within"] else "over"))
    if problems:
        human.extend("problem: " + problem for problem in problems)
    else:
        human.append("problems: none")
    return payload, human, _common.OK if not problems else _common.CHECK_FAILED


def inspect(args):
    _common.pillow()
    if args.max_bytes is not None and args.max_bytes < 1:
        _common.fail("--max-bytes must be at least 1: %s" % args.max_bytes)
    if args.expect_size:
        parse_size(args.expect_size)
    data = _common.read_bytes(args.path, "file")
    fmt = sniff_format(data)
    if fmt is None:
        _common.fail("unknown image format: %s" % args.path)
    if fmt == "svg":
        return svg_facts(args.path, data, args)
    return raster_facts(args.path, data, fmt, args)


def main(argv):
    parser = _common.Parser(prog="image_inspect.py", description="Inspect a raster or SVG asset and check budgets.")
    parser.add_argument("path", help="the file to inspect")
    parser.add_argument("--profile", choices=tuple(PROFILE_BYTES.keys()), help="apply a named byte budget")
    parser.add_argument("--max-bytes", type=int, metavar="N", help="fail above N bytes; wins over --profile")
    parser.add_argument("--require-format", choices=("png", "jpeg", "webp", "avif", "ico", "svg"))
    parser.add_argument("--require-alpha", action="store_true", help="fail unless an alpha channel is present")
    parser.add_argument("--expect-size", metavar="WxH", help="exact expected size, for example 192x192")
    parser.add_argument("--json", action="store_true", help="print exactly one sorted JSON object")
    args = parser.parse_args(argv)
    return _common.run(TOOL, args.json, lambda: inspect(args))


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
