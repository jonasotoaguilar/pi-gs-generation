#!/usr/bin/env python3
"""svg_minify.py — conservative XML-aware SVG minification with the standard library (S4, T5).

Only comments and whitespace-only inter-element text are removed, and only when asked. Text,
CDATA, attribute values and SVG structure are preserved, the output is parsed again as XML before
it is written, and a result that is not smaller publishes nothing. It never rasterizes.
"""

import os
import sys
from xml.dom import minidom

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import _common  # noqa: E402

TOOL = "svg_minify"


def looks_like_svg_path(path, data):
    if path.lower().endswith(".svg"):
        return True
    head = data[:4096].lstrip(b"\xef\xbb\xbf \t\r\n")
    return head.startswith(b"<") and b"<svg" in data[:4096].lower()


def same_path(first, second):
    if os.path.realpath(os.path.abspath(first)) == os.path.realpath(os.path.abspath(second)):
        return True
    try:
        return os.path.exists(first) and os.path.exists(second) and os.path.samefile(first, second)
    except OSError:
        return False


def drop_comments(node):
    for child in list(node.childNodes):
        if child.nodeType == child.COMMENT_NODE:
            node.removeChild(child)
        else:
            drop_comments(child)


def collapse_whitespace(node, preserve=False):
    preserve = preserve or (
        node.nodeType == node.ELEMENT_NODE and node.getAttribute("xml:space") == "preserve"
    )
    for child in list(node.childNodes):
        if child.nodeType == child.TEXT_NODE:
            if not preserve and child.data.strip() == "":
                node.removeChild(child)
        elif child.nodeType == child.ELEMENT_NODE:
            collapse_whitespace(child, preserve)


def escape_text(text):
    return text.replace("&", "&amp;").replace("<", "&lt;").replace("]]>", "]]&gt;")


def escape_attribute(text):
    return (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace('"', "&quot;")
        .replace("\t", "&#9;")
        .replace("\n", "&#10;")
        .replace("\r", "&#13;")
    )


def serialize_node(node):
    if node.nodeType == node.ELEMENT_NODE:
        attributes = []
        if node.attributes is not None:
            for index in range(node.attributes.length):
                attribute = node.attributes.item(index)
                attributes.append(' %s="%s"' % (attribute.name, escape_attribute(attribute.value)))
        open_tag = "<%s%s" % (node.tagName, "".join(attributes))
        if node.childNodes:
            children = "".join(serialize_node(child) for child in node.childNodes)
            return "%s>%s</%s>" % (open_tag, children, node.tagName)
        return open_tag + "/>"
    if node.nodeType == node.TEXT_NODE:
        return escape_text(node.data)
    if node.nodeType == node.CDATA_SECTION_NODE:
        return "<![CDATA[%s]]>" % node.data
    if node.nodeType == node.COMMENT_NODE:
        return "<!--%s-->" % node.data
    if node.nodeType == node.PROCESSING_INSTRUCTION_NODE:
        if node.data:
            return "<?%s %s?>" % (node.target, node.data)
        return "<?%s?>" % node.target
    if node.nodeType == node.DOCUMENT_TYPE_NODE:
        return node.toxml()
    return ""


def serialize_document(document):
    return "".join(serialize_node(child) for child in document.childNodes)


def local_name(tag):
    return tag.split(":")[-1]


def minify(args):
    if args.max_bytes is not None and args.max_bytes < 1:
        _common.fail("--max-bytes must be at least 1: %s" % args.max_bytes)
    source_data = _common.read_bytes(args.input, "SVG file")
    if not looks_like_svg_path(args.input, source_data):
        _common.fail("input is not an SVG document: %s" % args.input)
    if same_path(args.input, args.out):
        _common.fail("refusing to write over the input file: %s" % args.out)
    try:
        document = minidom.parseString(source_data)
    except Exception as error:
        _common.fail("cannot parse SVG %s: %s" % (args.input, _common.single_line(error)))
    root = document.documentElement
    if root is None or local_name(root.tagName) != "svg":
        _common.fail("input is not an SVG document: %s" % args.input)
    _common.require_free([args.out], args.force)

    if args.drop_comments:
        drop_comments(document)
    if args.collapse_whitespace:
        collapse_whitespace(document)

    out_text = serialize_document(document)
    out_bytes = out_text.encode("utf-8")
    try:
        check = minidom.parseString(out_bytes)
        if check.documentElement is None or local_name(check.documentElement.tagName) != "svg":
            _common.fail("minified SVG is not an svg document; refusing to write")
    except _common.Failure:
        raise
    except Exception as error:
        _common.fail("minified SVG did not parse as XML: %s" % _common.single_line(error))

    before_bytes = len(source_data)
    after_bytes = len(out_bytes)
    saved_bytes = before_bytes - after_bytes
    saved_percent = round(saved_bytes / float(before_bytes) * 100.0, 2) if before_bytes else 0.0
    smaller = after_bytes < before_bytes
    digest = _common.sha256_bytes(out_bytes)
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
                "minified output is %d bytes, over the %d-byte budget (over by %d)"
                % (after_bytes, args.max_bytes, after_bytes - args.max_bytes)
            )

    if not smaller:
        sentence = "minified output is not smaller (%d -> %d bytes); nothing was written to %s" % (
            before_bytes,
            after_bytes,
            args.out,
        )
        sys.stderr.write(sentence + "\n")
        payload = {
            "input": args.input,
            "out": args.out,
            "format": "svg",
            "before_bytes": before_bytes,
            "after_bytes": after_bytes,
            "saved_bytes": saved_bytes,
            "saved_percent": saved_percent,
            "smaller": False,
            "sha256": digest,
            "budget": budget,
            "problems": problems or [sentence],
            "published": False,
        }
        return payload, [sentence, "nothing was written to %s" % args.out], _common.NOTHING_PUBLISHED

    if problems:
        payload = {
            "input": args.input,
            "out": args.out,
            "format": "svg",
            "before_bytes": before_bytes,
            "after_bytes": after_bytes,
            "saved_bytes": saved_bytes,
            "saved_percent": saved_percent,
            "smaller": True,
            "sha256": digest,
            "budget": budget,
            "problems": problems,
            "published": False,
        }
        return payload, ["problem: " + problem for problem in problems] + [
            "nothing was written to %s" % args.out
        ], _common.CHECK_FAILED

    _common.write_bytes(args.out, out_bytes, args.force)
    payload = {
        "input": args.input,
        "out": args.out,
        "format": "svg",
        "before_bytes": before_bytes,
        "after_bytes": after_bytes,
        "saved_bytes": saved_bytes,
        "saved_percent": saved_percent,
        "smaller": True,
        "sha256": digest,
        "budget": budget,
        "problems": [],
        "published": True,
    }
    human = [
        "%s -> %s: %d -> %d bytes (saved %.2f%%), sha256 %s"
        % (args.input, args.out, before_bytes, after_bytes, saved_percent, digest)
    ]
    if budget:
        human.append(
            "budget: %d of %d bytes (%s)"
            % (after_bytes, budget["max_bytes"], "within" if budget["within"] else "over")
        )
    return payload, human, _common.OK


def main(argv):
    parser = _common.Parser(prog="svg_minify.py", description="Conservatively minify an SVG without rasterizing.")
    parser.add_argument("input", help="the SVG file to minify")
    parser.add_argument("--out", required=True, help="the minified SVG to write")
    parser.add_argument("--drop-comments", action="store_true", help="remove XML comments")
    parser.add_argument("--collapse-whitespace", action="store_true", help="remove whitespace-only inter-element text")
    parser.add_argument("--max-bytes", type=int, metavar="N", help="fail without writing above N bytes")
    parser.add_argument("--force", action="store_true", help="replace an existing output")
    parser.add_argument("--json", action="store_true", help="print exactly one sorted JSON object")
    args = parser.parse_args(argv)
    return _common.run(TOOL, args.json, lambda: minify(args))


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
