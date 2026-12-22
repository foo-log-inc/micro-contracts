import type { FastifyRequest } from 'fastify';
import { coerce } from './input.js';

export type Params = Record<string, Record<string, unknown>>;
type Parameter = {
  in: 'query' | 'header' | 'cookie' | 'path';
  name: string;
  schema: { type?: string; items?: { type?: string }; default?: unknown; [key: string]: unknown };
  required?: boolean;
  explode?: boolean;
};

export function readParams(request: FastifyRequest, fields: Parameter[], aliases: Record<string, string>): Params {
  const params: Params = {};
  for (const field of fields) {
    const { name, schema } = field;
    let value: unknown;
    switch (field.in) {
      case 'header': value = request.headers[name.toLowerCase()]; break;
      case 'path': value = (request.params as Record<string, string>)[aliases[name] ?? name]; break;
      case 'query': value = (request.query as Record<string, unknown>)[name]; break;
      case 'cookie': {
        const pair = request.headers.cookie?.split(';').map(s => s.trim()).find(s => s.startsWith(name + '='));
        if (pair) value = pair.slice(name.length + 1);
        break;
      }
    }
    const hasDefault = Object.hasOwn(schema, 'default');
    if (value === undefined && !hasDefault) continue;
    const group = params[field.in] ??= {};
    const converted = coerce(schema.type ?? '', schema.items?.type ?? '', value !== undefined, value ?? null, hasDefault, schema.default ?? null);
    Object.defineProperty(group, name, { value: converted, enumerable: true, configurable: true, writable: true });
  }
  return params;
}

export function invalidInput(): never {
  throw Object.assign(new Error('Invalid input'), { statusCode: 400 });
}
