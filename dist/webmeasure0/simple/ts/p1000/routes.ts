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
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z10",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z10", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z10"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z11",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z11", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z11"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z12",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z12", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z12"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z13",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z13", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z13"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z14",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z14", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z14"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z15",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z15", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z15"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z16",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z16", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z16"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z17",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z17", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z17"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z18",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z18", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z18"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z19",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z19", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z19"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z20",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z20", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z20"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z21",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z21", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z21"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z22",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z22", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z22"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z23",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z23", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z23"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z24",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z24", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z24"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z25",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z25", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z25"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z26",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z26", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z26"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z27",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z27", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z27"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z28",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z28", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z28"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z29",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z29", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z29"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z30",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z30", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z30"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z31",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z31", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z31"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z32",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z32", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z32"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z33",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z33", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z33"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z34",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z34", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z34"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z35",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z35", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z35"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z36",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z36", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z36"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z37",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z37", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z37"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z38",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z38", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z38"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z39",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z39", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z39"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z40",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z40", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z40"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z41",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z41", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z41"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z42",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z42", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z42"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z43",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z43", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z43"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z44",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z44", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z44"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z45",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z45", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z45"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z46",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z46", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z46"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z47",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z47", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z47"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z48",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z48", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z48"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z49",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z49", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z49"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z50",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z50", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z50"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z51",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z51", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z51"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z52",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z52", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z52"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z53",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z53", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z53"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z54",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z54", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z54"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z55",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z55", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z55"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z56",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z56", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z56"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z57",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z57", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z57"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z58",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z58", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z58"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z59",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z59", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z59"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z60",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z60", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z60"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z61",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z61", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z61"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z62",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z62", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z62"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z63",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z63", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z63"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z64",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z64", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z64"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z65",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z65", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z65"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z66",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z66", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z66"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z67",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z67", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z67"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z68",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z68", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z68"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z69",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z69", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z69"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z70",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z70", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z70"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z71",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z71", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z71"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z72",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z72", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z72"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z73",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z73", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z73"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z74",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z74", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z74"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z75",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z75", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z75"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z76",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z76", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z76"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z77",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z77", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z77"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z78",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z78", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z78"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z79",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z79", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z79"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z80",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z80", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z80"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z81",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z81", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z81"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z82",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z82", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z82"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z83",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z83", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z83"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z84",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z84", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z84"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z85",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z85", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z85"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z86",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z86", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z86"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z87",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z87", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z87"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z88",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z88", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z88"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z89",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z89", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z89"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z90",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z90", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z90"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z91",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z91", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z91"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z92",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z92", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z92"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z93",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z93", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z93"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z94",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z94", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z94"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z95",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z95", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z95"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z96",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z96", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z96"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z97",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z97", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z97"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z98",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z98", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z98"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z99",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z99", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z99"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z100",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z100", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z100"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z101",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z101", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z101"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z102",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z102", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z102"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z103",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z103", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z103"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z104",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z104", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z104"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z105",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z105", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z105"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z106",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z106", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z106"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z107",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z107", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z107"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z108",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z108", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z108"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z109",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z109", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z109"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z110",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z110", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z110"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z111",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z111", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z111"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z112",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z112", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z112"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z113",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z113", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z113"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z114",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z114", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z114"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z115",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z115", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z115"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z116",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z116", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z116"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z117",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z117", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z117"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z118",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z118", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z118"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z119",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z119", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z119"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z120",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z120", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z120"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z121",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z121", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z121"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z122",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z122", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z122"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z123",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z123", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z123"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z124",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z124", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z124"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z125",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z125", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z125"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z126",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z126", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z126"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z127",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z127", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z127"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z128",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z128", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z128"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z129",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z129", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z129"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z130",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z130", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z130"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z131",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z131", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z131"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z132",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z132", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z132"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z133",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z133", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z133"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z134",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z134", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z134"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z135",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z135", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z135"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z136",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z136", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z136"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z137",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z137", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z137"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z138",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z138", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z138"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z139",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z139", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z139"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z140",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z140", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z140"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z141",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z141", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z141"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z142",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z142", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z142"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z143",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z143", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z143"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z144",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z144", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z144"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z145",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z145", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z145"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z146",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z146", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z146"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z147",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z147", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z147"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z148",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z148", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z148"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z149",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z149", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z149"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z150",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z150", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z150"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z151",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z151", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z151"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z152",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z152", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z152"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z153",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z153", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z153"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z154",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z154", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z154"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z155",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z155", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z155"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z156",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z156", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z156"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z157",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z157", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z157"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z158",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z158", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z158"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z159",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z159", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z159"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z160",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z160", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z160"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z161",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z161", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z161"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z162",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z162", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z162"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z163",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z163", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z163"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z164",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z164", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z164"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z165",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z165", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z165"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z166",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z166", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z166"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z167",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z167", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z167"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z168",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z168", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z168"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z169",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z169", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z169"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z170",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z170", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z170"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z171",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z171", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z171"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z172",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z172", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z172"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z173",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z173", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z173"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z174",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z174", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z174"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z175",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z175", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z175"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z176",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z176", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z176"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z177",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z177", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z177"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z178",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z178", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z178"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z179",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z179", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z179"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z180",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z180", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z180"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z181",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z181", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z181"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z182",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z182", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z182"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z183",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z183", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z183"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z184",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z184", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z184"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z185",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z185", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z185"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z186",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z186", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z186"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z187",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z187", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z187"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z188",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z188", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z188"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z189",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z189", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z189"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z190",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z190", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z190"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z191",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z191", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z191"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z192",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z192", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z192"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z193",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z193", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z193"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z194",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z194", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z194"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z195",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z195", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z195"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z196",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z196", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z196"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z197",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z197", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z197"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z198",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z198", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z198"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z199",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z199", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z199"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z200",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z200", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z200"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z201",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z201", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z201"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z202",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z202", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z202"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z203",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z203", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z203"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z204",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z204", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z204"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z205",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z205", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z205"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z206",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z206", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z206"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z207",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z207", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z207"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z208",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z208", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z208"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z209",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z209", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z209"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z210",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z210", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z210"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z211",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z211", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z211"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z212",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z212", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z212"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z213",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z213", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z213"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z214",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z214", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z214"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z215",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z215", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z215"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z216",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z216", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z216"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z217",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z217", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z217"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z218",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z218", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z218"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z219",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z219", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z219"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z220",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z220", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z220"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z221",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z221", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z221"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z222",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z222", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z222"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z223",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z223", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z223"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z224",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z224", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z224"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z225",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z225", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z225"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z226",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z226", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z226"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z227",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z227", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z227"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z228",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z228", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z228"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z229",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z229", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z229"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z230",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z230", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z230"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z231",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z231", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z231"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z232",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z232", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z232"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z233",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z233", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z233"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z234",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z234", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z234"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z235",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z235", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z235"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z236",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z236", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z236"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z237",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z237", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z237"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z238",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z238", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z238"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z239",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z239", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z239"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z240",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z240", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z240"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z241",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z241", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z241"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z242",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z242", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z242"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z243",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z243", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z243"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z244",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z244", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z244"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z245",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z245", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z245"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z246",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z246", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z246"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z247",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z247", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z247"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z248",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z248", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z248"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z249",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z249", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z249"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z250",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z250", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z250"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z251",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z251", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z251"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z252",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z252", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z252"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z253",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z253", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z253"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z254",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z254", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z254"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z255",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z255", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z255"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z256",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z256", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z256"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z257",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z257", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z257"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z258",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z258", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z258"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z259",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z259", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z259"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z260",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z260", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z260"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z261",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z261", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z261"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z262",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z262", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z262"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z263",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z263", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z263"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z264",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z264", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z264"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z265",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z265", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z265"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z266",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z266", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z266"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z267",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z267", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z267"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z268",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z268", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z268"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z269",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z269", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z269"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z270",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z270", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z270"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z271",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z271", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z271"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z272",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z272", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z272"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z273",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z273", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z273"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z274",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z274", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z274"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z275",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z275", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z275"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z276",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z276", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z276"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z277",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z277", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z277"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z278",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z278", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z278"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z279",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z279", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z279"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z280",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z280", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z280"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z281",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z281", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z281"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z282",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z282", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z282"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z283",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z283", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z283"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z284",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z284", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z284"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z285",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z285", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z285"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z286",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z286", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z286"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z287",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z287", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z287"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z288",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z288", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z288"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z289",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z289", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z289"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z290",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z290", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z290"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z291",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z291", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z291"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z292",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z292", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z292"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z293",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z293", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z293"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z294",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z294", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z294"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z295",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z295", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z295"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z296",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z296", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z296"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z297",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z297", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z297"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z298",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z298", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z298"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z299",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z299", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z299"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z300",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z300", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z300"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z301",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z301", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z301"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z302",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z302", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z302"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z303",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z303", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z303"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z304",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z304", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z304"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z305",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z305", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z305"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z306",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z306", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z306"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z307",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z307", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z307"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z308",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z308", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z308"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z309",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z309", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z309"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z310",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z310", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z310"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z311",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z311", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z311"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z312",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z312", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z312"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z313",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z313", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z313"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z314",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z314", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z314"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z315",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z315", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z315"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z316",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z316", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z316"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z317",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z317", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z317"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z318",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z318", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z318"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z319",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z319", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z319"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z320",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z320", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z320"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z321",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z321", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z321"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z322",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z322", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z322"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z323",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z323", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z323"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z324",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z324", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z324"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z325",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z325", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z325"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z326",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z326", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z326"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z327",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z327", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z327"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z328",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z328", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z328"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z329",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z329", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z329"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z330",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z330", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z330"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z331",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z331", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z331"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z332",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z332", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z332"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z333",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z333", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z333"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z334",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z334", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z334"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z335",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z335", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z335"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z336",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z336", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z336"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z337",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z337", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z337"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z338",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z338", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z338"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z339",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z339", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z339"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z340",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z340", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z340"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z341",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z341", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z341"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z342",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z342", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z342"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z343",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z343", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z343"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z344",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z344", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z344"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z345",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z345", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z345"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z346",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z346", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z346"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z347",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z347", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z347"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z348",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z348", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z348"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z349",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z349", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z349"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z350",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z350", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z350"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z351",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z351", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z351"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z352",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z352", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z352"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z353",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z353", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z353"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z354",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z354", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z354"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z355",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z355", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z355"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z356",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z356", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z356"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z357",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z357", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z357"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z358",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z358", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z358"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z359",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z359", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z359"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z360",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z360", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z360"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z361",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z361", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z361"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z362",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z362", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z362"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z363",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z363", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z363"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z364",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z364", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z364"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z365",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z365", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z365"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z366",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z366", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z366"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z367",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z367", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z367"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z368",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z368", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z368"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z369",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z369", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z369"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z370",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z370", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z370"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z371",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z371", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z371"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z372",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z372", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z372"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z373",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z373", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z373"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z374",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z374", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z374"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z375",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z375", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z375"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z376",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z376", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z376"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z377",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z377", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z377"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z378",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z378", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z378"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z379",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z379", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z379"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z380",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z380", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z380"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z381",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z381", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z381"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z382",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z382", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z382"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z383",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z383", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z383"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z384",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z384", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z384"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z385",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z385", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z385"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z386",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z386", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z386"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z387",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z387", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z387"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z388",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z388", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z388"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z389",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z389", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z389"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z390",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z390", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z390"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z391",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z391", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z391"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z392",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z392", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z392"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z393",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z393", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z393"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z394",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z394", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z394"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z395",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z395", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z395"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z396",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z396", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z396"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z397",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z397", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z397"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z398",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z398", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z398"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z399",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z399", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z399"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z400",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z400", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z400"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z401",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z401", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z401"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z402",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z402", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z402"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z403",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z403", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z403"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z404",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z404", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z404"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z405",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z405", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z405"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z406",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z406", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z406"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z407",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z407", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z407"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z408",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z408", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z408"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z409",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z409", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z409"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z410",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z410", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z410"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z411",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z411", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z411"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z412",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z412", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z412"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z413",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z413", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z413"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z414",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z414", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z414"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z415",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z415", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z415"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z416",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z416", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z416"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z417",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z417", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z417"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z418",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z418", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z418"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z419",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z419", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z419"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z420",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z420", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z420"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z421",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z421", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z421"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z422",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z422", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z422"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z423",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z423", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z423"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z424",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z424", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z424"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z425",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z425", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z425"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z426",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z426", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z426"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z427",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z427", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z427"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z428",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z428", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z428"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z429",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z429", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z429"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z430",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z430", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z430"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z431",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z431", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z431"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z432",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z432", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z432"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z433",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z433", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z433"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z434",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z434", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z434"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z435",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z435", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z435"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z436",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z436", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z436"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z437",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z437", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z437"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z438",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z438", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z438"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z439",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z439", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z439"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z440",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z440", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z440"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z441",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z441", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z441"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z442",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z442", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z442"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z443",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z443", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z443"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z444",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z444", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z444"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z445",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z445", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z445"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z446",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z446", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z446"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z447",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z447", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z447"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z448",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z448", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z448"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z449",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z449", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z449"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z450",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z450", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z450"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z451",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z451", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z451"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z452",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z452", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z452"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z453",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z453", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z453"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z454",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z454", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z454"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z455",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z455", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z455"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z456",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z456", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z456"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z457",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z457", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z457"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z458",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z458", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z458"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z459",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z459", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z459"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z460",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z460", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z460"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z461",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z461", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z461"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z462",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z462", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z462"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z463",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z463", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z463"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z464",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z464", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z464"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z465",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z465", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z465"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z466",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z466", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z466"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z467",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z467", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z467"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z468",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z468", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z468"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z469",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z469", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z469"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z470",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z470", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z470"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z471",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z471", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z471"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z472",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z472", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z472"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z473",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z473", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z473"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z474",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z474", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z474"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z475",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z475", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z475"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z476",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z476", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z476"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z477",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z477", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z477"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z478",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z478", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z478"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z479",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z479", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z479"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z480",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z480", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z480"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z481",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z481", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z481"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z482",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z482", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z482"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z483",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z483", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z483"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z484",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z484", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z484"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z485",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z485", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z485"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z486",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z486", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z486"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z487",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z487", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z487"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z488",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z488", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z488"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z489",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z489", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z489"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z490",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z490", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z490"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z491",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z491", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z491"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z492",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z492", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z492"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z493",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z493", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z493"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z494",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z494", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z494"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z495",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z495", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z495"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z496",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z496", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z496"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z497",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z497", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z497"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z498",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z498", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z498"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z499",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z499", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z499"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z500",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z500", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z500"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z501",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z501", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z501"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z502",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z502", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z502"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z503",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z503", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z503"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z504",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z504", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z504"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z505",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z505", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z505"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z506",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z506", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z506"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z507",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z507", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z507"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z508",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z508", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z508"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z509",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z509", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z509"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z510",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z510", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z510"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z511",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z511", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z511"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z512",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z512", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z512"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z513",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z513", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z513"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z514",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z514", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z514"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z515",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z515", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z515"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z516",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z516", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z516"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z517",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z517", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z517"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z518",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z518", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z518"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z519",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z519", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z519"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z520",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z520", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z520"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z521",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z521", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z521"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z522",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z522", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z522"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z523",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z523", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z523"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z524",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z524", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z524"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z525",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z525", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z525"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z526",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z526", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z526"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z527",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z527", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z527"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z528",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z528", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z528"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z529",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z529", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z529"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z530",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z530", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z530"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z531",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z531", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z531"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z532",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z532", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z532"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z533",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z533", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z533"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z534",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z534", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z534"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z535",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z535", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z535"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z536",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z536", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z536"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z537",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z537", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z537"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z538",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z538", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z538"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z539",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z539", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z539"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z540",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z540", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z540"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z541",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z541", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z541"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z542",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z542", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z542"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z543",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z543", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z543"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z544",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z544", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z544"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z545",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z545", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z545"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z546",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z546", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z546"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z547",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z547", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z547"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z548",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z548", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z548"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z549",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z549", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z549"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z550",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z550", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z550"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z551",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z551", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z551"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z552",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z552", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z552"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z553",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z553", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z553"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z554",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z554", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z554"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z555",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z555", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z555"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z556",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z556", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z556"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z557",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z557", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z557"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z558",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z558", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z558"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z559",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z559", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z559"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z560",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z560", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z560"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z561",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z561", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z561"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z562",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z562", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z562"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z563",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z563", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z563"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z564",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z564", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z564"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z565",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z565", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z565"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z566",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z566", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z566"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z567",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z567", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z567"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z568",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z568", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z568"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z569",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z569", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z569"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z570",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z570", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z570"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z571",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z571", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z571"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z572",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z572", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z572"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z573",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z573", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z573"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z574",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z574", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z574"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z575",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z575", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z575"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z576",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z576", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z576"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z577",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z577", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z577"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z578",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z578", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z578"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z579",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z579", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z579"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z580",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z580", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z580"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z581",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z581", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z581"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z582",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z582", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z582"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z583",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z583", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z583"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z584",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z584", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z584"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z585",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z585", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z585"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z586",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z586", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z586"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z587",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z587", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z587"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z588",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z588", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z588"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z589",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z589", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z589"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z590",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z590", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z590"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z591",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z591", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z591"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z592",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z592", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z592"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z593",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z593", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z593"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z594",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z594", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z594"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z595",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z595", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z595"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z596",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z596", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z596"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z597",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z597", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z597"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z598",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z598", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z598"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z599",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z599", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z599"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z600",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z600", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z600"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z601",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z601", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z601"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z602",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z602", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z602"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z603",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z603", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z603"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z604",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z604", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z604"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z605",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z605", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z605"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z606",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z606", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z606"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z607",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z607", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z607"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z608",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z608", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z608"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z609",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z609", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z609"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z610",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z610", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z610"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z611",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z611", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z611"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z612",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z612", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z612"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z613",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z613", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z613"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z614",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z614", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z614"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z615",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z615", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z615"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z616",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z616", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z616"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z617",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z617", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z617"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z618",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z618", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z618"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z619",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z619", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z619"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z620",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z620", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z620"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z621",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z621", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z621"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z622",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z622", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z622"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z623",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z623", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z623"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z624",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z624", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z624"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z625",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z625", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z625"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z626",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z626", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z626"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z627",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z627", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z627"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z628",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z628", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z628"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z629",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z629", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z629"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z630",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z630", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z630"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z631",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z631", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z631"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z632",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z632", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z632"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z633",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z633", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z633"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z634",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z634", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z634"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z635",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z635", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z635"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z636",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z636", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z636"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z637",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z637", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z637"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z638",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z638", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z638"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z639",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z639", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z639"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z640",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z640", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z640"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z641",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z641", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z641"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z642",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z642", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z642"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z643",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z643", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z643"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z644",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z644", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z644"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z645",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z645", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z645"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z646",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z646", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z646"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z647",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z647", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z647"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z648",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z648", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z648"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z649",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z649", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z649"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z650",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z650", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z650"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z651",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z651", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z651"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z652",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z652", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z652"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z653",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z653", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z653"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z654",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z654", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z654"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z655",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z655", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z655"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z656",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z656", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z656"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z657",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z657", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z657"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z658",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z658", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z658"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z659",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z659", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z659"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z660",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z660", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z660"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z661",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z661", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z661"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z662",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z662", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z662"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z663",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z663", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z663"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z664",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z664", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z664"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z665",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z665", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z665"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z666",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z666", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z666"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z667",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z667", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z667"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z668",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z668", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z668"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z669",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z669", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z669"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z670",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z670", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z670"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z671",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z671", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z671"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z672",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z672", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z672"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z673",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z673", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z673"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z674",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z674", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z674"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z675",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z675", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z675"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z676",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z676", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z676"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z677",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z677", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z677"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z678",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z678", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z678"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z679",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z679", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z679"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z680",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z680", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z680"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z681",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z681", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z681"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z682",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z682", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z682"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z683",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z683", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z683"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z684",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z684", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z684"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z685",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z685", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z685"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z686",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z686", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z686"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z687",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z687", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z687"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z688",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z688", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z688"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z689",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z689", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z689"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z690",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z690", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z690"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z691",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z691", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z691"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z692",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z692", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z692"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z693",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z693", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z693"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z694",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z694", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z694"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z695",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z695", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z695"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z696",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z696", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z696"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z697",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z697", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z697"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z698",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z698", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z698"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z699",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z699", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z699"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z700",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z700", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z700"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z701",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z701", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z701"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z702",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z702", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z702"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z703",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z703", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z703"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z704",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z704", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z704"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z705",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z705", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z705"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z706",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z706", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z706"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z707",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z707", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z707"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z708",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z708", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z708"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z709",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z709", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z709"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z710",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z710", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z710"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z711",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z711", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z711"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z712",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z712", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z712"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z713",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z713", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z713"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z714",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z714", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z714"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z715",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z715", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z715"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z716",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z716", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z716"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z717",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z717", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z717"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z718",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z718", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z718"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z719",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z719", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z719"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z720",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z720", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z720"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z721",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z721", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z721"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z722",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z722", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z722"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z723",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z723", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z723"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z724",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z724", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z724"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z725",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z725", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z725"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z726",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z726", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z726"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z727",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z727", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z727"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z728",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z728", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z728"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z729",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z729", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z729"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z730",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z730", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z730"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z731",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z731", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z731"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z732",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z732", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z732"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z733",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z733", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z733"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z734",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z734", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z734"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z735",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z735", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z735"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z736",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z736", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z736"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z737",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z737", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z737"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z738",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z738", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z738"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z739",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z739", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z739"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z740",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z740", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z740"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z741",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z741", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z741"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z742",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z742", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z742"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z743",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z743", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z743"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z744",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z744", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z744"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z745",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z745", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z745"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z746",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z746", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z746"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z747",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z747", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z747"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z748",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z748", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z748"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z749",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z749", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z749"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z750",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z750", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z750"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z751",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z751", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z751"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z752",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z752", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z752"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z753",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z753", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z753"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z754",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z754", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z754"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z755",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z755", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z755"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z756",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z756", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z756"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z757",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z757", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z757"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z758",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z758", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z758"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z759",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z759", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z759"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z760",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z760", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z760"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z761",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z761", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z761"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z762",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z762", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z762"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z763",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z763", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z763"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z764",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z764", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z764"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z765",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z765", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z765"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z766",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z766", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z766"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z767",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z767", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z767"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z768",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z768", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z768"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z769",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z769", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z769"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z770",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z770", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z770"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z771",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z771", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z771"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z772",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z772", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z772"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z773",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z773", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z773"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z774",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z774", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z774"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z775",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z775", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z775"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z776",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z776", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z776"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z777",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z777", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z777"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z778",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z778", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z778"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z779",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z779", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z779"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z780",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z780", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z780"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z781",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z781", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z781"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z782",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z782", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z782"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z783",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z783", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z783"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z784",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z784", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z784"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z785",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z785", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z785"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z786",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z786", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z786"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z787",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z787", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z787"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z788",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z788", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z788"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z789",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z789", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z789"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z790",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z790", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z790"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z791",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z791", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z791"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z792",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z792", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z792"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z793",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z793", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z793"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z794",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z794", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z794"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z795",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z795", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z795"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z796",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z796", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z796"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z797",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z797", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z797"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z798",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z798", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z798"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z799",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z799", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z799"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z800",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z800", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z800"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z801",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z801", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z801"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z802",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z802", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z802"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z803",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z803", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z803"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z804",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z804", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z804"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z805",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z805", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z805"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z806",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z806", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z806"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z807",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z807", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z807"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z808",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z808", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z808"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z809",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z809", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z809"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z810",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z810", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z810"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z811",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z811", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z811"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z812",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z812", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z812"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z813",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z813", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z813"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z814",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z814", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z814"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z815",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z815", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z815"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z816",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z816", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z816"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z817",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z817", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z817"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z818",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z818", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z818"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z819",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z819", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z819"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z820",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z820", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z820"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z821",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z821", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z821"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z822",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z822", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z822"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z823",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z823", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z823"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z824",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z824", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z824"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z825",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z825", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z825"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z826",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z826", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z826"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z827",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z827", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z827"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z828",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z828", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z828"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z829",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z829", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z829"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z830",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z830", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z830"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z831",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z831", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z831"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z832",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z832", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z832"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z833",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z833", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z833"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z834",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z834", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z834"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z835",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z835", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z835"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z836",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z836", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z836"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z837",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z837", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z837"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z838",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z838", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z838"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z839",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z839", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z839"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z840",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z840", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z840"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z841",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z841", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z841"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z842",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z842", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z842"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z843",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z843", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z843"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z844",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z844", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z844"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z845",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z845", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z845"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z846",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z846", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z846"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z847",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z847", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z847"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z848",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z848", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z848"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z849",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z849", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z849"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z850",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z850", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z850"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z851",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z851", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z851"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z852",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z852", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z852"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z853",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z853", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z853"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z854",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z854", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z854"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z855",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z855", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z855"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z856",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z856", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z856"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z857",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z857", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z857"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z858",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z858", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z858"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z859",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z859", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z859"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z860",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z860", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z860"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z861",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z861", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z861"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z862",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z862", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z862"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z863",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z863", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z863"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z864",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z864", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z864"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z865",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z865", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z865"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z866",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z866", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z866"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z867",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z867", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z867"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z868",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z868", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z868"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z869",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z869", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z869"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z870",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z870", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z870"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z871",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z871", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z871"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z872",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z872", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z872"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z873",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z873", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z873"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z874",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z874", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z874"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z875",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z875", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z875"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z876",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z876", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z876"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z877",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z877", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z877"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z878",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z878", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z878"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z879",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z879", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z879"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z880",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z880", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z880"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z881",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z881", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z881"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z882",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z882", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z882"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z883",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z883", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z883"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z884",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z884", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z884"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z885",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z885", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z885"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z886",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z886", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z886"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z887",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z887", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z887"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z888",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z888", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z888"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z889",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z889", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z889"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z890",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z890", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z890"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z891",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z891", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z891"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z892",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z892", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z892"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z893",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z893", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z893"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z894",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z894", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z894"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z895",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z895", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z895"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z896",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z896", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z896"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z897",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z897", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z897"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z898",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z898", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z898"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z899",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z899", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z899"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z900",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z900", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z900"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z901",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z901", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z901"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z902",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z902", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z902"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z903",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z903", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z903"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z904",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z904", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z904"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z905",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z905", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z905"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z906",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z906", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z906"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z907",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z907", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z907"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z908",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z908", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z908"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z909",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z909", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z909"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z910",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z910", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z910"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z911",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z911", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z911"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z912",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z912", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z912"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z913",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z913", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z913"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z914",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z914", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z914"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z915",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z915", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z915"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z916",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z916", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z916"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z917",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z917", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z917"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z918",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z918", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z918"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z919",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z919", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z919"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z920",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z920", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z920"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z921",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z921", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z921"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z922",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z922", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z922"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z923",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z923", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z923"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z924",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z924", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z924"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z925",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z925", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z925"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z926",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z926", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z926"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z927",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z927", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z927"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z928",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z928", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z928"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z929",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z929", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z929"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z930",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z930", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z930"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z931",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z931", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z931"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z932",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z932", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z932"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z933",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z933", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z933"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z934",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z934", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z934"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z935",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z935", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z935"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z936",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z936", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z936"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z937",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z937", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z937"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z938",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z938", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z938"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z939",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z939", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z939"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z940",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z940", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z940"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z941",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z941", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z941"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z942",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z942", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z942"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z943",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z943", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z943"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z944",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z944", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z944"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z945",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z945", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z945"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z946",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z946", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z946"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z947",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z947", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z947"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z948",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z948", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z948"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z949",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z949", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z949"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z950",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z950", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z950"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z951",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z951", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z951"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z952",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z952", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z952"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z953",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z953", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z953"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z954",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z954", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z954"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z955",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z955", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z955"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z956",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z956", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z956"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z957",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z957", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z957"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z958",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z958", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z958"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z959",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z959", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z959"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z960",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z960", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z960"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z961",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z961", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z961"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z962",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z962", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z962"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z963",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z963", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z963"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z964",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z964", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z964"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z965",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z965", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z965"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z966",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z966", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z966"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z967",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z967", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z967"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z968",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z968", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z968"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z969",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z969", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z969"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z970",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z970", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z970"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z971",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z971", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z971"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z972",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z972", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z972"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z973",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z973", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z973"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z974",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z974", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z974"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z975",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z975", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z975"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z976",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z976", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z976"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z977",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z977", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z977"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z978",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z978", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z978"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z979",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z979", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z979"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z980",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z980", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z980"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z981",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z981", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z981"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z982",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z982", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z982"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z983",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z983", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z983"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z984",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z984", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z984"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z985",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z985", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z985"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z986",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z986", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z986"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z987",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z987", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z987"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z988",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z988", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z988"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z989",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z989", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z989"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z990",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z990", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z990"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z991",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z991", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z991"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z992",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z992", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z992"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z993",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z993", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z993"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z994",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z994", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z994"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z995",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z995", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z995"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z996",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z996", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z996"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z997",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z997", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z997"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z998",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z998", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z998"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
  {
    const aliases = {
    };
    app.route({
      method: "GET",
      url: "/z999",
      async handler(req, reply) {
        const params = readParams(req, [], aliases);
        validateRequest("z999", params, req.body, req.headers['content-type']?.split(';')[0].trim().toLowerCase());
        const result = await services["A"]["z999"](serviceParams(req, params), req.body, req);
        return reply.code(200).send(result);
      },
    });
  }
}
