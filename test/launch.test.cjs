'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const {once} = require('node:events');
const {ensurePreview} = require('../launch.cjs');

test('launcher verifies existing previews, rejects foreign pages, and waits for a cold start', async t => {
  const page = Buffer.from('genesis');
  let body = page;
  const server = http.createServer((req, res) => {
    res.setHeader('Connection', 'close');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (body === null) return res.writeHead(302, {Location:'/index.html'}).end();
    res.end(body);
  });
  const host = '127.0.0.1';
  server.listen(0, host);
  await once(server, 'listening');
  t.after(() => server.close());
  const {port} = server.address();
  const check = () => ensurePreview(`http://${host}:${port}/`, page, () => {
    assert.fail('Do not start another server on an occupied port');
  });
  assert.equal(await check(), true);
  body = Buffer.from('another');
  assert.equal(await check(), false);
  body = null;
  assert.equal(await check(), false);

  await new Promise(resolve => server.close(resolve));
  body = page;
  const ready = await ensurePreview(`http://${host}:${port}/`, page, () => server.listen(port, host));
  assert.equal(ready, true);
});
