'use strict';
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const BotHosting = require('..');
const ENDPOINTS = require('../endpoints');

async function serve(handler) {
  const seen = [];
  const server = http.createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    seen.push({ method: req.method, url: req.url, headers: req.headers, body });
    handler(req, res, seen);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  return { seen, origin, client: new BotHosting({ apiKey: 'bhk_test', baseUrl: `${origin}/api/v1` }), close: () => server.close() };
}
const json = (res, status, data, headers = {}) => { res.writeHead(status, headers); res.end(JSON.stringify(data)); };

test('every endpoint sends its method and path with auth', async (t) => {
  const s = await serve((req, res) => json(res, 200, { ok: true }));
  t.after(s.close);
  for (const [name, [method, template]] of Object.entries(ENDPOINTS)) {
    const [g, a] = name.split('.');
    const ids = (template.match(/:\w+/g) ?? []).map(() => 'x1');
    await s.client[g][a](...ids);
    const last = s.seen.at(-1);
    assert.equal(last.method, method, name);
    assert.equal(last.url, '/api/v1' + template.replace(/:\w+/g, 'x1'), name);
    assert.equal(last.headers.authorization, 'Bearer bhk_test');
  }
  assert.equal(s.seen.length, 77);
});

test('query, body, encoding and bad ids', async (t) => {
  const s = await serve((req, res) => json(res, 200, {}));
  t.after(s.close);
  await s.client.files.read('d1', { path: '/a b.js', offset: 0 });
  assert.equal(s.seen[0].url, '/api/v1/deployments/d1/files/content?path=%2Fa+b.js&offset=0');
  await s.client.env.update('d1', 'A/B', { value: 'v' });
  assert.equal(s.seen[1].url, '/api/v1/deployments/d1/env/A%2FB');
  assert.deepEqual(JSON.parse(s.seen[1].body), { value: 'v' });
  await assert.rejects(s.client.env.delete('d1', '..'), TypeError);
  await assert.rejects(s.client.deployments.delete(), TypeError);
  assert.equal(s.seen.length, 2);
});

test('429 is retried; other errors throw once', async (t) => {
  const s = await serve((req, res, seen) => {
    if (req.url.endsWith('/account')) return seen.length === 1 ? json(res, 429, {}, { 'retry-after': '0' }) : json(res, 200, { id: 'u' }, { 'x-ratelimit-remaining': '7' });
    json(res, 500, { error: 'boom' });
  });
  t.after(s.close);
  assert.deepEqual(await s.client.account.get(), { id: 'u' });
  assert.equal(s.client.rateLimitRemaining, 7);
  await assert.rejects(s.client.projects.delete('p1'), (e) => e.status === 500 && /boom/.test(e.message));
  assert.equal(s.seen.length, 3);
});

test('upload and download do not leak the API key', async (t) => {
  const s = await serve((req, res) => {
    if (req.url.includes('upload-url')) return json(res, 200, { url: `${s.origin}/up`, field: 'files' });
    if (req.url.includes('download-url')) return json(res, 200, { url: `${s.origin}/down` });
    if (req.url === '/down') return res.end('data');
    json(res, 200, { ok: true });
  });
  t.after(s.close);
  await s.client.upload('d1', [{ name: 'a.txt', data: 'hello' }]);
  assert.match(s.seen[1].body, /filename="a.txt"[\s\S]*hello/);
  assert.equal((await s.client.download('d1', '/a.txt')).toString(), 'data');
  assert.equal(s.seen[1].headers.authorization, undefined);
  assert.equal(s.seen[3].headers.authorization, undefined);
});

// paste the new test here
test('APIError and its deprecated alias', async (t) => {
  const s = await serve((req, res) => json(res, 402, { error: { code: 'SLOTS_EXHAUSTED', message: 'full' } }));
  t.after(s.close);
  assert.equal(BotHosting.BotHostingError, BotHosting.APIError);
  await assert.rejects(s.client.account.get(), (e) =>
    e instanceof BotHosting.APIError && e.name === 'APIError' && e.body.error.code === 'SLOTS_EXHAUSTED');
});