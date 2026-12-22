import { getRefName, isReference, parseComponentRef, resolveOperation } from '../types.js';
import type { InlineEventRaw, OpenAPISpec } from '../types.js';
import { ScreenEvent } from '../generated/composition/micro.event@1.0.0.js';
import { ScreenOperation } from '../generated/composition/micro.view@1.0.0.js';
import type { EventV1, ScreenContextV1, ScreenV1 } from '../generated/composition/types.js';
import { commonContext, methods } from './common.js';

function pathParams(path: string) {
  return Array.from(path.matchAll(/\{(\w+)\}/g), match => match[1]);
}

/** API の service と overlay に依存せず、文書内の operationId から遷移先を引く。 */
export function projectScreen(spec: OpenAPISpec, moduleName: string): ScreenContextV1 {
  const screens: ScreenV1[] = [];
  const targets = new Map<string, string>();
  const definitions = spec.components?.['x-event-defs'] ?? {};
  for (const [route, item] of Object.entries(spec.paths)) {
    for (const method of methods) {
      const id = item[method]?.operationId;
      if (id) targets.set(id, route);
    }
  }

  function event(raw: InlineEventRaw, screen = false, params: string[] = []): EventV1 {
    let data: { name?: string; type?: string; params?: Record<string, string> };
    if (typeof raw === 'string') data = { name: raw };
    else if ('$ref' in raw) {
      const ref = parseComponentRef(raw.$ref);
      if (ref?.section !== 'x-event-defs') data = { name: raw.$ref };
      else {
        const key = ref.name;
        const value = key === undefined ? undefined : definitions[key];
        if (!value) {
          const missing = key === undefined ? 'entry by that reference' : "'" + key + "'";
          throw new Error(`x-event references '${raw.$ref}' but components.x-event-defs has no ${missing}. Defined: ${Object.keys(definitions).join(', ') || '(none)'}.`);
        }
        data = { ...value, name: value.name ?? key };
      }
    } else data = raw;
    const result = ScreenEvent.project({ name: data.name ?? '', type: data.type ?? '', screen });
    if (data.params) return { ...result, params: data.params };
    return params.length ? { ...result, params: Object.fromEntries(params.map(p => [p, 'string'])) } : result;
  }

  for (const [route, item] of Object.entries(spec.paths)) {
    const op = item.get;
    if (!op?.['x-screen-id']) continue;
    const { responses, success } = resolveOperation(spec, route, 'get');
    const schema = success.statusCode === '200' && success.body?.kind === 'json' ? success.body.schema : undefined;
    const view = ScreenOperation.project({
      viewModel: op['x-view-model'] ?? '',
      responseModel: schema && isReference(schema) ? getRefName(schema.$ref) : '',
      requirements: (op.security ?? spec.security ?? []).map(entry => Object.keys(entry).length > 0),
    });
    const links: ScreenV1['links'] = [];
    for (const [name, link] of Object.entries(responses['200']?.links ?? {})) {
      if (!link.operationId) continue;
      const targetRoute = targets.get(link.operationId) ?? '';
      links.push({ name, targetOperationId: link.operationId, targetRoute,
        ...(link['x-event'] != null && { event: event(link['x-event'], false, pathParams(targetRoute)) }) });
    }
    const actions: ScreenV1['actions'] = [];
    for (const method of methods) {
      const action = item[method];
      if (method === 'get' || !action) continue;
      const body = resolveOperation(spec, route, method).body?.schema;
      actions.push({ method, operationId: action.operationId ?? '', summary: action.summary ?? '',
        schemaRef: body && isReference(body) ? getRefName(body.$ref) : '', ...(action['x-event'] != null && { event: event(action['x-event']) }) });
    }
    const params = pathParams(route);
    screens.push({
      route, screenId: op['x-screen-id'], screenName: op['x-screen-name'] ?? '', screenConst: op['x-screen-const'] ?? '',
      operationId: op.operationId ?? '', supportsBack: op['x-back-navigation'] === true, ...view,
      pathParams: params, events: op['x-events'] ?? [], ...(op['x-event'] != null && { screenEvent: event(op['x-event'], true, params) }), links, actions,
      interactions: (op['x-interactions'] ?? []).map(({ name, description, 'x-event': raw, ...extras }) =>
        ({ name: name ?? '', description: description ?? '', ...(raw != null && { event: event(raw) }), extras })),
    });
  }
  return { ...commonContext(spec, moduleName), screens };
}
