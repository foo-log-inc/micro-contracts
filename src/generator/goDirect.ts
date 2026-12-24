import { bodyMedia } from '../generated/input/ts/input.js';
import type { HandlerPlan, ResponseVariant, TypeRef } from './handlerPlan.js';
import { goWriter } from './responseWriters/go.js';
import type { directObject } from './staticRustHelpers.js';
import { goBody } from './goBody.js';
import type { planInputValidation } from "./preset.js";
import type { inputDeclarations } from "./inputDeclarations.js";
import type { ContextV1, ParameterV1 } from '../generated/composition/types.js';
import { identifier, planRoutes } from '../generated/routing/index.js';

// 宣言名を優先し、識別子への変換で衝突した場合だけ区別する。
function names(initial: readonly string[]) {
  const used = new Set(initial);
  return (base: string) => {
    let name = base;
    for (let i = 2; used.has(name); i++) name = base + i;
    used.add(name);
    return name;
  };
}

const invalid = 'w.WriteHeader(http.StatusBadRequest); return';

function parameter(p: ParameterV1, ref?: TypeRef) {
  const optional = !p.required && !p.hasDefault;
  const base = ref && !ref.json ? ref.name : p.kind === 'array' ? '[]ssotcheck.WireValue' : 'ssotcheck.WireValue';
  const native = !p.nullable && ['int64', 'float64', 'string', 'bool'].includes(base) ? base : undefined;
  const type = (optional ? '*' : '') + (p.nullable ? '*' : '') + base;
  const scalar = ref?.element?.name ?? base;
  const convert = scalar === 'int64' ? 'integerInput' : scalar === 'float64' ? 'numberInput'
    : scalar === 'ssotcheck.WireValue' ? 'input.Wire' : undefined;
  return { ...p, native, optional, type, base, scalar, convert };
}

export function goDirect(context: ContextV1, reserved: readonly string[],
  index: (p: ParameterV1, c: ContextV1) => number) {
  const plan = context as ContextV1 & Partial<ReturnType<typeof planInputValidation>> & {
    handlerPlan?: HandlerPlan;
    objects?: Map<string, ReturnType<typeof directObject>>;
    inputs?: ReturnType<typeof inputDeclarations>;
  };
  const types = new Map<ParameterV1, TypeRef>();
  const bodyTypes = new Map(plan.handlerPlan?.operations.map(op => [op.route, op.body]));
  for (const group of [...(plan.handlerPlan?.operations ?? []), ...(plan.handlerPlan?.hooks ?? [])]) {
    for (const field of group.parameters) types.set(field.parameter, field.type);
  }
  const bodies = new Map(plan.requests?.map(r => [r.op, r.bodies]));
  const byRoute = new Map(plan.handlerPlan?.operations.map(op => [op.route, op]));
  const writer = goWriter();
  const tops = new Map<string, { fn: string; code: string }>();
  const methods = names([]);
  const hooks = names([]);
  const overlays = new Map(context.overlays.map(o => [o.key, {
    ...o, original: o.parameters, method: hooks(identifier(o.name, 'pascal', reserved).replace(/^_/, 'Hook')),
    parameters: o.parameters.map(p => parameter(p, types.get(p))),
  }]));
  const operations = new Map(context.routes.map(route => {
    const local = names(['w', 'r', 'svc', 'hooks', 'body', 'query', 'result', 'err', 'input', 'http', 'json', 'io',
      'contentType', 'readRequestBody', 'present', 'converted', 'list', 'typed', 'status', 'parsed', 'ssotcheck', 'raw', 'value', 'hookValue', 'hookCopy', 'ok', 'item', 'i', 'media', 'data', 'decoder', 'strings', 'math', 'any', 'nil', 'len', 'make',
      'int64', 'float64', 'string', 'bool', 'true', 'false', 'utf8', 'strconv', 'maps', 'cookie', 'numberInput', 'integerInput', 'nonFinite', 'regexp']);
    let query = false;
    function field(p: ParameterV1, hook = false) {
      const id = index(p, context);
      const input = plan.inputs?.[id];
      const variable = local(identifier(p.name, 'camel', reserved).replace(/^_$/, 'valueArg'));
      const firstQuery = p.in === 'query' && !query;
      if (firstQuery) query = true;
      const f = parameter(p, types.get(p));
      const source = p.in === "path" ? "r.PathValue(" + JSON.stringify(p.name) + ")" : p.in === "cookie" ? "raw.Value" : "raw[0]";
      const check = plan.fieldChecks?.[id].emit;
      // スライスの長さは共有しない。要素型だけで保証できる場合は再走査しない。
      const items = p.schema.items;
      const simple = ['string', 'bool', 'int64'].includes(f.scalar) &&
        Object.keys(p.schema).every(k => ['type', 'items', 'nullable'].includes(k)) &&
        items && typeof items === 'object' && Object.keys(items).every(k => k === 'type');
      const value = f.optional ? '(*' + variable + ')' : variable;
      return { ...f, variable, singleRequired: !f.optional && !p.hasDefault && p.kind !== 'array' && (p.in === 'query' || p.in === 'header'), rawName: local(variable + 'Raw'), firstQuery, input, source,
        check: check?.(f.native ? value : 'value', invalid, f.native ? p.kind : undefined),
        array: p.kind === 'array',
        shared: hook && !simple && p.kind === 'array' && p.in !== 'header' ? local(variable + 'Items') : undefined,
        sharedExpr: p.nullable ? '(*' + value + ')' : value,
        present: [f.optional && variable + ' != nil', p.nullable && value + ' != nil'].filter(Boolean).join(' && '),
      };
    }
    const fields = new Map<string, ReturnType<typeof field>>();
    const steps = route.overlays.map(key => {
      const hook = overlays.get(key)!;
      const parameters = hook.original.map(p => {
        const value = field(p, true);
        fields.set(p.in + ':' + p.name, value);
        const hookArg = (value.optional || value.nullable) && p.in !== "header" ? local(value.variable + "Hook") : undefined;
        return { ...value, hookArg };
      });
      return { method: hook.method, parameters };
    });
    const inputs = route.parameters.filter(p => !fields.has(p.in + ':' + p.name)).map(p => field(p));
    const forwarded = Array.from(fields.values()).filter(p => p.in !== 'header');
    const method = methods(identifier(route.serviceMethod || route.operationId, 'pascal', reserved).replace(/^_/, 'Operation'));
    const declared = bodyTypes.get(route);
    const content = route.body?.content;
    const json = content?.length === 1 && bodyMedia(true, content[0].mediaType).decoder === 'json';
    // 本文全体の型が定まらない場合は従来の any と float64 を保つ。
    const typed = json && !declared?.json && declared;
    const request = bodies.get(route.operationId);
    const decode = typed && request ? goBody(method, typed, request[0].emit, plan.objects?.get(route.operationId)) : undefined;
    const bodyType = typed ? (route.body?.required ? '' : '*') + typed.name : 'any';
    const op = byRoute.get(route);
    const response = op && goResponse(op, method, writer, tops);
    return [route, { method, bodyType, decode, steps, inputs, args: [...inputs, ...forwarded], response,
      shared: forwarded.filter(f => f.shared && f.check),
      exactMedia: route.body?.content.map(c => c.mediaType).filter(m => /^[a-z0-9!#$%&'*+.^_`|~-]+\/[a-z0-9!#$%&'*+.^_`|~-]+$/.test(m)),
      bodies: typed ? undefined : request?.map(b => ({ media: b.media, check: b.emit('body', invalid) })) }];
  }));
  const routes = planRoutes(context.routes).map(row => ({ ...row, ...operations.get(row.route)! }));
  const fields = routes.flatMap(r => [...r.inputs, ...r.steps.flatMap(h => h.parameters)]);
  const body = routes.some(r => r.route.body);
  const routeTypes = [...fields.map(f => f.type), ...routes.map(r => r.bodyType)];
  const allTypes = [...routeTypes, ...[...overlays.values()].flatMap(h => h.parameters.map(f => f.type))];
  const modules = [...new Set(allTypes.flatMap(name => name.match(/field\d+(?=\.)/g) ?? []))];
  const wire = allTypes.some(t => t.includes('ssotcheck.'));
  const usesWire = routeTypes.some(t => t.includes('ssotcheck.'));
  const results = routes.flatMap(r => r.response?.declarations ?? []);
  const writers = [...writer.declarations(), ...[...tops.values()].map(t => t.code)];
  const aliases = (plan.handlerPlan?.types ?? []).filter(t => t.internal).map(t => ({ name: t.public!, type: t.internal! }));
  const named = (texts: string[]) => texts.join('\n').match(/field\d+(?=\.)/g) ?? [];
  const routeModules = [...new Set([...modules, ...named(writers),
    ...named(routes.flatMap(r => [r.decode?.generic ?? '', r.decode?.fast ?? '']))])];
  const overlayModules = [...new Set([...modules, ...named(results), ...named(aliases.map(a => a.type)),
    ...named(routes.map(r => r.response?.returns ?? ''))])];
  return { results, writers, aliases, routeModules, overlayModules, sort: writer.uses.sort, routes, modules, wire, routeWire: usesWire || routes.some(r => r.decode?.generic.includes('ssotcheck.') || r.decode?.fast.includes('ssotcheck.')),
    typed: routes.some(r => r.decode), fast: routes.some(r => r.decode?.fast),
    hooks: [...overlays.values()], matches: routes.some(r => r.group !== null), body,
    input: body || usesWire || writer.uses.wire || fields.some(f => f.input && f.input.conversion !== 'identity'),
    split: fields.some(f => f.input?.split) };
}

type Operation = HandlerPlan['operations'][number];

// @implements FR-124
// plan の変種を、Go の型と応答を書く文にする。
function goResponse(op: Operation, method: string, writer: ReturnType<typeof goWriter>,
  tops: Map<string, { fn: string; code: string }>) {
  const { form, variants } = op.responses;
  const name = method + 'Result';
  // 本文を書く関数は、型と null の有無ごとに 1 つにする（ハンドラの w と書き出し先の w を分ける）。
  const top = (type: TypeRef) => {
    const key = type.name + (type.nullable && !type.inner ? '?' : '');
    let fn = tops.get(key)?.fn;
    if (!fn) {
      fn = 'writeBody' + tops.size;

      tops.set(key, { fn, code: 'func ' + fn + '(w *jsonWriter, v ' + type.name + ') {\n\t' + writer.value(type, 'v', !!type.nullable && !type.inner) + '\n}' });
    }
    return fn;
  };
  const bodyType = (v: ResponseVariant) => v.body.kind === 'json' ? v.body.type.name : v.body.kind === 'raw' ? 'Response' : undefined;
  const write = (v: ResponseVariant, value: string, status: string): string[] => {
    switch (v.body.kind) {
      case 'none': return ['writeResponse(w, Response{Status: ' + status + '})'];
      case 'raw': return [
        'raw := ' + value, 'raw.Status = ' + status,
        ...(v.body.mediaType ? ['raw.MediaType = ' + JSON.stringify(v.body.mediaType)] : []),
        'writeResponse(w, raw)'];
      case 'json': return ['out := &jsonWriter{b: make([]byte, 0, 256)}', top(v.body.type) + '(out, ' + value + ')',
        'writeJSON(w, ' + status + ', ' + JSON.stringify(v.body.contentType) + ', out)'];
    }
  };
  if (form === 'value') {
    const [v] = variants;
    const type = bodyType(v);
    return {
      returns: type ? '(' + type + ', error)' : 'error', declarations: [] as string[],
      call: type ? 'result, err := ' : 'if err := ', suffix: type ? '' : '; err != nil { writeFailure(w, err); return }',
      lines: [...(type ? ['if err != nil { writeFailure(w, err); return }'] : []), ...write(v, 'result', String(v.status))],
    };
  }
  const declarations = ['type ' + name + ' interface{ is' + name + '() }'];
  const cases: string[] = [];
  for (const v of variants) {
    const variant = method + v.suffix;
    const body = bodyType(v);
    const fields = [...(v.status === undefined ? ['Status int'] : []), ...(body ? ['Body ' + body] : [])];
    declarations.push('type ' + variant + ' struct{ ' + fields.join('; ') + ' }', 'func (' + variant + ') is' + name + '() {}');
    cases.push('case ' + variant + ':', ...write(v, 'v.Body', v.status !== undefined ? String(v.status) : 'v.Status').map(l => '\t' + l));
  }
  const used = variants.some(v => v.body.kind !== 'none' || v.status === undefined);
  return {
    returns: '(' + name + ', error)', declarations, call: 'result, err := ', suffix: '',
    lines: ['if err != nil { writeFailure(w, err); return }', 'switch ' + (used ? 'v := ' : '') + 'result.(type) {', ...cases,
      'default:', '\tw.WriteHeader(http.StatusInternalServerError)', '}'],
  };
}
