import type { FastifyReply, FastifyRequest } from 'fastify';

export type Params = Record<string, Record<string, unknown>>;
export function cookie(request: FastifyRequest, name: string): string | undefined {
  for (const entry of request.headers.cookie?.split(';') ?? []) {
    const pair = entry.trim();
    if (pair.startsWith(name + '=')) return pair.slice(name.length + 1);
  }
}

/** 生成コードの入力の検査が断った要求。Fastify の既定の失敗の処理が statusCode の応答にする。 */
// 型を消すだけで動く字にする（Node の型の除去で読める形。引数の欄の宣言を使わない）。
export class InputError extends Error {
  readonly statusCode: 400 | 415;
  constructor(statusCode: 400 | 415) {
    super(statusCode === 400 ? 'Invalid input' : 'Unsupported Media Type');
    this.statusCode = statusCode;
  }
}

export function invalidInput(): never {
  throw new InputError(400);
}

// @implements FR-104, FR-124
/** 宣言した stream・JSON 以外の応答と、契約に無い応答で送る物。 */
export interface Raw {
  headers?: Record<string, string | string[]>;
  body?: string | Uint8Array | NodeJS.ReadableStream;
}

/** 契約に無い応答。Service と前処理が throw する。 */
export class Respond extends Error {
  readonly status: number;
  readonly response: Raw;
  constructor(status: number, response: Raw = {}) {
    super('Respond');
    this.status = status;
    this.response = response;
  }
}

function fail(): never {
  throw new Error('The value does not match the declared response type.');
}

/** 文字列・真偽値・null を JSON の 1 語にする。型の無い値は JSON.stringify のまま書く。 */
export function json(value: unknown): string {
  return JSON.stringify(value) ?? fail();
}

/** 数の欄。有限でない数は 500 にする。 */
export function number(value: number): string {
  return Number.isFinite(value) ? String(value) : fail();
}

export function list<T>(items: readonly T[], write: (item: T) => string): string {
  let out = '[';
  for (let i = 0; i < items.length; i++) out += (i ? ',' : '') + write(items[i]);
  return out + ']';
}

/** Response の中身を、宣言の status と media type で送る。 */
export function raw(reply: FastifyReply, response: Raw, status: number, media?: string) {
  reply.code(status);
  if (response.headers) reply.headers(response.headers);
  if (media !== undefined) reply.header('content-type', media);
  return reply.send(response.body);
}

/** Respond はその応答を送り、ほかの失敗は本文も詳細も無い 500 にする。 */
// サーバーの記録に残すのは、操作の名前と例外（文と stack）だけ。要求の値は書かない。
export function failed(reply: FastifyReply, error: unknown, operation: string) {
  if (error instanceof Respond) {
    try {
      return raw(reply, error.response, error.status);
    } catch {
      // 送れない status は 500 にする。
    }
  }
  reply.log.error({ operation, err: error }, 'operation failed');
  // Service が渡した見出しは、送れない字を含み得るので全部外す。
  for (const name of Object.keys(reply.getHeaders())) reply.removeHeader(name);
  return reply.code(500).send();
}

/**
 * 経路の errorHandler。生成コードが受けなかった失敗（入力を読む段・送る段・Fastify の失敗）を 1 か所で扱う。
 * 要求の誤り（400 番台。入力の検査と Fastify の本文の読み）は、親の失敗の処理（利用者の setErrorHandler か既定）に渡す。
 */
export function unhandled(error: unknown, reply: FastifyReply, operation: string) {
  const status = error instanceof Error && 'statusCode' in error ? error.statusCode : undefined;
  if (typeof status === 'number' && status >= 400 && status < 500) throw error;
  return failed(reply, error, operation);
}
