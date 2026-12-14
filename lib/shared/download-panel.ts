'use strict';
// The ONE download panel every download in this package paints while it runs — the video engine,
// voice and stock installs and the image local model install all show exactly this frame:
//
//   ╭─ Downloading ───────────────────────────── esc ─╮
//   │ Downloading Piper · archive.tar.gz              │
//   │ ████████░░░░░░░░░░░░ 40%                        │
//   │ 4.0 MB of 10.0 MB                               │
//   │ esc cancel                                      │
//   ╰─────────────────────────────────────────────────╯
//
// An install that runs one command and has no byte total of its own (the piper engine, HyperFrames)
// states its phase and that command and no bar, because there is no denominator to divide by. The
// facts are the ones `progressLines` states; `framedProgressRows` only draws the frame around them,
// so nothing about what an install reports changes when the frame does.
//
// The panel is a PANEL: its own `ctx.ui.custom` mount (the host stacks it above the picker it was
// started from), closed through `repaintOnClose` so the host's footer is redrawn (S11), and a host
// without `ui.custom` gets the same facts as ONE status line through the injected `setStatus`.
const palette = require('./tui-paint.ts');
const { repaintOnClose } = require('./panel-host.ts');

const PROGRESS_BAR_WIDTH = 20;
const BAR_FILLED = '█';
const BAR_EMPTY = '░';
const PROGRESS_CANCEL = 'esc cancel';
// The raw bytes a terminal sends for the cancel key when the host answers no keybinding: escape
// and ctrl+c. A host that answers its own keybindings is asked first, so a terminal that encodes
// escape as a CSI-u sequence (kitty) still cancels — comparing raw bytes alone left the panel stuck.
const CANCEL_RAW_BYTES = Object.freeze(['\u001b', '\u0003']);

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNonblankString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

// Every width below is measured on the PLAIN text a row is composed of, before any role paints it,
// so a painted line is exactly as wide as the plain one and no escape sequence is ever counted or
// cut in half.
function plainLength(text) {
  return [...String(text)].length;
}

function fitPlain(text, width) {
  const clean = String(text).split('\n')[0] ?? '';
  if (plainLength(clean) <= width) return clean;
  const chars = [...clean];
  return `${chars.slice(0, Math.max(0, width - 1)).join('')}…`;
}

function padPlain(text, width) {
  const clipped = fitPlain(text, width);
  return clipped + ' '.repeat(Math.max(0, width - plainLength(clipped)));
}

function formatBytesDefault(bytes) {
  return Number.isFinite(bytes) && bytes > 0 ? `${bytes} B` : '0 B';
}

function progressBar(percent) {
  const bounded = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0;
  const filled = Math.round((bounded / 100) * PROGRESS_BAR_WIDTH);
  return `${BAR_FILLED.repeat(filled)}${BAR_EMPTY.repeat(PROGRESS_BAR_WIDTH - filled)}`;
}

function bytesText(bytes, formatBytes) {
  return Number.isFinite(bytes) && bytes > 0 ? formatBytes(bytes) : '0 B';
}

// ONE line per fact: `Downloading Piper · <item>`, then the bar with its percentage, then the bytes
// received of the bytes pinned, then the one key.
function enginePhaseRows(view) {
  const state = isPlainObject(view) ? view : {};
  const command = isNonblankString(state.command) ? state.command : '';
  const total = Number.isFinite(state.totalBytes) && state.totalBytes > 0 ? state.totalBytes : null;
  return command !== '' && total === null;
}

function progressLines(view, formatBytes = formatBytesDefault) {
  const state = isPlainObject(view) ? view : {};
  const phase = isNonblankString(state.phase) ? state.phase : 'Downloading';
  if (enginePhaseRows(state)) {
    return [phase, state.command, PROGRESS_CANCEL];
  }
  const who = [phase, isNonblankString(state.component) ? state.component : ''].filter((part) => part !== '').join(' ');
  const rows = [isNonblankString(state.item) ? `${who} · ${state.item}` : who];
  const total = Number.isFinite(state.totalBytes) && state.totalBytes > 0 ? state.totalBytes : null;
  if (total !== null) {
    const received = Number.isFinite(state.receivedBytes) && state.receivedBytes > 0 ? state.receivedBytes : 0;
    const percent = Math.min(100, Math.max(0, Math.floor((received * 100) / total)));
    rows.push(`${progressBar(percent)} ${percent}%`);
    rows.push(`${bytesText(received, formatBytes)} of ${formatBytes(total)}`);
  }
  rows.push(PROGRESS_CANCEL);
  return rows;
}

// The same facts as ONE status line, for a host without the panel seam.
function progressStatus(view, formatBytes = formatBytesDefault) {
  const state = isPlainObject(view) ? view : {};
  const phase = isNonblankString(state.phase) ? state.phase : 'Downloading';
  if (enginePhaseRows(state)) return `${phase}: ${state.command}`;
  const who = [phase, isNonblankString(state.component) ? state.component : ''].filter((part) => part !== '').join(' ');
  return isNonblankString(state.item) ? `${who} · ${state.item}` : who;
}

// The frame around the facts: the same border glyphs, the same colour roles and the same key legend
// row as the pickers of this package.
function framedProgressRows(view, theme, width, formatBytes = formatBytesDefault) {
  const state = isPlainObject(view) ? view : {};
  const border = (text) => palette.paint(theme, 'border', text);
  const box = Math.max(16, Number.isInteger(width) && width > 0 ? width : 60);
  const inner = Math.max(1, box - 4);
  const heading = isNonblankString(state.phase) ? state.phase : 'Installing';
  const shown = fitPlain(heading, Math.max(1, inner - 8));
  const headFill = Math.max(0, inner - plainLength(shown) - 7);
  const rows = [
    `${border('╭─')} ${palette.title(theme, shown)} ${border('─'.repeat(headFill))} ${palette.key(theme, 'esc')} ${border('─╮')}`,
  ];

  // The body is the same row list, painted per role, with the bar split so its filled cells carry the
  // accent and its empty cells the dim role the other bars of this package use.
  for (const row of progressLines(state, formatBytes)) {
    if (row === PROGRESS_CANCEL) continue;
    const plainRow = padPlain(fitPlain(row, inner), inner);
    if (row.includes(BAR_EMPTY) || row.includes(BAR_FILLED)) {
      const filled = row.slice(0, row.length - row.replace(new RegExp(`[${BAR_FILLED}]`, 'g'), '').length);
      const rest = row.slice(filled.length);
      const painted = `${palette.paint(theme, 'accent', filled)}${palette.paint(theme, 'dim', rest)}`;
      rows.push(`${border('│')} ${painted}${' '.repeat(Math.max(0, inner - plainLength(row)))} ${border('│')}`);
      continue;
    }
    const role = state.command !== undefined && row === state.command ? 'muted' : 'value';
    rows.push(`${border('│')} ${palette.paint(theme, role, plainRow)} ${border('│')}`);
  }

  const entries = Object.freeze([Object.freeze({ key: 'esc', text: 'esc cancel', short: 'esc cancel', priority: 80 })]);
  const paintedLegend = palette.legendRow(theme, entries, inner, plainLength);
  const plainLegend = palette.legendRow(null, entries, inner, plainLength);
  rows.push(`${border('│')} ${paintedLegend}${' '.repeat(Math.max(0, inner - plainLength(plainLegend)))} ${border('│')}`);
  rows.push(border(`╰${'─'.repeat(Math.max(0, box - 2))}╯`));
  return rows;
}

// The toolkit's own key helpers, when the host is the real Pi TUI: `isKeyRelease` is what tells a
// key-up event from the press that asks for the cancel.
function tuiHelpers() {
  try {
    const tui = require('@earendil-works/pi-tui');
    return tui !== null && typeof tui === 'object' ? tui : null;
  } catch {
    return null;
  }
}

// True when `data` is the cancel key. The host's own keybinding manager answers first
// (`tui.select.cancel`), so a terminal that encodes escape as a CSI-u sequence still cancels; the
// raw bytes are the fallback for a host that answers no keybindings. A key-up event is never a
// cancel.
function cancelRequested(keybindings, data) {
  const raw = typeof data === 'string' ? data : '';
  if (raw === '') return false;
  const helpers = tuiHelpers();
  try {
    if (helpers && typeof helpers.isKeyRelease === 'function' && helpers.isKeyRelease(raw) === true) return false;
  } catch {
    // A hostile helper never claims a release.
  }
  try {
    if (keybindings && typeof keybindings.matches === 'function' && keybindings.matches(raw, 'tui.select.cancel')) {
      return true;
    }
  } catch {
    // A hostile matcher falls through to the raw bytes.
  }
  return CANCEL_RAW_BYTES.includes(raw);
}

/**
 * Mount the download panel and feed it.
 *
 * @param {{ui?: any, initial?: object, formatBytes?: (bytes: number) => string,
 *          setStatus?: (text: string) => void, onCancel?: () => void}} options
 * @returns {{update: (progress: object) => void, close: () => void, onCancel: (handler: () => void) => void}}
 */
function createDownloadPanel(options) {
  const opts = isPlainObject(options) ? options : {};
  const ui = isPlainObject(opts.ui) ? opts.ui : {};
  const formatBytes = typeof opts.formatBytes === 'function' ? opts.formatBytes : formatBytesDefault;
  const setStatus = typeof opts.setStatus === 'function' ? opts.setStatus : null;
  const settings = isPlainObject(opts.initial) ? opts.initial : {};
  const state = { phase: 'Downloading', component: '', item: '', command: '', receivedBytes: null, totalBytes: null };
  const start = { ...settings };
  delete start.onCancel;
  Object.assign(state, start);
  let onCancel = typeof settings.onCancel === 'function'
    ? settings.onCancel
    : typeof opts.onCancel === 'function' ? opts.onCancel : null;
  const overlay = typeof ui.custom !== 'function';
  let tui = null;
  let finish = null;
  let closed = false;

  function paint() {
    if (overlay) {
      if (setStatus !== null) setStatus(progressStatus(state, formatBytes));
      return;
    }
    try {
      if (tui && typeof tui.requestRender === 'function') tui.requestRender();
    } catch {
      // A host that cannot repaint has already lost this frame.
    }
  }

  // Closing is idempotent, so every path can close it exactly once.
  function close() {
    if (closed) return;
    closed = true;
    const done = finish;
    finish = null;
    if (done === null) return;
    try {
      done(null);
    } catch {
      // The panel is the host's: a close that throws has already closed it.
    }
  }

  if (!overlay) {
    try {
      ui.custom((hostTui, hostTheme, keybindings, done) => {
        tui = hostTui;
        finish = repaintOnClose(hostTui, done);
        return {
          render(width) {
            return framedProgressRows(state, hostTheme, Number.isInteger(width) && width > 0 ? width : undefined, formatBytes);
          },
          handleInput(data) {
            if (closed || !cancelRequested(keybindings, data)) return;
            const cancel = onCancel;
            if (typeof cancel === 'function') {
              try {
                cancel();
              } catch {
                // The cancel is best effort; the install's own refusal is what ends it.
              }
            }
            close();
          },
          invalidate() {},
        };
      });
    } catch {
      finish = null;
    }
  }

  paint();
  return {
    update(progress) {
      if (isPlainObject(progress)) {
        for (const key of ['phase', 'component', 'item', 'command', 'receivedBytes', 'totalBytes']) {
          if (progress[key] !== undefined && progress[key] !== null) state[key] = progress[key];
        }
      }
      paint();
    },
    close,
    onCancel(handler) {
      if (typeof handler === 'function') onCancel = handler;
    },
  };
}

module.exports = {
  PROGRESS_CANCEL,
  cancelRequested,
  createDownloadPanel,
  fitPlain,
  framedProgressRows,
  padPlain,
  plainLength,
  progressLines,
  progressStatus,
};
