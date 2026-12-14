'use strict';
// The panel's contract with the host that draws it: the rows it may never ask for, and the full
// repaint the host needs when the panel closes. Both are host behaviour the panels used to ignore —
// an open panel starved Pi's footer row, and a closed one left its cells on screen.
const { test } = require('node:test');
const assert = require('node:assert');
const { PANEL_CHROME_ROWS, panelRowsFor, repaintOnClose } = require('../../lib/shared/panel-host.ts');

test('a panel keeps the host two rows: its footer row and the transcript minimum', () => {
  assert.equal(PANEL_CHROME_ROWS, 2);
  // A short terminal: the reserve comes off the top, and the panel never asks for all of it.
  assert.equal(panelRowsFor(12, 24), 10);
  assert.equal(panelRowsFor(9, 24), 7);
  // A terminal tall enough for the panel's own cap: the cap decides, not the terminal.
  assert.equal(panelRowsFor(40, 24), 24);
  assert.equal(panelRowsFor(26, 24), 24);
  // A terminal shorter than the reserve still answers a usable, positive number of rows.
  assert.equal(panelRowsFor(2, 24), 1);
  // A host that cannot answer keeps the panel's cap: there is no layout to starve.
  assert.equal(panelRowsFor(undefined, 24), 24);
  assert.equal(panelRowsFor(Number.NaN, 24), 24);
});

test('closing a panel runs done first, then forces one full repaint', () => {
  const calls = [];
  const tui = { requestRender: (...args) => calls.push(args.length === 0 ? 'plain' : args[0]) };
  let closed = null;
  const close = repaintOnClose(tui, (value) => {
    calls.push('done');
    closed = value;
  });

  close({ kind: 'close' });

  assert.deepEqual(closed, { kind: 'close' }, 'the host is handed the value the panel chose');
  assert.deepEqual(calls, ['done', true], 'and only then the full repaint is asked for');
});

test('a host that cannot repaint, or a done that throws, never breaks the close path', () => {
  const calls = [];
  const brokenTui = { requestRender: () => { throw new Error('dead terminal'); } };
  let reached = false;
  const close = repaintOnClose(brokenTui, () => { calls.push('done'); });
  assert.doesNotThrow(() => close(null));
  assert.deepEqual(calls, ['done'], 'the close still ran');

  const tui = { requestRender: () => { reached = true; } };
  const throwing = repaintOnClose(tui, () => { throw new Error('host close threw'); });
  assert.throws(() => throwing(null), /host close threw/, 'a throwing done still propagates');
  assert.equal(reached, true, 'and the repaint is still scheduled');
});
