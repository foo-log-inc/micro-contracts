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
import type { OpenAPISpec } from '../src/types.js';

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

  it('reads the files of a module relative to the config file, from any working directory', () => {
    // A config in another directory (passed with --config): generate, deps and lint read the same files.
    const configPath = path.join(tmpDir, 'conf', 'micro-contracts.config.yaml');
    fs.mkdirSync(path.join(tmpDir, 'conf', 'openapi'), { recursive: true });
    fs.writeFileSync(configPath, `
defaults:
  overlays:
    shared: [overlays/shared.yaml, ${path.join(tmpDir, 'abs.yaml')}]
modules:
  core:
    openapi: openapi/core.yaml
    overlays: [overlays/core.yaml]
`);

    const config = loadConfig(configPath) as { defaults: { overlays: { shared: string[] } }; modules: Record<string, { openapi: string; overlays: string[] }> };

    const conf = path.join(tmpDir, 'conf');
    expect(path.resolve(config.modules.core.openapi)).toBe(path.join(conf, 'openapi/core.yaml'));
    expect(config.modules.core.overlays.map((file) => path.resolve(file))).toEqual([path.join(conf, 'overlays/core.yaml')]);
    expect(config.defaults.overlays.shared.map((file) => path.resolve(file))).toEqual([
      path.join(conf, 'overlays/shared.yaml'),
      path.join(tmpDir, 'abs.yaml'),
    ]);
  });
});

describe('resolveModuleConfig', () => {
  it('resolves server.template from the module, then defaults', async () => {
    expect((await resolveModuleConfig('bff', { openapi: 'a.yaml', server: { template: 'module.hbs' } }, {
      server: { template: 'defaults.hbs' },
    })).server?.template).toBe('module.hbs');

    expect((await resolveModuleConfig('bff', { openapi: 'a.yaml' }, {
      server: { template: 'defaults.hbs' },
    })).server?.template).toBe('defaults.hbs');
  });

  it('leaves legacy sections unresolved when undeclared', async () => {
    const resolved = await resolveModuleConfig('bff', { openapi: 'a.yaml' }, {});
    expect(resolved.server).toBeNull();
    expect(resolved.frontend).toBeNull();
  });

  it('honors enabled: false for a declared section', async () => {
    const resolved = await resolveModuleConfig('bff', { openapi: 'a.yaml', server: { enabled: false } }, {
      server: { template: 's.hbs', output: 'o.ts' },
    });
    expect(resolved.server).toBeNull();
  });

  it('defaults server.output to a routes file path', async () => {
    const resolved = await resolveModuleConfig('bff', { openapi: 'a.yaml', server: { template: 's.hbs' } }, {});
    expect(resolved.server?.output).toBe('server/src/bff/routes.generated.ts');
  });

  it('rejects an output entry that resolves without a template', async () => {
    await expect(resolveModuleConfig('bff', { openapi: 'a.yaml' }, {
      outputs: { routes: { output: 'routes.ts' } as never },
    })).rejects.toThrow(/outputs\.routes for module 'bff' is missing template/);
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
    it(`detects a private schema reached through ${label}`, async () => {
      const result = await lintSpec(specLinkedBy(link));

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

  it('detects a private schema behind a $ref request body', async () => {
    const result = await lintSpec(spec({ requestBody: { $ref: '#/components/requestBodies/SecretBody' } }));

    expect(result.errors.map(e => e.code)).toContain('PUBLIC_ENDPOINT_PRIVATE_REQUEST');
  });

  it('detects a private schema behind a non-2xx response', async () => {
    const result = await lintSpec(spec({
      responses: {
        '200': { description: 'ok' },
        '500': { description: 'err', content: { 'application/json': { schema: { $ref: '#/components/schemas/Secret' } } } },
      },
    }));

    // An error response ships in the published contract like any other.
    expect(result.errors.map(e => e.code)).toContain('PUBLIC_ENDPOINT_PRIVATE_RESPONSE');
  });

  it('detects a private schema behind a $ref parameter', async () => {
    const result = await lintSpec(spec({ parameters: [{ $ref: '#/components/parameters/SecretParam' }] }));

    expect(result.errors.map(e => e.code)).toContain('PUBLIC_ENDPOINT_PRIVATE_PARAMETER');
  });

  it('accepts a public endpoint that reaches nothing private', async () => {
    const clean = spec({});
    (clean.components as Record<string, unknown>).schemas = {
      Fine: { type: 'object', properties: { id: { type: 'string' } } },
    };
    delete (clean.components as Record<string, unknown>).requestBodies;
    delete (clean.components as Record<string, unknown>).parameters;

    expect((await lintSpec(clean)).errors).toHaveLength(0);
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

  it('rejects a non-exportable schema reachable from a published endpoint', async () => {
    const result = await lintSpec(specWith({ 'x-micro-contracts-non-exportable': true }));

    expect(result.errors.map(e => e.code)).toContain('PUBLIC_ENDPOINT_NON_EXPORTABLE');
    expect(result.valid).toBe(false);
  });

  it('rejects an operation that is both published and non-exportable', async () => {
    const result = await lintSpec(specWith({}, { 'x-micro-contracts-non-exportable': true }));

    expect(result.errors.map(e => e.code)).toContain('PUBLIC_ENDPOINT_NON_EXPORTABLE');
  });

  it('accepts a non-exportable schema that no published endpoint reaches', async () => {
    const spec = specWith({});
    (spec.components!.schemas as Record<string, unknown>).InternalOnly = {
      type: 'object',
      'x-micro-contracts-non-exportable': true,
      properties: { internalId: { type: 'string' } },
    };

    expect((await lintSpec(spec)).errors).toHaveLength(0);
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

  it('rejects extension values that are not valid TypeScript identifiers', async () => {
    const result = await lintSpec(specWith({
      'x-micro-contracts-service': 'Item-Service',
      'x-micro-contracts-method': 'get items',
    }));

    expect(result.valid).toBe(false);
    expect(result.errors.map(e => e.code)).toEqual(
      expect.arrayContaining(['INVALID_X_SERVICE', 'INVALID_X_METHOD'])
    );
  });

  it('accepts identifier-shaped extension values', async () => {
    const result = await lintSpec(specWith({
      'x-micro-contracts-service': 'Item',
      'x-micro-contracts-method': 'getItems',
    }));

    expect(result.errors).toHaveLength(0);
  });
});
