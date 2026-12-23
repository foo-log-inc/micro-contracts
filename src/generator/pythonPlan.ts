import type { ContextV1, ParameterV1 } from '../generated/composition/types.js';
import { bodyMedia } from '../generated/input/ts/input.js';
import { identifier, planRoutes } from '../generated/routing/index.js';
import { inputDeclarations, pythonConstant } from './inputDeclarations.js';
import { paramIndex, presetHelpers } from './presetHelpers.js';

type Check = { name: string };
type Plan = ContextV1 & {
  fieldChecks: Check[];
  requests: { op: string; required: boolean; bodies: (Check & { media: string })[] }[];
};

const invalid = 'return Response(status_code=400)';
const sources = { query: 'query_params.getlist', header: 'headers.get', cookie: 'cookies.get' };
const types: Record<string, string> = { string: 'str', integer: 'int | float', number: 'int | float', boolean: 'bool' };

function annotation(p: ParameterV1) {
  const base = p.kind === 'array' ? 'list[' + (types[p.itemKind] ?? 'object') + ']' : types[p.kind] ?? 'object';
  return base + (p.nullable || (!p.required && !p.hasDefault) ? ' | None' : '');
}

export function pythonPlan(context: Plan, reserved: readonly string[]) {
  const declarations = inputDeclarations(context);
  const { remainingParameters } = presetHelpers(reserved);
  const symbol = (name: string) => /^[a-zA-Z_]\w*$/.test(name) && !reserved.includes(name)
    ? name : identifier(name, 'snake', reserved);
  const hooks = new Map(context.overlays.map(o => [o.key, {
    name: symbol(o.name), fields: o.parameters.map(p => ({ name: symbol(p.name), type: annotation(p), p })),
  }]));
  const requests = new Map(context.requests.map(r => [r.op, r]));
  const endpoints = planRoutes(context.routes).map(({ route }) => {
    const steps: string[] = [];
    const names = new Set(['request', 'handlers', 'services', 'body', 'media', 'raw', 'refusal', 'result',
      'self', 'input', 'validators', 'Response', 'JSONResponse', 'len', 'isinstance', 'ValueError']);
    function read(p: ParameterV1) {
      const id = paramIndex(p, context);
      const d = declarations[id];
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
      if (p.in === 'path' && !d.emptyAsNull) {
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
      steps.push(pad + 'if not validators.' + context.fieldChecks[id].name + '(' + name + '):', pad + '    ' + invalid);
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
      args.push({ name: 'body', type: 'object' });
      steps.push('raw = await request.body()', 'if not raw:', request.required ? '    ' + invalid : '    body = None',
        'else:', '    media = request.headers.get("content-type", "application/octet-stream").partition(";")[0].strip().lower()');
      for (const [i, b] of request.bodies.entries()) {
        const decoder = bodyMedia(true, b.media).decoder;
        steps.push((i ? '    elif ' : '    if ') + 'media == ' + JSON.stringify(b.media) + ':');
        if (decoder === 'bytes') steps.push('        body = raw');
        else steps.push('        try:', '            body = ' + (decoder === 'json' ? 'await request.json()' : 'raw.decode()'),
          '        except ValueError:', '            ' + invalid);
        steps.push('        if not validators.' + b.name + '(body):', '            ' + invalid);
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
  return { endpoints, hooks: [...hooks.values()], services: Array.from(services, ([name, methods]) => ({ name, methods: [...methods.values()] })) };
}
