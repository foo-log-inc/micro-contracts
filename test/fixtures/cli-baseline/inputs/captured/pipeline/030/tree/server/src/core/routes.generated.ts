/**
 * Auto-generated Fastify routes
 * Generated from: T v1.0.0
 * DO NOT EDIT MANUALLY
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { allSchemas } from '@project/contract/core/schemas/index.js';
import * as types from '@project/contract/core/schemas/types.js';
import { } from '@project/contract/core/schemas/validators.js';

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

  const { a } = fastify.services.core;

  // GET /a
  fastify.get('/a', {
    schema: {
    },
  }, async (req: FastifyRequest, reply: FastifyReply) => {
    // Build input object (always required, even if empty)
    const input: types.A_getInput = {
    };
    await a.get(input);
    return reply.code(200).send();
  });

}
