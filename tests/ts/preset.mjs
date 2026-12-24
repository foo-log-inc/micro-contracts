// node tests/ts/preset.mjs <共通の preset 入力から生成・コンパイルした routes.js>
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import Fastify from 'fastify';

const { registerRoutes } = await import(pathToFileURL(process.argv[2]));
const fixture = name => JSON.parse(readFileSync(new URL('../fixtures/context/preset/' + name + '.json', import.meta.url)));
// 言語ごとに結果が異なる行は overrides.ts で置き換える。
const rows = fixture('http').map(row => ({ ...row, ...row.overrides?.ts }));
rows.push(
  ...[
    ['', {}],
    ['?csv=', { csv: [''] }],
    ['?repeated=', { repeated: null }],
    ['?integers=', { integers: null }],
    ['?csv=a,b&repeated=a&repeated=b', { csv: ['a', 'b'], repeated: ['a', 'b'] }],
    ['?numbers=1,2&integers=1&integers=2', { numbers: [1, 2], integers: [1, 2] }],
  ].map(([query, params]) => ({
    name: 'nullable 配列 ' + query, method: 'GET', url: '/extra' + query, operationId: 'extra',
    status: 204, calls: ['extra'], params: { query: { limit: 10, ...params } },
  })),
  { name: 'フックの非展開配列の空文字', method: 'GET', url: '/shared?forwarded=', headers: { 'x-ten': '10' },
    operationId: 'sharedValues', status: 204, calls: ['injected', 'sharedValues'], params: { query: { forwarded: [''] } },
    overlayParams: { injected: { header: { 'X-Ten': 10 }, query: { forwarded: [''] } } } },
  { name: '非展開の整数配列の空文字', method: 'GET', url: '/extra?numbers=', operationId: 'extra', status: 400, calls: [] },
);
const allowed = rows.find(row => row.operationId === 'getSecure' && row.status === 204);
for (const row of fixture('../coercion')) {
  if (!Object.hasOwn(row, 'typedSafeInteger')) continue;
  assert.equal(typeof row.in, 'string');
  const valid = row.typedSafeInteger !== null;
  rows.push({
    ...allowed, name: '整数のヘッダー ' + row.in, headers: { ...allowed.headers, 'x-ten': row.in },
    status: valid ? allowed.status : 400, calls: valid ? allowed.calls : ['first'],
    params: valid ? allowed.params : undefined,
    overlayParams: valid ? { first: { header: { 'X-Key': allowed.headers['x-key'] } },
      second: { header: { 'X-Ten': Number(row.typedSafeInteger) } } } : undefined,
  });
}
const registration = fixture('registration');
const calls = [];
let received;
let overlayParams;
// 共通fixtureの期待値を、サービスとフックに宣言順で渡す引数へ変換する。
const injected = ['query.injected', 'cookie.sid', 'query.values', 'query.forwarded'];
const argumentsOf = {
  q: [...'ids lim opt composed maybe choice single mixed mode serial modes choices flag user.name s'.split(' ').map(k => 'query.' + k), 'header.X-Num', 'query.ratio'],
  getSecure: ['path.id'], postSecure: ['path.id'],
  openOp: ['path.id', 'header.X-Limit'],
  nullDefaults: [...'int num flag text ints texts'.split(' ').map(k => 'query.' + k), 'header.X-Count', 'cookie.session'],
  extra: 'ids csv repeated numbers integers limit code one refs'.split(' ').map(k => 'query.' + k),
  getExtra: ['path.id', ...injected], sharedValues: injected,
  first: ['header.X-Key'], second: ['header.X-Ten'], injected: ['header.X-Ten', ...injected],
};
function expected(name, params) {
  return argumentsOf[name].map(key => {
    const dot = key.indexOf('.');
    return params[key.slice(0, dot)]?.[key.slice(dot + 1)];
  });
}
const operations = [...rows.map(row => row.operationId), 'created', 'found'];
const services = { A: Object.fromEntries(operations.map(operationId => [operationId, (...args) => {
  calls.push(operationId);
  received = args;
}])) };
const handlers = Object.fromEntries(['first', 'second', 'injected'].map(name => [name, (req, reply, ...args) => {
  calls.push(name);
  overlayParams[name] = args;
  if (name === 'first' && args[0] === 'deny') reply.code(401).send();
  if (name === 'second' && args[0] === 9) reply.code(403).send();
}]));

for (const { missing } of registration) {
  const app = Fastify();
  const incomplete = { ...handlers };
  delete incomplete[missing];
  assert.throws(() => registerRoutes(app, services, incomplete), { message: 'Missing overlay handler: ' + missing });
  await app.close();
}

// inject は受信の処理を通らないため、Node と同じく重複した行を結合し、byte を latin1 で読む。
const received_headers = headers => headers && Object.fromEntries(Object.entries(headers).map(([name, value]) =>
  [name, Buffer.from([value].flat().join(name === 'cookie' ? '; ' : ', ')).toString('latin1')]));
const bytes = row => row.bodyHex === undefined ? row.body : Buffer.from(row.bodyHex, 'hex');
const send = (target, row) =>
  target.inject({ method: row.method, url: row.url, headers: received_headers(row.headers), payload: bytes(row) });

const app = Fastify();
registerRoutes(app, services, handlers);
for (const row of rows) {
  calls.length = 0;
  received = undefined;
  overlayParams = {};
  // @verifies CR-001
  const response = await send(app, row);
  if (row.status === 400) assert.equal(received, undefined, row.name);
  if (row.notCalled) {
    assert.equal(received, undefined, row.name);
    continue;
  }
  assert.equal(response.statusCode, row.status, row.name + ' ' + response.body);
  assert.deepEqual(calls, row.calls, row.name);
  if (row.params) {
    const args = expected(row.operationId, row.params);
    const text = bytes(row)?.toString();
    if (row.operationId === 'postSecure') args.push(text ? JSON.parse(text.replace(/^\uFEFF/, '')) : undefined);
    assert.deepEqual(received, args, row.name);
  }
  if (row.overlayParams) assert.deepEqual(overlayParams, Object.fromEntries(
    Object.entries(row.overlayParams).map(([name, values]) => [name, expected(name, values)]),
  ), row.name);
}
const refuse = () => { throw Object.assign(new Error('refused'), { statusCode: 403 }); };
const originalFirst = handlers.first;
const denyRequest = reply => { reply.code(401).send(); };
for (const [action, status] of [
  [refuse, 403],
  [denyRequest, 401],
  [async () => refuse(), 403],
  [reply => Promise.resolve().then(() => denyRequest(reply)), 401],
  [() => Promise.resolve().then(() => { calls.push('resolved'); }), 204],
]) {
  calls.length = 0;
  received = undefined;
  handlers.first = (_req, reply) => {
    calls.push('first');
    return action(reply);
  };
  const { method, url, headers } = allowed;
  const response = await app.inject({ method, url, headers });
  assert.equal(response.statusCode, status);
  assert.deepEqual(calls, status === 204 ? ['first', 'resolved', 'second', 'getSecure'] : ['first']);
  if (status !== 204) assert.equal(received, undefined);
}
handlers.first = originalFirst;
await app.close();

// service と overlay の例外は入力の誤りに変換せず、500 で message を返す。
const valid = rows.find(row => row.operationId === 'postSecure' && row.status === 204);
for (const target of ['postSecure', 'second']) {
  const fail = () => { throw new Error('アプリケーションの例外'); };
  const failing = Fastify();
  registerRoutes(failing,
    { A: { ...services.A, ...(target === 'postSecure' && { postSecure: fail }) } },
    { ...handlers, ...(target === 'second' && { second: fail }) });
  calls.length = 0;
  overlayParams = {};
  const response = await send(failing, valid);
  assert.equal(response.statusCode, 500, target);
  assert.equal(response.json().message, 'アプリケーションの例外', target);
  assert.deepEqual(calls, target === 'postSecure' ? ['first', 'second'] : ['first'], target);
  await failing.close();
}
// 成功の status は契約の最小の成功の code。null は、204 では本文なし、ほかはその status の JSON の null。
const results = { object: { a: 1 }, null: null, string: 'x' };
const respond = kind => results[kind];
const responding = Fastify();
registerRoutes(responding, { A: { ...services.A, created: respond, found: respond } }, handlers);
const responses = fixture('responses').filter(row => row.languages?.includes('ts') ?? true)
  .map(row => ({ ...row, ...row.overrides?.ts }));
const failures = [];
for (const row of responses) {
  overlayParams = {};
  const response = await send(responding, { method: 'GET', url: row.url, headers: row.headers });
  if (response.statusCode !== row.status || response.body !== row.responseBody) {
    failures.push([row.name, response.statusCode, response.body]);
  }
}
await responding.close();
assert.deepEqual(failures, []);
console.log('Fastify 応答', responses.length);
console.log('Fastify HTTP', rows.length, '登録不備', registration.length);
