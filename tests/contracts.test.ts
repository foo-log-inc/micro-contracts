/**
 * The Contracts of contracts/ and the documents of a project.
 *
 * test/fixtures/contracts/acceptance.json records, for every document of the inputs of the CLI baseline
 * (test/fixtures/cli-baseline: the project configurations, the guardrails configurations, the overlays they name and
 * the OpenAPI documents of their modules and of the lint runs), whether the loaders before the Contracts accepted it:
 * `accepted` (loadConfig of a multi-module configuration, loadGuardrailsConfig, the checks of the actions of
 * processOverlays, loadOpenAPISpec), `rejected` for its structure (an unknown or removed configuration key, a
 * guardrails configuration that is not a mapping, an unsupported action key or an injected x-micro-contracts-*
 * extension of an overlay), or `other` (rejected for what the Contracts do not describe: the legacy format, the format
 * of the file, a $ref). It was recorded once with the loaders of 7edd658.
 */

import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { parseYaml } from 'ssot-contracts';
import { CONTRACTS } from '../src/generated/contracts/index.js';
import { resolveContract, readDocuments, validateDocument, type DocumentKind } from '../src/ssot/index.js';

const REPO_ROOT = path.resolve(__dirname, '..');

interface Recorded {
  kind: DocumentKind;
  /** Relative to the repository root */
  file: string;
  screen?: boolean;
  current: 'accepted' | 'rejected' | 'other';
  reason?: string;
}

const RECORDED = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, 'test', 'fixtures', 'contracts', 'acceptance.json'), 'utf-8'),
) as Recorded[];

/** The Contracts of contracts/, by id: every *.contract.yaml file declares one. */
const CONTRACT_IDS = Object.entries(CONTRACTS)
  .filter(([file]) => file.endsWith('.contract.yaml'))
  .map(([file, text]) => (parseYaml(text, file)[0] as { id: string }).id);

describe('Contracts', () => {
  it('every contract resolves', () => {
    expect(CONTRACT_IDS.sort()).toEqual([
      'foo.log.contracts.micro.component',
      'foo.log.contracts.micro.config',
      'foo.log.contracts.micro.guardrails',
      'foo.log.contracts.micro.lint',
      'foo.log.contracts.micro.members',
      'foo.log.contracts.micro.module',
      'foo.log.contracts.micro.module-dependencies',
      'foo.log.contracts.micro.node',
      'foo.log.contracts.micro.openapi',
      'foo.log.contracts.micro.operation',
      'foo.log.contracts.micro.output',
      'foo.log.contracts.micro.overlay',
      'foo.log.contracts.micro.reach',
      'foo.log.contracts.micro.screen-operation',
      'foo.log.contracts.micro.service-lint',
      'foo.log.contracts.micro.template',
    ]);
    for (const id of CONTRACT_IDS) {
      expect(resolveContract(id).id).toBe(id);
    }

    // contracts/ssot.config.yaml binds every Contract.
    const [config] = parseYaml(CONTRACTS['contracts/ssot.config.yaml']!, 'contracts/ssot.config.yaml') as [
      { instances: { contract: string }[] },
    ];
    const bound = new Set(config.instances.map((b) => b.contract.split('@')[0]));
    // A screen module binds its operations to foo.log.contracts.micro.screen-operation instead of foo.log.contracts.micro.operation, and its lint to
    // foo.log.contracts.micro.lint instead of foo.log.contracts.micro.service-lint (src/ssot/config.ts).
    bound.add('foo.log.contracts.micro.screen-operation');
    bound.add('foo.log.contracts.micro.lint');
    expect([...bound].sort()).toEqual([...CONTRACT_IDS].sort());
  });

  it('the Contracts accept what the current loaders accept', async () => {
    const counts: Record<string, number> = {};
    const mismatches: string[] = [];

    for (const recorded of RECORDED) {
      const file = path.join(REPO_ROOT, recorded.file);
      const options = { screen: recorded.screen === true };
      counts[`${recorded.kind}:${recorded.current}`] = (counts[`${recorded.kind}:${recorded.current}`] ?? 0) + 1;
      if (recorded.current === 'other') continue;

      let errors: string[];
      try {
        readDocuments(recorded.kind, { file }, options);
        // An invariant of a module (foo.log.contracts.micro.module: an output that names no file or no template, after the defaults
        // it inherits) is checked when the module is resolved (resolveModuleConfig), as before: not when a
        // configuration is loaded.
        errors = (await validateDocument(recorded.kind, { file }, options))
          .filter((v) => v.severity === 'error' && !(v.kind === 'invariant' && v.contract === 'foo.log.contracts.micro.module@1.0.0'))
          .map((v) => `${v.contract} ${v.path ?? ''}: ${v.reason}`);
      } catch (error) {
        // A document that ssot-contracts cannot read as an Instance (one that is not a mapping) is rejected.
        errors = [`unreadable: ${error instanceof Error ? error.message : String(error)}`];
      }

      if (recorded.current === 'accepted' && errors.length > 0) {
        mismatches.push(`${recorded.kind} ${recorded.file}: accepted before, the Contracts report ${errors.join('; ')}`);
      }
      if (recorded.current === 'rejected' && errors.length === 0) {
        mismatches.push(`${recorded.kind} ${recorded.file}: rejected before (${recorded.reason}), the Contracts report nothing`);
      }
    }

    expect(mismatches).toEqual([]);
    // Every kind is compared, both ways where the inputs have a structural rejection.
    expect(counts).toMatchObject({
      'config:accepted': expect.any(Number),
      'config:rejected': expect.any(Number),
      'guardrails:accepted': expect.any(Number),
      'guardrails:rejected': expect.any(Number),
      'overlay:accepted': expect.any(Number),
      'overlay:rejected': expect.any(Number),
      'openapi:accepted': expect.any(Number),
    });
    console.log(`documents compared: ${JSON.stringify(counts)}`);
  });
});

/**
 * docs/lint-rules-mapping.md names, for every place the lint reports a code (test/fixtures/cli-baseline/coverage.json:
 * the 23 places of the 21 codes of the lint before the Contracts), the invariant of the Contract that reports it.
 */
describe('Lint rules', () => {
  it('every lint rule has its Contract rule', () => {
    const decode = (text: string) => text.replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    const rows = fs
      .readFileSync(path.join(REPO_ROOT, 'docs', 'lint-rules-mapping.md'), 'utf-8')
      .split('\n')
      .filter((line) => /^\| [A-Z_]+ \|/.test(line))
      .map((line) => {
        const [code, message, contract, invariant, severity] = line.split(' | ').map((cell) => decode(cell.replace(/^\| | \|$/g, '')));
        return { code: code!, message: message!, contract: contract!, invariant: invariant!, severity: severity! };
      });
    const coverage = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, 'test', 'fixtures', 'cli-baseline', 'coverage.json'), 'utf-8'),
    ) as { lintSites: { code: string; pattern: string }[] };

    // One row for each place, in the order of the places.
    expect(rows).toHaveLength(23);
    expect(new Set(rows.map((r) => r.code)).size).toBe(21);
    const unmatched = coverage.lintSites.filter(
      // A placeholder of the message (<name>, <index>) stands for any value: an index is a number.
      (site) => !rows.some((r) => r.code === site.code && new RegExp(site.pattern).test(`[${r.code}] ${r.message.replace(/<[^>]+>/g, '0')}`)),
    );
    expect(unmatched.map((site) => `${site.code} ${site.pattern}`)).toEqual([]);

    // The invariant exists in the Contract, with the code and the severity of the row.
    const declared = new Map(
      Object.entries(CONTRACTS)
        .filter(([file]) => file.endsWith('.contract.yaml'))
        .map(([file, text]) => parseYaml(text, file)[0] as { id: string; behaviors?: Record<string, { code?: string }> })
        .map((contract) => [contract.id, contract.behaviors ?? {}] as const),
    );
    const missing: string[] = [];
    for (const row of rows) {
      const behavior = resolveContract(row.contract).behaviors.find((b) => b.name === row.invariant);
      const definedIn = behavior?.definedIn.id.split('@')[0] ?? '';
      const code = declared.get(definedIn)?.[row.invariant]?.code;
      if (behavior?.kind !== 'invariant' || code !== row.code || (behavior.severity ?? 'error') !== row.severity) {
        missing.push(`${row.code}: ${row.contract} ${row.invariant} (${behavior?.kind ?? 'absent'}, code ${code}, severity ${behavior?.severity})`);
      }
    }
    expect(missing).toEqual([]);
  });
});
