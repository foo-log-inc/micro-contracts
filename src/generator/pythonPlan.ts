import type { ContextV1 } from '../generated/composition/types.js';
import { bodyIntegers } from './handlerTypes.js';
import { bodyMedia } from '../generated/input/ts/input.js';
import { identifier, planRoutes } from '../generated/routing/index.js';
import type { Field, HandlerPlan, ResponseVariant, TypeRef } from './handlerPlan.js';
import { canonicalMedia, type inputDeclarations, pythonConstant } from './inputDeclarations.js';
import { paramIndex } from './presetHelpers.js';
import type { planInputValidation } from './preset.js';
import { pythonWrap, pythonWriter } from './responseWriters/python.js';

type TypedContext = ContextV1 & { handlerPlan?: HandlerPlan };
type Plan = TypedContext & ReturnType<typeof planInputValidation> & { inputs: ReturnType<typeof inputDeclarations> };

const invalid = 'return Response(status_code=400)';
const sources = { query: 'query_params.getlist', header: 'headers.get', cookie: 'cookies.get' };
// 生成コードと検査の文が使う組み込みの例外。同じ名前の利用者の型は、末尾に _ を付けて取り込む（PEP 8 の書き方）。
const BUILTINS = new Set(['Exception', 'ValueError', 'TypeError', 'RecursionError', 'OverflowError']);

function annotations() {
  let typing = false;
  const imports = new Map<string, string>();
  const annotation = (type: TypeRef, optional: boolean) => {
    if (type.name.includes('_bc_typing.')) typing = true;
    const name = BUILTINS.has(type.name) ? type.name + '_' : type.name;
    if (type.module) imports.set(type.module, name);
    return name + (optional ? ' | None' : '');
  };
  return {
    annotation, typing: () => typing,
    imports: () => Array.from(imports, ([module, name]) => ({ module, name })),
  };
}

function symbolFor(reserved: readonly string[]) {
  return (name: string) => /^[a-zA-Z_]\w*$/.test(name) && !reserved.includes(name)
    ? name : identifier(name, 'snake', reserved);
}

export function pythonHooks(context: TypedContext, reserved: readonly string[]) {
  const types = annotations();
  const symbol = symbolFor(reserved);
  const hooks = context.handlerPlan!.hooks.map(o => {
    const names = new Set(['self', 'request']);
    const fields = o.parameters.map(({parameter: p, type, optional, nullable}) => {
      let name = symbol(p.name);
      while (names.has(name)) name = p.in + '_' + name;
      names.add(name);
      return { name, type: types.annotation(type, optional || nullable) };
    });
    const name = symbol(o.name);
    const args = ['self', 'request: Request', ...fields.map(f => f.name + ': ' + f.type)];
    return { signature: pythonWrap('async def ' + name + '(', args, ') -> Response | None: ...', 4) };
  });
  return { hooks, typing: types.typing(), imports: types.imports() };
}

export function pythonPlan(context: Plan, reserved: readonly string[]) {
  const symbol = symbolFor(reserved);
  const types = annotations();
  const operations = new Map(context.handlerPlan!.operations.map(op => [op.route, op]));
  const hooks = new Map(context.handlerPlan!.hooks.map(h => [h.key, h]));
  const requests = new Map(context.requests.map(r => [r.op, r]));
  let hasJson = false, usesInput = false;
  const writer = pythonWriter();
  const variants: string[][] = [];
  const failed = (route: ContextV1['routes'][number]) =>
    ['except Exception as error:', '    return _failed(' + JSON.stringify(route.operationId) + ', error)'];

  // @implements FR-104, FR-106, FR-107, FR-124
  // plan の変種を、Python の型と応答を書く文にする。
  function respond(op: HandlerPlan['operations'][number], call: string[]) {
    const bodyType = ({ body }: ResponseVariant) =>
      body.kind === 'json' ? types.annotation(body.type, false) : body.kind === 'raw' ? 'Response' : undefined;
    const write = ({ body }: ResponseVariant, value: string, status: string, indent: number) => {
      if (body.kind === 'none') return ['return Response(status_code=' + status + ')'];
      if (body.kind === 'raw') return ['return _raw(' + [value, status, ...(body.mediaType ? [JSON.stringify(body.mediaType)] : [])].join(', ') + ')'];
      return pythonWrap('return _json(', [writer.value(body.type, value, !!body.type.nullable), status, JSON.stringify(body.contentType)], ')', indent);
    };
    const { form, variants: declared } = op.responses;
    if (form === 'value') {
      const [v] = declared;
      const type = bodyType(v);
      const [first, ...rest] = call;
      return { returns: type ?? 'None', lines: ['try:',
        ...[(type ? 'result = ' : '') + first, ...rest, ...write(v, 'result', String(v.status), 12)].map(line => '    ' + line), ...failed(op.route)] };
    }
    const lines = ['try:', '    result = ' + call[0], ...call.slice(1).map(line => '    ' + line)];
    for (const v of declared) {
      const name = op.name + v.suffix;
      const type = bodyType(v);
      const fields = [...(v.status === undefined ? ['status: int'] : []), ...(type ? ['body: ' + type] : [])];
      variants.push(['@dataclass(slots=True)', 'class ' + name + ':', ...(fields.length ? fields : ['pass']).map(line => '    ' + line)]);
      lines.push('    if type(result) is ' + name + (v.status === undefined && v.body.kind !== 'raw' ? ' and result.status in range(100, 600)' : '') + ':',
        ...write(v, 'result.body', v.status === undefined ? 'result.status' : String(v.status), 16).map(line => '        ' + line));
    }
    const names = declared.map(v => op.name + v.suffix);
    const alias = op.name + 'Result = ' + names.join(' | ');
    variants.push(alias.length <= 100 ? [alias] : [op.name + 'Result = (', ...names.map((name, i) => '    ' + (i ? '| ' : '') + name), ')']);
    return { returns: op.name + 'Result', lines: [...lines, '    raise _unsendable(result)', ...failed(op.route)] };
  }
  const endpoints = planRoutes(context.routes).map(({ route }) => {
    const steps: string[] = [];
    const names = new Set(['request', 'handlers', 'services', 'body', 'media', 'raw', 'refusal', 'result',
      'self', 'input', 'json', '_JsonNumber', '_finite', '_number', 'float', 'int', 'type', 'bool', 'str',
      'range', 'enumerate', 'dict', 'list', 're', 'Response', 'Exception', 'len', 'isinstance', 'ValueError', 'RecursionError', 'OverflowError',
      '_json', '_send', '_raw', '_failed', '_unsendable']);
    const operation = operations.get(route)!;
    for (const v of operation.responses.variants) names.add(operation.name + v.suffix);
    const values = new Map<Field['parameter'], string>();
    function read({parameter: p}: Field) {
      const existing = values.get(p);
      if (existing) return existing;
      const id = paramIndex(p, context);
      const d = context.inputs[id];
      let name = symbol(p.name);
      while (names.has(name) || /^_(?:body(?:Index|Item)\d+$|write_)/.test(name)) name = p.in + '_' + name;
      names.add(name);
      if (d.conversion !== 'identity') usesInput = true;
      const query = p.in === 'query';
      const key = JSON.stringify(p.name);
      const source = p.in === 'path' ? 'request.path_params[' + key + ']' : 'request.' + sources[p.in] + '(' + key + ')';
      const convert = (v: string) => d.conversion === 'identity' ? v : 'input.coerce_' + (d.integer ? 'integer' : d.conversion) + '(' + v + ')';
      const raw = query ? 'raw[0]' : 'raw';
      let value = convert(raw);
      if (d.array) {
        if (!query) value = '[' + value + ']';
        else if (!d.split && d.conversion === 'identity') value = 'raw';
        else value = '[' + convert('item') + (d.split ? ' for part in raw for item in part.split(",")]' : ' for item in raw]');
      }
      if (d.emptyAsNull) value = 'None if ' + (query && d.array ? 'len(raw) == 1 and ' : '') + raw + ' == "" else ' + value;
      let pad = '';
      if (p.in === 'path' && !d.emptyAsNull && !d.array) {
        steps.push(name + ' = ' + convert(source));
      } else {
        steps.push('raw = ' + source);
        if (query && !d.array) steps.push('if len(raw) > 1:', '    ' + invalid);
        if (p.in !== 'path') {
          steps.push(query ? 'if not raw:' : 'if raw is None:');
          steps.push('    ' + (p.required && !p.hasDefault ? invalid : name + ' = ' + pythonConstant(d.fallback ?? null)));
          steps.push('else:');
          pad = '    ';
        }
        steps.push(pad + name + ' = ' + value);
      }
      const string = (p.in === 'path' || p.in === 'header') && d.conversion === 'identity' && !d.array && !d.emptyAsNull && !p.hasDefault;
      const check = context.fieldChecks[id].emit(name, invalid, string ? 'string' : undefined);
      for (const line of check.trimEnd().split('\n')) if (line) steps.push((p.hasDefault ? '' : pad) + line);
      values.set(p, name);
      return name;
    }

    for (const key of route.overlays) {
      const hook = hooks.get(key)!;
      const fields = hook.parameters.map(read);
      // @implements FR-104
      steps.push('try:',
        ...pythonWrap('refusal = await handlers.' + symbol(hook.name) + '(', ['request', ...fields], ')', 12).map(line => '    ' + line),
        '    if refusal is not None:', '        return _send(refusal)', ...failed(route));
    }
    const args = operation.parameters.map(field => ({
      name: read(field), type: types.annotation(field.type, field.optional || field.nullable),
    }));
    if (route.body) {
      const request = requests.get(route.operationId)!;
      args.push({ name: 'body', type: types.annotation(operation.body!, !route.body.required) });
      // @implements FR-112
      steps.push('raw = await request.body()', 'if not raw:', request.required ? '    ' + invalid : '    body = None',
        'else:', '    media = request.headers.get("content-type", "")');
      const exact = request.bodies.filter(b => canonicalMedia(b.media));
      if (exact.length) steps.push('    if ' + exact.map(b => 'media != ' + JSON.stringify(b.media)).join(' and ') + ':');
      steps.push((exact.length ? '        ' : '    ') + 'media = media.partition(";")[0].strip().lower()');
      for (const [i, b] of request.bodies.entries()) {
        const decoder = bodyMedia(true, b.media).decoder;
        steps.push((i ? '    elif ' : '    if ') + 'media == ' + JSON.stringify(b.media) + ':');
        if (decoder === 'bytes') steps.push('        body = raw');
        else {
          const json = decoder === 'json';
          if (json) {
            hasJson = true;
            steps.push('        _number = _JsonNumber()');
          }
          steps.push('        try:', '            body = ' + (json
            ? 'json.loads(raw, parse_float=_number, parse_constant=_number)' : 'raw.decode()'),
            ...(json ? ['            if _number.nonfinite and not _finite(body):', '                ' + invalid] : []),
            json ? '        except (ValueError, RecursionError):' : '        except ValueError:', '            ' + invalid);
        }
        for (const line of b.emit('body', invalid).trimEnd().split('\n')) if (line) steps.push('        ' + line);
        if (decoder === 'json') {
          for (const line of bodyIntegers(route.body.content[i].schema ?? {}, context.schemas)) steps.push('        ' + line);
        }
      }
      if (request.bodies.length) steps.push('    else:', '        return Response(status_code=415)');
      else steps.push('    return Response(status_code=415)');
    }
    const service = symbol(route.service);
    const method = symbol(route.serviceMethod);
    const response = respond(operation, pythonWrap('await services.' + service + '.' + method + '(', args.map(a => a.name), ')', 21));
    steps.push(...response.lines);
    return { route, service, method, steps,
      signature: pythonWrap('async def ' + method + '(', ['self', ...args.map(a => a.name + ': ' + a.type)], ') -> ' + response.returns + ': ...', 4) };
  });
  const services = new Map<string, Map<string, typeof endpoints[number]>>();
  for (const endpoint of endpoints) {
    const methods = services.get(endpoint.service) ?? new Map();
    methods.set(endpoint.method, endpoint);
    services.set(endpoint.service, methods);
  }
  const kinds = new Set(context.handlerPlan!.operations.flatMap(op => op.responses.variants.map(v => v.body.kind)));
  const writesJson = kinds.has('json');
  return {
    endpoints, usesInput, typing: types.typing(), hasHooks: hooks.size > 0, imports: types.imports(), hasJson,
    json: hasJson || writesJson, writesJson, writesRaw: kinds.has('raw'), variants, writers: writer.declarations(),
    services: Array.from(services, ([name, methods]) => ({ name, methods: [...methods.values()] })),
  };
}
