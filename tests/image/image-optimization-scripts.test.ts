'use strict';
// T5 (S4) — the optimization scripts and reference. Behaviour a person observes: exit codes,
// the one JSON object `--json` prints, the sentence on stderr, the bytes of the files that were
// or were not written. Fixtures are drawn at run time in Python, so no binary asset is committed.

const { test, describe, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPTS = path.join(ROOT, 'skills', 'image-generation', 'scripts');
const PY = process.env.PYTHON || 'python3';
const PILLOW_SENTENCE = 'Pillow is required; install it with: python3 -m pip install Pillow';
const SCRIPTS_UNDER_TEST = ['image_inspect.py', 'image_convert.py', 'icon_set.py', 'svg_minify.py'];

const pillowProbe = spawnSync(PY, ['-c', 'import PIL'], { encoding: 'utf8' });
const SKIP = pillowProbe.error
  ? PY + ' is not available: ' + pillowProbe.error.message
  : pillowProbe.status !== 0
    ? PY + ' cannot import Pillow: ' + String(pillowProbe.stderr || '').trim().split('\n').slice(-1)[0]
    : false;

function featureCheck(name) {
  if (SKIP) return false;
  const probe = 'from PIL import features; print(1 if features.check(' + JSON.stringify(name) + ') else 0)';
  const result = spawnSync(PY, ['-c', probe], { encoding: 'utf8' });
  return result.status === 0 && result.stdout.trim() === '1';
}

const HAS_WEBP = featureCheck('webp');
const HAS_AVIF = featureCheck('avif');

function it(name, fn) {
  test(name, { skip: SKIP || false }, fn);
}

function itIf(enabled, reason, name, fn) {
  test(name, { skip: SKIP || (enabled ? false : reason) }, fn);
}

const HELPER_SOURCE = `
import json
import os
import sys

from PIL import Image, ImageDraw
from xml.dom import minidom


def write_png(image, path):
    image.save(path, format="PNG")


def make_icc_srgb():
    try:
        from PIL import ImageCms
        return ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB")).tobytes()
    except Exception:
        data = bytearray(132)
        data[16:20] = b"RGB "
        data[36:40] = b"acsp"
        return bytes(data)


def make_icc_nonsrgb():
    data = bytearray(132)
    data[16:20] = b"GRAY"
    data[36:40] = b"acsp"
    return bytes(data)


def draw_opaque(path):
    write_png(Image.new("RGB", (64, 64), (200, 30, 30)), path)


def draw_sprite(path):
    image = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    ImageDraw.Draw(image).rectangle([16, 16, 47, 47], fill=(230, 90, 40, 255))
    write_png(image, path)


def draw_partial(path):
    image = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rectangle([16, 16, 47, 47], fill=(230, 90, 40, 255))
    image.putpixel((20, 20), (230, 90, 40, 128))
    write_png(image, path)


def draw_rgba_opaque(path):
    write_png(Image.new("RGBA", (64, 64), (200, 30, 30, 255)), path)


def draw_big(path):
    image = Image.new("RGB", (160, 160))
    value = 123456789
    data = bytearray()
    for _ in range(160 * 160):
        value = (1103515245 * value + 12345) & 0x7FFFFFFF
        data.extend((value & 255, (value >> 8) & 255, (value >> 16) & 255))
    image = Image.frombytes("RGB", (160, 160), bytes(data))
    write_png(image, path)


def draw_jpeg_exif(path):
    image = Image.new("RGB", (64, 32), (30, 90, 200))
    ImageDraw.Draw(image).rectangle([0, 0, 31, 31], fill=(200, 40, 20))
    exif = Image.Exif()
    exif[274] = 6
    image.save(path, format="JPEG", quality=90, exif=exif.tobytes(), icc_profile=make_icc_srgb())


def draw_jpeg_nonsrgb(path):
    image = Image.new("RGB", (64, 64), (30, 90, 200))
    image.save(path, format="JPEG", quality=90, icc_profile=make_icc_nonsrgb())


def draw_master_opaque(path):
    image = Image.new("RGB", (512, 512), (10, 20, 30))
    ImageDraw.Draw(image).rectangle([128, 128, 383, 383], fill=(240, 120, 30))
    write_png(image, path)


def draw_master_transparent(path):
    image = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    ImageDraw.Draw(image).rectangle([128, 128, 383, 383], fill=(30, 180, 60, 255))
    write_png(image, path)


def draw_master_pixel(path):
    image = Image.new("RGB", (512, 512), (0, 0, 0))
    ImageDraw.Draw(image).rectangle([160, 0, 199, 511], fill=(255, 255, 255))
    write_png(image, path)


def draw_master_small(path):
    write_png(Image.new("RGB", (64, 64), (90, 90, 140)), path)


def draw_master_nonsquare(path):
    write_png(Image.new("RGB", (64, 32), (90, 90, 140)), path)


def write_svg(path, text):
    with open(path, "w", encoding="utf-8") as handle:
        handle.write(text)


def draw_svg_simple(path):
    write_svg(path, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20"/></svg>')


def draw_svg_script(path):
    write_svg(path, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><image href="x.png"/><script>alert(1)</script><text x="1" y="2">hi</text></svg>')


def draw_svg_pretty(path):
    write_svg(path, '<?xml version="1.0" encoding="UTF-8"?>\\n<!-- a comment -->\\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">\\n  <!-- another -->\\n  <style><![CDATA[.a { fill: red; }]]></style>\\n  <text x="2" y="20" data-label="a  b &amp; c">Hello   world</text>\\n  <rect x="1" y="2" width="4" height="6"/>\\n</svg>\\n')


def draw_svg_bad(path):
    write_svg(path, '<svg><rect></svg>')


def draw_svg_tiny(path):
    write_svg(path, '<svg xmlns="http://www.w3.org/2000/svg"/>')


def draw_svg_html(path):
    write_svg(path, '<html><body></body></html>')


def draw_master_svg(path):
    draw_svg_simple(path)


COMMANDS = {
    "opaque": draw_opaque,
    "sprite": draw_sprite,
    "partial": draw_partial,
    "rgba-opaque": draw_rgba_opaque,
    "big": draw_big,
    "jpeg-exif": draw_jpeg_exif,
    "jpeg-nonsrgb": draw_jpeg_nonsrgb,
    "master-opaque": draw_master_opaque,
    "master-transparent": draw_master_transparent,
    "master-pixel": draw_master_pixel,
    "master-small": draw_master_small,
    "master-nonsquare": draw_master_nonsquare,
    "svg-simple": draw_svg_simple,
    "svg-script": draw_svg_script,
    "svg-pretty": draw_svg_pretty,
    "svg-bad": draw_svg_bad,
    "svg-tiny": draw_svg_tiny,
    "svg-html": draw_svg_html,
    "master-svg": draw_master_svg,
}


def main(argv):
    command = argv[1]
    if command in COMMANDS:
        COMMANDS[command](argv[2])
        return 0
    if command == "probe":
        image = Image.open(argv[2]).convert("RGBA")
        print("%d %d %d %d" % image.getpixel((int(argv[3]), int(argv[4]))))
        return 0
    if command == "info":
        image = Image.open(argv[2])
        print("%dx%d %s" % (image.size[0], image.size[1], image.mode))
        return 0
    if command == "colors":
        image = Image.open(argv[2]).convert("RGBA")
        print(len(set(image.getdata())))
        return 0
    if command == "ico-sizes":
        with open(argv[2], "rb") as handle:
            data = handle.read()
        count = int.from_bytes(data[4:6], "little")
        sizes = []
        for index in range(count):
            entry = 6 + index * 16
            width = data[entry] or 256
            height = data[entry + 1] or 256
            sizes.append("%dx%d" % (width, height))
        print(",".join(sorted(sizes, key=lambda text: int(text.split("x")[0]))))
        return 0
    if command == "xml-verify":
        with open(argv[2], "rb") as handle:
            doc = minidom.parseString(handle.read())
        root = doc.documentElement
        result = {"root": root.tagName, "viewBox": root.getAttribute("viewBox")}
        for node in root.getElementsByTagName("text"):
            result["text"] = "".join(child.data for child in node.childNodes if child.nodeType in (child.TEXT_NODE, child.CDATA_SECTION_NODE))
            result["label"] = node.getAttribute("data-label")
        for node in root.getElementsByTagName("style"):
            result["style"] = "".join(child.data for child in node.childNodes if child.nodeType in (child.TEXT_NODE, child.CDATA_SECTION_NODE))
        print(json.dumps(result, sort_keys=True))
        return 0
    sys.stderr.write("unknown command %s\\n" % command)
    return 2


sys.exit(main(sys.argv))
`;

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'odd-image-optimization-scripts-'));
const HELPER = path.join(work, 'draw.py');
fs.writeFileSync(HELPER, HELPER_SOURCE, 'utf8');

after(() => {
  fs.rmSync(work, { recursive: true, force: true });
});

let fixtureCount = 0;

function scratch(prefix?) {
  fixtureCount += 1;
  const dir = path.join(work, (prefix || 'case') + '-' + fixtureCount);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function draw(command, target?) {
  const suffix = command.startsWith('svg') || command === 'master-svg' ? '.svg' : '.png';
  const out = target || path.join(scratch('fixture'), command + suffix);
  const result = spawnSync(PY, [HELPER, command, out], { encoding: 'utf8' });
  assert.equal(result.status, 0, 'fixture ' + command + ' failed: ' + result.stderr);
  return out;
}

function probe(file, x, y) {
  const result = spawnSync(PY, [HELPER, 'probe', file, String(x), String(y)], { encoding: 'utf8' });
  assert.equal(result.status, 0, 'probe failed: ' + result.stderr);
  return result.stdout.trim().split(/\s+/).map(Number);
}

function info(file) {
  const result = spawnSync(PY, [HELPER, 'info', file], { encoding: 'utf8' });
  assert.equal(result.status, 0, 'info failed: ' + result.stderr);
  return result.stdout.trim();
}

function colors(file) {
  const result = spawnSync(PY, [HELPER, 'colors', file], { encoding: 'utf8' });
  assert.equal(result.status, 0, 'colors failed: ' + result.stderr);
  return Number(result.stdout.trim());
}

function icoSizes(file) {
  const result = spawnSync(PY, [HELPER, 'ico-sizes', file], { encoding: 'utf8' });
  assert.equal(result.status, 0, 'ico-sizes failed: ' + result.stderr);
  return result.stdout.trim().split(',');
}

function xmlVerify(file) {
  const result = spawnSync(PY, [HELPER, 'xml-verify', file], { encoding: 'utf8' });
  assert.equal(result.status, 0, 'xml-verify failed: ' + result.stderr);
  return JSON.parse(result.stdout);
}

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function run(script, args, options?) {
  const settings = options || {};
  const result = spawnSync(PY, [path.join(SCRIPTS, script)].concat(args), {
    cwd: settings.cwd || work,
    encoding: 'utf8',
    env: settings.env || process.env,
    maxBuffer: 32 * 1024 * 1024,
  });
  return {
    code: result.status,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    signal: result.signal,
    spawnError: result.error,
  };
}

function runJson(script, args, options?) {
  const result = run(script, args.concat(['--json']), options);
  assert.notEqual(result.stdout.trim(), '', script + ' printed no JSON object');
  let data;
  try {
    data = JSON.parse(result.stdout);
  } catch (error) {
    assert.fail(script + ' did not print one JSON object: ' + result.stdout.slice(0, 400));
  }
  assert.equal(typeof data.ok, 'boolean', script + ' JSON needs an ok field');
  assert.equal(data.tool, path.basename(script, '.py'), script + ' JSON needs its tool name');
  assert.doesNotMatch(result.stderr, /Traceback/, script + ' wrote a traceback to stderr');
  return Object.assign(result, { data: data });
}

function blockedPillowEnv() {
  const blocker = scratch('no-pillow');
  fs.mkdirSync(path.join(blocker, 'PIL'), { recursive: true });
  fs.writeFileSync(
    path.join(blocker, 'PIL', '__init__.py'),
    'raise ImportError("Pillow is blocked for this test")\n',
    'utf8',
  );
  return Object.assign({}, process.env, { PYTHONPATH: blocker });
}

// --- the shared contract ---------------------------------------------------------------

describe('optimization scripts contract', () => {
  it('prints a usage line for --help and exits 0', () => {
    for (const script of SCRIPTS_UNDER_TEST) {
      const result = run(script, ['--help']);
      assert.equal(result.code, 0, script + ' --help exited ' + result.code + ': ' + result.stderr);
      assert.match(result.stdout, /usage/i, script + ' --help printed no usage line');
    }
  });

  it('prints one fixed Pillow sentence and exits 2 for raster scripts when Pillow is missing', () => {
    const env = blockedPillowEnv();
    for (const [script, args] of [
      ['image_inspect.py', [draw('sprite')]],
      ['image_convert.py', [draw('opaque'), '--out', path.join(scratch('no-pillow'), 'x.png'), '--format', 'png']],
      ['icon_set.py', [draw('master-opaque'), '--out-dir', scratch('no-pillow-icons')]],
    ]) {
      const result = run(script, args, { env: env });
      assert.equal(result.code, 2, script + ' without Pillow exited ' + result.code);
      assert.equal(result.stderr.trim(), PILLOW_SENTENCE, script + ' printed: ' + result.stderr);
      assert.doesNotMatch(result.stderr, /Traceback/);
    }
  });
});

// --- image_inspect.py: measure before you choose ---------------------------------------

describe('image_inspect.py', () => {
  it('reports raster facts, metadata, alpha and one sorted JSON object', () => {
    const sprite = draw('sprite');
    const result = runJson('image_inspect.py', [sprite]);
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.data.bytes, fs.statSync(sprite).size);
    assert.equal(result.data.format, 'png');
    assert.equal(result.data.mime, 'image/png');
    assert.equal(result.data.width, 64);
    assert.equal(result.data.height, 64);
    assert.equal(result.data.mode, 'RGBA');
    assert.equal(result.data.has_alpha, true);
    assert.equal(result.data.frames, 1);
    assert.equal(result.data.exif_orientation, null);
    assert.equal(Array.isArray(result.data.metadata_keys), true);
    assert.equal(result.data.icc_bytes, 0);
    assert.deepEqual(result.data.problems, []);
    assert.equal(result.stdout.trim().split('\n').length, 1);
    const parsed = JSON.parse(result.stdout);
    const keys = Object.keys(parsed);
    assert.deepEqual(keys, keys.slice().sort(), 'JSON keys are sorted');

    const jpeg = draw('jpeg-exif');
    const meta = runJson('image_inspect.py', [jpeg]);
    assert.equal(meta.code, 0, meta.stderr);
    assert.equal(meta.data.format, 'jpeg');
    assert.equal(meta.data.mime, 'image/jpeg');
    assert.equal(meta.data.width, 64);
    assert.equal(meta.data.height, 32);
    assert.equal(meta.data.exif_orientation, 6);
    assert.equal(meta.data.metadata_keys.includes('exif'), true);
    assert.equal(meta.data.icc_bytes > 0, true);
  });

  it('applies profile budgets and lets --max-bytes win', () => {
    const sprite = draw('sprite');
    for (const [profile, max] of [
      ['favicon', 15 * 1024],
      ['icon', 10 * 1024],
      ['logo', 20 * 1024],
      ['og', 300 * 1024],
      ['hero', 300 * 1024],
    ]) {
      const result = runJson('image_inspect.py', [sprite, '--profile', profile]);
      assert.equal(result.code, 0, result.stderr);
      assert.equal(result.data.budget.max_bytes, max, profile + ' budget');
      assert.equal(result.data.budget.within, true);
    }
    const big = draw('big');
    const over = runJson('image_inspect.py', [big, '--profile', 'icon']);
    assert.equal(over.code, 1);
    assert.equal(over.data.budget.within, false);
    assert.match(over.data.problems.join(' '), /budget/);
    const override = runJson('image_inspect.py', [big, '--profile', 'icon', '--max-bytes', '1000000']);
    assert.equal(override.code, 0, override.stderr);
    assert.equal(override.data.budget.max_bytes, 1000000);
    const tiny = runJson('image_inspect.py', [sprite, '--max-bytes', '10']);
    assert.equal(tiny.code, 1);
    assert.match(tiny.data.problems.join(' '), /budget/);
  });

  it('fails alpha, size and format checks with named problems', () => {
    const opaque = draw('opaque');
    const sprite = draw('sprite');
    assert.equal(runJson('image_inspect.py', [opaque]).data.has_alpha, false);
    const noAlpha = runJson('image_inspect.py', [opaque, '--require-alpha']);
    assert.equal(noAlpha.code, 1);
    assert.match(noAlpha.data.problems.join(' '), /alpha/);
    assert.equal(runJson('image_inspect.py', [sprite, '--require-alpha']).code, 0);
    const size = runJson('image_inspect.py', [opaque, '--expect-size', '32x32']);
    assert.equal(size.code, 1);
    assert.match(size.data.problems.join(' '), /64x64/);
    const format = runJson('image_inspect.py', [opaque, '--require-format', 'jpeg']);
    assert.equal(format.code, 1);
    assert.match(format.data.problems.join(' '), /format/i);
    assert.equal(runJson('image_inspect.py', [opaque, '--require-format', 'png']).code, 0);
  });

  it('inspects SVG with stdlib XML parsing and reports embed counts', () => {
    const simple = runJson('image_inspect.py', [draw('svg-simple')]);
    assert.equal(simple.code, 0, simple.stderr);
    assert.equal(simple.data.format, 'svg');
    assert.equal(simple.data.mime, 'image/svg+xml');
    assert.equal(simple.data.viewBox, '0 0 24 24');
    assert.equal(simple.data.embedded_image, 0);
    assert.equal(simple.data.script, 0);
    assert.equal(simple.data.text, 0);
    assert.deepEqual(simple.data.problems, []);

    const scripted = runJson('image_inspect.py', [draw('svg-script')]);
    assert.equal(scripted.code, 1);
    assert.equal(scripted.data.embedded_image, 1);
    assert.equal(scripted.data.script, 1);
    assert.equal(scripted.data.text, 1);
    const problems = scripted.data.problems.join(' ');
    assert.match(problems, /image/);
    assert.match(problems, /script/);
    assert.match(problems, /text/);
  });

  it('exits 2 for missing, unreadable, invalid SVG and unknown formats', () => {
    const missing = path.join(scratch('missing'), 'nope.png');
    const missingRun = run('image_inspect.py', [missing]);
    assert.equal(missingRun.code, 2);
    assert.match(missingRun.stderr, /not found/i);
    assert.doesNotMatch(missingRun.stderr, /Traceback/);

    const invalid = run('image_inspect.py', [draw('svg-bad')]);
    assert.equal(invalid.code, 2);
    assert.match(invalid.stderr, /svg/i);

    const unknown = path.join(scratch('unknown'), 'file.bin');
    fs.writeFileSync(unknown, 'not an image at all', 'utf8');
    const unknownRun = run('image_inspect.py', [unknown]);
    assert.equal(unknownRun.code, 2);
    assert.doesNotMatch(unknownRun.stderr, /Traceback/);
  });
});

// --- image_convert.py: explicit lossy, real alpha, atomic writes -----------------------

describe('image_convert.py', () => {
  itIf(HAS_WEBP, 'Pillow was built without WebP support', 'converts PNG to lossless WebP by default preserving alpha and dimensions', () => {
    const out = path.join(scratch('convert'), 'sprite.webp');
    const result = runJson('image_convert.py', [draw('sprite'), '--out', out, '--format', 'webp']);
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.data.format, 'webp');
    assert.equal(result.data.before_bytes, fs.statSync(draw('sprite')).size);
    assert.equal(result.data.after_bytes, fs.statSync(out).size);
    assert.equal(result.data.width, 64);
    assert.equal(result.data.height, 64);
    assert.equal(result.data.alpha_preserved, true);
    assert.equal(result.data.lossless, true);
    assert.equal(result.data.smaller, result.data.after_bytes < result.data.before_bytes);
    assert.equal(result.data.sha256, sha256File(out));
    assert.equal(result.data.metadata_kept, false);
    assert.equal(result.data.icc_kept, false);
    assert.equal(info(out), '64x64 RGBA');
    assert.equal(probe(out, 0, 0)[3], 0);
    assert.equal(probe(out, 32, 32)[3], 255);
  });

  itIf(HAS_WEBP, 'Pillow was built without WebP support', 'gates lossy behind an explicit flag and quality', () => {
    const out = path.join(scratch('convert'), 'lossy.webp');
    const result = runJson('image_convert.py', [
      draw('opaque'), '--out', out, '--format', 'webp', '--lossy', '--quality', '70',
    ]);
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.data.lossless, false);
    assert.equal(result.data.quality, 70);
    const both = runJson('image_convert.py', [
      draw('opaque'), '--out', path.join(scratch('convert'), 'both.webp'), '--format', 'webp', '--lossless', '--lossy',
    ]);
    assert.equal(both.code, 2);
  });

  it('refuses quantization without --lossy and partial alpha without --allow-alpha-quantize', () => {
    const colorsOff = runJson('image_convert.py', [
      draw('opaque'), '--out', path.join(scratch('convert'), 'c.png'), '--format', 'png', '--colors', '16',
    ]);
    assert.equal(colorsOff.code, 2);
    assert.match(colorsOff.stderr, /--lossy/i);
    const lostPng = runJson('image_convert.py', [
      draw('opaque'), '--out', path.join(scratch('convert'), 'lost.png'), '--format', 'png', '--lossy',
    ]);
    assert.equal(lostPng.code, 2);
    const partial = path.join(scratch('convert'), 'partial.png');
    const refused = runJson('image_convert.py', [
      draw('partial'), '--out', partial, '--format', 'png', '--lossy', '--colors', '16',
    ]);
    assert.equal(refused.code, 2);
    assert.match(refused.stderr, /partial alpha/i);
    assert.equal(fs.existsSync(partial), false);
    const allowed = runJson('image_convert.py', [
      draw('partial'), '--out', partial, '--format', 'png', '--lossy', '--colors', '16', '--allow-alpha-quantize',
    ]);
    assert.equal(allowed.code, 0, allowed.stderr);
    assert.equal(fs.existsSync(partial), true);
    const quantized = runJson('image_convert.py', [
      draw('opaque'), '--out', path.join(scratch('convert'), 'q.png'), '--format', 'png', '--lossy', '--colors', '4',
    ]);
    assert.equal(quantized.code, 0, quantized.stderr);
    assert.equal(quantized.data.colors, 4);
  });

  it('refuses SVG input and SVG target without faking a render', () => {
    const out = path.join(scratch('convert'), 'from-svg.png');
    const fromSvg = runJson('image_convert.py', [draw('svg-simple'), '--out', out, '--format', 'png']);
    assert.equal(fromSvg.code, 2);
    assert.match(fromSvg.stderr, /svg/i);
    assert.equal(fs.existsSync(out), false);
    const toSvg = runJson('image_convert.py', [
      draw('opaque'), '--out', path.join(scratch('convert'), 'out.svg'), '--format', 'svg',
    ]);
    assert.equal(toSvg.code, 2);
    assert.match(toSvg.stderr, /svg/i);
  });

  it('requires explicit lossy JPEG and refuses alpha without --flatten, then composites', () => {
    const outDir = scratch('convert-jpeg');
    const implicit = runJson('image_convert.py', [
      draw('opaque'), '--out', path.join(outDir, 'implicit.jpg'), '--format', 'jpeg',
    ]);
    assert.equal(implicit.code, 2);
    assert.match(implicit.stderr, /jpeg/i);
    assert.match(implicit.stderr, /--lossy|--quality/);
    const lossless = runJson('image_convert.py', [
      draw('opaque'), '--out', path.join(outDir, 'lossless.jpg'), '--format', 'jpeg', '--lossless',
    ]);
    assert.equal(lossless.code, 2);
    assert.match(lossless.stderr, /jpeg/i);
    const good = runJson('image_convert.py', [
      draw('opaque'), '--out', path.join(outDir, 'good.jpg'), '--format', 'jpeg', '--lossy', '--quality', '80',
    ]);
    assert.equal(good.code, 0, good.stderr);
    assert.equal(good.data.format, 'jpeg');
    assert.equal(good.data.lossless, false);

    const refused = runJson('image_convert.py', [
      draw('sprite'), '--out', path.join(outDir, 'no-flatten.jpg'), '--format', 'jpeg', '--lossy',
    ]);
    assert.equal(refused.code, 2);
    assert.match(refused.stderr, /flatten/i);
    assert.equal(fs.existsSync(path.join(outDir, 'no-flatten.jpg')), false);

    const flat = path.join(outDir, 'flat.jpg');
    const composite = runJson('image_convert.py', [
      draw('sprite'), '--out', flat, '--format', 'jpeg', '--lossy', '--flatten', '#FFFFFF',
    ]);
    assert.equal(composite.code, 0, composite.stderr);
    assert.equal(composite.data.alpha_preserved, false);
    assert.equal(composite.data.flatten, '#FFFFFF');
    assert.deepEqual(probe(flat, 0, 0), [255, 255, 255, 255]);
    const center = probe(flat, 32, 32);
    assert.equal(Math.abs(center[0] - 230) <= 4 && Math.abs(center[1] - 90) <= 4 && Math.abs(center[2] - 40) <= 4, true, 'center keeps the flattened subject colour: ' + center.slice(0, 3).join(','));
  });

  it('refuses out==in and existing outputs without --force, writes atomically with --force', () => {
    const input = draw('opaque');
    const before = sha256File(input);
    const same = runJson('image_convert.py', [input, '--out', input, '--format', 'png', '--force']);
    assert.equal(same.code, 2);
    assert.equal(sha256File(input), before, 'the input is untouched');
    const dir = scratch('convert-force');
    const out = path.join(dir, 'keep.png');
    fs.writeFileSync(out, 'keep me', 'utf8');
    const refused = runJson('image_convert.py', [input, '--out', out, '--format', 'png']);
    assert.equal(refused.code, 4);
    assert.match(refused.stderr, /--force/);
    assert.equal(fs.readFileSync(out, 'utf8'), 'keep me');
    const forced = runJson('image_convert.py', [input, '--out', out, '--format', 'png', '--force']);
    assert.equal(forced.code, 0, forced.stderr);
    assert.equal(info(out), '64x64 RGB');
  });

  it('auto-orients EXIF, resets orientation, keeps metadata and ICC until explicitly stripped', () => {
    const source = draw('jpeg-exif');
    const dir = scratch('convert-meta');
    const kept = path.join(dir, 'kept.png');
    const keptRun = runJson('image_convert.py', [source, '--out', kept, '--format', 'png']);
    assert.equal(keptRun.code, 0, keptRun.stderr);
    assert.equal(keptRun.data.width, 32);
    assert.equal(keptRun.data.height, 64);
    assert.equal(keptRun.data.metadata_kept, true);
    assert.equal(keptRun.data.icc_kept, true);
    assert.equal(keptRun.data.metadata_removed, false);
    assert.equal(keptRun.data.icc_removed, false);
    const keptInspect = runJson('image_inspect.py', [kept]);
    assert.equal(keptInspect.data.exif_orientation, 1);
    assert.equal(keptInspect.data.icc_bytes > 0, true);

    const stripped = path.join(dir, 'no-meta.png');
    const strippedRun = runJson('image_convert.py', [source, '--out', stripped, '--format', 'png', '--strip-metadata']);
    assert.equal(strippedRun.code, 0, strippedRun.stderr);
    assert.equal(strippedRun.data.metadata_removed, true);
    assert.equal(strippedRun.data.metadata_kept, false);
    assert.equal(strippedRun.data.icc_kept, true);
    const strippedInspect = runJson('image_inspect.py', [stripped]);
    assert.equal(strippedInspect.data.exif_orientation, null);
    assert.equal(strippedInspect.data.icc_bytes > 0, true);

    const noIcc = path.join(dir, 'no-icc.png');
    const noIccRun = runJson('image_convert.py', [source, '--out', noIcc, '--format', 'png', '--strip-icc']);
    assert.equal(noIccRun.code, 0, noIccRun.stderr);
    assert.equal(noIccRun.data.icc_removed, true);
    assert.equal(noIccRun.data.icc_kept, false);
    assert.equal(noIccRun.data.metadata_kept, true);
    assert.equal(runJson('image_inspect.py', [noIcc]).data.icc_bytes, 0);

    const nsOut = path.join(dir, 'nonsrgb.png');
    const nsRun = runJson('image_convert.py', [
      draw('jpeg-nonsrgb'), '--out', nsOut, '--format', 'png', '--strip-icc',
    ]);
    assert.equal(nsRun.code, 2);
    assert.match(nsRun.stderr, /non-sRGB|icc/i);
    assert.equal(fs.existsSync(nsOut), false);
  });

  it('fails a budget without publishing and reports smaller so the caller can keep the original', () => {
    const out = path.join(scratch('convert-budget'), 'over.png');
    const result = runJson('image_convert.py', [
      draw('opaque'), '--out', out, '--format', 'png', '--max-bytes', '1',
    ]);
    assert.equal(result.code, 1);
    assert.equal(result.data.ok, false);
    assert.equal(result.data.published, false);
    assert.equal(result.data.budget.within, false);
    assert.equal(typeof result.data.smaller, 'boolean');
    assert.equal(fs.existsSync(out), false);
  });

  itIf(HAS_AVIF, 'Pillow was built without AVIF support', 'converts PNG to lossless AVIF preserving alpha and dimensions', () => {
    const out = path.join(scratch('convert-avif'), 'sprite.avif');
    const result = runJson('image_convert.py', [draw('sprite'), '--out', out, '--format', 'avif']);
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.data.format, 'avif');
    assert.equal(result.data.width, 64);
    assert.equal(result.data.height, 64);
    assert.equal(result.data.alpha_preserved, true);
    assert.equal(result.data.lossless, true);
    assert.equal(info(out), '64x64 RGBA');
    assert.equal(probe(out, 0, 0)[3], 0);
  });
});

// --- icon_set.py: favicon, PWA, apple and maskable from one master --------------------

describe('icon_set.py', () => {
  it('generates favicon.ico, PNG sizes, apple icon and manifest with report and budgets', () => {
    const dir = scratch('icons');
    const outDir = path.join(dir, 'out');
    const manifest = path.join(dir, 'manifest-icons.json');
    const result = runJson('icon_set.py', [
      draw('master-opaque'), '--out-dir', outDir, '--manifest-out', manifest, '--max-bytes', '1000000',
    ]);
    assert.equal(result.code, 0, result.stderr);
    const names = fs.readdirSync(outDir).sort();
    for (const expected of [
      'favicon.ico', 'icon-16.png', 'icon-32.png', 'icon-48.png', 'icon-180.png',
      'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
    ]) {
      assert.equal(names.includes(expected), true, 'missing ' + expected);
    }
    assert.deepEqual(icoSizes(path.join(outDir, 'favicon.ico')), ['16x16', '32x32', '48x48']);
    assert.equal(info(path.join(outDir, 'icon-512.png')), '512x512 RGB');
    assert.equal(info(path.join(outDir, 'apple-touch-icon.png')), '180x180 RGB');
    assert.equal(result.data.files.length, 9);
    assert.equal(result.data.total_bytes, result.data.files.reduce((sum, file) => sum + file.bytes, 0));
    for (const file of result.data.files) {
      assert.equal(fs.existsSync(file.path), true, 'reported file exists: ' + file.path);
      assert.equal(sha256File(file.path), file.sha256, file.path + ' sha256');
      assert.equal(file.budget.within, true, file.path + ' budget');
    }
    const manifestData = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    assert.equal(manifestData.icons.some((icon) => icon.src === 'icon-192.png' && icon.sizes === '192x192' && icon.type === 'image/png' && icon.purpose === 'any'), true);
    assert.equal(manifestData.icons.some((icon) => icon.src === 'icon-512.png' && icon.sizes === '512x512'), true);
    assert.equal(result.data.manifest.icons.length, 2);
  });

  it('refuses transparent masters for the apple icon without a background and composites with one', () => {
    const refusedDir = path.join(scratch('icons-apple'), 'out');
    const refused = runJson('icon_set.py', [
      draw('master-transparent'), '--out-dir', refusedDir, '--sizes', '32',
    ]);
    assert.equal(refused.code, 2);
    assert.match(refused.stderr, /apple|background|transparen/i);
    assert.equal(fs.existsSync(refusedDir), false, 'nothing is written when the apple icon is refused');

    const okDir = path.join(scratch('icons-apple-ok'), 'out');
    const ok = runJson('icon_set.py', [
      draw('master-transparent'), '--out-dir', okDir, '--sizes', '32', '--ico-sizes', '16',
      '--apple-background', '#FFFFFF',
    ]);
    assert.equal(ok.code, 0, ok.stderr);
    const apple = path.join(okDir, 'apple-touch-icon.png');
    assert.equal(info(apple), '180x180 RGB');
    assert.deepEqual(probe(apple, 0, 0), [255, 255, 255, 255]);
    assert.equal(ok.data.files.some((file) => file.kind === 'apple' && file.width === 180), true);
  });

  it('requires --background for maskable and pads the artwork into the 80% safe zone', () => {
    const refused = runJson('icon_set.py', [
      draw('master-transparent'), '--out-dir', path.join(scratch('icons-mask'), 'refused'), '--maskable', '512',
      '--apple-background', '#FFFFFF',
    ]);
    assert.equal(refused.code, 2);
    assert.match(refused.stderr, /background/i);

    const dir = scratch('icons-mask-ok');
    const outDir = path.join(dir, 'out');
    const manifest = path.join(dir, 'manifest.json');
    const ok = runJson('icon_set.py', [
      draw('master-transparent'), '--out-dir', outDir, '--sizes', '192,512',
      '--apple-background', '#FFFFFF', '--maskable', '512', '--background', '#FFFFFF', '--manifest-out', manifest,
    ]);
    assert.equal(ok.code, 0, ok.stderr);
    const maskable = path.join(outDir, 'maskable-512.png');
    assert.equal(fs.existsSync(maskable), true);
    assert.equal(info(maskable), '512x512 RGB');
    assert.deepEqual(probe(maskable, 2, 2), [255, 255, 255, 255], 'the outer margin is background');
    assert.deepEqual(probe(maskable, 256, 256).slice(0, 3), [30, 180, 60], 'the artwork stays in the safe zone');
    const manifestData = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    assert.equal(manifestData.icons.some((icon) => icon.src === 'maskable-512.png' && icon.purpose === 'maskable' && icon.sizes === '512x512'), true);
  });

  it('refuses SVG, non-square and upscaled masters', () => {
    const svg = runJson('icon_set.py', [
      draw('master-svg'), '--out-dir', path.join(scratch('icons-svg'), 'out'),
    ]);
    assert.equal(svg.code, 2);
    assert.match(svg.stderr, /svg/i);
    const square = runJson('icon_set.py', [
      draw('master-nonsquare'), '--out-dir', path.join(scratch('icons-square'), 'out'),
    ]);
    assert.equal(square.code, 2);
    assert.match(square.stderr, /square/i);
    const upscale = runJson('icon_set.py', [
      draw('master-small'), '--out-dir', path.join(scratch('icons-up'), 'out'),
    ]);
    assert.equal(upscale.code, 2);
    assert.match(upscale.stderr, /upscale|smaller/i);
  });

  it('uses nearest resampling for pixel art and reports it per file', () => {
    const master = draw('master-pixel');
    const nearestDir = path.join(scratch('icons-nearest'), 'out');
    const nearest = runJson('icon_set.py', [
      master, '--out-dir', nearestDir, '--sizes', '48', '--ico-sizes', '16', '--resample', 'nearest',
    ]);
    assert.equal(nearest.code, 0, nearest.stderr);
    assert.equal(nearest.data.resample, 'nearest');
    assert.equal(colors(path.join(nearestDir, 'icon-48.png')) <= 2, true);
    assert.deepEqual(probe(path.join(nearestDir, 'icon-48.png'), 16, 24), [255, 255, 255, 255]);
    const lanczosDir = path.join(scratch('icons-lanczos'), 'out');
    const lanczos = runJson('icon_set.py', [
      master, '--out-dir', lanczosDir, '--sizes', '48', '--ico-sizes', '16', '--resample', 'lanczos',
    ]);
    assert.equal(lanczos.code, 0, lanczos.stderr);
    assert.equal(colors(path.join(lanczosDir, 'icon-48.png')) > 2, true);
  });

  it('preflights every destination atomically and overwrites only with --force', () => {
    const dir = scratch('icons-force');
    const outDir = path.join(dir, 'out');
    fs.mkdirSync(outDir, { recursive: true });
    const existing = path.join(outDir, 'icon-32.png');
    fs.writeFileSync(existing, 'keep me', 'utf8');
    const refused = runJson('icon_set.py', [
      draw('master-opaque'), '--out-dir', outDir, '--sizes', '32', '--ico-sizes', '16',
    ]);
    assert.equal(refused.code, 4);
    assert.match(refused.stderr, /--force/);
    assert.equal(fs.readFileSync(existing, 'utf8'), 'keep me');
    assert.equal(fs.existsSync(path.join(outDir, 'favicon.ico')), false, 'no partial set is written');
    assert.equal(fs.existsSync(path.join(outDir, 'apple-touch-icon.png')), false, 'no partial set is written');
    const forced = runJson('icon_set.py', [
      draw('master-opaque'), '--out-dir', outDir, '--sizes', '32', '--ico-sizes', '16', '--force',
    ]);
    assert.equal(forced.code, 0, forced.stderr);
    assert.equal(info(existing), '32x32 RGB');
    assert.deepEqual(icoSizes(path.join(outDir, 'favicon.ico')), ['16x16']);
  });
});

// --- svg_minify.py: XML-aware, conservative, stdlib-only ------------------------------

describe('svg_minify.py', () => {
  it('drops comments and inter-element whitespace while preserving text, CDATA and attributes', () => {
    const source = draw('svg-pretty');
    const out = path.join(scratch('svg-minify'), 'compact.svg');
    const result = runJson('svg_minify.py', [
      source, '--out', out, '--drop-comments', '--collapse-whitespace',
    ]);
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.data.smaller, true);
    assert.equal(result.data.after_bytes < result.data.before_bytes, true);
    assert.equal(result.data.sha256, sha256File(out));
    const text = fs.readFileSync(out, 'utf8');
    assert.equal(text.includes('<!--'), false);
    assert.equal(text.includes('Hello   world'), true);
    assert.equal(text.includes('data-label="a  b &amp; c"'), true);
    assert.equal(text.includes('<![CDATA[.a { fill: red; }]]>'), true);
    assert.equal(/<!--/.test(text), false);
    const verified = xmlVerify(out);
    assert.equal(verified.root, 'svg');
    assert.equal(verified.viewBox, '0 0 24 24');
    assert.equal(verified.text, 'Hello   world');
    assert.equal(verified.label, 'a  b & c');
    assert.equal(verified.style, '.a { fill: red; }');
  });

  it('writes nothing when the result is not smaller and reports it', () => {
    const out = path.join(scratch('svg-minify-small'), 'out.svg');
    const result = runJson('svg_minify.py', [
      draw('svg-tiny'), '--out', out, '--drop-comments', '--collapse-whitespace',
    ]);
    assert.equal(result.code, 4);
    assert.equal(result.data.ok, false);
    assert.equal(result.data.smaller, false);
    assert.equal(fs.existsSync(out), false);
    assert.match(result.stderr, /smaller|nothing/i);
  });

  it('refuses invalid XML, non-SVG roots, out==in and existing outputs without --force', () => {
    const badOut = path.join(scratch('svg-bad'), 'out.svg');
    const bad = runJson('svg_minify.py', [draw('svg-bad'), '--out', badOut]);
    assert.equal(bad.code, 2);
    assert.equal(fs.existsSync(badOut), false);
    const html = runJson('svg_minify.py', [draw('svg-html'), '--out', badOut]);
    assert.equal(html.code, 2);
    assert.match(html.stderr, /svg/i);

    const source = draw('svg-pretty');
    const same = runJson('svg_minify.py', [source, '--out', source, '--drop-comments']);
    assert.equal(same.code, 2);
    const dir = scratch('svg-force');
    const out = path.join(dir, 'out.svg');
    fs.writeFileSync(out, 'keep me', 'utf8');
    const refused = runJson('svg_minify.py', [source, '--out', out, '--drop-comments', '--collapse-whitespace']);
    assert.equal(refused.code, 4);
    assert.match(refused.stderr, /--force/);
    assert.equal(fs.readFileSync(out, 'utf8'), 'keep me');
    const forced = runJson('svg_minify.py', [source, '--out', out, '--drop-comments', '--collapse-whitespace', '--force']);
    assert.equal(forced.code, 0, forced.stderr);
    assert.equal(fs.readFileSync(out, 'utf8').includes('<!--'), false);
  });

  it('fails a --max-bytes budget without writing and needs no Pillow', () => {
    const out = path.join(scratch('svg-budget'), 'out.svg');
    const result = runJson('svg_minify.py', [
      draw('svg-pretty'), '--out', out, '--drop-comments', '--collapse-whitespace', '--max-bytes', '1',
    ]);
    assert.equal(result.code, 1);
    assert.equal(result.data.published, false);
    assert.equal(result.data.budget.within, false);
    assert.equal(fs.existsSync(out), false);

    const env = blockedPillowEnv();
    const works = runJson('svg_minify.py', [
      draw('svg-pretty'), '--out', path.join(scratch('svg-no-pillow'), 'out.svg'),
      '--drop-comments', '--collapse-whitespace',
    ], { env: env });
    assert.equal(works.code, 0, works.stderr);
  });
});
