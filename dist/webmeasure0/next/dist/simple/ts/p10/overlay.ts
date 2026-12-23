import type { FastifyRequest, FastifyReply } from 'fastify';
import type { Params } from './http.js';
import * as http from './http.js';
import * as input from './input.js';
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
  ["a"]: (req: Request, reply: FastifyReply, handlers: Handlers, _aliases: Record<string, string>) => {
    return handlers["a"](req, reply, {});
  },
  ["b"]: (req: Request, reply: FastifyReply, handlers: Handlers, _aliases: Record<string, string>) => {
    return handlers["b"](req, reply, {});
  },
  ["c"]: (req: Request, reply: FastifyReply, handlers: Handlers, _aliases: Record<string, string>) => {
    return handlers["c"](req, reply, {});
  },
};
