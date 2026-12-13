'use strict';
// The one reader of "how wide is this line really": SGR colour sequences and OSC 8 hyperlinks carry no
// width, so a panel that measures a painted line without dropping them reports a column the terminal
// never draws.
//
// This module is its own copy of the two patterns `lib/odd/odd-markdown.ts` carried, because the
// image picker is the only generation module that measures painted text and dragging the ODD document
// renderer along for two `replace` calls would be a dependency this package does not have.
function stripAnsi(value: any): string {
  return String(value).replace(/\x1b\[[0-9;]*m/g, '').replace(/\x1b\]8;;.*?\x07/g, '');
}

module.exports = { stripAnsi };
