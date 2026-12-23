import type { FastifyInstance, FastifyRequest } from 'fastify';
import { readParams, type Params } from './http.js';
import { overlays, handlerNames, serviceParams, type Handlers } from './overlay.js';
import { validateRequest } from './validators.js';

type Service = (params: Params, body: unknown, req: FastifyRequest) => unknown;

export function registerRoutes(app: FastifyInstance, services: Record<string, Record<string, Service>>, handlers: Handlers) {
  for (const name of handlerNames) {
    if (typeof handlers?.[name] !== 'function') throw new Error('Missing overlay handler: ' + name);
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/users/:id",
      async handler(req, reply) {
        const params = readParams(req, [
  {
    "name": "id",
    "in": "path",
    "kind": "integer",
    "itemKind": "",
    "nullable": false,
    "effectiveExplode": false,
    "hasDefault": false,
    "defaultValue": null
  }
], aliases);
        validateRequest("users", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["users"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/ping",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("ping", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["ping"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/json",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("json", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["json"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/query",
      async handler(req, reply) {
        const params = readParams(req, [
  {
    "name": "n",
    "in": "query",
    "kind": "integer",
    "itemKind": "",
    "nullable": false,
    "effectiveExplode": true,
    "hasDefault": true,
    "defaultValue": 5
  },
  {
    "name": "sort",
    "in": "query",
    "kind": "string",
    "itemKind": "",
    "nullable": false,
    "effectiveExplode": true,
    "hasDefault": true,
    "defaultValue": "asc"
  }
], aliases);
        validateRequest("query", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["query"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "POST",
      url: "/body",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("body", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["body"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/hooks",
      async onRequest(req, reply) {
        await overlays["a"](req, reply, handlers, aliases);
        if (reply.sent) return reply;
        await overlays["b"](req, reply, handlers, aliases);
        if (reply.sent) return reply;
        await overlays["c"](req, reply, handlers, aliases);
        if (reply.sent) return reply;
      },
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("hooks", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["hooks"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z6",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z6", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z6"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z7",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z7", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z7"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z8",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z8", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z8"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z9",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z9", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z9"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
}
