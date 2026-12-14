'use strict';
// The download panel's two host rules: the cancel key is resolved through the host's own
// keybindings (a terminal that encodes escape as a CSI-u sequence never matched the raw byte), and
// closing it asks the host for a full repaint so no cell of it survives in the footer.
const { test } = require('node:test');
const assert = require('node:assert');
const { cancelRequested, createDownloadPanel, progressLines } = require('../../lib/shared/download-panel.ts');

test('the cancel key is whatever the host binds to tui.select.cancel, and the raw bytes as fallback', () => {
  const csiu = '\u001b[27u';
  const keybindings = { matches: (data, action) => action === 'tui.select.cancel' && (data === csiu || data === '\u0003') };
  assert.equal(cancelRequested(keybindings, csiu), true, 'the sequence the host binds cancels');
  assert.equal(cancelRequested(keybindings, '\u001b'), true, 'the raw escape cancels too');
  assert.equal(cancelRequested(keybindings, '\u0003'), true, 'and ctrl+c');
  assert.equal(cancelRequested(keybindings, '\u001b[B'), false, 'a movement key does not');
  assert.equal(cancelRequested(null, '\u001b'), true, 'a host that answers no keybindings keeps the raw byte');
  const hostile = { matches: () => { throw new Error('matcher died'); } };
  assert.equal(cancelRequested(hostile, '\u001b'), true, 'a throwing matcher falls back to the raw byte');
});

test('closing the download panel runs done, then asks the host for a full repaint', () => {
  const calls = [];
  const ui = {
    custom(factory) {
      const component = factory({ requestRender: (...args) => calls.push(['render', args.length === 0 ? 'plain' : args[0]]) }, null, {}, (value) => calls.push(['done', value]));
      calls.push(['mounted', component.render(40).length]);
      return Promise.resolve(null);
    },
  };
  const panel = createDownloadPanel({ ui, initial: { phase: 'Downloading', component: 'Piper', item: 'a.guf', receivedBytes: 5, totalBytes: 10 } });
  panel.update({ receivedBytes: 10 });
  panel.close();

  assert.equal(calls[0][0], 'mounted');
  assert.ok(calls[0][1] > 0, 'the panel paints its framed rows');
  assert.deepEqual(calls[calls.length - 2], ['done', null], 'done closes it first');
  assert.deepEqual(calls[calls.length - 1], ['render', true], 'and then the full repaint is asked for');
});

test('a host without ui.custom gets the same facts as one status line', () => {
  const statuses = [];
  const ui = { setStatus: (_key, text) => statuses.push(text) };
  const panel = createDownloadPanel({
    ui,
    setStatus: (text) => ui.setStatus('download', text),
    initial: { phase: 'Downloading', component: 'Piper', item: 'archive.tar.gz', receivedBytes: 0, totalBytes: null },
  });
  panel.close();
  assert.deepEqual(statuses, ['Downloading Piper · archive.tar.gz']);
  assert.equal(progressLines({ phase: 'Downloading', component: 'Piper', item: 'x', receivedBytes: 5, totalBytes: 10 }, (n) => `${n} B`)[0], 'Downloading Piper · x');
});
