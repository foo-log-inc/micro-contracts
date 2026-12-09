/**
 * Generator Tests
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync } from 'child_process';
import yaml from 'js-yaml';
import Fastify from 'fastify';
import {
  loadOpenAPISpec,
  loadConfig,
  generate,
  buildTemplateContext,
  lintSpec,
} from '../src/generator/index.js';
import type { MultiModuleConfig, OpenAPISpec } from '../src/types.js';
import { resolveOperations } from '../src/ssot/index.js';

describe('generator', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'generator-test-'));
  });

  afterEach(() => {
    // Cleanup
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  describe('loadOpenAPISpec', () => {
    it('should load YAML spec', () => {
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info:
  title: Test API
  version: 1.0.0
paths: {}
`);

      const spec = loadOpenAPISpec(specPath);
      expect(spec.info.title).toBe('Test API');
      expect(spec.info.version).toBe('1.0.0');
    });

    it('should load JSON spec', () => {
      const specPath = path.join(tmpDir, 'spec.json');
      fs.writeFileSync(specPath, JSON.stringify({
        openapi: '3.0.3',
        info: { title: 'Test API', version: '1.0.0' },
        paths: {},
      }));

      const spec = loadOpenAPISpec(specPath);
      expect(spec.info.title).toBe('Test API');
    });

    it('should throw on unsupported format', () => {
      const specPath = path.join(tmpDir, 'spec.txt');
      fs.writeFileSync(specPath, 'not a spec');

      expect(() => loadOpenAPISpec(specPath)).toThrow(/unsupported/i);
    });
  });

  describe('loadConfig', () => {
    it('should load multi-module config', () => {
      const configPath = path.join(tmpDir, 'config.yaml');
      fs.writeFileSync(configPath, `
defaults:
  contract:
    output: packages/contract/{module}
modules:
  core:
    openapi: docs/openapi.yaml
`);

      const config = loadConfig(configPath) as MultiModuleConfig;
      expect(config.modules.core).toBeDefined();
      // Read relative to the config file, and named from the working directory.
      expect(path.resolve(config.modules.core.openapi)).toBe(path.join(tmpDir, 'docs/openapi.yaml'));
    });
  });

  describe('generate', () => {
    it('should generate contract package', async () => {
      // Create spec
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info:
  title: Test API
  version: 1.0.0
paths:
  /api/users:
    get:
      operationId: getUsers
      x-micro-contracts-service: User
      x-micro-contracts-method: getUsers
      responses:
        '200':
          description: Success
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/UserList'
components:
  schemas:
    UserList:
      type: object
      properties:
        users:
          type: array
          items:
            type: object
`);

      // Create config
      const config: MultiModuleConfig = {
        defaults: {
          contract: { output: path.join(tmpDir, 'packages/contract/{module}') },
          contractPublic: { output: path.join(tmpDir, 'packages/contract-published/{module}') },
        },
        modules: {
          core: {
            openapi: specPath,
          },
        },
      };

      // Generate
      await generate(config, { skipLint: true, contractsOnly: true });

      // Check outputs
      const contractDir = path.join(tmpDir, 'packages/contract/core');
      expect(fs.existsSync(path.join(contractDir, 'index.ts'))).toBe(true);
      expect(fs.existsSync(path.join(contractDir, 'schemas', 'types.ts'))).toBe(true);
      expect(fs.existsSync(path.join(contractDir, 'schemas', 'validators.ts'))).toBe(true);
      expect(fs.existsSync(path.join(contractDir, 'services', 'index.ts'))).toBe(true);
    });

    it('should generate server routes', async () => {
      // Create spec
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info:
  title: Test API
  version: 1.0.0
paths:
  /api/users:
    get:
      operationId: getUsers
      x-micro-contracts-service: User
      x-micro-contracts-method: getUsers
      responses:
        '200':
          description: Success
components:
  schemas: {}
`);

      // Create template
      const templatePath = path.join(tmpDir, 'fastify-routes.hbs');
      fs.writeFileSync(templatePath, `
// Auto-generated routes
import type { FastifyInstance } from 'fastify';

export async function registerRoutes(fastify: FastifyInstance, services: any) {
{{#each routes}}
  fastify.{{lowercase method}}('{{path}}', async (request, reply) => {
    return services.{{serviceKey}}.{{handler}}(request.body);
  });
{{/each}}
}
`);

      // Create config
      const config: MultiModuleConfig = {
        defaults: {
          contract: { output: path.join(tmpDir, 'packages/contract/{module}') },
          contractPublic: { output: path.join(tmpDir, 'packages/contract-published/{module}') },
          server: {
            output: path.join(tmpDir, 'server/src/{module}/routes.generated.ts'),
            template: templatePath,
          },
        },
        modules: {
          core: {
            openapi: specPath,
          },
        },
      };

      // Generate
      await generate(config, { skipLint: true, serverOnly: true });

      // Check outputs
      const routesPath = path.join(tmpDir, 'server/src/core/routes.generated.ts');
      expect(fs.existsSync(routesPath)).toBe(true);
      
      const routesContent = fs.readFileSync(routesPath, 'utf-8');
      expect(routesContent).toContain('registerRoutes');
      // Check basic structure from our test template
      expect(routesContent).toContain('fastify.get');
      expect(routesContent).toContain('/api/users');
    });

    it('should generate frontend client', async () => {
      // Create spec
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info:
  title: Test API
  version: 1.0.0
paths:
  /api/users:
    get:
      operationId: getUsers
      x-micro-contracts-service: User
      x-micro-contracts-method: getUsers
      responses:
        '200':
          description: Success
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/UserList'
components:
  schemas:
    UserList:
      type: object
`);

      // Create template
      const templatePath = path.join(tmpDir, 'fetch-client.hbs');
      fs.writeFileSync(templatePath, `
// Auto-generated API client
const BASE_URL = '';

{{#each services}}
export const {{camelCase name}}ServiceApi = {
{{#each operations}}
  async {{name}}(): Promise<any> {
    const response = await fetch(BASE_URL + '{{../path}}');
    return response.json();
  },
{{/each}}
};
{{/each}}

export function getUsers() { return userServiceApi.getUsers(); }
`);

      // Create config
      const config: MultiModuleConfig = {
        defaults: {
          contract: { output: path.join(tmpDir, 'packages/contract/{module}') },
          contractPublic: { output: path.join(tmpDir, 'packages/contract-published/{module}') },
          frontend: {
            output: path.join(tmpDir, 'frontend/src/{module}'),
            template: templatePath,
            client: 'api.generated.ts',
            service: 'service.generated.ts',
          },
        },
        modules: {
          core: {
            openapi: specPath,
          },
        },
      };

      // Generate
      await generate(config, { skipLint: true, frontendOnly: true });

      // Check outputs
      const clientPath = path.join(tmpDir, 'frontend/src/core/api.generated.ts');
      expect(fs.existsSync(clientPath)).toBe(true);
      
      const clientContent = fs.readFileSync(clientPath, 'utf-8');
      expect(clientContent).toContain('getUsers');
      // Check for service API export
      expect(clientContent).toContain('userServiceApi');
    });

    it('write the frontend service re-exports as a module a project imports the contract types from', { timeout: 180_000 }, async () => {
      // foo-log-inc/micro-contracts#226: the re-exports opened a /** comment and never closed it, so the whole file
      // was a comment and exported nothing.
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info: { title: Test API, version: 1.0.0 }
paths:
  /api/users:
    get:
      operationId: getUsers
      x-micro-contracts-service: User
      x-micro-contracts-method: getUsers
      responses:
        '200': { description: ok, content: { application/json: { schema: { $ref: '#/components/schemas/UserList' } } } }
components:
  schemas:
    UserList: { type: object, required: [names], properties: { names: { type: array, items: { type: string } } } }
`);
      const templatePath = path.join(tmpDir, 'client.hbs');
      fs.writeFileSync(templatePath, 'export const title = {{{json title}}};\n');
      await generate({
        defaults: {
          contract: { output: path.join(tmpDir, 'packages/contract/{module}') },
          contractPublic: { output: path.join(tmpDir, 'packages/contract-published/{module}') },
          frontend: { output: path.join(tmpDir, 'frontend/src/{module}'), template: templatePath, client: 'api.generated.ts', service: 'service.generated.ts' },
        },
        modules: { core: { openapi: specPath } },
      }, { skipLint: true });

      // A frontend module of the project imports the client and the contract types through the re-exports.
      fs.writeFileSync(path.join(tmpDir, 'frontend/src/core/use.ts'), [
        "import { title, type UserList, type UserServiceApi, ApiError } from './service.generated';",
        'export const names: UserList = { names: [title] };',
        'export type Api = UserServiceApi;',
        'export const isApiError = (error: unknown): boolean => error instanceof ApiError;',
        '',
      ].join('\n'));
      fs.symlinkSync(path.resolve(__dirname, '../node_modules'), path.join(tmpDir, 'node_modules'), 'dir');
      fs.writeFileSync(path.join(tmpDir, 'tsconfig.json'), JSON.stringify({
        compilerOptions: {
          target: 'ES2022', lib: ['ES2022', 'DOM'], strict: true, noEmit: true, skipLibCheck: true,
          module: 'ESNext', moduleResolution: 'bundler', paths: { '@project/contract/*': ['./packages/contract/*'] },
        },
        include: ['frontend', 'packages'],
      }));
      let diagnostics = '';
      try {
        execFileSync(process.execPath, [path.resolve(__dirname, '../node_modules/typescript/bin/tsc'), '-p', 'tsconfig.json'], { cwd: tmpDir, encoding: 'utf-8', stdio: 'pipe' });
      } catch (error) {
        diagnostics = (error as { stdout: string }).stdout;
      }
      expect(diagnostics).toBe('');
    });

    it('should apply overlays and generate extension interfaces', async () => {
      // Create spec
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info:
  title: Test API
  version: 1.0.0
paths:
  /api/users:
    get:
      operationId: getUsers
      x-micro-contracts-service: User
      x-micro-contracts-method: getUsers
      x-middleware:
        - requireAuth
      responses:
        '200':
          description: Success
components:
  schemas: {}
`);

      // Create overlay
      const overlayPath = path.join(tmpDir, 'auth.overlay.yaml');
      fs.writeFileSync(overlayPath, `
overlay: 1.0.0
info:
  title: Auth Overlay
  version: 1.0.0
actions:
  - target: "$.paths[*][*][?(@.x-middleware contains 'requireAuth')]"
    update:
      responses:
        '401':
          description: Unauthorized
`);

      // Create config
      const config: MultiModuleConfig = {
        defaults: {
          contract: { output: path.join(tmpDir, 'packages/contract/{module}') },
          contractPublic: { output: path.join(tmpDir, 'packages/contract-published/{module}') },
          overlays: {
            shared: [overlayPath],
            collision: 'error',
          },
        },
        modules: {
          core: {
            openapi: specPath,
          },
        },
      };

      // Generate
      await generate(config, { skipLint: true, contractsOnly: true });

      // Check that overlay interfaces were generated
      const overlaysPath = path.join(tmpDir, 'packages/contract/core/overlays/index.ts');
      expect(fs.existsSync(overlaysPath)).toBe(true);
      
      const overlayContent = fs.readFileSync(overlaysPath, 'utf-8');
      expect(overlayContent).toContain('MiddlewareValue');
      expect(overlayContent).toContain('requireAuth');
      expect(overlayContent).toContain('MiddlewareRegistry');

      // Check that generated OpenAPI spec was written (with overlays applied)
      const generatedSpecPath = path.join(tmpDir, 'packages/contract/core/docs/openapi.generated.yaml');
      expect(fs.existsSync(generatedSpecPath)).toBe(true);
    });

    it('generates the overlay adapter and route wiring for a $.paths[*][*] overlay', async () => {
      // Through the templates the README hands a reader, so the assertion is on
      // the seam that shipped empty: the spec carried the overlay while
      // routes.generated.ts called no handler and the adapter was never written.
      const repoRoot = path.resolve(__dirname, '..');
      const templates = path.join(repoRoot, 'examples/spec/default/templates');

      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info:
  title: Test API
  version: 1.0.0
paths:
  /api/users:
    get:
      operationId: getUsers
      x-micro-contracts-service: User
      x-micro-contracts-method: getUsers
      responses:
        '200':
          description: Success
components:
  schemas: {}
`);

      const overlayPath = path.join(tmpDir, 'access-control.overlay.yaml');
      fs.writeFileSync(overlayPath, `
overlay: 1.0.0
info:
  title: Access Control Overlay
  version: 1.0.0
actions:
  - target: "$.paths[*][*]"
    x-micro-contracts-overlay-name: auth
    update:
      parameters:
        - name: Authorization
          in: header
          required: true
          schema:
            type: string
      responses:
        '401':
          description: Unauthorized
`);

      const config: MultiModuleConfig = {
        defaults: {
          contract: { output: path.join(tmpDir, 'packages/contract/{module}') },
          contractPublic: { output: path.join(tmpDir, 'packages/contract-published/{module}') },
          outputs: {
            'overlay-adapter': {
              output: path.join(tmpDir, 'server/src/{module}/overlayAdapter.generated.ts'),
              template: path.join(templates, 'overlay-adapter.hbs'),
              condition: 'hasOverlays',
              config: { contractPackage: '@project/contract/{module}' },
            },
            'server-routes': {
              output: path.join(tmpDir, 'server/src/{module}/routes.generated.ts'),
              template: path.join(templates, 'fastify-routes.hbs'),
              config: {
                servicesPath: 'fastify.services.{module}',
                contractPackage: '@project/contract/{module}',
              },
            },
          },
          overlays: { shared: [overlayPath], collision: 'error' },
        },
        modules: {
          core: { openapi: specPath },
        },
      };

      await generate(config, { skipLint: true });

      const overlaysPath = path.join(tmpDir, 'packages/contract/core/overlays/index.ts');
      expect(fs.existsSync(overlaysPath)).toBe(true);
      const overlayContent = fs.readFileSync(overlaysPath, 'utf-8');
      expect(overlayContent).toContain('export type AuthOverlay');
      expect(overlayContent).toContain('auth: AuthOverlay;');

      const adapterPath = path.join(tmpDir, 'server/src/core/overlayAdapter.generated.ts');
      expect(fs.existsSync(adapterPath)).toBe(true);
      const adapterContent = fs.readFileSync(adapterPath, 'utf-8');
      expect(adapterContent).toContain("'getUsers': ['auth']");
      expect(adapterContent).toContain("getHeader(req, 'Authorization')");

      const routesContent = fs.readFileSync(
        path.join(tmpDir, 'server/src/core/routes.generated.ts'),
        'utf-8'
      );
      expect(routesContent).toContain("runOverlays('getUsers', handlers, toHttpRequest(req, parseCookies(req.headers.cookie)))");
    });

    it('should filter to specific modules', async () => {
      // Create specs
      const coreSpecPath = path.join(tmpDir, 'core.yaml');
      fs.writeFileSync(coreSpecPath, `
openapi: 3.0.3
info:
  title: Core API
  version: 1.0.0
paths:
  /api/core:
    get:
      operationId: getCoreData
      x-micro-contracts-service: Core
      x-micro-contracts-method: getData
      responses:
        '200':
          description: Success
components:
  schemas: {}
`);

      const usersSpecPath = path.join(tmpDir, 'users.yaml');
      fs.writeFileSync(usersSpecPath, `
openapi: 3.0.3
info:
  title: Users API
  version: 1.0.0
paths:
  /api/users:
    get:
      operationId: getUsers
      x-micro-contracts-service: User
      x-micro-contracts-method: getUsers
      responses:
        '200':
          description: Success
components:
  schemas: {}
`);

      // Create config
      const config: MultiModuleConfig = {
        defaults: {
          contract: { output: path.join(tmpDir, 'packages/contract/{module}') },
          contractPublic: { output: path.join(tmpDir, 'packages/contract-published/{module}') },
        },
        modules: {
          core: { openapi: coreSpecPath },
          users: { openapi: usersSpecPath },
        },
      };

      // Generate only core module
      await generate(config, { skipLint: true, modules: 'core', contractsOnly: true });

      // Check that only core was generated
      expect(fs.existsSync(path.join(tmpDir, 'packages/contract/core/index.ts'))).toBe(true);
      expect(fs.existsSync(path.join(tmpDir, 'packages/contract/users/index.ts'))).toBe(false);
    });

    it('should skip outputs with enabled: false', async () => {
      // Create spec
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info:
  title: Test API
  version: 1.0.0
paths:
  /api/users:
    get:
      operationId: getUsers
      x-micro-contracts-service: User
      x-micro-contracts-method: getUsers
      responses:
        '200':
          description: Success
components:
  schemas: {}
`);

      // Create templates
      const serverTemplatePath = path.join(tmpDir, 'server.hbs');
      fs.writeFileSync(serverTemplatePath, `// Server routes for {{moduleName}}`);
      
      const frontendTemplatePath = path.join(tmpDir, 'frontend.hbs');
      fs.writeFileSync(frontendTemplatePath, `// Frontend client for {{moduleName}}`);

      // Create config with frontend disabled
      const config: MultiModuleConfig = {
        defaults: {
          contract: { output: path.join(tmpDir, 'packages/contract/{module}') },
          contractPublic: { output: path.join(tmpDir, 'packages/contract-published/{module}') },
          outputs: {
            'server-routes': {
              output: path.join(tmpDir, 'server/src/{module}/routes.generated.ts'),
              template: serverTemplatePath,
            },
            'frontend-api': {
              output: path.join(tmpDir, 'frontend/src/{module}/api.generated.ts'),
              template: frontendTemplatePath,
            },
          },
        },
        modules: {
          core: {
            openapi: specPath,
            outputs: {
              'frontend-api': {
                enabled: false,  // Disable frontend for this module
              },
            },
          },
        },
      };

      // Generate
      await generate(config, { skipLint: true });

      // Server routes should be generated
      const serverPath = path.join(tmpDir, 'server/src/core/routes.generated.ts');
      expect(fs.existsSync(serverPath)).toBe(true);
      
      // Frontend should NOT be generated (enabled: false)
      const frontendPath = path.join(tmpDir, 'frontend/src/core/api.generated.ts');
      expect(fs.existsSync(frontendPath)).toBe(false);
    });

    it('should skip legacy frontend with enabled: false', async () => {
      // Create spec
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info:
  title: Test API
  version: 1.0.0
paths:
  /api/users:
    get:
      operationId: getUsers
      x-micro-contracts-service: User
      x-micro-contracts-method: getUsers
      responses:
        '200':
          description: Success
components:
  schemas: {}
`);

      // Create templates
      const serverTemplatePath = path.join(tmpDir, 'server.hbs');
      fs.writeFileSync(serverTemplatePath, `// Server routes`);
      
      const frontendTemplatePath = path.join(tmpDir, 'frontend.hbs');
      fs.writeFileSync(frontendTemplatePath, `// Frontend client`);

      // Create config with legacy frontend disabled
      const config: MultiModuleConfig = {
        defaults: {
          contract: { output: path.join(tmpDir, 'packages/contract/{module}') },
          contractPublic: { output: path.join(tmpDir, 'packages/contract-published/{module}') },
          server: {
            output: path.join(tmpDir, 'server/src/{module}/routes.generated.ts'),
            template: serverTemplatePath,
          },
          frontend: {
            output: path.join(tmpDir, 'frontend/src/{module}'),
            template: frontendTemplatePath,
            client: 'api.generated.ts',
            service: 'service.generated.ts',
          },
        },
        modules: {
          core: {
            openapi: specPath,
            frontend: {
              enabled: false,  // Disable frontend for this module
            },
          },
        },
      };

      // Generate
      await generate(config, { skipLint: true });

      // Server routes should be generated
      const serverPath = path.join(tmpDir, 'server/src/core/routes.generated.ts');
      expect(fs.existsSync(serverPath)).toBe(true);
      
      // Frontend should NOT be generated (enabled: false)
      const frontendPath = path.join(tmpDir, 'frontend/src/core/api.generated.ts');
      expect(fs.existsSync(frontendPath)).toBe(false);
    });

    it('should use custom service template when serviceTemplate is specified', async () => {
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info:
  title: Test API
  version: 1.0.0
paths:
  /api/ai/chat/stream:
    post:
      operationId: postAiChatStream
      x-micro-contracts-service: Stream
      x-micro-contracts-method: postAiChatStream
      x-micro-contracts-sse: true
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ChatStreamRequest'
      responses:
        '204':
          description: SSE stream
  /api/users:
    get:
      operationId: getUsers
      x-micro-contracts-service: User
      x-micro-contracts-method: getUsers
      responses:
        '200':
          description: Success
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/UserList'
components:
  schemas:
    ChatStreamRequest:
      type: object
      properties:
        message:
          type: string
    UserList:
      type: object
      properties:
        users:
          type: array
          items:
            type: object
`);

      const templatePath = path.join(tmpDir, 'service-interface-custom.hbs');
      fs.writeFileSync(templatePath, `/**
 * {{serviceName}} Service API Interface
 * Auto-generated from custom template
 * DO NOT EDIT MANUALLY
 */

import type {
{{#each imports}}
  {{this}},
{{/each}}
} from '../schemas/types.js';

export interface {{interfaceName}} {
{{#each methods}}
{{#if extensions.x-micro-contracts-sse}}
  {{name}}(input: {{inputType}}, req: FastifyRequest, reply: FastifyReply): Promise<void>;
{{else}}
  {{name}}(input: {{inputType}}): {{returnTypeStr}};
{{/if}}
{{/each}}
}
`);

      const config: MultiModuleConfig = {
        defaults: {
          contract: {
            output: path.join(tmpDir, 'packages/contract/{module}'),
            serviceTemplate: templatePath,
          },
          contractPublic: { output: path.join(tmpDir, 'packages/contract-published/{module}') },
        },
        modules: {
          aiChat: {
            openapi: specPath,
          },
        },
      };

      await generate(config, { skipLint: true, contractsOnly: true });

      // Stream service should use custom template with SSE extension
      const streamServicePath = path.join(tmpDir, 'packages/contract/aiChat/services/StreamServiceApi.ts');
      expect(fs.existsSync(streamServicePath)).toBe(true);
      const streamContent = fs.readFileSync(streamServicePath, 'utf-8');
      expect(streamContent).toContain('custom template');
      expect(streamContent).toContain('StreamServiceApi');
      expect(streamContent).toContain('FastifyRequest');
      expect(streamContent).toContain('FastifyReply');
      expect(streamContent).toContain('postAiChatStream(input: Stream_postAiChatStreamInput, req: FastifyRequest, reply: FastifyReply): Promise<void>;');

      // User service should use the else branch (no SSE)
      const userServicePath = path.join(tmpDir, 'packages/contract/aiChat/services/UserServiceApi.ts');
      expect(fs.existsSync(userServicePath)).toBe(true);
      const userContent = fs.readFileSync(userServicePath, 'utf-8');
      expect(userContent).toContain('UserServiceApi');
      expect(userContent).toContain('getUsers(input: User_getUsersInput): Promise<UserList>;');
      expect(userContent).not.toContain('FastifyRequest');

      // Index should still be generated (hardcoded, not from template)
      const indexPath = path.join(tmpDir, 'packages/contract/aiChat/services/index.ts');
      expect(fs.existsSync(indexPath)).toBe(true);
      const indexContent = fs.readFileSync(indexPath, 'utf-8');
      expect(indexContent).toContain('StreamServiceApi');
      expect(indexContent).toContain('UserServiceApi');
      expect(indexContent).toContain('ServiceRegistry');
    });

    it('should fall back to hardcoded generation when serviceTemplate is not specified', async () => {
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info:
  title: Test API
  version: 1.0.0
paths:
  /api/users:
    get:
      operationId: getUsers
      x-micro-contracts-service: User
      x-micro-contracts-method: getUsers
      x-micro-contracts-sse: true
      responses:
        '200':
          description: Success
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/UserList'
components:
  schemas:
    UserList:
      type: object
`);

      const config: MultiModuleConfig = {
        defaults: {
          contract: { output: path.join(tmpDir, 'packages/contract/{module}') },
          contractPublic: { output: path.join(tmpDir, 'packages/contract-published/{module}') },
        },
        modules: {
          core: {
            openapi: specPath,
          },
        },
      };

      await generate(config, { skipLint: true, contractsOnly: true });

      const servicePath = path.join(tmpDir, 'packages/contract/core/services/UserServiceApi.ts');
      expect(fs.existsSync(servicePath)).toBe(true);
      const content = fs.readFileSync(servicePath, 'utf-8');
      // Should use default hardcoded format (single input argument)
      expect(content).toContain('getUsers(input: User_getUsersInput): Promise<UserList>;');
      // Should NOT contain any framework-specific types (FastifyRequest etc.)
      expect(content).not.toContain('FastifyRequest');
    });

    it('should pass extensions to custom service template', async () => {
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info:
  title: Test API
  version: 1.0.0
paths:
  /api/items:
    get:
      operationId: getItems
      x-micro-contracts-service: Item
      x-micro-contracts-method: getItems
      x-custom-cache: true
      x-custom-timeout: 5000
      parameters:
        - name: limit
          in: query
          required: false
          schema:
            type: integer
      responses:
        '200':
          description: Success
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ItemList'
components:
  schemas:
    ItemList:
      type: object
`);

      const templatePath = path.join(tmpDir, 'service-ext-test.hbs');
      fs.writeFileSync(templatePath, `import type {
{{#each imports}}
  {{this}},
{{/each}}
} from '../schemas/types.js';

export interface {{interfaceName}} {
{{#each methods}}
  // cache={{extensions.x-custom-cache}} timeout={{extensions.x-custom-timeout}} params={{parameters.length}}
  {{name}}(input: {{inputType}}): {{returnTypeStr}};
{{/each}}
}
`);

      const config: MultiModuleConfig = {
        defaults: {
          contract: {
            output: path.join(tmpDir, 'packages/contract/{module}'),
            serviceTemplate: templatePath,
          },
          contractPublic: { output: path.join(tmpDir, 'packages/contract-published/{module}') },
        },
        modules: {
          core: {
            openapi: specPath,
          },
        },
      };

      await generate(config, { skipLint: true, contractsOnly: true });

      const servicePath = path.join(tmpDir, 'packages/contract/core/services/ItemServiceApi.ts');
      expect(fs.existsSync(servicePath)).toBe(true);
      const content = fs.readFileSync(servicePath, 'utf-8');
      expect(content).toContain('cache=true');
      expect(content).toContain('timeout=5000');
      expect(content).toContain('params=1');
    });
  });

  describe('built-in server generation', () => {
    /** Spec + template + config as reported in issue #48. */
    function setupServerModule(serverOverrides: Record<string, unknown> = {}): MultiModuleConfig {
      const specPath = path.join(tmpDir, 'bff.openapi.json');
      fs.writeFileSync(specPath, JSON.stringify({
        openapi: '3.0.0',
        info: { title: 'BFF', version: '1.0.0' },
        paths: {
          '/settings': {
            get: {
              operationId: 'getSettings',
              'x-micro-contracts-service': 'Setting',
              'x-micro-contracts-method': 'list',
              responses: { '200': { description: 'ok' } },
            },
          },
        },
        components: { schemas: {} },
      }));

      const templatePath = path.join(tmpDir, 'route-manifest.hbs');
      fs.writeFileSync(templatePath, 'routes: {{routes.length}}\n');

      return {
        defaults: {
          contract: { output: path.join(tmpDir, 'contracts/{module}') },
          contractPublic: { output: path.join(tmpDir, 'contracts-published/{module}') },
        },
        modules: {
          bff: {
            openapi: specPath,
            server: {
              template: templatePath,
              output: path.join(tmpDir, 'contracts/bff/server/routes.generated.ts'),
              ...serverOverrides,
            },
          },
        },
      };
    }

    it('honors a module-level server.template and writes output as a file', async () => {
      const config = setupServerModule();

      await generate(config, { serverOnly: true });

      const routesPath = path.join(tmpDir, 'contracts/bff/server/routes.generated.ts');
      expect(fs.statSync(routesPath).isFile()).toBe(true);
      expect(fs.readFileSync(routesPath, 'utf-8')).toContain('routes: 1');
    });

    it('regenerates over an existing output file', async () => {
      const config = setupServerModule();

      await generate(config, { serverOnly: true });
      await generate(config, { serverOnly: true });

      const routesPath = path.join(tmpDir, 'contracts/bff/server/routes.generated.ts');
      expect(fs.readFileSync(routesPath, 'utf-8')).toContain('routes: 1');
    });

    it('leaves no directory behind when the template is missing', async () => {
      const config = setupServerModule({ template: undefined });

      await expect(generate(config, { serverOnly: true })).rejects.toThrow(/Server template is required/);

      expect(fs.existsSync(path.join(tmpDir, 'contracts/bff/server/routes.generated.ts'))).toBe(false);
    });

    it('does not require a frontend template when only server is declared', async () => {
      const config = setupServerModule();

      await expect(generate(config)).resolves.toBeUndefined();
      expect(fs.existsSync(path.join(tmpDir, 'frontend'))).toBe(false);
    });
  });

  describe('published contract', () => {
    it('keeps only components the public endpoints reach', async () => {
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, JSON.stringify({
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
                  content: { 'application/json': { schema: { $ref: '#/components/schemas/PublicThing' } } },
                },
              },
            },
          },
          '/internal': {
            get: {
              operationId: 'getInternal',
              'x-micro-contracts-service': 'Internal',
              'x-micro-contracts-method': 'get',
              responses: {
                '200': { description: 'ok' },
                '500': { $ref: '#/components/responses/InternalError' },
              },
            },
          },
        },
        components: {
          schemas: {
            PublicThing: { type: 'object', properties: { id: { type: 'string' } } },
            InternalDetail: { type: 'object', properties: { stack: { type: 'string' } } },
          },
          responses: {
            InternalError: {
              description: 'internal',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/InternalDetail' } } },
            },
          },
        },
      }));

      const config: MultiModuleConfig = {
        defaults: {
          contract: { output: path.join(tmpDir, 'contracts/{module}') },
          contractPublic: { output: path.join(tmpDir, 'contracts-published/{module}') },
        },
        modules: { core: { openapi: specPath } },
      };

      await generate(config, { contractsOnly: true });

      const published = yaml.load(
        fs.readFileSync(path.join(tmpDir, 'contracts-published/core/docs/openapi.generated.yaml'), 'utf-8'),
      ) as { paths: Record<string, unknown>; components?: Record<string, Record<string, unknown>> };

      expect(Object.keys(published.paths)).toEqual(['/public']);
      expect(Object.keys(published.components?.schemas ?? {})).toEqual(['PublicThing']);
      // Carried over wholesale, this response referred to a schema the filter
      // dropped: a $ref nothing could resolve.
      expect(published.components?.responses).toBeUndefined();
    });
  });

  describe('outputs generation', () => {
    /** Module with one working output, plus whatever overrides a test needs. */
    function setupOutputs(outputs: Record<string, Record<string, unknown>>): MultiModuleConfig {
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info:
  title: Test API
  version: 1.0.0
paths:
  /api/users:
    get:
      operationId: getUsers
      x-micro-contracts-service: User
      x-micro-contracts-method: getUsers
      responses:
        '200':
          description: Success
components:
  schemas: {}
`);
      fs.writeFileSync(path.join(tmpDir, 'routes.hbs'), 'routes: {{routes.length}}');

      return {
        defaults: {
          contract: { output: path.join(tmpDir, 'contracts/{module}') },
          contractPublic: { output: path.join(tmpDir, 'contracts-published/{module}') },
          outputs: outputs as MultiModuleConfig['defaults'] extends { outputs?: infer O } ? O : never,
        },
        modules: { core: { openapi: specPath } },
      };
    }

    it('generates an output from its configured template', async () => {
      const config = setupOutputs({
        routes: { output: path.join(tmpDir, 'out/routes.generated.ts'), template: path.join(tmpDir, 'routes.hbs') },
      });

      await generate(config, {});

      expect(fs.readFileSync(path.join(tmpDir, 'out/routes.generated.ts'), 'utf-8')).toBe('routes: 1');
    });

    it('fails when a template cannot be rendered', async () => {
      fs.writeFileSync(path.join(tmpDir, 'broken.hbs'), '{{#each routes}}{{/wrongclose}}');
      const config = setupOutputs({
        broken: { output: path.join(tmpDir, 'out/broken.generated.ts'), template: path.join(tmpDir, 'broken.hbs') },
      });

      await expect(generate(config, {})).rejects.toThrow(/broken\.hbs.*for output 'broken'/s);
      expect(fs.existsSync(path.join(tmpDir, 'out/broken.generated.ts'))).toBe(false);
    });

    it('fails when a configured template does not exist', async () => {
      const config = setupOutputs({
        missing: { output: path.join(tmpDir, 'out/missing.generated.ts'), template: path.join(tmpDir, 'does-not-exist.hbs') },
      });

      await expect(generate(config, {})).rejects.toThrow(/Cannot load template .*does-not-exist\.hbs/);
    });

    it('uses the configured template path, not a same-named file under the spec directory', async () => {
      // A convention lookup by basename would pick up this decoy instead.
      const decoyDir = path.join(tmpDir, 'core', 'templates');
      fs.mkdirSync(decoyDir, { recursive: true });
      fs.writeFileSync(path.join(decoyDir, 'routes.hbs'), 'DECOY');

      const config = setupOutputs({
        routes: { output: path.join(tmpDir, 'out/routes.generated.ts'), template: path.join(tmpDir, 'routes.hbs') },
      });

      await generate(config, {});

      expect(fs.readFileSync(path.join(tmpDir, 'out/routes.generated.ts'), 'utf-8')).toBe('routes: 1');
    });

    it('selects outputs by id', async () => {
      fs.writeFileSync(path.join(tmpDir, 'other.hbs'), 'other');
      const config = setupOutputs({
        routes: { output: path.join(tmpDir, 'out/routes.generated.ts'), template: path.join(tmpDir, 'routes.hbs') },
        other: { output: path.join(tmpDir, 'out/other.generated.ts'), template: path.join(tmpDir, 'other.hbs') },
      });

      await generate(config, { outputs: 'routes' });

      expect(fs.existsSync(path.join(tmpDir, 'out/routes.generated.ts'))).toBe(true);
      expect(fs.existsSync(path.join(tmpDir, 'out/other.generated.ts'))).toBe(false);
    });

    it('selects outputs by glob pattern', async () => {
      fs.writeFileSync(path.join(tmpDir, 'other.hbs'), 'other');
      const config = setupOutputs({
        'server-routes': { output: path.join(tmpDir, 'out/routes.generated.ts'), template: path.join(tmpDir, 'routes.hbs') },
        other: { output: path.join(tmpDir, 'out/other.generated.ts'), template: path.join(tmpDir, 'other.hbs') },
      });

      await generate(config, { outputs: '*routes*' });

      expect(fs.existsSync(path.join(tmpDir, 'out/routes.generated.ts'))).toBe(true);
      expect(fs.existsSync(path.join(tmpDir, 'out/other.generated.ts'))).toBe(false);
    });

    it('fails when --output matches no configured output', async () => {
      const config = setupOutputs({
        routes: { output: path.join(tmpDir, 'out/routes.generated.ts'), template: path.join(tmpDir, 'routes.hbs') },
      });

      await expect(generate(config, { outputs: 'typo' })).rejects.toThrow(
        /--output typo matched no output.*Configured outputs: routes/s
      );
    });

    it('rejects --server-only against an outputs configuration', async () => {
      const config = setupOutputs({
        routes: { output: path.join(tmpDir, 'out/routes.generated.ts'), template: path.join(tmpDir, 'routes.hbs') },
      });

      // An output is a template rendered to a path, not "a server output".
      await expect(generate(config, { serverOnly: true })).rejects.toThrow(
        /--server-only does not apply.*--output/s
      );
    });
  });

  describe('deps/ re-exports', () => {
    it('writes deps files under the configured contract output', async () => {
      const write = (name: string, service: string) => {
        const specPath = path.join(tmpDir, `${name}.yaml`);
        fs.writeFileSync(specPath, `
openapi: 3.0.3
info:
  title: ${name}
  version: 1.0.0
  x-micro-contracts-depend-on:
${name === 'billing' ? '    - core.User.getUsers' : '    []'}
paths:
  /${name}:
    get:
      operationId: get${service}
      x-micro-contracts-service: ${service}
      x-micro-contracts-method: getUsers
      x-micro-contracts-published: true
      responses:
        '200':
          description: Success
components:
  schemas: {}
`);
        return specPath;
      };

      const config: MultiModuleConfig = {
        defaults: {
          contract: { output: path.join(tmpDir, 'contracts/{module}') },
          contractPublic: { output: path.join(tmpDir, 'contracts-published/{module}') },
        },
        modules: {
          core: { openapi: write('core', 'User') },
          billing: { openapi: write('billing', 'Invoice') },
        },
      };

      await generate(config, { contractsOnly: true });

      const depsFile = path.join(tmpDir, 'contracts/billing/deps/core.ts');
      expect(fs.existsSync(depsFile)).toBe(true);
      // Import must reach the configured contract-published directory.
      const importPath = fs.readFileSync(depsFile, 'utf-8').match(/from '(.+)\/schemas\/types\.js'/)?.[1];
      expect(importPath).toBeDefined();
      expect(path.resolve(path.dirname(depsFile), importPath!))
        .toBe(path.resolve(path.join(tmpDir, 'contracts-published/core')));
    });

    /** core exposes two published operations; billing declares one of them. */
    function setupCrossModule(declared: string): MultiModuleConfig {
      const corePath = path.join(tmpDir, 'core.yaml');
      fs.writeFileSync(corePath, `
openapi: 3.0.3
info:
  title: core
  version: 1.0.0
paths:
  /users:
    get:
      operationId: getUsers
      x-micro-contracts-service: User
      x-micro-contracts-method: getUsers
      x-micro-contracts-published: true
      responses:
        '200':
          description: ok
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/User'
  /secrets:
    get:
      operationId: getSecrets
      x-micro-contracts-service: Secret
      x-micro-contracts-method: getSecrets
      x-micro-contracts-published: true
      responses:
        '200':
          description: ok
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Secret'
components:
  schemas:
    User:
      type: object
      properties:
        id:
          type: string
    Secret:
      type: object
      properties:
        token:
          type: string
`);

      const billingPath = path.join(tmpDir, 'billing.yaml');
      fs.writeFileSync(billingPath, `
openapi: 3.0.3
info:
  title: billing
  version: 1.0.0
  x-micro-contracts-depend-on:
    - ${declared}
paths:
  /invoices:
    get:
      operationId: getInvoices
      x-micro-contracts-service: Invoice
      x-micro-contracts-method: getInvoices
      responses:
        '200':
          description: ok
components:
  schemas: {}
`);

      return {
        defaults: {
          contract: { output: path.join(tmpDir, 'contracts/{module}') },
          contractPublic: { output: path.join(tmpDir, 'contracts-published/{module}') },
        },
        modules: {
          core: { openapi: corePath },
          billing: { openapi: billingPath },
        },
      };
    }

    it('re-exports only the types the declared dependency reaches', async () => {
      await generate(setupCrossModule('core.User.getUsers'), { contractsOnly: true });

      const deps = fs.readFileSync(path.join(tmpDir, 'contracts/billing/deps/core.ts'), 'utf-8');
      expect(deps).toContain('User,');
      expect(deps).toContain('User_getUsersInput,');
      // Declaring one operation must not hand over the rest of core.
      expect(deps).not.toContain('Secret');
    });

    it('fails when a declared dependency names no operation in the target', async () => {
      await expect(generate(setupCrossModule('core.User.getMissing'), { contractsOnly: true }))
        .rejects.toThrow(/no operation with x-micro-contracts-service 'User'/);
    });

    it('fails when a declared dependency is not published by the target', async () => {
      const config = setupCrossModule('core.User.getUsers');
      const corePath = path.join(tmpDir, 'core.yaml');
      fs.writeFileSync(
        corePath,
        fs.readFileSync(corePath, 'utf-8').replace('      x-micro-contracts-published: true\n', ''),
      );

      await expect(generate(config, { contractsOnly: true }))
        .rejects.toThrow(/not x-micro-contracts-published/);
    });
  });

  describe('$ref into another file', () => {
    /** An API module and a screen module whose ViewModel references the API's Order. */
    function setupScreenReferencingApi(screenSchemas = ''): MultiModuleConfig {
      fs.mkdirSync(path.join(tmpDir, 'api/orders'), { recursive: true });
      fs.mkdirSync(path.join(tmpDir, 'api/screens'), { recursive: true });
      fs.writeFileSync(path.join(tmpDir, 'api/orders/openapi.yaml'), `
openapi: 3.0.3
info: { title: Orders, version: 1.0.0 }
paths: {}
components:
  schemas:
    Order:
      type: object
      required: [orderId, status]
      properties:
        orderId: { type: string }
        status: { $ref: '#/components/schemas/OrderStatus' }
    OrderStatus:
      type: string
      enum: [new, paid, shipped]
`);
      fs.writeFileSync(path.join(tmpDir, 'api/screens/screens.yaml'), `
openapi: 3.0.3
info: { title: Screens, version: 1.0.0 }
paths:
  /orders/{orderId}:
    get:
      operationId: renderOrderPage
      x-screen-const: ORDER
      x-screen-id: SCR-001
      x-screen-name: OrderPage
      parameters:
        - { name: orderId, in: path, required: true, schema: { type: string } }
      responses:
        '200':
          description: Order page ViewModel
          content:
            application/json:
              schema: { $ref: '#/components/schemas/OrderPageViewModel' }
components:
  schemas:
    OrderPageViewModel:
      type: object
      required: [order]
      properties:
        order: { $ref: '../orders/openapi.yaml#/components/schemas/Order' }
${screenSchemas}`);

      return {
        defaults: {
          contract: { output: path.join(tmpDir, 'contracts/{module}') },
          contractPublic: { output: path.join(tmpDir, 'contracts-published/{module}') },
        },
        modules: {
          orders: { openapi: path.join(tmpDir, 'api/orders/openapi.yaml') },
          screens: { openapi: path.join(tmpDir, 'api/screens/screens.yaml'), screen: true },
        },
      };
    }

    it('brings the referenced schema, and what it references, into the module', async () => {
      await generate(setupScreenReferencingApi(), { contractsOnly: true, modules: 'screens' });

      const types = fs.readFileSync(path.join(tmpDir, 'contracts/screens/schemas/types.ts'), 'utf-8');
      expect(types).toContain('order: Order;');
      expect(types).toContain('export interface Order {');
      expect(types).toContain("export type OrderStatus = ('new' | 'paid' | 'shipped');");

      const validators = fs.readFileSync(path.join(tmpDir, 'contracts/screens/schemas/validators.ts'), 'utf-8');
      expect(validators).toContain('"$id": "Order"');
      expect(validators).toContain('"$id": "OrderStatus"');
      expect(validators).toMatch(/allSchemas = \[[^\]]*\bOrder,/);
    });

    it('fails when the referenced name is already a different schema in the module', async () => {
      const config = setupScreenReferencingApi(`    Order:
      type: object
      properties:
        label: { type: string }
`);

      await expect(generate(config, { contractsOnly: true, modules: 'screens' }))
        .rejects.toThrow(/ref-conflict: #\/components\/schemas\/Order /);
    });

    it('brings in components of every kind, and keeps them in the published contract', async () => {
      fs.mkdirSync(path.join(tmpDir, 'shared'), { recursive: true });
      fs.writeFileSync(path.join(tmpDir, 'shared/common.yaml'), `
components:
  headers:
    RateLimit: { description: limit, schema: { type: integer } }
  examples:
    OrderEx: { value: { orderId: '1' } }
`);
      const specPath = path.join(tmpDir, 'core.yaml');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info: { title: core, version: 1.0.0 }
paths:
  /orders:
    get:
      operationId: listOrders
      x-micro-contracts-service: Order
      x-micro-contracts-method: listOrders
      x-micro-contracts-published: true
      responses:
        '200':
          description: ok
          headers:
            X-RateLimit-Limit: { $ref: './shared/common.yaml#/components/headers/RateLimit' }
          content:
            application/json:
              schema: { type: object, properties: { orderId: { type: string } } }
              examples:
                one: { $ref: './shared/common.yaml#/components/examples/OrderEx' }
`);
      const config: MultiModuleConfig = {
        defaults: {
          contract: { output: path.join(tmpDir, 'contracts/{module}') },
          contractPublic: { output: path.join(tmpDir, 'contracts-published/{module}') },
        },
        modules: { core: { openapi: specPath } },
      };

      await generate(config, { contractsOnly: true });

      for (const docs of ['contracts/core', 'contracts-published/core']) {
        const generated = yaml.load(
          fs.readFileSync(path.join(tmpDir, docs, 'docs/openapi.generated.yaml'), 'utf-8'),
        ) as { components?: Record<string, Record<string, unknown>> };
        expect(Object.keys(generated.components?.headers ?? {}), docs).toEqual(['RateLimit']);
        expect(Object.keys(generated.components?.examples ?? {}), docs).toEqual(['OrderEx']);
      }
    });

    it('adds no components to a spec that references nothing in another file', () => {
      const specPath = path.join(tmpDir, 'plain.yaml');
      fs.writeFileSync(specPath, 'openapi: 3.0.3\ninfo: { title: T, version: 1.0.0 }\npaths: {}\n');

      expect(loadOpenAPISpec(specPath)).not.toHaveProperty('components');
    });

    it('fails on a reference to another file that does not name a component', () => {
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(path.join(tmpDir, 'order.yaml'), 'type: object\n');
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info: { title: T, version: 1.0.0 }
paths: {}
components:
  schemas:
    Holder:
      type: object
      properties:
        order: { $ref: './order.yaml' }
`);

      expect(() => loadOpenAPISpec(specPath)).toThrow(/\.\/order\.yaml/);
    });

    it('fails on a reference into a part of components that is not a section, leaving Object.prototype as it was', () => {
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(path.join(tmpDir, 'shared.yaml'), `
components:
  __proto__:
    only: [allowlist]
`);
      fs.writeFileSync(specPath, `
openapi: 3.0.3
info:
  title: T
  version: 1.0.0
  x-note: { $ref: './shared.yaml#/components/__proto__/only' }
paths: {}
`);

      try {
        expect(() => loadOpenAPISpec(specPath)).toThrow(/__proto__/);
        expect(({} as Record<string, unknown>).only).toBeUndefined();
      } finally {
        delete (Object.prototype as Record<string, unknown>).only;
      }
    });
  });

  describe('operation parameters, request bodies and responses', () => {
    /** Write `spec` and return a config generating its contract under tmpDir. */
    function setupSpec(spec: string): { specPath: string; config: MultiModuleConfig } {
      const specPath = path.join(tmpDir, 'spec.yaml');
      fs.writeFileSync(specPath, spec);
      return {
        specPath,
        config: {
          defaults: {
            contract: { output: path.join(tmpDir, 'contracts/{module}') },
            contractPublic: { output: path.join(tmpDir, 'contracts-published/{module}') },
          },
          modules: { core: { openapi: specPath } },
        },
      };
    }

    const read = (relative: string) => fs.readFileSync(path.join(tmpDir, relative), 'utf-8');

    /**
     * Generate with the starter Fastify route template and register the routes
     * on a Fastify instance whose services return the input they receive.
     */
    async function serveWithStarterRoutes(
      config: MultiModuleConfig,
      services: Record<string, Record<string, unknown>>,
    ) {
      fs.copyFileSync(path.resolve(__dirname, '..', 'templates/init/fastify-routes.hbs'), path.join(tmpDir, 'fastify-routes.hbs'));
      config.defaults!.outputs = {
        'server-routes': {
          output: path.join(tmpDir, 'server/routes.generated.ts'),
          template: path.join(tmpDir, 'fastify-routes.hbs'),
          config: { contractPackage: '../contracts/{module}', servicesPath: 'fastify.services.{module}' },
        },
      };

      await generate(config);

      const { registerRoutes } = await import(path.join(tmpDir, 'server/routes.generated.ts'));
      const app = Fastify();
      app.decorate('services', { core: services });
      await registerRoutes(app);
      return app;
    }

    it('takes parameters from components.parameters and from the path item', async () => {
      const { specPath, config } = setupSpec(`
openapi: 3.0.3
info: { title: T, version: 1.0.0 }
paths:
  /users/{userId}/orders/{orderId}:
    parameters:
      - $ref: '#/components/parameters/UserId'
    get:
      operationId: getOrder
      x-micro-contracts-service: Order
      x-micro-contracts-method: getOrder
      parameters:
        - $ref: '#/components/parameters/OrderId'
      responses:
        '200':
          description: ok
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Order' }
components:
  parameters:
    UserId:  { name: userId,  in: path, required: true, schema: { type: string, minLength: 1 } }
    OrderId: { name: orderId, in: path, required: true, schema: { type: string, minLength: 1 } }
  schemas:
    Order: { type: object, properties: { orderId: { type: string } } }
`);

      await generate(config, { contractsOnly: true });

      const types = read('contracts/core/schemas/types.ts');
      expect(types).toMatch(/export interface Order_getOrderParams \{\n {2}userId: string;\n {2}orderId: string;\n\}/);
      expect(types).toContain('export type Order_getOrderInput = Order_getOrderParams;');
      expect(read('contracts/core/schemas/validators.ts')).toMatch(/"\$id": "Order_getOrderPathParams"[\s\S]*"userId"[\s\S]*"orderId"/);

      const [route] = (await buildTemplateContext(loadOpenAPISpec(specPath), 'core')).routes;
      expect(route.pathParams.map(p => p.name)).toEqual(['userId', 'orderId']);
      expect(route.paramsType).toBe('Order_getOrderParams');
    });

    it('fails on a parameter $ref that does not resolve', async () => {
      const { config } = setupSpec(`
openapi: 3.0.3
info: { title: T, version: 1.0.0 }
paths:
  /orders/{orderId}:
    get:
      operationId: getOrder
      x-micro-contracts-service: Order
      x-micro-contracts-method: getOrder
      parameters:
        - $ref: '#/components/parameters/Missing'
      responses:
        '200': { description: ok }
`);

      await expect(generate(config, { contractsOnly: true }))
        .rejects.toThrow(/#\/components\/parameters\/Missing/);
    });

    it('resolves responses and request bodies held in components', async () => {
      const { specPath, config } = setupSpec(`
openapi: 3.0.3
info: { title: T, version: 1.0.0 }
paths:
  /orders:
    post:
      operationId: createOrder
      x-micro-contracts-service: Order
      x-micro-contracts-method: createOrder
      requestBody: { $ref: '#/components/requestBodies/CreateOrderBody' }
      responses:
        '201': { $ref: '#/components/responses/OrderResponse' }
  /orders/{orderId}:
    get:
      operationId: getOrder
      x-micro-contracts-service: Order
      x-micro-contracts-method: getOrder
      parameters:
        - { name: orderId, in: path, required: true, schema: { type: string } }
      responses:
        '200': { $ref: '#/components/responses/OrderResponse' }
        '404': { $ref: '#/components/responses/NotFound' }
components:
  requestBodies:
    CreateOrderBody:
      required: true
      content: { application/json: { schema: { $ref: '#/components/schemas/CreateOrderRequest' } } }
  responses:
    OrderResponse:
      description: the order
      content: { application/json: { schema: { $ref: '#/components/schemas/Order' } } }
    NotFound:
      description: not found
      content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
  schemas:
    Order: { type: object, properties: { orderId: { type: string } } }
    CreateOrderRequest: { type: object, properties: { quantity: { type: integer } } }
    Error: { type: object, required: [message], properties: { message: { type: string } } }
`);

      await generate(config, { contractsOnly: true });
      expect(read('contracts/core/schemas/types.ts'))
        .toContain('export type Order_createOrderInput = { data: CreateOrderRequest };');

      const { routes } = await buildTemplateContext(loadOpenAPISpec(specPath), 'core');
      const getOrder = routes.find(r => r.operationId === 'getOrder')!;
      expect(getOrder.responseType).toBe('Order');
      expect(getOrder.responses).toEqual([
        { statusCode: '200', schemaName: 'Order' },
        { statusCode: '404', schemaName: 'Error' },
      ]);
      const createOrder = routes.find(r => r.operationId === 'createOrder')!;
      expect(createOrder.requestBody).toEqual({ schemaName: 'CreateOrderRequest', required: true });
      expect(createOrder.requestType).toBe('CreateOrderRequest');
      expect(createOrder.responseType).toBe('Order');
    });

    it('fails on a response $ref that does not resolve', async () => {
      const { config } = setupSpec(`
openapi: 3.0.3
info: { title: T, version: 1.0.0 }
paths:
  /orders:
    get:
      operationId: getOrders
      x-micro-contracts-service: Order
      x-micro-contracts-method: getOrders
      responses:
        '200': { $ref: '#/components/responses/Missing' }
`);

      await expect(generate(config, { contractsOnly: true }))
        .rejects.toThrow(/#\/components\/responses\/Missing/);
    });

    it('validates the query of an operation that also has path parameters (starter Fastify routes)', async () => {
      const { config } = setupSpec(`
openapi: 3.0.3
info: { title: T, version: 1.0.0 }
paths:
  /patients/{patientId}:
    get:
      operationId: getPatient
      x-micro-contracts-service: Patient
      x-micro-contracts-method: getPatient
      parameters:
        - { name: patientId, in: path, required: true, schema: { type: string } }
        - { name: phrPeriod, in: query, required: false, schema: { type: string, enum: [1W, 1M, 3M] } }
      responses:
        '200': { description: ok }
`);
      const received: unknown[] = [];
      const app = await serveWithStarterRoutes(config, {
        patient: { getPatient: async (input: unknown) => { received.push(input); } },
      });

      try {
        const invalid = await app.inject({ method: 'GET', url: '/patients/p1?phrPeriod=X' });
        expect(invalid.statusCode).toBe(400);

        const valid = await app.inject({ method: 'GET', url: '/patients/p1?phrPeriod=1W' });
        expect(valid.statusCode).toBe(200);
        expect(received).toEqual([{ patientId: 'p1', phrPeriod: '1W' }]);
      } finally {
        await app.close();
      }
    });

    it('validates an inline request body (starter Fastify routes)', async () => {
      const { config } = setupSpec(`
openapi: 3.0.3
info: { title: T, version: 1.0.0 }
paths:
  /orders:
    post:
      operationId: createOrder
      x-micro-contracts-service: Order
      x-micro-contracts-method: createOrder
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [qty]
              properties:
                qty: { type: integer }
      responses:
        '201': { description: created }
`);
      const received: unknown[] = [];
      const app = await serveWithStarterRoutes(config, {
        order: { createOrder: async (input: unknown) => { received.push(input); } },
      });

      try {
        const invalid = await app.inject({ method: 'POST', url: '/orders', payload: { qty: 'many' } });
        expect(invalid.statusCode).toBe(400);

        const valid = await app.inject({ method: 'POST', url: '/orders', payload: { qty: 2 } });
        expect(valid.statusCode).toBe(201);
        expect(received).toEqual([{ data: { qty: 2 } }]);
      } finally {
        await app.close();
      }
    });

    it('names an inline request body of any shape, and validates and passes it (starter Fastify routes)', async () => {
      const { config } = setupSpec(`
openapi: 3.0.3
info: { title: T, version: 1.0.0 }
paths:
  /tags:
    put:
      operationId: setTags
      x-micro-contracts-service: Tag
      x-micro-contracts-method: setTags
      requestBody:
        required: true
        content:
          application/json:
            schema: { type: array, items: { type: string } }
      responses:
        '204': { description: ok }
`);
      const received: unknown[] = [];
      const app = await serveWithStarterRoutes(config, {
        tag: { setTags: async (input: unknown) => { received.push(input); } },
      });

      try {
        const types = read('contracts/core/schemas/types.ts');
        expect(types).toContain('export type Tag_setTagsBody = string[];');
        expect(types).toContain('export type Tag_setTagsInput = { data: Tag_setTagsBody };');

        const invalid = await app.inject({ method: 'PUT', url: '/tags', payload: { tags: 'a' } });
        expect(invalid.statusCode).toBe(400);

        await app.inject({ method: 'PUT', url: '/tags', payload: ['a', 'b'] });
        expect(received).toEqual([{ data: ['a', 'b'] }]);
      } finally {
        await app.close();
      }
    });

    it('answers a 202 or 2XX operation with that response, in the service and the route alike', async () => {
      const { specPath, config } = setupSpec(`
openapi: 3.0.3
info: { title: T, version: 1.0.0 }
paths:
  /jobs:
    post:
      operationId: startJob
      x-micro-contracts-service: Job
      x-micro-contracts-method: startJob
      responses:
        '202':
          description: accepted
          content: { application/json: { schema: { $ref: '#/components/schemas/Job' } } }
  /things:
    get:
      operationId: listThings
      x-micro-contracts-service: Job
      x-micro-contracts-method: listThings
      responses:
        '2XX':
          description: ok
          content: { application/json: { schema: { $ref: '#/components/schemas/Things' } } }
        '400':
          description: bad
          content: { application/json: { schema: { $ref: '#/components/schemas/Problem' } } }
components:
  schemas:
    Job: { type: object, properties: { id: { type: string } } }
    Things: { type: object, properties: { items: { type: array, items: { type: string } } } }
    Problem: { type: object, properties: { title: { type: string } } }
`);

      await generate(config, { contractsOnly: true });
      const service = read('contracts/core/services/JobServiceApi.ts');
      expect(service).toContain('startJob(input: Job_startJobInput): Promise<Job>;');
      expect(service).toContain('listThings(input: Job_listThingsInput): Promise<Things>;');

      const { routes } = await buildTemplateContext(loadOpenAPISpec(specPath), 'core');
      const route = (id: string) => routes.find(r => r.operationId === id)!;
      expect(route('startJob')).toMatchObject({ responseType: 'Job', successStatus: 202 });
      expect(route('listThings')).toMatchObject({ responseType: 'Things', successStatus: 200 });
    });

    it('names an inline success response, and types, validates and routes it by that name', async () => {
      const { specPath, config } = setupSpec(`
openapi: 3.0.3
info: { title: T, version: 1.0.0 }
paths:
  /stats:
    get:
      operationId: getStats
      x-micro-contracts-service: Stats
      x-micro-contracts-method: getStats
      responses:
        '200':
          description: ok
          content:
            application/json:
              schema:
                type: object
                required: [count]
                properties:
                  count: { type: integer }
`);

      await generate(config, { contractsOnly: true });
      expect(read('contracts/core/schemas/types.ts'))
        .toMatch(/export interface Stats_getStatsResponse \{\n {2}count: number;\n\}/);
      expect(read('contracts/core/schemas/validators.ts')).toContain('"$id": "Stats_getStatsResponse"');
      expect(read('contracts/core/services/StatsServiceApi.ts'))
        .toContain('getStats(input: Stats_getStatsInput): Promise<Stats_getStatsResponse>;');

      const [route] = (await buildTemplateContext(loadOpenAPISpec(specPath), 'core')).routes;
      expect(route).toMatchObject({ responseType: 'Stats_getStatsResponse', successStatus: 200 });
    });

    it.each([
      ['request body', `
      requestBody:
        required: true
        content:
          application/x-www-form-urlencoded:
            schema: { type: object, properties: { name: { type: string } } }
      responses:
        '200': { description: ok }`, /POST \/files requestBody declares 'application\/x-www-form-urlencoded', which generated code cannot carry\. Remove it, and declare the body as one of application\/json, multipart\/form-data\./],
      ['success response', `
      responses:
        '200':
          description: ok
          content:
            application/pdf:
              schema: { type: string, format: binary }`, /POST \/files response 200 declares 'application\/pdf', which generated code cannot carry\. Remove it, and declare the body as one of application\/json, text\/event-stream, application\/x-ndjson, application\/jsonl\./],
    ])('fails on a %s in a media type generated code cannot carry', async (_label, operation, message) => {
      const { specPath, config } = setupSpec(`
openapi: 3.0.3
info: { title: T, version: 1.0.0 }
paths:
  /files:
    post:
      operationId: upload
      x-micro-contracts-service: File
      x-micro-contracts-method: upload${operation}
`);

      await expect((async () => lintSpec(loadOpenAPISpec(specPath)))()).rejects.toThrow(message);
      await expect(generate(config, { skipLint: true, contractsOnly: true })).rejects.toThrow(message);
    });

    describe('malformed references and null values', () => {
      /** A document with the operation GET /items of `operation` (YAML, indented under it) and `components` (YAML). */
      const itemsSpec = (operation: string, components = '{}') => yaml.load(`
openapi: 3.0.3
info: { title: T, version: 1.0.0 }
paths:
  /items:
    get:
${operation}
components: ${components}
`) as OpenAPISpec;

      it('rejects a $ref that is not a string, naming its value', async () => {
        await expect(lintSpec(itemsSpec(`      parameters: [{ $ref: 5 }]
      responses: { '200': { description: ok } }`))).rejects.toThrow(
          "$ref '5' at GET /items must point at #/components/parameters/<name>."
        );
        await expect(lintSpec(itemsSpec(`      parameters: [{ $ref: '#/components/parameters/Hop' }]
      responses: { '200': { description: ok } }`, '{ parameters: { Hop: { $ref: [1, 2] } } }'))).rejects.toThrow(
          "$ref '[1,2]' at GET /items must point at #/components/parameters/<name>."
        );
      });

      it('rejects a $ref to an inherited member name, which names no component', async () => {
        await expect(lintSpec(itemsSpec(`      parameters: [{ $ref: '#/components/parameters/constructor' }]
      responses: { '200': { description: ok } }`, '{ parameters: { q: { name: q, in: query } } }'))).rejects.toThrow(
          "$ref '#/components/parameters/constructor' at GET /items does not resolve: components.parameters has no 'constructor'."
        );
      });

      it('reads a null parameter, response, media type or event as a value of no members', async () => {
        const operations = resolveOperations(itemsSpec(`      parameters: [null]
      responses:
        '200': { content: { application/json: null } }
        '404': null`));
        const resolved = await operations.get('/items', 'get');
        expect(resolved.parameters).toEqual([null]);
        expect(resolved.success).toEqual({ statusCode: '200', status: 200, body: { kind: 'json', mediaType: 'application/json', schema: {} } });
        expect(resolved.otherResponses).toEqual([{ statusCode: '404', body: undefined }]);
        await expect(resolveOperations(itemsSpec(`      responses: { '200': { content: { text/event-stream: { x-stream-event: null } } } }`)).get('/items', 'get')).rejects.toThrow(
          "GET /items response 200 declares 'text/event-stream' without x-stream-event."
        );
      });
    });

    describe('form bodies', () => {
      /** A spec with one operation taking a multipart/form-data body of `schema` (YAML) */
      function formSpec(schema: string): string {
        return `
openapi: 3.1.0
info: { title: T, version: 1.0.0 }
paths:
  /photos:
    post:
      operationId: upload
      x-micro-contracts-service: Photo
      x-micro-contracts-method: upload
      requestBody:
        required: true
        content:
          multipart/form-data:
            schema: ${schema}
            encoding:
              photo: { contentType: image/jpeg }
      responses:
        '201':
          description: stored
          content: { application/json: { schema: { $ref: '#/components/schemas/Stored' } } }
components:
  schemas:
    PhotoUpload:
      type: object
      required: [jan, photo]
      additionalProperties: false
      properties:
        jan: { type: string, pattern: '^[0-9]{13}$' }
        rating: { type: integer }
        photo: { type: string, contentEncoding: binary, contentMediaType: image/jpeg, maxLength: 2097152 }
        scans: { type: array, items: { type: string, format: binary } }
        tags: { type: array, items: { $ref: '#/components/schemas/Tag' } }
    Tag: { type: string, enum: [front, back] }
    Stored: { type: object, required: [storedAt], properties: { storedAt: { type: string, format: date-time } } }
`;
      }

      it('types a form\'s files as bytes, and validates and routes it by its schema', async () => {
        const { specPath, config } = setupSpec(formSpec(`{ $ref: '#/components/schemas/PhotoUpload' }`));

        expect((await lintSpec(loadOpenAPISpec(specPath))).valid).toBe(true);
        await generate(config, { contractsOnly: true });
        const types = read('contracts/core/schemas/types.ts');
        // The schema's own type is unchanged: validators.ts validates the form by it
        expect(types).toMatch(/export interface PhotoUpload \{\n {2}jan: string;\n {2}rating\?: number;\n {2}photo: string;\n {2}scans\?: string\[\];\n {2}tags\?: Tag\[\];\n\}/);
        expect(types).toMatch(/export interface Photo_uploadForm \{\n {2}jan: string;\n {2}rating\?: number;\n {2}photo: Uint8Array;\n {2}scans\?: Uint8Array\[\];\n {2}tags\?: Tag\[\];\n\}/);
        expect(types).toContain('export type Photo_uploadInput = { data: Photo_uploadForm };');
        expect(read('contracts/core/schemas/validators.ts')).toContain('"$id": "PhotoUpload"');
        expect(read('contracts/core/services/PhotoServiceApi.ts'))
          .toContain('upload(input: Photo_uploadInput): Promise<Stored>;');
        expect(read('contracts/core/forms/index.ts')).toContain('export async function readForm');
        expect(read('contracts/core/index.ts')).toContain("export * from './forms/index.js';");

        const [route] = (await buildTemplateContext(loadOpenAPISpec(specPath), 'core')).routes;
        expect(route.requestBody).toBeUndefined();
        expect(route.requestType).toBeUndefined();
        expect(route.form).toEqual({
          schemaName: 'PhotoUpload',
          type: 'Photo_uploadForm',
          required: true,
          files: [{ name: 'photo', many: false }, { name: 'scans', many: true }],
        });
      });

      it('gives the service an inline form without files as its schema types it', async () => {
        const { specPath, config } = setupSpec(formSpec(`{ type: object, required: [jan], properties: { jan: { type: string } } }`));

        await generate(config, { contractsOnly: true });
        const types = read('contracts/core/schemas/types.ts');
        expect(types).toContain('export type Photo_uploadInput = { data: Photo_uploadBody };');
        expect(types).not.toContain('Photo_uploadForm');
        expect(read('contracts/core/schemas/validators.ts')).toContain('"$id": "Photo_uploadBody"');

        const [route] = (await buildTemplateContext(loadOpenAPISpec(specPath), 'core')).routes;
        expect(route.form).toEqual({ schemaName: 'Photo_uploadBody', type: 'Photo_uploadBody', required: true, files: [] });
      });

      it('generates the contract of a module whose form operation\'s routes and client are not generated', async () => {
        const { config } = setupSpec(formSpec(`{ $ref: '#/components/schemas/PhotoUpload' }`));
        const disabled = { enabled: false, output: path.join(tmpDir, 'never.ts'), template: path.join(tmpDir, 'never.hbs') };
        fs.writeFileSync(path.join(tmpDir, 'adapter.hbs'), '{{#each routes}}{{operationId}}\n{{/each}}');
        config.defaults!.outputs = {
          routes: disabled,
          'frontend-api': disabled,
          adapter: { output: path.join(tmpDir, 'server/adapter.generated.txt'), template: path.join(tmpDir, 'adapter.hbs') },
        };

        await generate(config);
        expect(read('contracts/core/schemas/types.ts')).toContain('export type Photo_uploadInput = { data: Photo_uploadForm };');
        expect(read('server/adapter.generated.txt')).toBe('upload\n');
        expect(fs.existsSync(path.join(tmpDir, 'never.ts'))).toBe(false);
      });

      it.each([
        ['without a schema', `
            encoding: {}`, /POST \/photos requestBody declares 'multipart\/form-data' without an object schema of properties/],
        ['whose schema is not an object', `
            schema: { type: string }`, /POST \/photos requestBody declares 'multipart\/form-data' without an object schema of properties/],
        ['with an object property', `
            schema: { type: object, properties: { meta: { type: object, properties: { a: { type: string } } } } }`,
        /POST \/photos requestBody 'multipart\/form-data' property 'meta' is neither a field .* nor a file .*, which generated code cannot carry/],
        ['with a nullable field', `
            schema: { type: object, properties: { note: { type: [string, 'null'] } } }`,
        /POST \/photos requestBody 'multipart\/form-data' property 'note' is neither a field/],
      ])('fails on a form %s', async (_label, media, message) => {
        const { specPath } = setupSpec(formSpec(`{ $ref: '#/components/schemas/PhotoUpload' }`)
          .replace(/\n {12}schema: \{ \$ref: '#\/components\/schemas\/PhotoUpload' \}\n {12}encoding:\n {14}photo: \{ contentType: image\/jpeg \}/, media));
        await expect((async () => lintSpec(loadOpenAPISpec(specPath)))()).rejects.toThrow(message);
      });
    });

    describe('stream responses', () => {
      /** A spec with one operation answering with `mediaType`, its event given by `event` (YAML). */
      function streamSpec(mediaType: string, event: string): string {
        return `
openapi: 3.0.3
info: { title: T, version: 1.0.0 }
paths:
  /chat:
    post:
      operationId: chat
      x-micro-contracts-service: Chat
      x-micro-contracts-method: chat
      requestBody: { required: true, content: { application/json: { schema: { $ref: '#/components/schemas/ChatRequest' } } } }
      responses:
        '200':
          description: events
          content:
            ${mediaType}:
${event}
components:
  schemas:
    ChatRequest: { type: object, required: [prompt], properties: { prompt: { type: string } } }
    TextDelta: { type: object, required: [type, text], properties: { type: { type: string, enum: [text] }, text: { type: string } } }
    StreamEnd: { type: object, required: [type], properties: { type: { type: string, enum: [end] } } }
    ChatEvent:
      oneOf: [ { $ref: '#/components/schemas/TextDelta' }, { $ref: '#/components/schemas/StreamEnd' } ]
      discriminator: { propertyName: type }
`;
      }

      const inlineEvent = `              x-stream-event:
                oneOf: [ { $ref: '#/components/schemas/TextDelta' }, { $ref: '#/components/schemas/StreamEnd' } ]
                discriminator: { propertyName: type }`;
      const refEvent = `              x-stream-event: { $ref: '#/components/schemas/ChatEvent' }`;

      it.each([
        ['text/event-stream', 'sse', inlineEvent, 'Chat_chatEvent'],
        ['application/x-ndjson', 'ndjson', refEvent, 'ChatEvent'],
      ])('types, validates and routes the events of a %s response', async (mediaType, format, event, eventType) => {
        const { specPath, config } = setupSpec(streamSpec(mediaType, event));

        await generate(config, { contractsOnly: true });
        if (eventType === 'Chat_chatEvent') {
          expect(read('contracts/core/schemas/types.ts')).toContain('export type Chat_chatEvent = (TextDelta | StreamEnd);');
        }
        expect(read('contracts/core/schemas/validators.ts')).toMatch(new RegExp(`allSchemas = \\[[^\\]]*\\b${eventType},`));
        expect(read('contracts/core/services/ChatServiceApi.ts'))
          .toContain(`chat(input: Chat_chatInput): AsyncIterable<${eventType}>;`);
        expect(read('contracts/core/streams/index.ts')).toContain('export async function* encodeStream');

        const [route] = (await buildTemplateContext(loadOpenAPISpec(specPath), 'core')).routes;
        expect(route).toMatchObject({
          successStatus: 200,
          responseType: 'void',
          stream: { format, mediaType, eventType, discriminator: 'type' },
        });
      });

      it.each(['text/event-stream', 'application/x-ndjson'])('fails on a %s response without x-stream-event', async (mediaType) => {
        const { specPath } = setupSpec(streamSpec(mediaType, `              schema: { type: string }`));
        await expect((async () => lintSpec(loadOpenAPISpec(specPath)))()).rejects.toThrow(new RegExp(`POST /chat response 200 declares '${mediaType}' without x-stream-event`));
      });

      it.each(['text/event-stream', 'application/x-ndjson'])('fails on %s events without a discriminator', async (mediaType) => {
        const { specPath } = setupSpec(streamSpec(mediaType, `              x-stream-event: { $ref: '#/components/schemas/TextDelta' }`));
        await expect((async () => lintSpec(loadOpenAPISpec(specPath)))()).rejects.toThrow(/POST \/chat response 200 declares stream events without a discriminator/);
      });
    });
  });
});

// foo-log-inc/micro-contracts#217: examples/packages/contract/_shared/overlays/index.ts said it was auto-generated
// (and the manifest of generated files listed it), but generate never wrote it and nothing used it.
describe('the examples', () => {
  it('every file that says it is auto-generated is written by generate', async () => {
    const examples = path.resolve(__dirname, '..', 'examples');
    const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'examples-generated-'));
    const previous = process.cwd();
    try {
      fs.cpSync(examples, copy, { recursive: true, filter: (source) => path.basename(source) !== 'node_modules' });
      // The files whose header says they are generated (the redocly output is HTML, written by another tool).
      const generated: string[] = [];
      const walk = (dir: string): void => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const file = path.join(dir, entry.name);
          if (entry.isDirectory()) walk(file);
          else if (/\.(ts|yaml)$/.test(entry.name) && /Auto-generated/i.test(fs.readFileSync(file, 'utf-8').split('\n').slice(0, 6).join('\n'))) {
            generated.push(path.relative(copy, file));
          }
        }
      };
      walk(copy);
      expect(generated.length).toBeGreaterThan(0);
      for (const file of generated) fs.rmSync(path.join(copy, file));

      process.chdir(copy);
      await generate(loadConfig(path.join(copy, 'micro-contracts.config.yaml')));

      expect(generated.filter((file) => !fs.existsSync(path.join(copy, file)))).toEqual([]);
    } finally {
      process.chdir(previous);
      fs.rmSync(copy, { recursive: true, force: true });
    }
  }, 120_000);
});
