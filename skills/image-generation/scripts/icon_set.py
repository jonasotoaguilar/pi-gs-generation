#!/usr/bin/env python3
"""icon_set.py — build favicon, PWA PNGs, apple-touch-icon and a manifest from one raster master (S4, T5).

The master is never upscaled and never an SVG. A transparent master needs an explicit
--apple-background or the set is refused; a maskable icon needs --background and pads the artwork
into the central 80% safe zone. Every destination is checked before the first byte is written.
"""

import io
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import _common  # noqa: E402

TOOL = "icon_set"
DEFAULT_SIZES = "16,32,48,180,192,512"
DEFAULT_ICO_SIZES = "16,32,48"


def looks_like_svg(data):
    head = data[:4096].lstrip(b"\xef\xbb\xbf \t\r\n")
    if not head.startswith(b"<"):
        return False
    return b"<svg" in data[:4096].lower()


def parse_sizes(text, what, maximum=None):
    if not text or not text.strip():
        _common.fail("%s needs at least one size: %s" % (what, text))
    values = []
    for part in text.split(","):
        piece = part.strip()
        if not piece:
            _common.fail("%s takes comma-separated sizes: %s" % (what, text))
        try:
            value = int(piece)
        except ValueError:
            _common.fail("%s takes comma-separated sizes: %s" % (what, text))
        if value < 1:
            _common.fail("%s needs positive sizes: %s" % (what, text))
        if maximum is not None and value > maximum:
            _common.fail("%s cannot exceed %d: %s" % (what, maximum, text))
        values.append(value)
    return sorted(set(values))


def png_bytes(image):
    buffer = io.BytesIO()
    image.save(buffer, format="PNG", optimize=True)
    return buffer.getvalue()


def ico_bytes(master_rgba, ico_sizes, resample):
    frames = []
    for size in ico_sizes:
        if size == master_rgba.size[0]:
            frames.append(master_rgba.copy())
        else:
            frames.append(master_rgba.resize((size, size), resample))
    buffer = io.BytesIO()
    master_rgba.save(
        buffer,
        format="ICO",
        sizes=[(size, size) for size in ico_sizes],
        append_images=frames,
    )
    return buffer.getvalue()


def ico_directory_sizes(data):
    if len(data) < 6 or data[:4] != b"\x00\x00\x01\x00":
        _common.fail("encoded favicon.ico is not a valid ICO container")
    count = int.from_bytes(data[4:6], "little")
    found = set()
    for index in range(count):
        offset = 6 + index * 16
        if offset + 2 > len(data):
            _common.fail("encoded favicon.ico has a truncated directory")
        width = data[offset] or 256
        height = data[offset + 1] or 256
        found.add((width, height))
    return found


def build(args):
    _common.pillow()
    from PIL import Image

    if args.max_bytes is not None and args.max_bytes < 1:
        _common.fail("--max-bytes must be at least 1: %s" % args.max_bytes)
    png_sizes = parse_sizes(args.sizes, "--sizes")
    ico_sizes = parse_sizes(args.ico_sizes, "--ico-sizes", maximum=256)
    maskable_size = args.maskable
    if maskable_size is not None and maskable_size < 1:
        _common.fail("--maskable takes a positive size: %s" % maskable_size)
    if maskable_size is not None and not args.background:
        _common.fail("--maskable requires --background #RRGGBB")
    background_color = _common.hex_rgb(args.background, "--background") if args.background else None
    apple_color = _common.hex_rgb(args.apple_background, "--apple-background") if args.apple_background else None

    master_data = _common.read_bytes(args.master, "master image")
    if args.master.lower().endswith(".svg") or looks_like_svg(master_data):
        _common.fail("SVG masters are not supported; export a raster master first")
    try:
        image = Image.open(io.BytesIO(master_data))
        image.load()
    except Exception as error:
        _common.fail("cannot read master image %s: %s" % (args.master, _common.single_line(error)))
    width, height = image.size
    if width != height:
        _common.fail("master must be square, got %dx%d" % (width, height))
    requested = list(png_sizes) + list(ico_sizes) + [180]
    if maskable_size is not None:
        requested.append(maskable_size)
    largest = max(requested)
    if width < largest:
        _common.fail(
            "master is %dx%d, smaller than requested %dx%d; refusing to upscale" % (width, height, largest, largest)
        )

    master_rgba = image.convert("RGBA")
    alpha_channel = master_rgba.getchannel("A")
    source_has_alpha = _common.has_alpha(image)
    source_transparent = bool(source_has_alpha and alpha_channel.getextrema()[0] < 255)
    if source_transparent and apple_color is None:
        _common.fail(
            "master has transparency; pass --apple-background #RRGGBB for the opaque apple-touch-icon"
        )

    resample = (
        Image.Resampling.NEAREST if args.resample == "nearest" else Image.Resampling.LANCZOS
    )

    def resized_rgba(size):
        if size == master_rgba.size[0]:
            return master_rgba.copy()
        return master_rgba.resize((size, size), resample)

    out_dir = args.out_dir
    plan = []
    for size in png_sizes:
        plan.append(
            {
                "path": os.path.join(out_dir, "icon-%d.png" % size),
                "kind": "png",
                "size": size,
            }
        )
    plan.append({"path": os.path.join(out_dir, "favicon.ico"), "kind": "ico"})
    plan.append({"path": os.path.join(out_dir, "apple-touch-icon.png"), "kind": "apple", "size": 180})
    if maskable_size is not None:
        plan.append(
            {
                "path": os.path.join(out_dir, "maskable-%d.png" % maskable_size),
                "kind": "maskable",
                "size": maskable_size,
            }
        )
    manifest_data = None
    if args.manifest_out:
        manifest_sizes = [size for size in png_sizes if size >= 192] or list(png_sizes)
        icons = []
        for size in manifest_sizes:
            icons.append(
                {
                    "src": "icon-%d.png" % size,
                    "sizes": "%dx%d" % (size, size),
                    "type": "image/png",
                    "purpose": "any",
                }
            )
        if maskable_size is not None:
            icons.append(
                {
                    "src": "maskable-%d.png" % maskable_size,
                    "sizes": "%dx%d" % (maskable_size, maskable_size),
                    "type": "image/png",
                    "purpose": "maskable",
                }
            )
        manifest_data = {"icons": icons}
        plan.append(
            {
                "path": args.manifest_out,
                "kind": "manifest",
                "data": (json.dumps(manifest_data, indent=2, sort_keys=True) + "\n").encode("utf-8"),
                "width": None,
                "height": None,
            }
        )

    _common.require_free([entry["path"] for entry in plan], args.force)

    encoded = []
    for entry in plan:
        kind = entry["kind"]
        if kind == "png":
            size = entry["size"]
            prepared = resized_rgba(size)
            if not source_transparent:
                prepared = prepared.convert("RGB")
            data = png_bytes(prepared)
            encoded.append(
                {**entry, "data": data, "width": size, "height": size}
            )
        elif kind == "ico":
            data = ico_bytes(master_rgba, ico_sizes, resample)
            found = ico_directory_sizes(data)
            requested_ico = set((size, size) for size in ico_sizes)
            missing = sorted(requested_ico - found)
            if missing:
                _common.fail(
                    "ICO output is missing requested sizes: %s"
                    % ", ".join("%dx%d" % pair for pair in missing)
                )
            encoded.append(
                {
                    **entry,
                    "data": data,
                    "width": None,
                    "height": None,
                    "sizes": ["%dx%d" % (size, size) for size in ico_sizes],
                }
            )
        elif kind == "apple":
            size = 180
            prepared = resized_rgba(size)
            if apple_color is not None:
                canvas = Image.new("RGB", (size, size), apple_color)
                canvas.paste(prepared, mask=prepared.getchannel("A"))
                prepared = canvas
            else:
                prepared = prepared.convert("RGB")
            data = png_bytes(prepared)
            encoded.append({**entry, "data": data, "width": size, "height": size})
        elif kind == "maskable":
            size = entry["size"]
            artwork_size = max(1, int(round(size * 0.8)))
            artwork = resized_rgba(artwork_size)
            canvas = Image.new("RGB", (size, size), background_color)
            offset = (size - artwork_size) // 2
            canvas.paste(artwork, (offset, offset), artwork.getchannel("A"))
            data = png_bytes(canvas)
            encoded.append({**entry, "data": data, "width": size, "height": size})
        else:  # manifest
            encoded.append(dict(entry))

    files = []
    problems = []
    for entry in encoded:
        data = entry["data"]
        size_bytes = len(data)
        budget = None
        if args.max_bytes is not None:
            within = size_bytes <= args.max_bytes
            budget = {
                "max_bytes": args.max_bytes,
                "within": within,
                "over_by": max(0, size_bytes - args.max_bytes),
            }
            if not within:
                problems.append(
                    "%s is %d bytes, over the %d-byte budget (over by %d)"
                    % (entry["path"], size_bytes, args.max_bytes, size_bytes - args.max_bytes)
                )
        report = {
            "path": entry["path"],
            "kind": entry["kind"],
            "bytes": size_bytes,
            "width": entry.get("width"),
            "height": entry.get("height"),
            "sha256": _common.sha256_bytes(data),
            "budget": budget,
        }
        if "sizes" in entry:
            report["sizes"] = entry["sizes"]
        files.append(report)
    total_bytes = sum(entry["bytes"] for entry in files)
    published = not problems
    if published:
        for entry in encoded:
            _common.write_bytes(entry["path"], entry["data"], args.force)

    top_budget = None
    if args.max_bytes is not None:
        top_budget = {"max_bytes": args.max_bytes, "within": published}
    payload = {
        "master": args.master,
        "out_dir": out_dir,
        "resample": args.resample,
        "files": files,
        "total_bytes": total_bytes,
        "budget": top_budget,
        "manifest": manifest_data,
        "problems": problems,
        "published": published,
    }
    human = [
        "%s -> %d files in %s (%d bytes total)"
        % (args.master, len(encoded), out_dir, total_bytes)
    ]
    for report in files:
        dimensions = ""
        if report["width"] is not None:
            dimensions = " %dx%d" % (report["width"], report["height"])
        human.append("%s: %d bytes%s" % (report["path"], report["bytes"], dimensions))
    if problems:
        human.extend("problem: " + problem for problem in problems)
        human.append("nothing was written")
    return payload, human, _common.OK if published else _common.CHECK_FAILED


def main(argv):
    parser = _common.Parser(prog="icon_set.py", description="Generate favicon, PWA and apple icons from one master.")
    parser.add_argument("master", help="the square raster master image")
    parser.add_argument("--out-dir", required=True, help="directory for the generated icon set")
    parser.add_argument("--sizes", default=DEFAULT_SIZES, help="comma-separated PNG sizes (default %s)" % DEFAULT_SIZES)
    parser.add_argument("--ico-sizes", default=DEFAULT_ICO_SIZES, help="comma-separated ICO sizes (default %s)" % DEFAULT_ICO_SIZES)
    parser.add_argument("--apple-background", metavar="#RRGGBB", help="opaque background for apple-touch-icon.png")
    parser.add_argument("--maskable", nargs="?", const=512, type=int, metavar="SIZE", help="generate a maskable PNG (default 512)")
    parser.add_argument("--background", metavar="#RRGGBB", help="background colour for --maskable")
    parser.add_argument("--resample", choices=("lanczos", "nearest"), default="lanczos", help="resample filter (default lanczos)")
    parser.add_argument("--manifest-out", metavar="FILE", help="write a manifest icons snippet as JSON")
    parser.add_argument("--max-bytes", type=int, metavar="N", help="fail without writing when any file is over N bytes")
    parser.add_argument("--force", action="store_true", help="replace existing outputs")
    parser.add_argument("--json", action="store_true", help="print exactly one sorted JSON object")
    args = parser.parse_args(argv)
    return _common.run(TOOL, args.json, lambda: build(args))


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
