'use strict';
// The three directories of a video production, decided in ONE place.
//
//   workspaceRoot  <project>/.pi/video                  the seven artifacts, renders/ and publish/ of each slug
//   cacheRoot      <agentDir>/video/cache               fetched and generated media, by SHA-256
//   installRoot    <agentDir>/video/models              the installed local voice and its binary
//
// The project keeps what the person edits and ships; the agent dir keeps what is heavy and can be
// fetched again. The agent dir is the shared one `lib/shared/settings-document.ts` owns:
// `PI_CODING_AGENT_DIR`, else `~/.pi/agent`, so both slices agree without requiring each other.

const path = require('node:path');

const { WorkspaceError } = require('./errors.ts');
const { agentDirectory } = require('../shared/settings-document.ts');

const MESSAGES = Object.freeze({
  cwd_invalid: 'The video roots need the absolute directory of the open project.',
});

type VideoRoots = Readonly<{ workspaceRoot: string; cacheRoot: string; installRoot: string }>;

function videoRoots({ ctx, env = process.env }: { ctx?: { cwd?: string }; env?: NodeJS.ProcessEnv } = {}): VideoRoots {
  const cwd = ctx !== null && typeof ctx === 'object' ? ctx.cwd : undefined;
  if (typeof cwd !== 'string' || !path.isAbsolute(cwd)) throw new WorkspaceError('cwd_invalid', MESSAGES.cwd_invalid);
  const agentDir = agentDirectory(env);
  return Object.freeze({
    workspaceRoot: path.join(cwd, '.pi', 'video'),
    cacheRoot: path.join(agentDir, 'video', 'cache'),
    installRoot: path.join(agentDir, 'video', 'models'),
  });
}

module.exports = {
  MESSAGES,
  videoRoots,
};
