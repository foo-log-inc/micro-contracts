import type { FastifyRequest, FastifyReply } from 'fastify';
import { readParams, type Params } from './http.js';
import { validateOverlay } from './validators.js';

export const handlerNames = ["a", "b", "c", ] as const;
export type Handlers = Record<typeof handlerNames[number], (req: FastifyRequest, reply: FastifyReply, params: Params) => Promise<void> | void>;

const forwarded = Symbol('overlayParams');
type Request = FastifyRequest & { [forwarded]?: Params };
export function serviceParams(req: Request, params: Params): Params {
  if (!req[forwarded]) return params;
  for (const [location, values] of Object.entries(req[forwarded])) {
    params[location] = { ...values, ...params[location] };
  }
  return params;
}

export const overlays = {
  ["a"]: async (req: Request, reply: FastifyReply, handlers: Handlers, aliases: Record<string, string>) => {
    const params = readParams(req, [], aliases);
    validateOverlay("a", params);
    await handlers["a"](req, reply, params);
  },
  ["b"]: async (req: Request, reply: FastifyReply, handlers: Handlers, aliases: Record<string, string>) => {
    const params = readParams(req, [], aliases);
    validateOverlay("b", params);
    await handlers["b"](req, reply, params);
  },
  ["c"]: async (req: Request, reply: FastifyReply, handlers: Handlers, aliases: Record<string, string>) => {
    const params = readParams(req, [], aliases);
    validateOverlay("c", params);
    await handlers["c"](req, reply, params);
  },
};
