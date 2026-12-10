/**
 * Generates the Behaviors of the Contracts (contracts/) into src/generated/behaviors/, so that a run executes them
 * without `typescript` and without the generator of behavior-contracts (src/ssot/ passes them as
 * `RuntimeOptions.behaviors`).
 *
 * Usage: tsx scripts/compile-behaviors.ts [--check]
 *   (no option)  write src/generated/behaviors/
 *   --check      write nothing; exit 1 when a file differs from what the Contracts generate, is missing, or is no longer generated
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileBehaviors, directorySource, parseYaml, type Config } from 'ssot-contracts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const out = 'src/generated/behaviors';

// The bindings of contracts/ssot.config.yaml: the members that they add to the Instances (`members`) are members of
// `self` and of the referenced values of the Behaviors, and a part of the summary of their inputs, as in a run.
const configFile = join(root, 'contracts', 'ssot.config.yaml');
const [config] = parseYaml(readFileSync(configFile, 'utf8'), configFile) as [Config];
// documents.js: the Contracts, the definitions they share, contracts/ssot.config.yaml and the Renderer Contracts parsed at
// build time, with the resolutions of the Contracts and the precompiled templates (src/ssot/source.ts mounts them, so that
// a run neither parses them nor resolves the Contracts again).
const { files } = await compileBehaviors(directorySource(root, { config }), {
  out,
  check,
  validators: true,
  documents: true,
  embed: ['contracts/ssot.config.yaml', 'renderers/*.yaml'],
});

const drift = files.filter((f) => f.status === 'drift');
if (check) {
  if (drift.length > 0) {
    process.stderr.write(`${out}/ is out of date (${drift.map((f) => f.path).join(', ')}). Run: npm run compile:behaviors\n`);
    process.exit(1);
  }
  process.stdout.write(`${files.length} files of ${out}/ match the Contracts\n`);
} else {
  process.stdout.write(`${files.filter((f) => f.status === 'written').length} of ${files.length} files of ${out}/ written\n`);
}
