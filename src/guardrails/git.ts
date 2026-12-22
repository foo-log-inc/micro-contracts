/**
 * What git says changed: the one reading of it the guardrail checks share.
 */

import { execSync, spawnSync } from 'child_process';

/**
 * Run a git command, returning its output.
 *
 * Failures propagate: returning no files would report "nothing changed" when the
 * truth is that nothing could be inspected.
 */
function runGit(command: string): string {
  try {
    return execSync(command, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
  } catch (error) {
    throw new Error(
      `Cannot determine changed files (${command}): ` +
      (error instanceof Error ? error.message.split('\n')[0] : String(error))
    );
  }
}

/** The root of the repository, by its real path. */
export function gitRoot(): string {
  return runGit('git rev-parse --show-toplevel').trim();
}

/**
 * The files changed, named from the repository root: what HEAD adds to
 * `baseRef`, or without one everything not yet committed — staged, unstaged and
 * untracked alike — under `dir` when given.
 *
 * Against HEAD, not the index: `git diff` compares the worktree to the index, so
 * staging an edit hides it — which is exactly what a pre-commit run does before
 * invoking a check.
 *
 * A moved file is both the file removed and the file added: naming only the new
 * place would hide a change of the old one. Names are read NUL-separated (`-z`),
 * since git otherwise quotes and escapes one holding non-ASCII characters.
 */
export function changedFiles(baseRef?: string, dir?: string): string[] {
  const within = dir === undefined ? '' : ` -- "${dir}"`;
  const names = (command: string) => runGit(command + within).split('\0').filter(Boolean);
  const diff = 'git diff --name-only --no-renames -z';

  if (baseRef) return names(`${diff} ${baseRef}...HEAD`);
  return [...new Set([
    ...names(`${diff} HEAD`),
    ...names('git ls-files --others --exclude-standard --full-name -z'),
  ])];
}

/** 追跡済みのファイルは git check-ignore の結果に含まれない。 */
export function ignoredFiles(cwd: string, names: string[]): Set<string> {
  if (!names.length) return new Set();
  const input = names.join('\0') + '\0';
  const result = spawnSync('git', ['check-ignore', '-z', '--stdin'], {
    cwd, input, encoding: 'utf8', maxBuffer: Buffer.byteLength(input) + 4096,
  });
  // Git が利用できない場合も生成物を記録する。
  return new Set(result.status === 0 ? result.stdout.split('\0') : []);
}
