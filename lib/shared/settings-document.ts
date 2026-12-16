'use strict';
// The shared path plumbing of Pi's settings documents.
//
// Two slices of this package keep their own namespaced block inside Pi's settings documents, and
// the documents themselves live at the same two paths for both:
//
//   global    <agent dir>/settings.json   <agent dir> is PI_CODING_AGENT_DIR, else ~/.pi/agent
//   project   <cwd>/.pi/settings.json
//
// This module owns ONLY that mapping: the two document names, the agent directory, the working
// directory and the path of one document. Each slice keeps its own namespace, validation, error
// type and byte-preserving splice; sharing these helpers is what lets the video slice load without
// requiring the image slice at all.

const os = require('node:os');
const path = require('node:path');

const DOCUMENT_NAMES = Object.freeze(['global', 'project']);

function agentDirectory(env) {
  const configured = env && typeof env.PI_CODING_AGENT_DIR === 'string' ? env.PI_CODING_AGENT_DIR.trim() : '';
  return configured.length > 0 ? configured : path.join(os.homedir(), '.pi', 'agent');
}

function workingDirectory(ctx) {
  const cwd = ctx && typeof ctx.cwd === 'string' ? ctx.cwd.trim() : '';
  return cwd.length > 0 ? cwd : process.cwd();
}

// `invalidDocumentError` lets each slice throw its own refusal type with its own fixed sentence;
// a caller that supplies none still gets a refusal rather than a guessed path.
function documentPath({ document = 'global', ctx, env, invalidDocumentError }: {
  document?: string;
  ctx?: any;
  env?: any;
  invalidDocumentError?: (code: string) => Error;
} = {}) {
  if (!DOCUMENT_NAMES.includes(document)) {
    if (typeof invalidDocumentError === 'function') throw invalidDocumentError('invalid_document');
    throw new Error('The settings document target must be `global` or `project`.');
  }
  if (document === 'global') return path.join(agentDirectory(env), 'settings.json');
  return path.join(workingDirectory(ctx), '.pi', 'settings.json');
}

module.exports = {
  DOCUMENT_NAMES,
  agentDirectory,
  documentPath,
  workingDirectory,
};
