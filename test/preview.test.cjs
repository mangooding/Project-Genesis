'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');

test('preview worker remembers only verified documents and prefers a recovered server', async () => {
  const origin = 'http://127.0.0.1:43127';
  const handlers = {};
  const preview = name => new Response('<body>'+name+'</body>', {
    headers:{'Server-Timing':'genesis-preview','Content-Type':'text/html; charset=utf-8'}
  });
  let online = preview('first'), saved;
  const cache = {
    async put(key,page) { assert.equal(key,'/'); saved = page; },
    async match(key) { assert.equal(key,'/'); return saved?.clone(); }
  };
  runInNewContext(readFileSync(require.resolve('../preview-worker.js'),'utf8'), {
    self:{location:{origin}, addEventListener:(name,fn)=>handlers[name]=fn, skipWaiting(){}},
    fetch:async () => {
      if (!online) throw new TypeError('connection refused');
      return online.clone();
    },
    caches:{open:async () => cache}, URL, Response, Headers
  });
  await new Promise(resolve => handlers.install({waitUntil:resolve}));
  function navigate(path, options) {
    let result;
    handlers.fetch({
      request:{url:new URL(path,origin).href,mode:'navigate',method:'GET',...options},
      respondWith:promise => result = promise
    });
    return result;
  }
  online = null;
  for (const path of ['/other','/?query=1','http://localhost:43128/']) assert.equal(navigate(path),undefined);
  assert.equal(navigate('/',{method:'POST'}),undefined);
  assert.equal(navigate('/',{mode:'cors'}),undefined);
  assert.equal(await (await navigate('/#memory')).text(),'<body data-genesis-offline>first</body>');
  online = preview('updated');
  assert.equal(await (await navigate('/index.html')).text(),'<body>updated</body>');
  online = new Response('unrelated',{headers:{'Content-Type':'text/html'}});
  assert.equal(await (await navigate('/')).text(),'unrelated');
  online = null;
  assert.equal(await (await navigate('/#dimensions')).text(),'<body data-genesis-offline>updated</body>');
});
