// 生成器専用。context v1 の route は変更せず、描画順と競合群だけを付与する。
import { Identifier } from './micro.identifier@1.0.0.js';
import { RouteSegment } from './micro.routing@1.0.0.js';

export function identifier(name: string, style: 'camel' | 'pascal' | 'snake', reserved: readonly string[] = []): string {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const joined = words.map((word, i) => {
    if (style === 'snake') return word.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
    const first = i || style === 'pascal' ? word[0].toUpperCase() : word[0].toLowerCase();
    return first + word.slice(1);
  }).join(style === 'snake' ? '_' : '');
  return Identifier.escape({ name: joined, reserved: [...reserved] });
}

function segment(text: string) {
  const rank = RouteSegment.rank({ text });
  const parts = text.split(/\{[^{}]+\}/);
  const pattern = rank === 1
    ? new RegExp('^' + parts.map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+') + '$')
    : undefined;
  return { text, rank, pattern, prefix: parts[0], suffix: parts.at(-1)! };
}
type Segment = ReturnType<typeof segment>;

function compare(a: Segment[], b: Segment[]) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const x = a[i], y = b[i];
    if (x.rank !== y.rank) return y.rank - x.rank;
    if (x.rank === 1) {
      const order = y.prefix.length - x.prefix.length || y.suffix.length - x.suffix.length;
      if (order) return order;
    }
  }
  return b.length - a.length;
}

function overlaps(a: Segment, b: Segment): boolean {
  if (b.rank === 2) return a.pattern?.test(b.text) ?? !!b.text;
  return (a.prefix.startsWith(b.prefix) || b.prefix.startsWith(a.prefix))
    && (a.suffix.endsWith(b.suffix) || b.suffix.endsWith(a.suffix));
}

// 同一 method・区間数の経路を固定文字列で絞り、引数のある枝だけを横断する。
class Node {
  fixed = new Map<string, Node>();
  params = new Map<string, { part: Segment; node: Node }>();
  index?: number;
}

export function planRoutes<T extends { path: string; method: string }>(routes: readonly T[]) {
  const ordered = routes.map(route => ({ route, parts: route.path.split('/').map(segment) }))
    .sort((a, b) => compare(a.parts, b.parts));
  const roots = new Map<string, Node>();
  const parent = ordered.map((_, i) => i);
  function find(i: number): number {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }
  const grouped = new Set<number>();
  ordered.forEach(({ route, parts }, i) => {
    const key = route.method.toLowerCase() + ':' + parts.length;
    let node = roots.get(key) ?? new Node();
    roots.set(key, node);
    let candidates = [node];
    for (const part of parts) {
      const next: Node[] = [];
      for (const other of candidates) {
        if (part.rank === 2) {
          const fixed = other.fixed.get(part.text);
          if (fixed) next.push(fixed);
        } else {
          for (const [text, child] of other.fixed) {
            if (part.pattern?.test(text) ?? !!text) next.push(child);
          }
        }
        for (const param of other.params.values()) if (overlaps(param.part, part)) next.push(param.node);
      }
      candidates = next;
      if (part.rank === 2) {
        const child = node.fixed.get(part.text) ?? new Node();
        node.fixed.set(part.text, child);
        node = child;
      } else {
        if (part.rank === 1) grouped.add(i);
        const shape = part.text.replace(/\{[^{}]+\}/g, '{}');
        const child = node.params.get(shape) ?? { part, node: new Node() };
        node.params.set(shape, child);
        node = child.node;
      }
    }
    for (const other of candidates) {
      if (other.index === undefined) continue;
      const j = other.index;
      grouped.add(i).add(j);
      parent[find(j)] = find(i);
    }
    node.index = i;
  });
  const groups = new Map<number, number>();
  return ordered.map(({ route }, priority) => {
    if (!grouped.has(priority)) return { route, priority, group: null };
    const root = find(priority);
    if (!groups.has(root)) groups.set(root, groups.size);
    return { route, priority, group: groups.get(root)! };
  });
}
