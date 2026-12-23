import type { IncomingMessage, ServerResponse } from 'node:http';
import { parse } from 'node:querystring';

export type Params = Record<string, Record<string, unknown>>;
export type Reply = { status: number; headers?: Record<string, string>; body?: unknown };
export type Outcome = Reply & { error?: unknown };
export type MaybeAsync<T> = T | Promise<T>;

class InvalidInput extends Error {
  constructor(readonly status: number) { super(); }
}
export function invalidInput(): never { throw new InvalidInput(400); }
export function failure(error: unknown): Outcome {
  return error instanceof InvalidInput ? { status: error.status } : { status: 500, error };
}

export function query(req: IncomingMessage) {
  const url = req.url!;
  const offset = url.indexOf('?');
  return parse(offset < 0 ? '' : url.slice(offset + 1), '&', '=', { maxKeys: 0 });
}

export function cookie(req: IncomingMessage, name: string) {
  for (const entry of req.headers.cookie?.split(';') ?? []) {
    const pair = entry.trim();
    if (pair.startsWith(name + '=')) return pair.slice(name.length + 1);
  }
}

export async function readBody(req: IncomingMessage, limit: number) {
  if (Number(req.headers['content-length']) > limit) throw new InvalidInput(413);
  let size = 0;
  const chunks: Buffer[] = [];
  // 上限超過時にも応答を書き終えるまでソケットを破棄しない。
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) throw new InvalidInput(413);
    chunks.push(chunk);
  }
  if (!size) return undefined;
  const bytes = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks, size);
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as unknown;
  } catch { invalidInput(); }
}

export function send(req: IncomingMessage, res: ServerResponse, reply: Reply) {
  if (!req.readableEnded && (req.headers['transfer-encoding'] || Number(req.headers['content-length']) > 0)) {
    res.shouldKeepAlive = false;
  }
  try {
    const { status, headers, body } = reply;
    const payload = body === undefined || status === 204 || status === 304 || req.method === 'HEAD'
      ? undefined : JSON.stringify(body);
    if (headers) {
      for (const key of Object.keys(headers)) {
        if (!/^(content-length|transfer-encoding|connection)$/i.test(key)) res.setHeader(key, headers[key]);
      }
    }
    if (payload !== undefined && !res.hasHeader('content-type')) res.setHeader('content-type', 'application/json');
    res.statusCode = status;
    res.end(payload);
  } catch {
    for (const key of res.getHeaderNames()) res.removeHeader(key);
    res.statusCode = 500;
    res.end();
  }
}
