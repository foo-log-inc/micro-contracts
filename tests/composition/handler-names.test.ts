import { expect, it } from 'vitest';
import type { ContextV1, RouteV1 } from '../../src/generated/composition/types.js';
import { compileHandlerPlan } from '../../src/generator/handlerTypes.js';

const ambiguous = { type: ['string', 'null'] };
const route: RouteV1 = {
  method: 'post', path: '/pairs', operationId: 'pairs', service: 'A', serviceMethod: 'pairs', published: false,
  parameters: [], overlays: [],
  body: { required: true, content: [{ mediaType: 'application/json', schema: {
    type: 'object', required: ['kept', 'dropped', 'pair'],
    properties: {
      kept: { type: 'object', required: ['x'], properties: { x: ambiguous } },
      dropped: { type: 'object', properties: { x: ambiguous } },
      pair: { type: 'object', required: ['set', 'value'], properties: { set: { type: 'boolean' }, value: { type: 'string' } } },
    },
  } }] },
  responses: [{ status: '204', content: [] }],
};
const context = { contextVersion: 1, moduleName: 'm', schemas: {}, overlays: [], services: [{ name: 'A', methods: ['pairs'] }],
  routes: [route] } as unknown as ContextV1;

// @verifies FR-124
it('Nullable の印は、省略と null の両方を許す欄だけに付き、同じ形の必須の欄と set・value の欄には付かない', async () => {
  const { plan, output } = await compileHandlerPlan(context, 'rust', 'm');
  const text = [...output.values()].join('\n');
  const struct = (name: string) => new RegExp('pub struct ' + name + ' \\{\\n([^]*?)^\\}', 'm').exec(text)?.[1] ?? '';
  expect(struct('PairsBodyKept')).toMatch(/pub x: Option<String>, \/\/ "x"/);
  expect(struct('PairsBodyDropped')).toMatch(/pub x: crate::input::json::Nullable<String>, \/\/ "x"/);
  expect(struct('PairsBodyPair')).toMatch(/pub set: bool, \/\/ "set"/);
  expect(text).not.toMatch(/\bT\d+\b|Field\d+ \{/);
  const body = plan.operations[0].body!;
  const members = new Map(body.members!.map(m => [m.name, m.type.members!.map(x => [x.name, !!x.presence])]));
  expect(members.get('kept')).toEqual([['x', false]]);
  expect(members.get('dropped')).toEqual([['x', true]]);
});

it('計画が付ける型の名前と、利用者の型の名前の重なりは生成エラーにする', async () => {
  const union: RouteV1 = { ...route, operationId: 'get', serviceMethod: 'get', body: undefined,
    responses: [{ status: '200', content: [{ mediaType: 'application/json', schema: { $ref: '#/components/schemas/Get200' } }] },
      { status: '404', content: [] }] };
  const clash = { ...context, schemas: { Get200: { type: 'object', properties: { a: { type: 'string' } } } }, routes: [union] } as unknown as ContextV1;
  await expect(compileHandlerPlan(clash, 'rust', 'm')).rejects.toThrow(/both name the type 'Get200'/);
  const word = { ...context, schemas: { Match: { type: 'object', properties: { a: { type: 'string' } } } },
    routes: [{ ...union, responses: [{ status: '200', content: [{ mediaType: 'application/json', schema: { $ref: '#/components/schemas/Match' } }] }] }] } as unknown as ContextV1;
  await expect(compileHandlerPlan(word, 'ts', 'm')).rejects.toThrow(/reserved word/);
});

it.each([
  ['欄 bC と、欄 b の中の欄 c', { bC: { type: 'object', properties: { d: { type: 'string' } } },
    b: { type: 'object', properties: { c: { type: 'object', properties: { d: { type: 'string' } } } } } }, 'PairsBodyBC'],
  ['欄 xItem と、欄 x の一覧の要素', { xItem: { type: 'object', properties: { d: { type: 'string' } } },
    x: { type: 'array', items: { type: 'object', properties: { d: { type: 'integer' } } } } }, 'PairsBodyXItem'],
])('同じ単位の中で、別の位置の入れ子の名前が重なれば生成エラーにする（%s）', async (_, properties, name) => {
  const body = { required: true, content: [{ mediaType: 'application/json', schema: { type: 'object', properties } }] };
  const clash = { ...context, routes: [{ ...route, body }] } as unknown as ContextV1;
  await expect(compileHandlerPlan(clash, 'ts', 'm')).rejects.toThrow(new RegExp(`both name the type '${name}'`));
});

it('Rust が宣言する入力の型・Service の trait の名前と、利用者の型の名前の重なりは生成エラーにする', async () => {
  const typed = (name: string) => ({ ...context, schemas: { [name]: { type: 'object', properties: { a: { type: 'string' } } } },
    routes: [{ ...route, body: undefined, responses: [{ status: '200', content: [{ mediaType: 'application/json', schema: { $ref: '#/components/schemas/' + name } }] }] }] }) as unknown as ContextV1;
  await expect(compileHandlerPlan(typed('PairsInput'), 'ts', 'm')).rejects.toThrow(/both name the type 'PairsInput'/);
  await expect(compileHandlerPlan(typed('A'), 'ts', 'm')).rejects.toThrow(/both name the type 'A'/);
});

it('欄の名前 __proto__ を宣言した契約は生成エラーにする', async () => {
  const body = { required: true, content: [{ mediaType: 'application/json', schema: { type: 'object', properties: { inner: {
    type: 'object', properties: JSON.parse('{"__proto__": {"type": "string"}}') } } } }] };
  const proto = { ...context, routes: [{ ...route, body }] } as unknown as ContextV1;
  await expect(compileHandlerPlan(proto, 'ts', 'm')).rejects.toThrow(/'__proto__'/);
});

it('PHP の型の字は、ssot の二重引用符の文字列の逃がしを戻して持つ', async () => {
  const body = { required: true, content: [{ mediaType: 'application/json', schema: { type: 'object', properties: { 'a$b': { type: 'string' } } } }] };
  const { plan } = await compileHandlerPlan({ ...context, routes: [{ ...route, body }] } as unknown as ContextV1, 'php', 'm');
  expect(plan.operations[0].body!.name).toContain("'a$b'?:");
  expect(plan.operations[0].body!.name).not.toContain('\\');
});

it('生成コードが公開する名前と重なる型の名前は生成エラーにし、操作の名前から作る入力の型は断らない', async () => {
  const typed = (name: string) => ({ ...context, schemas: { [name]: { type: 'object', properties: { a: { type: 'string' } } } },
    routes: [{ ...route, body: undefined, responses: [{ status: '200', content: [{ mediaType: 'application/json', schema: { $ref: '#/components/schemas/' + name } }] }] }] }) as unknown as ContextV1;
  await expect(compileHandlerPlan(typed('NewHandler'), 'ts', 'm')).rejects.toThrow(/generated code uses/);
  const text = { ...route, operationId: 'text', serviceMethod: 'text', body: undefined } as RouteV1;
  await expect(compileHandlerPlan({ ...context, routes: [text] } as unknown as ContextV1, 'ts', 'm')).resolves.toBeDefined();
});

it('Rust の型の宣言が経路を付けずに使う Option・Vec と重なる型の名前は生成エラーにする', async () => {
  for (const name of ['Option', 'Vec']) {
    const typed = { ...context, schemas: { [name]: { type: 'object', properties: { a: { type: 'string' } } } },
      routes: [{ ...route, body: undefined, responses: [{ status: '200', content: [{ mediaType: 'application/json', schema: { $ref: '#/components/schemas/' + name } }] }] }] } as unknown as ContextV1;
    await expect(compileHandlerPlan(typed, 'ts', 'm')).rejects.toThrow(/generated code uses/);
  }
});

it('Python の組み込みの例外の名前と重なる型の名前は生成エラーにする', async () => {
  for (const name of ['Exception', 'ValueError', 'TypeError', 'RecursionError', 'OverflowError']) {
    const typed = { ...context, schemas: { [name]: { type: 'object', properties: { a: { type: 'string' } } } },
      routes: [{ ...route, body: undefined, responses: [{ status: '200', content: [{ mediaType: 'application/json', schema: { $ref: '#/components/schemas/' + name } }] }] }] } as unknown as ContextV1;
    await expect(compileHandlerPlan(typed, 'ts', 'm')).rejects.toThrow(/generated code uses/);
  }
});

it('大文字と小文字だけが違う型の名前の重なりも生成エラーにする（PHP の class の名前は区別しない）', async () => {
  const union = (service: string, method: string): RouteV1 => ({ ...route, operationId: service + method, service, serviceMethod: method, body: undefined,
    responses: [{ status: '200', content: [] }, { status: '404', content: [] }] });
  const clash = { ...context, services: [{ name: 'A', methods: ['getUser'] }, { name: 'B', methods: ['getuser'] }],
    routes: [union('A', 'getUser'), union('B', 'getuser')] } as unknown as ContextV1;
  await expect(compileHandlerPlan(clash, 'ts', 'm')).rejects.toThrow(/both name the type 'Getuser(Result|200)'/);
});

// 設計 3.4・3.5: 必須で null を許す欄は、Python・PHP の型でも必須の形にする。
it('Python と PHP の型で、必須で null を許す欄は必須の形になる', async () => {
  const body = { required: true, content: [{ mediaType: 'application/json', schema: {
    type: 'object', required: ['nickname'], properties: { nickname: { type: ['string', 'null'] } } } }] };
  const ctx = { ...context, routes: [{ ...route, body }] } as unknown as ContextV1;
  const python = [...(await compileHandlerPlan(ctx, 'python', 'm')).output.values()].join('\n');
  expect(python).toContain('"nickname": _bc_typing.Optional[str]');
  expect(python).not.toContain('"nickname": _bc_typing.NotRequired');
  const php = (await compileHandlerPlan(ctx, 'php', 'm')).plan.operations[0].body!.name;
  expect(php).toContain('nickname: string|null');
});

const pairSchemas = {
  Pair: { type: 'object', required: ['key'], properties: { key: { type: 'string' } } },
  Node: { type: 'object', required: ['name'], properties: { name: { type: 'string' }, next: { $ref: '#/components/schemas/Node' } } },
};
const bodyOf = (schema: object) => ({ ...context, schemas: pairSchemas,
  routes: [{ ...route, body: { required: true, content: [{ mediaType: 'application/json', schema }] } }] }) as unknown as ContextV1;
const rustText = async (ctx: ContextV1) => [...(await compileHandlerPlan(ctx, 'rust', 'm')).output.values()].join('\n');

it('同じ component を 2 か所で使っても、型は 1 つで component の名前になる', async () => {
  const ctx = bodyOf({ type: 'object', properties: { a: { $ref: '#/components/schemas/Pair' }, b: { type: 'array', items: { $ref: '#/components/schemas/Pair' } } } });
  const text = await rustText(ctx);
  expect(text.match(/^pub struct Pair \{/gm)).toHaveLength(1);
  expect(text).toMatch(/pub a: Option<Pair>, \/\/ "a"/);
  expect(text).toMatch(/pub b: Option<Vec<Pair>>, \/\/ "b"/);
  const { plan } = await compileHandlerPlan(ctx, 'go', 'm').catch(() => compileHandlerPlan(ctx, 'ts', 'm'));
  expect(plan.operations[0].body!.members!.map(m => m.type.public ?? m.type.element?.public)).toEqual(['Pair', 'Pair']);
});

it('自分を指す component は、その位置だけ型の無い値にして生成する', async () => {
  const text = await rustText(bodyOf({ $ref: '#/components/schemas/Node' }));
  expect(text).toMatch(/^pub struct Node \{/m);
  expect(text).toMatch(/pub next: Option<WireValue>, \/\/ "next"/);
});

it('省略と null の両方を許す component の欄は、Go・Rust で Nullable の component になる', async () => {
  const ctx = bodyOf({ type: 'object', properties: { p: { anyOf: [{ $ref: '#/components/schemas/Pair' }, { type: 'null' }] } } });
  expect(await rustText(ctx)).toMatch(/pub p: crate::input::json::Nullable<Pair>, \/\/ "p"/);
  const ts = (await compileHandlerPlan(ctx, 'ts', 'm')).output.get('handlerTypes.ts')!;
  expect(ts).toMatch(/p\?: Pair \| null;/);
});
