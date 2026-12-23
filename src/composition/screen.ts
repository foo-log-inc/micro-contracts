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
// @implements FR-603, FR-604, FR-605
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

  function event(raw: InlineEventRaw | undefined, screen = false, pathParams: string[] = []): EventV1 | undefined {
    if (raw == null) return;
    if (typeof raw === 'string') return ScreenEvent.project({ literal: raw, screen, pathParams });
    if (!('$ref' in raw)) return ScreenEvent.project({ name: raw.name, type: raw.type, params: raw.params, screen, pathParams });
    const ref = raw.$ref;
    const parsed = parseComponentRef(ref);
    if (parsed?.section !== 'x-event-defs') return ScreenEvent.project({ ref, screen, pathParams });
    const key = parsed.name;
    const data = key === undefined ? undefined : definitions[key];
    if (!data) throw new Error(ScreenEvent.unresolved({ key, ref, defined: Object.keys(definitions), screen, pathParams }));
    return ScreenEvent.project({ name: data.name, type: data.type, params: data.params, key, ref, screen, pathParams });
  }

  for (const [route, item] of Object.entries(spec.paths)) {
    const op = item.get;
    if (!op?.['x-screen-id']) continue;
    const params = pathParams(route);
    const screenEvent = event(op['x-event'], true, params);
    const { responses, success } = resolveOperation(spec, route, 'get');
    const schema = success.statusCode === '200' && success.body?.kind === 'json' ? success.body.schema : undefined;
    const links: ScreenOperation['links'] = [];
    for (const [name, link] of Object.entries(responses['200']?.links ?? {})) {
      if (!link.operationId) continue;
      const target = targets.get(link.operationId);
      links.push({ name, id: link.operationId, route: target,
        event: event(link['x-event'], false, target && link['x-event'] != null ? pathParams(target) : []) });
    }
    const mutations: ScreenOperation['mutations'] = [];
    for (const method of methods) {
      const action = item[method];
      if (method === 'get' || !action) continue;
      const body = resolveOperation(spec, route, method).body?.schema;
      mutations.push({ method, id: action.operationId, summary: action.summary,
        schema: body && isReference(body) ? getRefName(body.$ref) : undefined, event: event(action['x-event']) });
    }
    screens.push(ScreenOperation.project({
      path: route, id: op['x-screen-id'], constant: op['x-screen-const'], name: op['x-screen-name'],
      operationId: op.operationId, back: op['x-back-navigation'], viewModel: op['x-view-model'],
      responseModel: schema && isReference(schema) ? getRefName(schema.$ref) : '',
      requirements: (op.security ?? spec.security ?? []).map(entry => Object.keys(entry).length > 0),
      params, event: screenEvent, legacy: op['x-events'] || [], links, mutations,
      interactions: (op['x-interactions'] ?? []).map(({ name, description, 'x-event': raw, ...extras }) =>
        ({ name, description, event: event(raw), extras })),
    }) as ScreenV1);
  }
  return { ...commonContext(spec, moduleName), screens };
}
