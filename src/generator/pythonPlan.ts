import type { ContextV1 } from '../generated/composition/types.js';
import { bodyIntegers } from './handlerTypes.js';
import { lowestSuccess } from '../types.js';
import { bodyMedia } from '../generated/input/ts/input.js';
import { identifier, planRoutes } from '../generated/routing/index.js';
import type { Field, HandlerPlan, TypeRef } from './handlerPlan.js';
import { canonicalMedia, type inputDeclarations, pythonConstant } from './inputDeclarations.js';
import { paramIndex } from './presetHelpers.js';
import type { planInputValidation } from './preset.js';

type TypedContext = ContextV1 & { handlerPlan?: HandlerPlan };
type Plan = TypedContext & ReturnType<typeof planInputValidation> & { inputs: ReturnType<typeof inputDeclarations> };

const invalid = 'return Response(status_code=400)';
const sources = { query: 'query_params.getlist', header: 'headers.get', cookie: 'cookies.get' };
function annotations() {
  let typing = false;
  const imports = new Map<string, string>();
  const annotation = (type: TypeRef, optional: boolean) => {
    if (type.name.includes('_bc_typing.')) typing = true;
    if (type.module) imports.set(type.module, type.name);
    return type.name + (optional ? ' | None' : '');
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
    return { key: o.key, name: symbol(o.name), fields };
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
  const endpoints = planRoutes(context.routes).map(({ route }) => {
    const steps: string[] = [];
    const names = new Set(['request', 'handlers', 'services', 'body', 'media', 'raw', 'refusal', 'result',
      'self', 'input', 'json', '_JsonNumber', '_finite', '_number', 'float', 'int', 'type', 'bool', 'str',
      'range', 'enumerate', 'dict', 'list', 're', 'Response', 'JSONResponse', 'len', 'isinstance', 'ValueError', 'RecursionError', 'OverflowError']);
    const operation = operations.get(route)!;
    const values = new Map<Field['parameter'], string>();
    function read({parameter: p}: Field) {
      const existing = values.get(p);
      if (existing) return existing;
      const id = paramIndex(p, context);
      const d = context.inputs[id];
      let name = symbol(p.name);
      while (names.has(name) || /^_body(?:Index|Item)\d+$/.test(name)) name = p.in + '_' + name;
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
      steps.push('refusal = await handlers.' + symbol(hook.name) + '(request' + fields.map(name => ', ' + name).join('') + ')',
        'if refusal is not None:', '    return refusal');
    }
    const args = operation.parameters.map(field => ({
      name: read(field), type: types.annotation(field.type, field.optional || field.nullable),
    }));
    if (route.body) {
      const request = requests.get(route.operationId)!;
      args.push({ name: 'body', type: types.annotation(operation.body!, !route.body.required) });
      steps.push('raw = await request.body()', 'if not raw:', request.required ? '    ' + invalid : '    body = None',
        'else:', '    media = request.headers.get("content-type")', '    if not media:', '        ' + invalid);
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
    return { route, service: symbol(route.service), method: symbol(route.serviceMethod), args, steps };
  });
  const services = new Map<string, Map<string, typeof endpoints[number]>>();
  for (const endpoint of endpoints) {
    const methods = services.get(endpoint.service) ?? new Map();
    methods.set(endpoint.method, endpoint);
    services.set(endpoint.service, methods);
  }
  const jsonResponse = endpoints.some(({route}) => lowestSuccess(route.responses.map(r => r.status)) !== '204');
  return {
    endpoints, usesInput, jsonResponse, typing: types.typing(), hasHooks: hooks.size > 0, imports: types.imports(), hasJson,
    services: Array.from(services, ([name, methods]) => ({ name, methods: [...methods.values()] })),
  };
}
