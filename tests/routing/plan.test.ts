import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import { identifier, planRoutes } from '../../src/generated/routing/index.js';
import type { ContextV1 } from '../../src/generated/composition/types.js';

const fixture = (file: string) => readFileSync(new URL('../fixtures/context/' + file, import.meta.url), 'utf8');
const { routes } = load(fixture('api.expected.yaml')) as ContextV1;
const rows = JSON.parse(fixture('http.json'));

describe('描画用の経路選択', () => {
  // @verifies FR-701
  it('固定区間を優先し、片方だけの認証を他の経路に移さない', () => {
    const plan = planRoutes(routes);
    for (const row of rows) {
      const picked = plan.find(({ route }) => route.method === row.method.toLowerCase()
        && new RegExp('^' + route.path.replace(/\{[^}]+\}/g, '[^/]+') + '$').test(row.url));
      expect(picked?.route.operationId).toBe(row.operationId);
      expect(picked?.route.overlays.includes('x-middleware:session')).toBe(
        ['myTab', 'activate', 'adminPage'].includes(row.operationId));
    }
    const group = (op: string) => plan.find(x => x.route.operationId === op)!.group;
    expect(group('posts')).not.toBeNull();
    expect(group('posts')).toBe(group('myTab'));
    expect(group('orgSettings')).toBe(group('adminPage'));
    expect(group('adminPage')).not.toBe(group('posts'));
    expect(group('activate')).not.toBeNull();
  });

  it('競合の連鎖、複合区間、別 method、独立した固定経路を区別する', () => {
    const paths = ['/a/{id}', '/{x}/z', '/b/z', '/a/{id}:edit', '/a/me:edit', '/c/name'];
    const plan = planRoutes([...paths.map(path => ({ path, method: 'get' })), { path: '/a/me:edit', method: 'post' }]);
    const get = (path: string) => plan.find(x => x.route.method === 'get' && x.route.path === path)!;
    expect(get(paths[4]).priority).toBeLessThan(get(paths[3]).priority);
    expect(get(paths[3]).priority).toBeLessThan(get(paths[0]).priority);
    expect(new Set(paths.slice(0, 5).map(path => get(path).group))).toEqual(new Set([0]));
    expect(get(paths[5]).group).toBeNull();
    expect(plan.find(x => x.route.method === 'post')?.group).toBeNull();
  });
});

it('名前の表記を変換してから数字と予約語を処理する', () => {
  expect(identifier('user-name', 'camel')).toBe('userName');
  expect(identifier('user.name', 'pascal')).toBe('UserName');
  expect(identifier('getUser-ID', 'snake')).toBe('get_user_id');
  expect(identifier('Class', 'camel', ['class'])).toBe('class_');
  expect(identifier('2-factor', 'camel')).toBe('_2Factor');
  expect(identifier('顧客-id', 'camel')).toBe('顧客Id');
});
