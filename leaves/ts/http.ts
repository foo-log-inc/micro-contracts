import type { FastifyRequest } from 'fastify';

export type Params = Record<string, Record<string, unknown>>;
export function cookie(request: FastifyRequest, name: string): string | undefined {
  for (const entry of request.headers.cookie?.split(';') ?? []) {
    const pair = entry.trim();
    if (pair.startsWith(name + '=')) return pair.slice(name.length + 1);
  }
}

export function invalidInput(): never {
  throw Object.assign(new Error('Invalid input'), { statusCode: 400 });
}
