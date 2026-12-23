import { methods } from '../generated/composition/tables.js';
import type { HttpMethod, OpenAPISpec } from '../types.js';
import type { OverlayConfig } from '../generator/overlayProcessor.js';

/** 読込側で既存の action 検査と target の解析を済ませ、update の省略は {} として渡す。 */
interface Selection {
  file: string;
  index: number;
  parsed: { extensionMarker?: string; extensionValue?: string };
}

/** update は既存の操作だけを変更する。marker は action ごとに合成側で再評価する。 */
// @implements FR-212
export function overlayApplications(paths: OpenAPISpec['paths'], actions: readonly Selection[],
  collision: NonNullable<OverlayConfig['collision']> = 'error') {
  const items = Object.values(paths);
  const rules = methods.flatMap((method, rule) => items.some(item => item[method]) ? [rule] : []);
  return actions.flatMap(({ file, index, parsed: { extensionMarker, extensionValue } }, order) => {
    const args = extensionMarker ? { member: extensionMarker, contains: extensionValue } : undefined;
    const value = `/actions/${index}/update`;
    const name = String(order);
    return rules.map(rule => ({ rule, file, value, name, collision, args }));
  });
}

interface Finding {
  code: string;
  message: string;
  pointer: string;
  name?: string;
}

/** 適用記録を従来の action → path → method 順に戻す。名前やマーカーから再選択しない。 */
export function appliedOperations(spec: OpenAPISpec, findings: readonly Finding[]) {
  const matches: { action: number; path: string; method: HttpMethod }[] = [];
  for (const f of findings) {
    if (f.code === 'overlay-collision') console.warn('Warning: Overlay collision: ' + f.message);
    if (f.code !== 'overlay-applied') continue;
    const [, , escaped, method] = f.pointer.split('/');
    const path = escaped.replace(/~1/g, '/').replace(/~0/g, '~');
    matches.push({ action: Number(f.name), path, method: method as HttpMethod });
  }
  if (matches.length < 2) return matches;
  const paths = new Map(Object.keys(spec.paths).map((path, i) => [path, i]));
  return matches.sort((a, b) => a.action - b.action || paths.get(a.path)! - paths.get(b.path)!
    || methods.indexOf(a.method) - methods.indexOf(b.method));
}
