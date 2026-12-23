/**
 * Config shape tests
 *
 * A config key that is mistyped or no longer supported must fail loudly:
 * silently ignoring it (as `server.template` was) looks like it was honored.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { loadConfig } from '../src/generator/index.js';
import { resolveModuleConfig, validateConfigKeys } from '../src/types.js';
import { lintSpec } from '../src/generator/linter.js';
import { loadGuardrailsConfig, DEFAULT_GUARDRAILS } from '../src/guardrails/config.js';
import type { OpenAPISpec } from '../src/types.js';

// @verifies FR-213
describe('resolveModuleConfig', () => {
  it('puts the shared overlays of defaults before those of the module, each in its order', () => {
    const resolved = resolveModuleConfig(
      'bff',
      { openapi: 'openapi/bff.yaml', overlays: ['module-b.yaml', 'module-a.yaml'] },
      { overlays: { shared: ['shared-b.yaml', 'shared-a.yaml'] } },
    );
    expect(resolved.overlays).toEqual(['shared-b.yaml', 'shared-a.yaml', 'module-b.yaml', 'module-a.yaml']);
  });
});

describe('validateConfigKeys', () => {
  it('accepts the documented config surface', () => {
    expect(() => validateConfigKeys({
      defaults: {
        contract: { output: 'contracts/{module}', serviceTemplate: 't.hbs' },
        contractPublic: { output: 'contracts-published/{module}' },
        server: { output: 'server/routes.ts', template: 's.hbs', servicesPath: 'fastify.services.{module}' },
        frontend: { output: 'frontend/{module}', template: 'f.hbs', client: 'api.ts', service: 'svc.ts' },
        outputs: { routes: { output: 'a.ts', template: 'b.hbs', config: { servicesPath: 'x' } } },
        overlays: { shared: ['o.yaml'], collision: 'error' },
      },
      modules: {
        bff: {
          openapi: 'openapi/bff.yaml',
          screen: false,
          server: { template: 's.hbs', output: 'o.ts', enabled: true },
          outputs: { routes: { enabled: false } },
          overlays: ['x.yaml'],
          dependsOn: ['core.User.getUsers'],
        },
      },
    })).not.toThrow();
  });

  // @verifies FR-401
  it('rejects an unknown module key', () => {
    expect(() => validateConfigKeys({
      modules: { bff: { openapi: 'a.yaml', serverr: { template: 't.hbs' } } },
    })).toThrow(/modules\.bff\.serverr/);
  });

  it('rejects an unknown nested key', () => {
    expect(() => validateConfigKeys({
      modules: { bff: { openapi: 'a.yaml', server: { tempalte: 't.hbs' } } },
    })).toThrow(/modules\.bff\.server\.tempalte/);
  });

  it('reports every unknown key at once', () => {
    try {
      validateConfigKeys({
        defaults: { contract: { outputt: 'x' } },
        modules: { bff: { openapi: 'a.yaml', frontendd: {} } },
      });
      throw new Error('expected validateConfigKeys to throw');
    } catch (error) {
      const message = (error as Error).message;
      expect(message).toContain('defaults.contract.outputt');
      expect(message).toContain('modules.bff.frontendd');
    }
  });

  // @verifies FR-401
  it('points removed keys at their replacement', () => {
    expect(() => validateConfigKeys({
      defaults: { templates: { server: 't.hbs' } },
      modules: {},
    })).toThrow(/defaults\.templates \(use defaults\.server\.template/);

    expect(() => validateConfigKeys({
      modules: { bff: { openapi: 'a.yaml', server: { routes: 'routes.generated.ts' } } },
    })).toThrow(/server\.routes \(the file name is part of server\.output/);
  });

  it('rejects settings that no longer do anything', () => {
    // Accepting a key that nothing consumes is how "configured but ignored" got
    // into #48 in the first place.
    expect(() => validateConfigKeys({
      defaults: { docs: { enabled: false } },
      modules: {},
    })).toThrow(/defaults\.docs \(documentation generation was removed/);

    expect(() => validateConfigKeys({
      modules: { bff: { openapi: 'a.yaml', spectral: 'spectral.yaml' } },
    })).toThrow(/spectral/);

    expect(() => validateConfigKeys({
      defaults: { sharedModuleName: 'shared' },
      modules: {},
    })).toThrow(/sharedModuleName \(never had an effect/);

    expect(() => validateConfigKeys({
      spec: { root: 'spec' },
      modules: {},
    })).toThrow(/spec \(never had an effect/);
  });

  it('does not constrain keys of freeform template config', () => {
    expect(() => validateConfigKeys({
      modules: {
        bff: {
          openapi: 'a.yaml',
          outputs: { routes: { output: 'a.ts', template: 'b.hbs', config: { anything: { nested: true } } } },
        },
      },
    })).not.toThrow();
  });
});

describe('loadConfig', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'config-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('rejects a config file with an unknown key', () => {
    const configPath = path.join(tmpDir, 'micro-contracts.config.yaml');
    fs.writeFileSync(configPath, `
modules:
  bff:
    openapi: openapi/bff.yaml
    server:
      tempalte: templates/routes.hbs
`);

    expect(() => loadConfig(configPath)).toThrow(/modules\.bff\.server\.tempalte/);
  });
});

describe('resolveModuleConfig', () => {
  it('resolves server.template from the module, then defaults', () => {
    expect(resolveModuleConfig('bff', { openapi: 'a.yaml', server: { template: 'module.hbs' } }, {
      server: { template: 'defaults.hbs' },
    }).server?.template).toBe('module.hbs');

    expect(resolveModuleConfig('bff', { openapi: 'a.yaml' }, {
      server: { template: 'defaults.hbs' },
    }).server?.template).toBe('defaults.hbs');
  });

  it('leaves legacy sections unresolved when undeclared', () => {
    const resolved = resolveModuleConfig('bff', { openapi: 'a.yaml' }, {});
    expect(resolved.server).toBeNull();
    expect(resolved.frontend).toBeNull();
  });

  it('honors enabled: false for a declared section', () => {
    const resolved = resolveModuleConfig('bff', { openapi: 'a.yaml', server: { enabled: false } }, {
      server: { template: 's.hbs', output: 'o.ts' },
    });
    expect(resolved.server).toBeNull();
  });

  it('defaults server.output to a routes file path', () => {
    const resolved = resolveModuleConfig('bff', { openapi: 'a.yaml', server: { template: 's.hbs' } }, {});
    expect(resolved.server?.output).toBe('server/src/bff/routes.generated.ts');
  });

  it('rejects an output entry that resolves without a template', () => {
    expect(() => resolveModuleConfig('bff', { openapi: 'a.yaml' }, {
      outputs: { routes: { output: 'routes.ts' } as never },
    })).toThrow(/outputs\.routes for module 'bff' is missing template/);
  });
});

describe('設定の継承', () => {
  it('モジュールの節と値が空か未指定なら defaults の値を使う', () => {
    const defaults = {
      contract: { output: 'c/{module}', serviceTemplate: 's.hbs' },
      outputs: { a: { output: 'o/{Module}', template: 't.hbs', overwrite: false } },
    };
    for (const empty of [null, undefined]) {
      const resolved = resolveModuleConfig('bff', {
        openapi: 'a.yaml',
        contract: empty as never,
        outputs: { a: { output: empty as never, overwrite: empty as never } },
      }, defaults);
      expect(resolved.contractOutput).toBe('c/bff');
      expect(resolved.serviceTemplate).toBe('s.hbs');
      expect(resolved.outputs).toMatchObject([{ output: 'o/Bff', template: 't.hbs', overwrite: false }]);
    }
  });

  it('テンプレートの config の値をそのまま渡し、浅く重ねる', () => {
    const since = new Date(0);
    const resolved = resolveModuleConfig('bff', {
      openapi: 'a.yaml',
      outputs: { a: { config: { list: { $replace: [1] } } } },
    }, { outputs: { a: { output: 'o', template: 't', config: { since, list: { kept: true } } } } });
    expect(resolved.outputs[0].config).toEqual({ since, list: { $replace: [1] } });
  });

  it('空の server の指定は拒否する', () => {
    expect(() => resolveModuleConfig('bff', { openapi: 'a.yaml' }, {
      outputs: { a: { output: 'o', template: 't', server: null as never } },
    })).toThrow('outputs.a.server requires static and a rust preset');
  });

  it('文字列でないパスは誤りにする', () => {
    expect(() => resolveModuleConfig('bff', { openapi: 'a.yaml', server: { servicesPath: 1 as never } }))
      .toThrow(TypeError);
  });

  it('JSON で表せない値があっても、定義の無いキーを書いた順に報告する', () => {
    expect(() => validateConfigKeys({
      modules: { bff: { zz: 1, outputs: { a: { config: { since: new Date(0) }, yy: Number.NaN } } } },
      aa: new Date(0),
    })).toThrow(/modules\.bff\.zz\n  - modules\.bff\.outputs\.a\.yy\n  - aa$/);
  });
});

describe('guardrails の設定の読み込み', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'guardrails-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  function load(text: string) {
    const file = path.join(tmpDir, 'custom.yaml');
    fs.writeFileSync(file, text);
    return loadGuardrailsConfig(file);
  }

  it('値の無い節は既定値を使い、保護の一覧に設定ファイル自身を加える', () => {
    const config = load('allowed: [a]\nprotected:\nsince: 2020-01-01\n');
    expect(config.allowed).toEqual(['a']);
    expect(config.protected).toEqual([...DEFAULT_GUARDRAILS.protected, 'micro-contracts.guardrails.yaml',
      'micro-contracts.guardrails.yml', 'guardrails.yaml', 'guardrails.yml', 'custom.yaml']);
    expect(config.generated).toEqual(DEFAULT_GUARDRAILS.generated);
  });

  it('列の文書は全ての節に既定値を使う', () => {
    expect(load('[a]').allowed).toEqual(DEFAULT_GUARDRAILS.allowed);
  });

  it('object でない文書は拒否する', () => {
    for (const text of ['', 'x', '1']) expect(() => load(text)).toThrow('Invalid guardrails config');
  });
});

describe('x-private guardrail', () => {
  /** Public endpoint whose response reaches PrivateThing through `link`. */
  function specLinkedBy(link: (ref: { $ref: string }) => Record<string, unknown>): OpenAPISpec {
    return {
      openapi: '3.0.3',
      info: { title: 'T', version: '1.0.0' },
      paths: {
        '/public': {
          get: {
            operationId: 'getPublic',
            'x-micro-contracts-service': 'Public',
            'x-micro-contracts-method': 'get',
            'x-micro-contracts-published': true,
            responses: {
              '200': {
                description: 'ok',
                content: { 'application/json': { schema: { $ref: '#/components/schemas/Wrapper' } } },
              },
            },
          },
        },
      },
      components: {
        schemas: {
          Wrapper: { type: 'object', ...link({ $ref: '#/components/schemas/PrivateThing' }) },
          PrivateThing: {
            type: 'object',
            'x-private': true,
            properties: { internalToken: { type: 'string' } },
          },
        },
      },
    } as unknown as OpenAPISpec;
  }

  // Every way a schema can reach another one must be seen by the guardrail:
  // additionalProperties was reachable for the published-contract filter but
  // invisible to the x-private check, so private data shipped.
  const links: Array<[string, (ref: { $ref: string }) => Record<string, unknown>]> = [
    ['properties', ref => ({ properties: { thing: ref } })],
    ['array items', ref => ({ properties: { things: { type: 'array', items: ref } } })],
    ['additionalProperties', ref => ({ additionalProperties: ref })],
    ['allOf', ref => ({ allOf: [ref] })],
    ['oneOf', ref => ({ properties: { thing: { oneOf: [ref] } } })],
    ['anyOf', ref => ({ properties: { thing: { anyOf: [ref] } } })],
  ];

  for (const [label, link] of links) {
    it(`detects a private schema reached through ${label}`, () => {
      const result = lintSpec(specLinkedBy(link));

      expect(result.errors.map(e => e.code)).toContain('PUBLIC_ENDPOINT_PRIVATE_RESPONSE');
      expect(result.valid).toBe(false);
    });
  }
});

describe('public surface reachability', () => {
  function spec(extra: Record<string, unknown>): OpenAPISpec {
    return {
      openapi: '3.0.3',
      info: { title: 'T', version: '1.0.0' },
      paths: {
        '/public': {
          post: {
            operationId: 'postPublic',
            'x-micro-contracts-service': 'Public',
            'x-micro-contracts-method': 'post',
            'x-micro-contracts-published': true,
            responses: { '200': { description: 'ok' } },
            ...extra,
          },
        },
      },
      components: {
        schemas: {
          Secret: { type: 'object', 'x-private': true, properties: { token: { type: 'string' } } },
        },
        requestBodies: {
          SecretBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Secret' } } } },
        },
        parameters: {
          SecretParam: { name: 'q', in: 'query', schema: { $ref: '#/components/schemas/Secret' } },
        },
      },
    } as unknown as OpenAPISpec;
  }

  // @verifies FR-301
  it('detects a private schema behind a $ref request body', () => {
    const result = lintSpec(spec({ requestBody: { $ref: '#/components/requestBodies/SecretBody' } }));

    expect(result.errors.map(e => e.code)).toContain('PUBLIC_ENDPOINT_PRIVATE_REQUEST');
  });

  it('detects a private schema behind a non-2xx response', () => {
    const result = lintSpec(spec({
      responses: {
        '200': { description: 'ok' },
        '500': { description: 'err', content: { 'application/json': { schema: { $ref: '#/components/schemas/Secret' } } } },
      },
    }));

    // An error response ships in the published contract like any other.
    expect(result.errors.map(e => e.code)).toContain('PUBLIC_ENDPOINT_PRIVATE_RESPONSE');
  });

  it('detects a private schema behind a $ref parameter', () => {
    const result = lintSpec(spec({ parameters: [{ $ref: '#/components/parameters/SecretParam' }] }));

    expect(result.errors.map(e => e.code)).toContain('PUBLIC_ENDPOINT_PRIVATE_PARAMETER');
  });

  it('accepts a public endpoint that reaches nothing private', () => {
    const clean = spec({});
    (clean.components as Record<string, unknown>).schemas = {
      Fine: { type: 'object', properties: { id: { type: 'string' } } },
    };
    delete (clean.components as Record<string, unknown>).requestBodies;
    delete (clean.components as Record<string, unknown>).parameters;

    expect(lintSpec(clean).errors).toHaveLength(0);
  });
});

describe('non-exportable guardrail', () => {
  function specWith(schemaExtra: Record<string, unknown>, opExtra: Record<string, unknown> = {}): OpenAPISpec {
    return {
      openapi: '3.0.3',
      info: { title: 'T', version: '1.0.0' },
      paths: {
        '/public': {
          get: {
            operationId: 'getPublic',
            'x-micro-contracts-service': 'Public',
            'x-micro-contracts-method': 'get',
            'x-micro-contracts-published': true,
            responses: {
              '200': {
                description: 'ok',
                content: { 'application/json': { schema: { $ref: '#/components/schemas/Thing' } } },
              },
            },
            ...opExtra,
          },
        },
      },
      components: {
        schemas: { Thing: { type: 'object', properties: { id: { type: 'string' } }, ...schemaExtra } },
      },
    } as unknown as OpenAPISpec;
  }

  // @verifies FR-301
  it('rejects a non-exportable schema reachable from a published endpoint', () => {
    const result = lintSpec(specWith({ 'x-micro-contracts-non-exportable': true }));

    expect(result.errors.map(e => e.code)).toContain('PUBLIC_ENDPOINT_NON_EXPORTABLE');
    expect(result.valid).toBe(false);
  });

  it('rejects an operation that is both published and non-exportable', () => {
    const result = lintSpec(specWith({}, { 'x-micro-contracts-non-exportable': true }));

    expect(result.errors.map(e => e.code)).toContain('PUBLIC_ENDPOINT_NON_EXPORTABLE');
  });

  it('accepts a non-exportable schema that no published endpoint reaches', () => {
    const spec = specWith({});
    (spec.components!.schemas as Record<string, unknown>).InternalOnly = {
      type: 'object',
      'x-micro-contracts-non-exportable': true,
      properties: { internalId: { type: 'string' } },
    };

    expect(lintSpec(spec).errors).toHaveLength(0);
  });
});

describe('lintSpec identifier rules', () => {
  function specWith(extensions: Record<string, string>): OpenAPISpec {
    return {
      openapi: '3.0.3',
      info: { title: 'T', version: '1.0.0' },
      paths: {
        '/items': {
          get: {
            operationId: 'getItems',
            ...extensions,
            responses: { '200': { description: 'ok' } },
          },
        },
      },
    } as unknown as OpenAPISpec;
  }

  // @verifies FR-201
  it('rejects extension values that are not valid TypeScript identifiers', () => {
    const result = lintSpec(specWith({
      'x-micro-contracts-service': 'Item-Service',
      'x-micro-contracts-method': 'get items',
    }));

    expect(result.valid).toBe(false);
    expect(result.errors.map(e => e.code)).toEqual(
      expect.arrayContaining(['INVALID_X_SERVICE', 'INVALID_X_METHOD'])
    );
  });

  it('accepts identifier-shaped extension values', () => {
    const result = lintSpec(specWith({
      'x-micro-contracts-service': 'Item',
      'x-micro-contracts-method': 'getItems',
    }));

    expect(result.errors).toHaveLength(0);
  });
});
