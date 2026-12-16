#!/usr/bin/env python3
"""image_convert.py — convert one raster image with explicit lossy gates and atomic writes (S4, T5).

Pillow encodes in memory and the result is written once. SVG is refused in either direction:
this script has no renderer and never fakes SVG to PNG. Lossy formats need an explicit flag,
JPEG never accepts alpha without --flatten, and a budget failure publishes nothing.
"""

import io
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import _common  # noqa: E402

TOOL = "image_convert"
FORMATS = ("png", "webp", "jpeg", "avif")
FEATURES = {"png": "zlib", "jpeg": "jpg", "webp": "webp", "avif": "avif"}
DEFAULT_QUALITY = {"jpeg": 80, "webp": 82, "avif": 64}
NON_SRGB_TOKENS = (
    b"display p3",
    b"adobe rgb",
    b"adobergb",
    b"adobe-rgb",
    b"prophoto",
    b"dci-p3",
    b"dci p3",
    b"rec.2020",
    b"rec2020",
)


def looks_like_svg(data):
    head = data[:4096].lstrip(b"\xef\xbb\xbf \t\r\n")
    if not head.startswith(b"<"):
        return False
    return b"<svg" in data[:4096].lower()


def sniff_raster_format(data):
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if data.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    if len(data) >= 12 and data[4:8] == b"ftyp" and (
        data[8:12] in (b"avif", b"avis") or b"avif" in data[:64] or b"avis" in data[:64]
    ):
        return "avif"
    if data.startswith(b"GIF87a") or data.startswith(b"GIF89a"):
        return "gif"
    if data[:4] in (b"\x00\x00\x01\x00", b"\x00\x00\x02\x00"):
        return "ico"
    return None


def icc_is_non_srgb(data):
    if not data:
        return False
    try:
        raw = bytes(data)
    except Exception:
        return False
    lowered = raw.lower()
    if any(token in lowered for token in NON_SRGB_TOKENS):
        return True
    if len(raw) >= 40 and raw[36:40] == b"acsp":
        space = raw[16:20]
        if space not in (b"RGB ", b"RGB\x00"):
            return True
    return False


def same_path(first, second):
    if os.path.realpath(os.path.abspath(first)) == os.path.realpath(os.path.abspath(second)):
        return True
    try:
        return os.path.exists(first) and os.path.exists(second) and os.path.samefile(first, second)
    except OSError:
        return False


def feature_supported(fmt):
    from PIL import features

    try:
        return bool(features.check(FEATURES[fmt]))
    except Exception:
        return False


def convert(args):
    _common.pillow()
    from PIL import Image, ImageOps, PngImagePlugin

    if args.format == "svg":
        _common.fail("refusing SVG output: this script has no vector renderer and never fakes SVG conversion")
    if args.format not in FORMATS:
        _common.fail("unsupported output format: %s" % args.format)
    if args.max_bytes is not None and args.max_bytes < 1:
        _common.fail("--max-bytes must be at least 1: %s" % args.max_bytes)
    if args.quality is not None and not 1 <= args.quality <= 100:
        _common.fail("--quality takes a value from 1 to 100: %s" % args.quality)
    if args.colors is not None and not 1 <= args.colors <= 256:
        _common.fail("--colors takes a value from 1 to 256: %s" % args.colors)

    source_data = _common.read_bytes(args.input, "image")
    if args.input.lower().endswith(".svg") or looks_like_svg(source_data):
        _common.fail("refusing SVG input: this script has no vector renderer and never fakes SVG to PNG")
    if same_path(args.input, args.out):
        _common.fail("refusing to write over the input file: %s" % args.out)
    _common.require_free([args.out], args.force)

    if args.lossless and (args.lossy or args.quality is not None):
        _common.fail("pass either --lossless or --lossy/--quality, not both")
    lossy = bool(args.lossy or args.quality is not None)

    if args.format == "jpeg":
        if args.lossless:
            _common.fail("JPEG is lossy; --lossless cannot be used with --format jpeg")
        if not lossy:
            _common.fail("JPEG requires explicit --lossy or --quality N")
        lossless = False
        quality = args.quality if args.quality is not None else DEFAULT_QUALITY["jpeg"]
    elif args.format in ("webp", "avif"):
        lossless = not lossy
        if lossy:
            quality = args.quality if args.quality is not None else DEFAULT_QUALITY[args.format]
        else:
            quality = None
    else:  # png
        if lossy:
            if args.colors is None:
                _common.fail("lossy PNG needs --colors N for PNG-8 quantization; PNG is otherwise lossless")
            lossless = False
            quality = None
        else:
            lossless = True
            quality = None
    if args.colors is not None and not lossy:
        _common.fail("--colors requires --lossy")
    if not feature_supported(args.format):
        _common.fail(
            "Pillow was built without %s support; cannot encode %s" % (FEATURES[args.format], args.format)
        )

    flat_color = _common.hex_rgb(args.flatten, "--flatten") if args.flatten else None
    if args.flatten and flat_color is None:
        _common.fail("--flatten needs #RRGGBB: %s" % args.flatten)

    try:
        image = Image.open(io.BytesIO(source_data))
        image.load()
    except Exception as error:
        _common.fail("cannot read image %s: %s" % (args.input, _common.single_line(error)))
    source_format = sniff_raster_format(source_data) or "unknown"
    if source_format == "unknown":
        try:
            source_format = (image.format or "unknown").lower()
            if source_format == "jpg":
                source_format = "jpeg"
        except Exception:
            pass
    width_before, height_before = image.size
    source_info = dict(image.info)
    source_icc = source_info.get("icc_profile")
    icc_present = bool(source_icc and hasattr(source_icc, "__len__") and len(source_icc) > 0)
    if args.strip_icc and icc_present and icc_is_non_srgb(source_icc):
        _common.fail("refusing to strip a non-sRGB ICC profile; convert to sRGB first or keep the profile")

    exif_source = None
    source_exif_bytes = source_info.get("exif")
    try:
        exif_source = image.getexif()
    except Exception:
        exif_source = None
    exif_present = bool(source_exif_bytes) or bool(exif_source and len(exif_source))
    metadata_keys = []
    if exif_present:
        metadata_keys.append("exif")
    source_dpi = source_info.get("dpi")
    if source_dpi:
        metadata_keys.append("dpi")
    structural = {
        "dpi", "gamma", "srgb", "chromaticity", "transparency", "interlace", "compression",
        "aspect", "icc_profile", "exif", "jfif", "jfif_version", "jfif_unit", "jfif_density",
        "adobe", "adobe_transform", "progressive", "progression", "photoshop",
    }
    text_items = {}
    if source_format == "png":
        for key, value in source_info.items():
            if key not in structural and isinstance(value, str):
                text_items[key] = value
    metadata_keys.extend(text_items.keys())
    metadata_keys = sorted(set(metadata_keys))
    metadata_kept = (not args.strip_metadata) and bool(metadata_keys)
    metadata_removed = bool(args.strip_metadata and metadata_keys)
    icc_kept = bool(icc_present and not args.strip_icc)
    icc_removed = bool(icc_present and args.strip_icc)

    source_has_alpha_channel = _common.has_alpha(image)
    oriented = ImageOps.exif_transpose(image)
    oriented.load()
    rgba = oriented.convert("RGBA")
    alpha_raw = rgba.getchannel("A")
    alpha_extrema = alpha_raw.getextrema()
    source_has_transparency = bool(source_has_alpha_channel and alpha_extrema[0] < 255)

    if args.format == "jpeg" and flat_color is None and (source_has_alpha_channel or source_has_transparency):
        _common.fail("JPEG cannot store alpha; pass --flatten #RRGGBB to composite the image onto a colour")

    if flat_color is not None:
        flattened = Image.new("RGB", rgba.size, flat_color)
        flattened.paste(rgba, mask=alpha_raw)
        work = flattened
        alpha_channel_work = None
        partial_alpha = False
    else:
        if source_has_alpha_channel:
            work = rgba.copy()
            alpha_channel_work = work.getchannel("A")
        else:
            work = oriented if oriented.mode in ("RGB", "L") else oriented.convert("RGB")
            alpha_channel_work = None
        partial_alpha = bool(
            alpha_channel_work is not None and sum(alpha_channel_work.histogram()[1:255]) > 0
        )

    if args.colors is not None and partial_alpha and not args.allow_alpha_quantize:
        _common.fail("--colors refuses partial alpha; pass --allow-alpha-quantize to quantize it")

    if args.colors is not None:
        if alpha_channel_work is not None:
            quantized = work.convert("RGBA").quantize(colors=args.colors, method=Image.Quantize.FASTOCTREE)
            work = quantized if args.format == "png" else quantized.convert("RGBA")
        else:
            quantized = work.convert("RGB").quantize(colors=args.colors, method=Image.Quantize.MEDIANCUT)
            work = quantized if args.format == "png" else quantized.convert("RGB")

    exif_out = None
    if not args.strip_metadata and exif_present:
        try:
            built = Image.Exif()
            if source_exif_bytes:
                built.load(source_exif_bytes)
            if exif_source:
                for tag, value in exif_source.items():
                    if tag not in built:
                        built[tag] = value
            built[274] = 1
            exif_out = built.tobytes()
        except Exception:
            exif_out = None

    pnginfo = None
    if text_items and not args.strip_metadata and args.format == "png":
        pnginfo = PngImagePlugin.PngInfo()
        for key in sorted(text_items):
            pnginfo.add_text(key, text_items[key])

    save_kwargs = {}
    if icc_kept:
        save_kwargs["icc_profile"] = source_icc
    if exif_out:
        save_kwargs["exif"] = exif_out
    if not args.strip_metadata and source_dpi:
        try:
            save_kwargs["dpi"] = source_dpi
        except Exception:
            pass
    if pnginfo is not None:
        save_kwargs["pnginfo"] = pnginfo

    work.info.pop("icc_profile", None)
    work.info.pop("exif", None)
    for key in metadata_keys:
        work.info.pop(key, None)
    if args.strip_metadata:
        for key in list(work.info.keys()):
            if key != "transparency":
                work.info.pop(key, None)

    buffer = io.BytesIO()
    try:
        if args.format == "png":
            work.save(buffer, format="PNG", optimize=True, **save_kwargs)
        elif args.format == "jpeg":
            if work.mode not in ("RGB", "L", "CMYK"):
                work = work.convert("RGB")
            work.save(buffer, format="JPEG", quality=quality, optimize=True, progressive=True, **save_kwargs)
        elif args.format == "webp":
            if lossless:
                work.save(buffer, format="WEBP", lossless=True, method=4, **save_kwargs)
            else:
                work.save(buffer, format="WEBP", lossless=False, quality=quality, method=4, **save_kwargs)
        else:  # avif
            if lossless:
                work.save(
                    buffer, format="AVIF", quality=100, speed=6, subsampling="4:4:4", **save_kwargs
                )
            else:
                work.save(
                    buffer, format="AVIF", quality=quality, speed=6, subsampling="4:2:0", **save_kwargs
                )
    except Exception as error:
        _common.fail("cannot encode %s with Pillow: %s" % (args.format, _common.single_line(error)))
    out_data = buffer.getvalue()

    try:
        probe = Image.open(io.BytesIO(out_data))
        probe.load()
        out_width, out_height = probe.size
        out_mode = probe.mode
        out_has_alpha_channel = _common.has_alpha(probe)
    except Exception as error:
        _common.fail("encoded %s could not be read back: %s" % (args.format, _common.single_line(error)))

    alpha_preserved = bool(
        source_has_alpha_channel
        and out_has_alpha_channel
        and flat_color is None
        and args.format != "jpeg"
    )
    before_bytes = len(source_data)
    after_bytes = len(out_data)
    saved_bytes = before_bytes - after_bytes
    saved_percent = round(saved_bytes / float(before_bytes) * 100.0, 2) if before_bytes else 0.0
    smaller = after_bytes < before_bytes
    digest = _common.sha256_bytes(out_data)
    problems = []
    budget = None
    if args.max_bytes is not None:
        within = after_bytes <= args.max_bytes
        budget = {
            "max_bytes": args.max_bytes,
            "within": within,
            "over_by": max(0, after_bytes - args.max_bytes),
        }
        if not within:
            problems.append(
                "encoded output is %d bytes, over the %d-byte budget (over by %d)"
                % (after_bytes, args.max_bytes, after_bytes - args.max_bytes)
            )
    published = not problems
    if published:
        _common.write_bytes(args.out, out_data, args.force)

    payload = {
        "input": args.input,
        "out": args.out,
        "source_format": source_format,
        "format": args.format,
        "before_bytes": before_bytes,
        "after_bytes": after_bytes,
        "saved_bytes": saved_bytes,
        "saved_percent": saved_percent,
        "width": out_width,
        "height": out_height,
        "mode": out_mode,
        "alpha_preserved": alpha_preserved,
        "smaller": smaller,
        "lossless": lossless,
        "quality": quality,
        "colors": args.colors,
        "flatten": _common.rgb_hex(flat_color) if flat_color is not None else None,
        "sha256": digest,
        "metadata_keys": metadata_keys,
        "metadata_kept": metadata_kept,
        "metadata_removed": metadata_removed,
        "icc_kept": icc_kept,
        "icc_removed": icc_removed,
        "budget": budget,
        "problems": problems,
        "published": published,
    }
    human = [
        "%s -> %s (%s, %dx%d %s)" % (args.input, args.out, args.format, out_width, out_height, out_mode),
        "%d -> %d bytes (%+.2f%%), %s, sha256 %s"
        % (before_bytes, after_bytes, -saved_percent, "smaller" if smaller else "not smaller", digest),
        "alpha preserved: %s; metadata %s; ICC %s"
        % (
            "yes" if alpha_preserved else "no",
            "kept" if metadata_kept else ("removed" if metadata_removed else "none"),
            "kept" if icc_kept else ("removed" if icc_removed else "none"),
        ),
    ]
    if flat_color is not None:
        human.append("flattened onto %s" % _common.rgb_hex(flat_color))
    if budget:
        human.append("budget: %d of %d bytes (%s)" % (after_bytes, budget["max_bytes"], "within" if budget["within"] else "over"))
    if problems:
        human.extend("problem: " + problem for problem in problems)
        human.append("nothing was written to %s" % args.out)
    return payload, human, _common.OK if published else _common.CHECK_FAILED


def main(argv):
    parser = _common.Parser(prog="image_convert.py", description="Convert one raster asset with safe defaults.")
    parser.add_argument("input", help="the raster image to convert")
    parser.add_argument("--out", required=True, help="the output file to write")
    parser.add_argument("--format", required=True, choices=("png", "webp", "jpeg", "avif", "svg"), help="target format")
    parser.add_argument("--lossless", action="store_true", help="explicitly keep lossless encoding")
    parser.add_argument("--lossy", action="store_true", help="allow lossy encoding (required for JPEG)")
    parser.add_argument("--quality", type=int, metavar="N", help="lossy quality 1-100")
    parser.add_argument("--colors", type=int, metavar="N", help="quantize to at most N colours (requires --lossy)")
    parser.add_argument("--allow-alpha-quantize", action="store_true", help="allow quantizing partial alpha")
    parser.add_argument("--strip-metadata", action="store_true", help="remove EXIF and text metadata")
    parser.add_argument("--strip-icc", action="store_true", help="remove the ICC profile")
    parser.add_argument("--flatten", metavar="#RRGGBB", help="composite alpha onto this colour")
    parser.add_argument("--max-bytes", type=int, metavar="N", help="fail without writing above N bytes")
    parser.add_argument("--force", action="store_true", help="replace an existing output")
    parser.add_argument("--json", action="store_true", help="print exactly one sorted JSON object")
    args = parser.parse_args(argv)
    return _common.run(TOOL, args.json, lambda: convert(args))


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
