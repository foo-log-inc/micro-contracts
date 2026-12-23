// node tests/ts/static.mjs <生成・コンパイル済みの routes.js>
import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { pathToFileURL } from 'node:url';

const { createHandler } = await import(pathToFileURL(process.argv[2]));
const rows = JSON.parse(readFileSync(new URL('../fixtures/static-server/http.json', import.meta.url)));
const traces = new Map();
const current = new AsyncLocalStorage();
const Example = Object.fromEntries(['me', 'user', 'item', 'activate', 'abc', 'inputValues', 'submit', 'outputValue']
  .map(name => [name, ({ data, ...params }, provided) => {
    const trace = current.getStore();
    trace.calls.push(name);
    Object.assign(trace, { operationId: name, params, provided });
    if (provided.session === "handler") throw new Error("handler");
    if (name === "outputValue") {
      const headers = params.path.id === "newline" ? { "X-Test": "a\nb" }
        : { "Content-Length": "99", "Transfer-Encoding": "bad", Connection: "bad" };
      return { status: 200, headers, body: {} };
    }
    return { status: 200, body: {} };
  }]));
const hooks = Object.fromEntries(['session', 'tenant'].map(name => ['x-middleware:' + name, {
  before(req, params, provided) {
    current.getStore().calls.push(name);
    if (provided.session === "stop") return { status: 403 };
    if (provided.session === "before") throw new Error("before");
    return { value: name === 'session' ? params.cookie.sid : provided.session };
  },
  after(outcome) {
    const { status, error, value } = outcome;
    const trace = current.getStore();
    trace.calls.push(name + ':after');
    trace.after.push({ name, status, error: error !== undefined });
    if (name === "tenant" && value === "after") throw new Error("after");
    if (name === "tenant" && value === "change") {
      outcome.status = 201;
      outcome.headers["X-After"] = "yes";
    }
  },
}]));
const handle = createHandler({ Example }, hooks);
const server = createServer((req, res) => {
  const trace = { operationId: null, params: {}, calls: [], after: [], provided: {} };
  traces.set(req.headers['x-test-id'], trace);
  // session の cookie 読み取りは submit だけで発生する。前処理の検査で止まる場合も選択を観測する。
  const cookie = req.headers.cookie;
  Object.defineProperty(req.headers, "cookie", { get() { trace.operationId = "submit"; return cookie; } });
  current.run(trace, handle, req, res);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');

async function check({ id, method, url, headers, body, chunks, expect }) {
  // URL の正規化を避け、要求行とチャンク境界をそのまま送信する。
  const socket = connect(server.address().port, '127.0.0.1');
  socket.setTimeout(3000, () => socket.destroy(new Error(id + ' timeout')));
  const fields = { host: 'localhost', 'x-test-id': id, ...headers };
  if (!expect.close) fields.connection = 'close';
  if (chunks) fields['transfer-encoding'] = 'chunked';
  else if (body !== undefined) fields['content-length'] = Buffer.byteLength(body);
  const lines = Object.entries(fields).map(([k, v]) => k + ': ' + v);
  const payload = chunks ? chunks.map(s => Buffer.byteLength(s).toString(16) + '\r\n' + s + '\r\n').join('') + '0\r\n\r\n' : body ?? '';
  socket.write([method + ' ' + url + ' HTTP/1.1', ...lines, '', payload].join('\r\n'));
  let response = '';
  for await (const chunk of socket) response += chunk;
  const [head, ...rest] = response.split('\r\n\r\n');
  const [line, ...pairs] = head.split('\r\n');
  const values = Object.fromEntries(pairs.map(s => [s.slice(0, s.indexOf(':')).toLowerCase(), s.slice(s.indexOf(':') + 1).trim()]));
  const trace = JSON.parse(JSON.stringify(traces.get(id)));
  if (id.includes('forbidden')) {
    assert.notEqual(values['content-length'], '99');
    assert.notEqual(values['transfer-encoding'], 'bad');
    assert.notEqual(values.connection, 'bad');
  }
  assert.equal(Number(line.split(' ')[1]), expect.status, id);
  for (const key of ['operationId', 'params', 'calls', 'provided', 'after']) {
    if (key in expect) assert.deepEqual(trace[key], expect[key], id + ' ' + key);
  }
  if (expect.allow) assert.deepEqual(values.allow.split(/,\s*/).sort(), [...expect.allow].sort(), id);
  for (const [k, v] of Object.entries(expect.headers)) assert.equal(values[k.toLowerCase()], v, id);
  assert.equal(rest.join('\r\n\r\n').length > 0, expect.hasBody, id);
  if (expect.close !== undefined) assert.equal(values.connection === 'close', expect.close, id);
}
try {
  for (const row of rows) if (!row.parallel) await check(row);
  await Promise.all(rows.filter(row => row.parallel).map(check));
  console.log('node:http', rows.length);
} finally { server.close(); }
