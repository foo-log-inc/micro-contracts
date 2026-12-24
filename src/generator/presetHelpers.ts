import type { Field, HandlerPlan, ResponseVariant } from './handlerPlan.js';
import { tsWriter } from './responseWriters/ts.js';
import { phpPreset } from './phpPreset.js';
import { goDirect } from "./goDirect.js";
import { rustPlan } from "./rustPlan.js";
import { isTsIdentifier, lowestSuccess } from "../types.js";
import type { ContextV1, ParameterV1, RouteV1 } from '../generated/composition/types.js';
import { identifier, planRoutes } from '../generated/routing/index.js';

type ParameterContext = Pick<ContextV1, 'overlays' | 'routes'>;

// 描画中は context の宣言順を固定する。経路の優先順や呼び出し側の言語に依存させない。
const indices = new WeakMap<ParameterContext, Map<ParameterV1, number>>();

export function paramIndex(parameter: ParameterV1, context: ParameterContext): number {
  let index = indices.get(context);
  if (!index) {
    index = new Map();
    for (const group of [context.overlays, context.routes]) {
      for (const { parameters } of group) {
        for (const p of parameters) {
          if (!index.has(p)) index.set(p, index.size);
        }
      }
    }
    indices.set(context, index);
  }
  const id = index.get(parameter);
  if (id === undefined) throw new Error("描画対象の context にない引数です");
  return id;
}

function remainingParameters(route: RouteV1, overlays: ContextV1['overlays']) {
  if (!route.overlays.length) return route.parameters;
  const injected = overlays.filter(o => route.overlays.includes(o.key)).flatMap(o => o.parameters);
  return route.parameters.filter(p => !injected.some(q => p.in === q.in && p.name === q.name));
}

function phpString(value: string) {
  return "'" + value.replace(/['\\]/g, "\\$&") + "'";
}

function phpValue(value: unknown): string {
  if (typeof value === 'string') return phpString(value);
  if (Array.isArray(value)) return '[' + value.map(phpValue).join(', ') + ']';
  if (value && typeof value === 'object') {
    return '[' + Object.entries(value).map(([k, v]) => phpString(k) + ' => ' + phpValue(v)).join(', ') + ']';
  }
  return JSON.stringify(value);
}

function goValue(value: unknown): string {
  if (typeof value === "number") return (Number.isSafeInteger(value) ? "int64(" : "float64(") + value + ")";
  if (value === null) return 'nil';
  if (Array.isArray(value)) return '[]any{' + value.map(goValue).join(', ') + '}';
  if (typeof value === 'object') {
    return 'map[string]any{' + Object.entries(value).map(([k, v]) => JSON.stringify(k) + ': ' + goValue(v)).join(', ') + '}';
  }
  return JSON.stringify(value);
}

const variable = /\{([^{}]+)\}/g;

export function presetHelpers(reserved: readonly string[]) {
  return {
    planRoutes,
    rustPlan: (context: ContextV1) => rustPlan(context, reserved, paramIndex, remainingParameters),
    paramIndex,
    // @implements FR-106
    successStatus: (responses: RouteV1["responses"]) => lowestSuccess(responses.map(r => r.status)) ?? "200",
    identifier: (name: string, style: 'camel' | 'pascal' | 'snake') => identifier(name, style, reserved),
    remainingParameters,
    hasPathParameter: (fields: ParameterV1[]) => fields.some(p => p.in === 'path'),
    forwardedLocations: (fields: ParameterV1[]) => [...new Set(fields.map(p => p.in).filter(loc => loc !== 'header'))],
    tsPlan: (context: TsContext) => tsPlan(context, reserved),
    tsHooks: (context: ParameterContext & { handlerPlan: HandlerPlan }) => context.handlerPlan.hooks.map(h => ({
      ...h, fields: tsFields(context, reserved, h.parameters),
    })),
    tsRead: (field: { p: ParameterV1; id: number; local: string; raw?: string }, path: Parameters<typeof tsRaw>[1], context: TsContext) =>
      context.convert(field.id, field.local, field.raw ?? tsRaw(field.p, path)),
    hasDefault: (schema: object) => Object.hasOwn(schema, 'default'),
    hasPathSuffix: (routes: RouteV1[]) => routes.some(r => /}[^/]/.test(r.path)),
    goDirect: (context: ContextV1) => goDirect(context, reserved, paramIndex),
    goPathNames: (path: string) => Array.from(path.matchAll(variable), m => m[1]),
    goPattern: (path: string) => '^' + path.split(variable).map((part, i) =>
      i % 2 ? '([^/]+)' : part.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')).join('') + '$',
    goValue,
    phpPreset: (root: Parameters<typeof phpPreset>[0]) => phpPreset(root, reserved, paramIndex, phpString),
    phpString,
    phpValue,
  };
}

type TsCheck = { emit(value: string, invalid: string, knownType?: string): string };
const invalid = 'throw new http.InputError(400);';

type TsContext = ParameterContext & {
  handlerPlan: HandlerPlan;
  convert(id: number, name: string, raw: string): string;
  requests: { op: string; bodies: (TsCheck & { media: string })[] }[];
  fieldChecks: TsCheck[];
};

function tsRaw(p: ParameterV1, path: { aliases?: { name: string; alias: string }[] }) {
  if (p.in === 'cookie') return 'http.cookie(req, ' + JSON.stringify(p.name) + ')';
  const name = p.in === 'path' ? path.aliases?.find(a => a.name === p.name)?.alias ?? p.name
    : p.in === 'header' ? p.name.toLowerCase() : p.name;
  const from = p.in === 'header' ? 'req.headers'
    : p.in === 'path' ? '(req.params as Record<string, string>)' : '(req.query as Record<string, unknown>)';
  const read = from + (isTsIdentifier(name) ? '.' + name : '[' + JSON.stringify(name) + ']');
  // Fastify は空の区間にも path の引数を一致させる。空は未指定として、必須の検査で 400 にする。
  // 数値・真偽値・配列は変換後の型の検査で 400 になる。
  return p.in === 'path' && !['integer', 'number', 'boolean', 'array'].includes(p.kind) ? read + ' || undefined' : read;
}

function tsFields(context: ParameterContext, reserved: readonly string[], parameters: Field[], used = new Set<string>()) {
  const blocked = [...reserved, 'req', 'reply', 'body', 'media', 'contentType', 'separator', 'services', 'handlers', 'input', 'http', 'result', 'converted', 'item', 'Object', 'Number', 'Array', 'Error', 'undefined', 'eval', 'arguments'];
  return parameters.map(({ parameter: p, type: ref, nullable, optional }) => {
    const id = paramIndex(p, context);
    const base = isTsIdentifier(p.name) && !blocked.includes(p.name) ? p.name : identifier(p.name, 'camel', blocked);
    let local = base;
    if (/^(?:slot\d+$|routes_|field\d+_|body\d+_)/.test(local)) local = '_' + local;
    while (used.has(local) || blocked.includes(local)) local += '_';
    used.add(local);
    const type = ref.name + (nullable ? ' | null' : '') + (optional ? ' | undefined' : '');
    return { p, id, local, type };
  });
}

function tsPlan(context: TsContext, reserved: readonly string[]) {
  const requests = new Map(context.requests.map(r => [r.op, r]));
  let usesInput = false;
  function fields(parameters: Field[], used: Set<string>) {
    const group = tsFields(context, reserved, parameters, used);
    usesInput ||= group.some(({p}) => ['integer', 'number', 'boolean'].includes(p.kind === 'array' ? p.itemKind : p.kind));
    // hook ごとにヘッダーが変わり得るため、同じ段の最初の cookie でだけまとめて読む。
    const cookies = group.filter(f => f.p.in === 'cookie');
    const batch = cookies.length > 1 ? cookies.map(f => ({
      raw: 'routes_cookie_' + f.local, prefix: f.p.name + '=', offset: f.p.name.length + 1,
    })) : undefined;
    return group.map(field => ({
      ...field, cookies: field === cookies[0] ? batch : undefined,
      raw: batch && field.p.in === 'cookie' ? 'routes_cookie_' + field.local : undefined,
      // path と通常の header は Fastify が文字列で渡す。set-cookie は配列にもなる。
      check: context.fieldChecks[field.id].emit(field.local, invalid,
        field.p.kind === 'string' && !field.p.hasDefault && (field.p.in === 'path' ||
          (field.p.in === 'header' && field.p.name.toLowerCase() !== 'set-cookie')) ? 'string' : undefined)
        .replaceAll('\n', field.p.required ? '\n        ' : '\n          '),
    }));
  }
  const { hooks, operations } = context.handlerPlan;
  const byOperation = new Map(operations.map(op => [op.route.operationId, op]));
  const byKey = new Map(hooks.map(h => [h.key, h]));
  const groups = new Map<string, { method: string; signature: string; returns: string }[]>();
  const writer = tsWriter();
  const aliases: string[] = [];
  const routes = planRoutes(context.routes).map(({ route }) => {
    const used = new Set<string>();
    const op = byOperation.get(route.operationId)!;
    const injected = new Map<ParameterV1, ReturnType<typeof fields>[number]>();
    const overlays = route.overlays.map(key => {
      const hook = byKey.get(key)!;
      const params = fields(hook.parameters, used);
      for (const field of params) if (field.p.in !== 'header') injected.set(field.p, field);
      return { ...hook, fields: params };
    });
    const args = fields(op.parameters.filter(f => !injected.has(f.parameter)), used);
    const forwarded = op.parameters.flatMap(f => injected.get(f.parameter) ?? []);
    const all = [...args, ...forwarded];
    const signature = all.map(f => f.local + ': ' + f.type);
    const values = all.map(f => f.p.in === 'path' && !f.p.nullable && f.p.kind !== 'array' ? f.local : f.local + ' as ' + f.type);
    if (op.body) {
      const type = op.body.name + (route.body!.required ? '' : ' | undefined');
      signature.push('body: ' + type);
      values.push('body as ' + type);
    }
    const methods = groups.get(route.service) ?? [];
    const response = tsResponse(op, writer);
    if (response.alias) aliases.push(response.alias);
    methods.push({ method: route.serviceMethod, signature: signature.join(", "), returns: response.returns });
    groups.set(route.service, methods);
    const bodies = requests.get(route.operationId)!.bodies.map(b => ({
      media: b.media, check: b.emit('body', invalid).replaceAll('\n', '\n          '),
    }));
    const exactTest = bodies.map(b => 'media !== ' + JSON.stringify(b.media)).join(' && ');
    // 本文のある経路は Fastify の parser より前に引数を確定する。
    const early = route.body ? args : [];
    return { route, args: route.body ? [] : args, early, overlays, forwarded: route.body ? all : forwarded,
      onRequest: route.body || overlays.length, values: values.join(", "), bodies, exactTest, multiple: bodies.length > 1,
      respond: response.lines };
  });
  return { hooks, routes, usesInput, services: Array.from(groups, ([name, methods]) => ({ name, methods })),
    aliases, writers: writer.declarations() };
}

type Operation = HandlerPlan['operations'][number];

// @implements FR-124
// plan の変種を、TypeScript の型と応答を書く文にする。
function tsResponse(op: Operation, writer: ReturnType<typeof tsWriter>) {
  const { form, variants } = op.responses;
  const bodyType = (v: ResponseVariant) => v.body.kind === 'json' ? v.body.type.name : v.body.kind === 'raw' ? 'http.Raw' : undefined;
  const write = (v: ResponseVariant, value: string, status: string): string[] => {
    switch (v.body.kind) {
      case 'none': return ['return reply.code(' + status + ').send();'];
      case 'raw': return ['return http.raw(reply, ' + value + ', ' + status + (v.body.mediaType ? ', ' + JSON.stringify(v.body.mediaType) : '') + ');'];
      case 'json': return ['const routes_body = ' + writer.value(v.body.type, value, !!v.body.type.nullable) + ';',
        'reply.code(' + status + ').header(\'content-type\', ' + JSON.stringify(v.body.contentType) + ');', 'return routes_body;'];
    }
  };
  if (form === 'value') {
    const [v] = variants;
    const type = bodyType(v) ?? 'void';
    return { returns: type + ' | Promise<' + type + '>', lines: write(v, 'result', String(v.status)) };
  }
  const name = op.name + 'Result';
  const statusType = (v: ResponseVariant) => v.status !== undefined ? String(v.status) : v.range
    ? Array.from({ length: 100 }, (_, i) => v.range!.min + i).filter(s => !v.range!.except.includes(s)).join(' | ') : 'number';
  const alias = 'export type ' + name + ' =\n' + variants.map(v => {
    const body = bodyType(v);
    return '  | { status: ' + statusType(v) + (body ? '; body: ' + body : '') + ' }';
  }).join('\n') + ';';
  const lines: string[] = [];
  const ordered = [...variants.filter(v => v.status !== undefined), ...variants.filter(v => v.range), ...variants.filter(v => !v.status && !v.range)];
  for (const v of ordered) {
    // 範囲と default は status の比較で型が絞られないため、変種の本文の型を明示する。
    const value = v.status !== undefined ? 'result.body' : '(result as { body: ' + bodyType(v) + ' }).body';
    const body = write(v, value, v.status !== undefined ? String(v.status) : 'result.status');
    if (v.status !== undefined) lines.push('if (result.status === ' + v.status + ') {', ...body.map(l => '  ' + l), '}');
    else if (v.range) lines.push('if (result.status >= ' + v.range.min + ' && result.status <= ' + v.range.max + ') {', ...body.map(l => '  ' + l), '}');
    else lines.push(...body);
  }
  if (!ordered.some(v => !v.status && !v.range)) lines.push('return http.failed(reply, undefined, ' + JSON.stringify(op.route.operationId) + ');');
  return { returns: name + ' | Promise<' + name + '>', lines, alias };
}
