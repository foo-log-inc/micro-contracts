import type { ContextV1, ParameterV1 } from '../generated/composition/types.js';
import { bodyMedia } from '../generated/input/ts/input.js';
import { identifier, planRoutes } from '../generated/routing/index.js';
import type { HandlerPlan } from './handlerPlan.js';
import { canonicalMedia, type inputDeclarations, pythonConstant } from './inputDeclarations.js';
import { paramIndex, presetHelpers } from './presetHelpers.js';
import type { planInputValidation } from './preset.js';

type TypedContext = ContextV1 & { handlerPlan?: HandlerPlan };
type Plan = TypedContext & ReturnType<typeof planInputValidation> & { inputs: ReturnType<typeof inputDeclarations> };

const invalid = 'return Response(status_code=400)';
const sources = { query: 'query_params.getlist', header: 'headers.get', cookie: 'cookies.get' };
function annotations(context: TypedContext) {
  const parameters = new Map<ParameterV1,string>();
  const imports = new Map<string,string>();
  const bodies = new Map(context.handlerPlan?.operations.map(o => [o.route, o.body]));
  for (const op of [...context.handlerPlan?.operations ?? [], ...context.handlerPlan?.hooks ?? []]) {
    for (const { parameter, type, optional, nullable } of op.parameters) {
      if (type.module) imports.set(type.module, type.name);
      parameters.set(parameter, type.name + (optional || nullable ? ' | None' : ''));
    }
  }
  return {
    parameter: (p: ParameterV1) => parameters.get(p) ?? 'object',
    body(route: ContextV1['routes'][number]) {
      const type = bodies.get(route);
      if (type?.module) imports.set(type.module, type.name);
      return (type?.name ?? 'object') + (route.body?.required ? '' : ' | None');
    },
    imports: () => Array.from(imports, ([module, name]) => ({ module, name })),
  };
}

function symbolFor(reserved: readonly string[]) {
  return (name: string) => /^[a-zA-Z_]\w*$/.test(name) && !reserved.includes(name)
    ? name : identifier(name, 'snake', reserved);
}

export function pythonHooks(context: TypedContext, reserved: readonly string[], types = annotations(context)) {
  const annotation = types.parameter;
  const symbol = symbolFor(reserved);
  const hooks = context.overlays.map(o => {
    const names = new Set(['self', 'request']);
    const fields = o.parameters.map(p => {
      let name = symbol(p.name);
      while (names.has(name)) name = p.in + '_' + name;
      names.add(name);
      return { name, type: annotation(p), p };
    });
    return { key: o.key, name: symbol(o.name), fields };
  });
  return { hooks, imports: types.imports() };
}

export function pythonPlan(context: Plan, reserved: readonly string[]) {
  const symbol = symbolFor(reserved);
  const { remainingParameters } = presetHelpers(reserved);
  const types = annotations(context);
  const annotation = types.parameter;
  const hooks = new Map(pythonHooks(context, reserved, types).hooks.map(h => [h.key, h]));
  const requests = new Map(context.requests.map(r => [r.op, r]));
  let hasJson = false;
  const endpoints = planRoutes(context.routes).map(({ route }) => {
    const steps: string[] = [];
    const names = new Set(['request', 'handlers', 'services', 'body', 'media', 'raw', 'refusal', 'result',
      'self', 'input', 'json', '_JsonNumber', '_finite', '_number', 'float', 'int', 'type', 'bool', 'str',
      'dict', 'list', 're', 'Response', 'JSONResponse', 'len', 'isinstance', 'ValueError']);
    function read(p: ParameterV1) {
      const id = paramIndex(p, context);
      const d = context.inputs[id];
      let name = symbol(p.name);
      while (names.has(name)) name = p.in + '_' + name;
      names.add(name);
      const query = p.in === 'query';
      const key = JSON.stringify(p.name);
      const source = p.in === 'path' ? 'request.path_params[' + key + ']' : 'request.' + sources[p.in] + '(' + key + ')';
      const convert = (v: string) => d.conversion === 'identity' ? v : 'input.coerce_' + d.conversion + '(' + v + ')';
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
      const check = context.fieldChecks[id].emit(name, invalid);
      for (const line of check.trimEnd().split('\n')) if (line) steps.push((p.hasDefault ? '' : pad) + line);
      return { name, type: annotation(p), p };
    }

    const forwarded = new Map<string, ReturnType<typeof read>>();
    for (const key of route.overlays) {
      const hook = hooks.get(key)!;
      const fields = hook.fields.map(({ p }) => read(p));
      for (const f of fields) if (f.p.in !== 'header') forwarded.set(f.p.in + ':' + f.p.name, f);
      steps.push('refusal = await handlers.' + hook.name + '(request' + fields.map(f => ', ' + f.name).join('') + ')',
        'if refusal is not None:', '    return refusal');
    }
    const args: { name: string; type: string }[] = remainingParameters(route, context.overlays).map(read);
    args.push(...forwarded.values());
    if (route.body) {
      const request = requests.get(route.operationId)!;
      args.push({ name: 'body', type: types.body(route) });
      steps.push('raw = await request.body()', 'if not raw:', request.required ? '    ' + invalid : '    body = None',
        'else:', '    media = request.headers.get("content-type", "application/octet-stream")');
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
            '        except ValueError:', '            ' + invalid);
          if (json) steps.push('        if _number.nonfinite and not _finite(body):', '            ' + invalid);
        }
        for (const line of b.emit('body', invalid).trimEnd().split('\n')) if (line) steps.push('        ' + line);
      }
      if (request.bodies.length) steps.push('    else:', '        ' + invalid);
      else steps.push('    ' + invalid);
    }
    return { route, service: symbol(route.service), method: symbol(route.serviceMethod), args, steps };
  });
  const services = new Map<string, Map<string, typeof endpoints[number]>>();
  for (const endpoint of endpoints) {
    const methods = services.get(endpoint.service) ?? new Map();
    methods.set(endpoint.method, endpoint);
    services.set(endpoint.service, methods);
  }
  return { endpoints, imports: types.imports(), hasJson, services: Array.from(services, ([name, methods]) => ({ name, methods: [...methods.values()] })) };
}
