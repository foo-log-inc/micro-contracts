import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Params } from './http.js';
import * as http from './http.js';
import * as input from './input.js';
import { overlays, handlerNames, serviceParams, type Handlers } from './overlay.js';
import { validateRequest } from './validators.js';

type Service = (params: Params, body: unknown, req: FastifyRequest) => unknown;

export function registerRoutes(app: FastifyInstance, services: Record<string, Record<string, Service>>, handlers: Handlers) {
  for (const name of handlerNames) {
    if (typeof handlers?.[name] !== 'function') throw new Error('Missing overlay handler: ' + name);
  }
  {
    const aliases: Record<string, string> = {
    };
    app.route({
      method: "GET",
      url: "/users/:id",
      async handler(req, reply) {
        const params: Params = {};
        const value0 = input.param0((req.params as Record<string, string>)[aliases["id"] ?? "id"]);
        if (value0 !== undefined) (params.path ??= {})["id"] = value0;
        validateRequest("users", params, req.body);
        const result = await services["A"]["users"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases: Record<string, string> = {
    };
    app.route({
      method: "GET",
      url: "/ping",
      async handler(req, reply) {
        const params: Params = {};
        if (req.body !== undefined) http.invalidInput();
        const result = await services["A"]["ping"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases: Record<string, string> = {
    };
    app.route({
      method: "GET",
      url: "/json",
      async handler(req, reply) {
        const params: Params = {};
        if (req.body !== undefined) http.invalidInput();
        const result = await services["A"]["json"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases: Record<string, string> = {
    };
    app.route({
      method: "GET",
      url: "/query",
      async handler(req, reply) {
        const params: Params = {};
        const value1 = input.param1((req.query as Record<string, unknown>)["n"]);
        if (value1 !== undefined) (params.query ??= {})["n"] = value1;
        const value2 = input.param2((req.query as Record<string, unknown>)["sort"]);
        if (value2 !== undefined) (params.query ??= {})["sort"] = value2;
        validateRequest("query", params, req.body);
        const result = await services["A"]["query"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases: Record<string, string> = {
    };
    app.route({
      method: "POST",
      url: "/body",
      async handler(req, reply) {
        const params: Params = {};
        validateRequest("body", params, req.body, input.bodyMedia(req.body !== undefined, req.headers['content-type']).media);
        const result = await services["A"]["body"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases: Record<string, string> = {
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
        const params: Params = {};
        if (req.body !== undefined) http.invalidInput();
        const result = await services["A"]["hooks"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases: Record<string, string> = {
    };
    app.route({
      method: "GET",
      url: "/z6",
      async handler(req, reply) {
        const params: Params = {};
        if (req.body !== undefined) http.invalidInput();
        const result = await services["A"]["z6"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases: Record<string, string> = {
    };
    app.route({
      method: "GET",
      url: "/z7",
      async handler(req, reply) {
        const params: Params = {};
        if (req.body !== undefined) http.invalidInput();
        const result = await services["A"]["z7"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases: Record<string, string> = {
    };
    app.route({
      method: "GET",
      url: "/z8",
      async handler(req, reply) {
        const params: Params = {};
        if (req.body !== undefined) http.invalidInput();
        const result = await services["A"]["z8"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases: Record<string, string> = {
    };
    app.route({
      method: "GET",
      url: "/z9",
      async handler(req, reply) {
        const params: Params = {};
        if (req.body !== undefined) http.invalidInput();
        const result = await services["A"]["z9"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
}
