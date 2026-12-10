/**
 * Template Processor Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import {
  buildTemplateContext,
  renderTemplate,
} from '../src/generator/templateProcessor.js';
import type { OpenAPISpec } from '../src/types.js';
import type { ExtensionInfo } from '../src/generator/overlayProcessor.js';

/** `source`, a template, rendered from `context` as a configured template is (renderTemplate). */
async function render(source: string, context: Parameters<typeof renderTemplate>[1]): Promise<string> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'template-test-'));
  const file = path.join(dir, 'template.hbs');
  fs.writeFileSync(file, source);
  return renderTemplate(file, context, 'the test template');
}

describe('templateProcessor', () => {
  let testSpec: OpenAPISpec;

  beforeEach(() => {
    testSpec = {
      openapi: '3.0.3',
      info: {
        title: 'Test API',
        version: '1.0.0',
      },
      paths: {
        '/api/users': {
          get: {
            operationId: 'getUsers',
            summary: 'Get users list',
            'x-micro-contracts-service': 'User',
            'x-micro-contracts-method': 'getUsers',
            'x-micro-contracts-published': true,
            parameters: [
              { name: 'limit', in: 'query', schema: { type: 'integer' } },
            ],
            responses: {
              '200': {
                description: 'Success',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/UserList' },
                  },
                },
              },
            },
          },
          post: {
            operationId: 'createUser',
            summary: 'Create user',
            'x-micro-contracts-service': 'User',
            'x-micro-contracts-method': 'createUser',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CreateUser' },
                },
              },
            },
            responses: {
              '201': {
                description: 'Created',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/User' },
                  },
                },
              },
            },
          },
        },
        '/api/users/{id}': {
          get: {
            operationId: 'getUserById',
            summary: 'Get user by ID',
            'x-micro-contracts-service': 'User',
            'x-micro-contracts-method': 'getUserById',
            parameters: [
              { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
            ],
            responses: {
              '200': {
                description: 'Success',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/User' },
                  },
                },
              },
            },
          },
        },
      },
      components: {
        schemas: {
          User: { type: 'object' },
          UserList: { type: 'object' },
          CreateUser: { type: 'object' },
        },
      },
    };
  });

  describe('buildTemplateContext', () => {
    it('should extract routes from spec', async () => {
      const context = await buildTemplateContext(testSpec, 'core');

      expect(context.routes).toHaveLength(3);
      expect(context.routes[0].path).toBe('/api/users');
      expect(context.routes[0].method).toBe('get');
      expect(context.routes[0].service).toBe('User');
      expect(context.routes[0].serviceMethod).toBe('getUsers');
    });

    it('should extract services from routes', async () => {
      const context = await buildTemplateContext(testSpec, 'core');

      expect(context.services).toHaveLength(1);
      expect(context.services[0].name).toBe('User');
      expect(context.services[0].key).toBe('user');
      expect(context.services[0].methods).toContain('getUsers');
      expect(context.services[0].methods).toContain('createUser');
      expect(context.services[0].methods).toContain('getUserById');
    });

    it('should convert path params to Fastify format', async () => {
      const context = await buildTemplateContext(testSpec, 'core');

      const getUserByIdRoute = context.routes.find(r => r.operationId === 'getUserById');
      expect(getUserByIdRoute?.fastifyPath).toBe('/api/users/:id');
    });

    it('should include extension info when provided', async () => {
      const extensionInfo = new Map<string, ExtensionInfo>([
        ['x-middleware:requireAuth', {
          name: 'requireAuth',
          marker: 'x-middleware',
          appliesTo: new Set(['get /api/users']),
          injectedParameters: [],
          injectedResponses: { '401': { description: 'Unauthorized' } },
        }],
      ]);

      const context = await buildTemplateContext(testSpec, 'core', { extensionInfo });

      expect(context.extensionInfo).toHaveLength(1);
      expect(context.extensionInfo[0].name).toBe('requireAuth');
    });

    it('wires an overlay onto the operations its target selected, and no others', async () => {
      // The overlay name here is not the value of any marker on the operation:
      // an overlay named through x-micro-contracts-overlay-name, or selected by
      // `$.paths[*][*]`, can only be matched through what the target selected.
      const extensionInfo = new Map<string, ExtensionInfo>([
        ['auth', {
          name: 'auth',
          appliesTo: new Set(['get /api/users']),
          injectedParameters: [
            { name: 'Authorization', in: 'header', required: true, schema: { type: 'string' } },
          ],
          injectedResponses: { '401': { description: 'Unauthorized' } },
        }],
      ]);

      const context = await buildTemplateContext(testSpec, 'core', { extensionInfo });

      const getUsers = context.routes.find(r => r.operationId === 'getUsers');
      expect(getUsers?.extensions.map(e => e.value)).toEqual(['auth']);
      expect(getUsers?.extensionParams.map(p => p.name)).toEqual(['Authorization']);
      expect(context.uniqueOverlays.map(o => o.name)).toEqual(['auth']);

      const createUser = context.routes.find(r => r.operationId === 'createUser');
      expect(createUser?.extensions).toEqual([]);
    });

    it('should set correct module name and paths', async () => {
      const context = await buildTemplateContext(testSpec, 'users', {
        servicesPath: 'fastify.services.users',
        contractPackage: '@myapp/contract/users',
      });

      expect(context.moduleName).toBe('users');
      expect(context.servicesPath).toBe('fastify.services.users');
      expect(context.contractPackage).toBe('@myapp/contract/users');
    });

    it('should identify public routes', async () => {
      const context = await buildTemplateContext(testSpec, 'core');

      const getUsersRoute = context.routes.find(r => r.operationId === 'getUsers');
      const createUserRoute = context.routes.find(r => r.operationId === 'createUser');

      expect(getUsersRoute?.isPublished).toBe(true);
      expect(createUserRoute?.isPublished).toBe(false);
    });
  });

  describe('rendering a template with the context', () => {
    it('should render template with context', async () => {
      const context = await buildTemplateContext(testSpec, 'core');

      const result = await render('Hello {{moduleName}}!', context);

      expect(result).toBe('Hello core!');
    });

    it('should iterate over routes', async () => {
      const context = await buildTemplateContext(testSpec, 'core');

      const result = await render('{{#each routes}}{{operationId}}\\n{{/each}}', context);

      expect(result).toContain('getUsers');
      expect(result).toContain('createUser');
      expect(result).toContain('getUserById');
    });
  });

  describe('renderTemplate', () => {
    let tmpDir: string;

    beforeEach(() => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'render-template-test-'));
    });

    it('renders the configured template', async () => {
      const templatePath = path.join(tmpDir, 'routes.hbs');
      fs.writeFileSync(templatePath, 'routes: {{routes.length}}');
      const context = await buildTemplateContext(testSpec, 'core', {});

      const result = await renderTemplate(templatePath, context, "output 'routes'");

      expect(result).toBe(`routes: ${context.routes.length}`);
    });

    it('throws when the configured template does not exist', async () => {
      const missing = path.join(tmpDir, 'typo.hbs');
      const context = await buildTemplateContext(testSpec, 'core', {});

      await expect(renderTemplate(missing, context, "output 'routes'")).rejects.toThrow(
        /Cannot load template .*typo\.hbs.* for output 'routes'/
      );
    });

    it('throws when the template cannot be rendered', async () => {
      const templatePath = path.join(tmpDir, 'broken.hbs');
      fs.writeFileSync(templatePath, '{{#each routes}}{{/wrongclose}}');
      const context = await buildTemplateContext(testSpec, 'core', {});

      await expect(renderTemplate(templatePath, context, "output 'routes'")).rejects.toThrow(
        /Cannot (load|render) template .*broken\.hbs.* for output 'routes'/
      );
    });
  });

  describe('Handlebars helpers', () => {
    it('should have eq helper', async () => {
      expect(await render('{{#if (eq a b)}}equal{{else}}not equal{{/if}}', { a: 1, b: 1 })).toBe('equal');
      expect(await render('{{#if (eq a b)}}equal{{else}}not equal{{/if}}', { a: 1, b: 2 })).toBe('not equal');
    });

    it('should have uppercase helper', async () => {
      expect(await render('{{uppercase method}}', { method: 'get' })).toBe('GET');
    });

    it('should have camelCase helper', async () => {
      expect(await render('{{camelCase name}}', { name: 'x-middleware' })).toBe('xMiddleware');
      expect(await render('{{camelCase name}}', { name: 'balance_sheet' })).toBe('balanceSheet');
    });

    it('should have pascalCase helper', async () => {
      expect(await render('{{pascalCase name}}', { name: 'x-middleware' })).toBe('XMiddleware');
      expect(await render('{{pascalCase name}}', { name: 'balance_sheet' })).toBe('BalanceSheet');
    });

    it('should have snakeCase helper', async () => {
      expect(await render('{{snakeCase name}}', { name: 'getUserById' })).toBe('get_user_by_id');
      expect(await render('{{snakeCase name}}', { name: 'x-middleware' })).toBe('x_middleware');
      expect(await render('{{snakeCase name}}', { name: 'UserService' })).toBe('user_service');
    });

    it('should have refName helper', async () => {
      expect(await render('{{refName ref}}', { ref: '#/components/schemas/LoadStatus' })).toBe('LoadStatus');
      expect(await render('{{refName ref}}', { ref: '#/components/schemas/User' })).toBe('User');
      expect(await render('{{refName ref}}', { ref: '' })).toBe('');
    });

    it('should have join helper', async () => {
      expect(await render('{{join items ", "}}', { items: ['a', 'b', 'c'] })).toBe('a, b, c');
    });

    it('should have first helper', async () => {
      expect(await render('{{first items}}', { items: ['a', 'b', 'c'] })).toBe('a');
    });

    it('should have json helper', async () => {
      const result = await render('{{{json obj}}}', { obj: { a: 1 } });
      expect(JSON.parse(result)).toEqual({ a: 1 });
    });
  });

  describe('reading a template from its file', () => {
    it('should load template from file', async () => {
      expect(await render('Hello {{name}}!', { name: 'World' })).toBe('Hello World!');
    });

    it('should throw if template not found', async () => {
      await expect(renderTemplate('/nonexistent/template.hbs', {}, 'the test template')).rejects.toThrow();
    });
  });
});
