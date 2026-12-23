/**
 * Auto-generated Fastify routes
 * Generated from: Core API v1.0.0
 * DO NOT EDIT MANUALLY
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { allSchemas } from '@project/contract/core/schemas/index.js';
import * as types from '@project/contract/core/schemas/types.js';
import { User_getUsersHeaderParams, User_createUserHeaderParams, User_getUserByIdHeaderParams, User_updateUserHeaderParams, User_deleteUserHeaderParams, Tenant_getDataHeaderParams, Tenant_createDataHeaderParams, Admin_getStatsHeaderParams, Admin_suspendUserHeaderParams, User_getSessionHeaderParams, Health_checkHeaderParams, } from '@project/contract/core/schemas/validators.js';
import { runOverlays, type HttpRequest } from './overlayAdapter.generated.js';
import { parseCookies } from '@project/contract/core/http/index.js';

/** Refuse a part of the request its schema does not admit, as Fastify refuses the parts it validates itself */
function validatePart(req: FastifyRequest, schema: object, data: unknown, part: 'body' | 'cookies' | 'overlay'): void {
  const check = req.compileValidationSchema(schema);
  if (check(data)) return;
  throw Object.assign(
    new Error((check.errors ?? []).map(e => `${part}${e.instancePath} ${e.message}`).join(', ')),
    { statusCode: 400, code: 'FST_ERR_VALIDATION', validation: check.errors, validationContext: part },
  );
}

/** The request as the overlays read it */
function toHttpRequest(req: FastifyRequest, cookies: ReadonlyMap<string, string>): HttpRequest {
  return {
    headers: req.headers as Record<string, string | string[] | undefined>,
    params: req.params as Record<string, string>,
    query: req.query as Record<string, unknown>,
    cookies,
    body: undefined,
    validate: (schema, input) => validatePart(req, schema, input, 'overlay'),
  };
}

/** Answer with an overlay's refusal */
function sendError(reply: FastifyReply, error: types.ProblemDetails): FastifyReply {
  return reply.status(error.status).send(error);
}

export async function registerRoutes(fastify: FastifyInstance): Promise<void> {
  // A component referenced from a shared file is a schema of every module that
  // references it: the first module registers it, and a module defining a
  // different schema under the same id is an error.
  for (const schema of allSchemas) {
    const registered = fastify.getSchema(schema.$id);
    if (registered === undefined) {
      fastify.addSchema(schema);
    } else if (JSON.stringify(registered) !== JSON.stringify(schema)) {
      throw new Error(`Schema '${schema.$id}' is already registered with a different definition`);
    }
  }

  const { admin, health, tenant, user } = fastify.services.core;
  const handlers = fastify.overlayHandlers;

  // GET /api/users [PUBLISHED]
  fastify.get('/api/users', {
    onRequest: async (req: FastifyRequest, reply: FastifyReply) => {
      const cookies = parseCookies(req.headers.cookie);
      const result = await runOverlays('getUsers', ['requireAuth'], handlers, toHttpRequest(req, cookies));
      if (!result.success) return sendError(reply, result.error);
    },
    schema: {
      querystring: { $ref: 'User_getUsersQueryParams#' },
      headers: User_getUsersHeaderParams,
      response: { '200': { $ref: 'UserListResponse#' } },
    },
  }, async (req: FastifyRequest, reply: FastifyReply) => {
    // Build input object (always required, even if empty)
    const input: types.User_getUsersInput = {
      ...(Object.fromEntries(['limit', 'offset', ].flatMap(name => {
        const query = req.query as Record<string, unknown>;
        return Object.hasOwn(query, name) ? [[name, query[name]]] : [];
      })) as unknown as types.User_getUsersParams),
    };
    const output = await user.getUsers(input);
    return reply.code(200).send(output);
  });

  // POST /api/users [PUBLISHED]
  fastify.post('/api/users', {
    onRequest: async (req: FastifyRequest, reply: FastifyReply) => {
      const cookies = parseCookies(req.headers.cookie);
      const result = await runOverlays('createUser', ['requireAuth'], handlers, toHttpRequest(req, cookies));
      if (!result.success) return sendError(reply, result.error);
    },
    schema: {
      headers: User_createUserHeaderParams,
      body: { $ref: 'CreateUserRequest#' },
      response: { '201': { $ref: 'User#' } },
    },
  }, async (req: FastifyRequest, reply: FastifyReply) => {
    // Build input object (always required, even if empty)
    const input: types.User_createUserInput = {
      data: req.body as types.CreateUserRequest,
    };
    const output = await user.createUser(input);
    return reply.code(201).send(output);
  });

  // GET /api/users/{id} [PUBLISHED]
  fastify.get('/api/users/:id', {
    onRequest: async (req: FastifyRequest, reply: FastifyReply) => {
      const cookies = parseCookies(req.headers.cookie);
      const result = await runOverlays('getUserById', ['requireAuth'], handlers, toHttpRequest(req, cookies));
      if (!result.success) return sendError(reply, result.error);
    },
    schema: {
      params: { $ref: 'User_getUserByIdPathParams#' },
      headers: User_getUserByIdHeaderParams,
      response: { '200': { $ref: 'User#' } },
    },
  }, async (req: FastifyRequest, reply: FastifyReply) => {
    // Build input object (always required, even if empty)
    const input: types.User_getUserByIdInput = {
      ...(req.params as types.User_getUserByIdParams),
    };
    const output = await user.getUserById(input);
    return reply.code(200).send(output);
  });

  // PUT /api/users/{id}
  fastify.put('/api/users/:id', {
    onRequest: async (req: FastifyRequest, reply: FastifyReply) => {
      const cookies = parseCookies(req.headers.cookie);
      const result = await runOverlays('updateUser', ['requireAuth'], handlers, toHttpRequest(req, cookies));
      if (!result.success) return sendError(reply, result.error);
    },
    schema: {
      params: { $ref: 'User_updateUserPathParams#' },
      headers: User_updateUserHeaderParams,
      body: { $ref: 'UpdateUserRequest#' },
      response: { '200': { $ref: 'User#' } },
    },
  }, async (req: FastifyRequest, reply: FastifyReply) => {
    // Build input object (always required, even if empty)
    const input: types.User_updateUserInput = {
      ...(req.params as types.User_updateUserParams),
      data: req.body as types.UpdateUserRequest,
    };
    const output = await user.updateUser(input);
    return reply.code(200).send(output);
  });

  // DELETE /api/users/{id}
  fastify.delete('/api/users/:id', {
    onRequest: async (req: FastifyRequest, reply: FastifyReply) => {
      const cookies = parseCookies(req.headers.cookie);
      const result = await runOverlays('deleteUser', ['requireAuth', 'requireAdmin'], handlers, toHttpRequest(req, cookies));
      if (!result.success) return sendError(reply, result.error);
    },
    schema: {
      params: { $ref: 'User_deleteUserPathParams#' },
      headers: User_deleteUserHeaderParams,
    },
  }, async (req: FastifyRequest, reply: FastifyReply) => {
    // Build input object (always required, even if empty)
    const input: types.User_deleteUserInput = {
      ...(req.params as types.User_deleteUserParams),
    };
    await user.deleteUser(input);
    return reply.code(204).send();
  });

  // GET /api/tenant/data
  fastify.get('/api/tenant/data', {
    onRequest: async (req: FastifyRequest, reply: FastifyReply) => {
      const cookies = parseCookies(req.headers.cookie);
      const result = await runOverlays('getTenantData', ['requireAuth', 'tenantIsolation', 'rateLimit'], handlers, toHttpRequest(req, cookies));
      if (!result.success) return sendError(reply, result.error);
    },
    schema: {
      headers: Tenant_getDataHeaderParams,
      response: { '200': { $ref: 'TenantData#' } },
    },
  }, async (req: FastifyRequest, reply: FastifyReply) => {
    // Build input object (always required, even if empty)
    const input: types.Tenant_getDataInput = {
    };
    const output = await tenant.getData(input);
    return reply.code(200).send(output);
  });

  // POST /api/tenant/data
  fastify.post('/api/tenant/data', {
    onRequest: async (req: FastifyRequest, reply: FastifyReply) => {
      const cookies = parseCookies(req.headers.cookie);
      const result = await runOverlays('createTenantData', ['requireAuth', 'tenantIsolation', 'rateLimit'], handlers, toHttpRequest(req, cookies));
      if (!result.success) return sendError(reply, result.error);
    },
    schema: {
      headers: Tenant_createDataHeaderParams,
      body: { $ref: 'CreateTenantDataRequest#' },
      response: { '201': { $ref: 'TenantData#' } },
    },
  }, async (req: FastifyRequest, reply: FastifyReply) => {
    // Build input object (always required, even if empty)
    const input: types.Tenant_createDataInput = {
      data: req.body as types.CreateTenantDataRequest,
    };
    const output = await tenant.createData(input);
    return reply.code(201).send(output);
  });

  // GET /api/admin/stats
  fastify.get('/api/admin/stats', {
    onRequest: async (req: FastifyRequest, reply: FastifyReply) => {
      const cookies = parseCookies(req.headers.cookie);
      const result = await runOverlays('getSystemStats', ['requireAuth', 'requireAdmin'], handlers, toHttpRequest(req, cookies));
      if (!result.success) return sendError(reply, result.error);
    },
    schema: {
      headers: Admin_getStatsHeaderParams,
      response: { '200': { $ref: 'SystemStats#' } },
    },
  }, async (req: FastifyRequest, reply: FastifyReply) => {
    // Build input object (always required, even if empty)
    const input: types.Admin_getStatsInput = {
    };
    const output = await admin.getStats(input);
    return reply.code(200).send(output);
  });

  // POST /api/admin/users/{id}/suspend
  fastify.post('/api/admin/users/:id/suspend', {
    onRequest: async (req: FastifyRequest, reply: FastifyReply) => {
      const cookies = parseCookies(req.headers.cookie);
      const result = await runOverlays('suspendUser', ['requireAuth', 'requireAdmin'], handlers, toHttpRequest(req, cookies));
      if (!result.success) return sendError(reply, result.error);
    },
    schema: {
      params: { $ref: 'Admin_suspendUserPathParams#' },
      headers: Admin_suspendUserHeaderParams,
      body: { $ref: 'SuspendUserRequest#' },
      response: { '200': { $ref: 'AdminUser#' } },
    },
  }, async (req: FastifyRequest, reply: FastifyReply) => {
    // Build input object (always required, even if empty)
    const input: types.Admin_suspendUserInput = {
      ...(req.params as types.Admin_suspendUserParams),
      data: req.body as types.SuspendUserRequest,
    };
    const output = await admin.suspendUser(input);
    return reply.code(200).send(output);
  });

  // GET /api/session
  const User_getSessionCookieParams = { $ref: 'User_getSessionCookieParams#' };
  fastify.get('/api/session', {
    schema: {
      headers: User_getSessionHeaderParams,
      response: { '200': { $ref: 'Session#' } },
    },
  }, async (req: FastifyRequest, reply: FastifyReply) => {
    const cookies = parseCookies(req.headers.cookie);
    const cookieParams: Record<string, unknown> = {};
    for (const name of ['session_id', ]) {
      const value = cookies.get(name);
      if (value !== undefined) cookieParams[name] = value;
    }
    validatePart(req, User_getSessionCookieParams, cookieParams, 'cookies');
    // Build input object (always required, even if empty)
    const input: types.User_getSessionInput = {
      ...(cookieParams as unknown as types.User_getSessionParams),
    };
    const output = await user.getSession(input);
    return reply.code(200).send(output);
  });

  // GET /api/health [PUBLISHED]
  fastify.get('/api/health', {
    schema: {
      headers: Health_checkHeaderParams,
      response: { '200': { $ref: 'HealthStatus#' } },
    },
  }, async (req: FastifyRequest, reply: FastifyReply) => {
    // Build input object (always required, even if empty)
    const input: types.Health_checkInput = {
    };
    const output = await health.check(input);
    return reply.code(200).send(output);
  });

}
