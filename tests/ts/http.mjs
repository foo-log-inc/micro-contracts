import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import Fastify from 'fastify';

const { registerRoutes } = await import(pathToFileURL(process.argv[2]));
const rows = JSON.parse(readFileSync(new URL('../fixtures/context/http.json', import.meta.url)));
const calls = [];
const app = Fastify();
const service = name => (id, limit) => {
  calls.push(name);
  if (name === 'posts') {
    assert.equal(id, 'u1');
    assert.equal(limit, 10);
    return [];
  }
};
registerRoutes(app, {
  User: Object.fromEntries(['posts', 'myTab', 'adminPage', 'orgSettings'].map(name => [name, service(name)])),
  Item: { activate: service('activate') },
}, {
  session(req, reply, sid) {
    calls.push('session');
    if (sid === 'deny') reply.code(401).send();
  },
  tenant(req, reply, tenant) {
    calls.push('tenant');
    assert.equal(tenant, 2);
  },
});
for (const row of rows) {
  calls.length = 0;
  const headers = { ...row.headers };
  if (row.cookie) headers.cookie = 'sid=' + row.cookie.sid;
  if (row.body) headers['content-type'] = 'application/json';
  const response = await app.inject({ method: row.method, url: row.url, headers, payload: row.body });
  assert.equal(response.statusCode, row.status, row.url + ' ' + response.body);
  assert.deepEqual(calls, row.calls);
}
await app.close();
console.log('Fastify HTTP', rows.length);
