/**
 * Bundle tests
 *
 * The published CLI is the bundle (the command dist/micro-contracts.bundle.mjs and
 * the CLI it loads, dist/bundle/), and it only ever runs from
 * node_modules/micro-contracts/dist/. These tests execute it from exactly that
 * layout: relative runtime lookups that happen to resolve inside this monorepo
 * (or a syntax error masked by minification) fail here instead of on install.
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync } from 'child_process';
import { createRequire } from 'module';

// Each test builds the bundle with esbuild before running it.
// Real work, not a hang: the default 30s trips on a loaded machine.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 180_000 });


const REPO_ROOT = path.resolve(__dirname, '..');
const BUNDLE = path.join(REPO_ROOT, 'dist/micro-contracts.bundle.mjs');
const PKG_VERSION = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf-8')
).version as string;

function buildBundle(minify: boolean): void {
  execFileSync(
    process.execPath,
    ['esbuild.bundle.mjs', ...(minify ? ['--minify'] : [])],
    { cwd: REPO_ROOT, stdio: 'pipe' }
  );
}

describe('published bundle', () => {
  let installDir: string;
  let packageDir: string;

  beforeAll(() => {
    // node_modules/micro-contracts/dist/<bundle>: the depth the bundle ships at.
    installDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bundle-test-'));
    packageDir = path.join(installDir, 'node_modules', 'micro-contracts');
    fs.mkdirSync(path.join(packageDir, 'dist'), { recursive: true });
    fs.copyFileSync(
      path.join(REPO_ROOT, 'package.json'),
      path.join(packageDir, 'package.json')
    );
  });

  afterAll(() => {
    fs.rmSync(installDir, { recursive: true, force: true });
  });

  function runInstalledBundle(): string {
    const installedBundle = path.join(packageDir, 'dist', 'micro-contracts.bundle.mjs');
    fs.copyFileSync(BUNDLE, installedBundle);
    fs.rmSync(path.join(packageDir, 'dist', 'bundle'), { recursive: true, force: true });
    fs.cpSync(path.join(REPO_ROOT, 'dist', 'bundle'), path.join(packageDir, 'dist', 'bundle'), { recursive: true });
    return execFileSync(process.execPath, [installedBundle, '--version'], {
      cwd: installDir,
      encoding: 'utf-8',
      stdio: 'pipe',
    }).trim();
  }

  it('reports its version when run from an install layout (unminified)', () => {
    buildBundle(false);
    expect(runInstalledBundle()).toBe(PKG_VERSION);
  });

  it('reports its version when run from an install layout (minified)', () => {
    buildBundle(true);
    expect(runInstalledBundle()).toBe(PKG_VERSION);
  });

  // The bundle carries the Contracts and their Behaviors generated beforehand (src/generated/), so a run reads no
  // file of the package and needs neither typescript nor the generator of behavior-contracts.
  it('lints the example from an install layout without typescript', () => {
    buildBundle(true);
    expect(runInstalledBundle()).toBe(PKG_VERSION);
    const installedBundle = path.join(packageDir, 'dist', 'micro-contracts.bundle.mjs');
    expect(() => createRequire(installedBundle).resolve('typescript')).toThrow();

    const output = execFileSync(process.execPath, [installedBundle, 'lint', 'spec/core/openapi/core.yaml'], {
      cwd: path.join(REPO_ROOT, 'examples'),
      encoding: 'utf-8',
      stdio: 'pipe',
    });
    expect(output).toContain('Lint passed');
  });
});
