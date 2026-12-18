'use strict';
// The QC half of `video_compose`: frame sampling, per-window audio measurement and the structured
// review findings. Pure helpers live here so the tool stays a thin seam-driven orchestrator and the
// parsing of ffmpeg's volumedetect output is stated once.
//
// Fixed numbers, stated once: ±1 s duration tolerance against plan/timeline, a narration window
// whose mean volume is at or below -32 dB counts as missing voice (loudnorm at -14 LUFS lands a
// normal narration around -16..-20 dB and a music-only bed around -40 dB), and a peak above
// -0.5 dB counts as clipping risk. The thresholds are inspection heuristics, not audio standards.

const path = require('node:path');

const DURATION_TOLERANCE_S = 1;
const NARRATION_MEAN_FLOOR_DB = -32;
const CLIPPING_MAX_DB = -0.5;
const MAX_FRAMES = 24;
const FRAME_TIMEOUT_MS = 30_000;

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function seconds(value) {
  return Number(Number(value).toFixed(3));
}

// A file name for one sampled time: two-digit index and the time the frame was taken at, so the
// reviewer can match a PNG back to its place in the piece without opening it.
function frameName(index, time) {
  return `frame-${String(index + 1).padStart(2, '0')}-${seconds(time)}s.png`;
}

// The default sample times from a timeline: for each segment its edges and midpoint, on the composed
// clock (a crossfade overlaps its predecessor, so its length is subtracted). Sorted, de-duplicated
// and capped; times past the composed end are dropped.
function sampleTimesFromTimeline(timeline) {
  if (!isObject(timeline) || !Array.isArray(timeline.segments)) return [];
  const times = [];
  let cursor = 0;
  for (const segment of timeline.segments) {
    if (!isObject(segment) || !isFiniteNumber(segment.duration) || segment.duration <= 0) continue;
    let overlap = 0;
    if (isObject(segment.transition_in) && segment.transition_in.type === 'crossfade'
      && isFiniteNumber(segment.transition_in.duration)) {
      overlap = segment.transition_in.duration;
    }
    cursor = Math.max(0, cursor - overlap);
    const start = cursor;
    const end = start + segment.duration;
    const inset = Math.min(0.2, segment.duration / 4);
    times.push(seconds(start + inset), seconds(start + segment.duration / 2), seconds(end - inset));
    cursor = end;
  }
  const unique = [...new Set(times.filter((time) => isFiniteNumber(time) && time >= 0))].sort((a, b) => a - b);
  return unique.slice(0, MAX_FRAMES);
}

// The volumedetect input over a whole file or one window: `-ss`/`-to` around `-i` keeps the window
// exact, and `-f null -` runs the detector without writing anything.
function volumedetectArgv(file, start, end) {
  const argv = ['-hide_banner', '-nostdin'];
  if (isFiniteNumber(start)) argv.push('-ss', String(seconds(start)));
  if (isFiniteNumber(end)) argv.push('-to', String(seconds(end)));
  argv.push('-i', file, '-af', 'volumedetect', '-f', 'null', '-');
  return argv;
}

// ffmpeg's own numbers from its stderr: `mean_volume: -18.4 dB` and `max_volume: -3.2 dB`. Anything
// else is `null` rather than an invented measurement.
function parseVolumedetect(stderr) {
  const text = typeof stderr === 'string' ? stderr : '';
  const meanMatch = /mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB/.exec(text);
  const maxMatch = /max_volume:\s*(-?\d+(?:\.\d+)?)\s*dB/.exec(text);
  return {
    mean: meanMatch === null ? null : Number(meanMatch[1]),
    max: maxMatch === null ? null : Number(maxMatch[1]),
  };
}

// One still frame at one time, as fixed ffmpeg argv. The output path is the only path this module
// puts on an argv and it lives inside the production's own qc directory.
function framesArgv(input, time, output) {
  return ['-hide_banner', '-nostdin', '-y', '-loglevel', 'error', '-ss', String(seconds(time)), '-i', input, '-frames:v', '1', output];
}

// The stream codec types ffprobe reports, one per line.
function streamsArgv(file) {
  return ['-v', 'error', '-show_entries', 'stream=codec_type', '-of', 'default=nw=1:nk=1', file];
}

function parseStreams(stdout) {
  return String(stdout ?? '').split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== '');
}

// The narration windows a timeline declares: `[start, end]` per clip, with the end taken from the
// recorded asset duration when the manifest states one, and otherwise from the next clip's start or
// the composed end.
function narrationWindows({ timeline, audio, entryById, timelineEnd }) {
  if (!isObject(audio) || !Array.isArray(audio.narration) || audio.narration.length === 0) return [];
  const windows = [];
  audio.narration.forEach((clip, index) => {
    const next = audio.narration[index + 1];
    const entry = typeof entryById === 'function' ? entryById(clip.asset) : null;
    const assetDuration = isObject(entry) && isFiniteNumber(entry.duration) && entry.duration > 0 ? entry.duration : null;
    let end = assetDuration === null ? null : clip.start + assetDuration;
    if (end === null) end = next !== undefined ? next.start : timelineEnd;
    if (!isFiniteNumber(end) || end <= clip.start) return;
    windows.push({ start: clip.start, end: Math.min(end, timelineEnd) });
  });
  return windows;
}

// Whether any cue text of a sidecar also appears in the composition HTML: the duplicated-caption
// signature the first render shipped with (HTML draws the captions, a player loads the sidecar).
function duplicatedCaptionCues({ html, cueTexts }) {
  if (typeof html !== 'string' || html === '' || !Array.isArray(cueTexts)) return [];
  const compact = html.replace(/\s+/g, ' ');
  const duplicates = [];
  for (const raw of cueTexts) {
    const cue = String(raw ?? '').replace(/\s+/g, ' ').trim();
    if (cue.length < 8) continue;
    if (compact.includes(cue)) duplicates.push(cue);
  }
  return duplicates;
}

module.exports = {
  CLIPPING_MAX_DB,
  DURATION_TOLERANCE_S,
  FRAME_TIMEOUT_MS,
  MAX_FRAMES,
  NARRATION_MEAN_FLOOR_DB,
  duplicatedCaptionCues,
  frameName,
  framesArgv,
  narrationWindows,
  parseStreams,
  parseVolumedetect,
  sampleTimesFromTimeline,
  seconds,
  streamsArgv,
  volumedetectArgv,
};
