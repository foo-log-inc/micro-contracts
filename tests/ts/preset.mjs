// node tests/ts/preset.mjs <共通の preset 入力から生成・コンパイルした routes.js>
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import Fastify from 'fastify';

const { registerRoutes } = await import(pathToFileURL(process.argv[2]));
const fixture = name => JSON.parse(readFileSync(new URL('../fixtures/context/preset/' + name + '.json', import.meta.url)));
const rows = fixture('http');
const registration = fixture('registration');
const calls = [];
let received;
let overlayParams;
const services = { A: Object.fromEntries(rows.map(({ operationId }) => [operationId, params => {
  calls.push(operationId);
  received = params;
}])) };
const handlers = Object.fromEntries(['first', 'second', 'injected'].map(name => [name, (req, reply, params) => {
  calls.push(name);
  overlayParams[name] = params;
  if (name === 'first' && params.header['X-Key'] === 'deny') reply.code(401).send();
  if (name === 'second' && params.header['X-Ten'] === 9) reply.code(403).send();
}]));

for (const { missing } of registration) {
  const app = Fastify();
  const incomplete = { ...handlers };
  delete incomplete[missing];
  assert.throws(() => registerRoutes(app, services, incomplete), { message: 'Missing overlay handler: ' + missing });
  await app.close();
}

const app = Fastify();
registerRoutes(app, services, handlers);
for (const row of rows) {
  calls.length = 0;
  received = undefined;
  overlayParams = {};
  const response = await app.inject({ method: row.method, url: row.url, headers: row.headers, payload: row.body });
  if (row.notCalled) {
    assert.equal(received, undefined, row.name);
    continue;
  }
  assert.equal(response.statusCode, row.status, row.name + ' ' + response.body);
  assert.deepEqual(calls, row.calls, row.name);
  if (row.params) assert.deepEqual(received, row.params, row.name);
  if (row.overlayParams) assert.deepEqual(overlayParams, row.overlayParams, row.name);
}
await app.close();
console.log('Fastify HTTP', rows.length, '登録不備', registration.length);
