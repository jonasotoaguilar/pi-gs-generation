'use strict';
// The contract between these panels and the host that draws them.
//
// Both panels mount through `ctx.ui.custom(factory)` with NO options object, so Pi places them in the
// INPUT SLOT: the editor is replaced while the panel is open and the frame is laid out in the screen
// (`interactive-mode.js` -> `showExtensionCustom` -> `pushExtensionDialog` -> `editorContainer`). That
// slot is one child of the dock the host builds in `modes/interactive/chat-viewport.js`:
//
//   dock = VStack([ pendingMessages(shrink 1, min 0), status(shrink 1, min 0), widgetsAbove(min 0),
//                   editor(shrink 1, min 3), widgetsBelow(min 0), footer(shrink 1, min 0) ])
//
// and the root \(transcript(min 1) + dock) is allocated exactly `terminal.rows`. Anything the panel
// asks for beyond what the dock has left is taken from its siblings by shrink weight — the footer's
// capacity is its whole single row, so a panel that asks for the full terminal leaves the footer
// ZERO rows and the status bar disappears behind the open panel. That is the reported breakage, and
// it is not the panel's own row count that decides it: it is the budget the panel is handed.

// The rows the panel may never ask for: the host's footer row and the transcript's minimum row.
// Measured against the host's own allocator: with the reserve the dock keeps the footer at every
// terminal height from 8 rows up; without it the footer is starved at every height up to 24.
const PANEL_CHROME_ROWS = 2;

/**
 * The rows a panel may draw on a terminal of `terminalRows` rows, given its own cap.
 *
 * A host that does not answer keeps the panel's cap: there is no layout to starve.
 */
function panelRowsFor(terminalRows, maxRows) {
  const cap = Number.isFinite(maxRows) && maxRows > 0 ? Math.floor(maxRows) : 0;
  const rows = Number(terminalRows);
  if (!Number.isFinite(rows) || rows <= 0) return cap;
  return Math.max(1, Math.min(Math.floor(rows), cap + PANEL_CHROME_ROWS) - PANEL_CHROME_ROWS);
}

/**
 * Wrap the host's `done` so closing a panel forces ONE full repaint.
 *
 * Pi restores the editor behind a closed dialog with an incremental diff render
 * (`showExtensionCustom` -> `restoreEditor` -> `ui.requestRender()`), so the cells the panel painted
 * survive that pass: the footer keeps panels fragments and rows the panel left behind are never
 * redrawn. `tui.requestRender(true)` resets the renderer's written-frame state so the next paint
 * rewrites every cell. `done` runs first, so the panel is torn down before the repaint is scheduled.
 * Failures are swallowed: a dead terminal never breaks a close path.
 */
function repaintOnClose(tui, done) {
  return (result) => {
    try {
      if (typeof done === 'function') done(result);
    } finally {
      try {
        if (tui && typeof tui.requestRender === 'function') tui.requestRender(true);
      } catch {
        // Best-effort repaint: the panel is already closed either way.
      }
    }
  };
}

module.exports = { PANEL_CHROME_ROWS, panelRowsFor, repaintOnClose };
