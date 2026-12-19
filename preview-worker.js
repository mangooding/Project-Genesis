'use strict';

// The two routes share one self-contained document. Never cache any other app on this port.
const cacheName = 'genesis-preview-v1';
function isPreview(response) {
  return response.status === 200 && !response.redirected &&
    response.headers.get('Server-Timing') === 'genesis-preview' &&
    /^text\/html\b/i.test(response.headers.get('Content-Type'));
}
async function store(response) {
  const cache = await caches.open(cacheName);
  await cache.put('/', response);
}

self.addEventListener('install', event => event.waitUntil((async () => {
  const page = await fetch('/', {cache:'no-store', redirect:'error'});
  if (!isPreview(page)) throw new Error('Project Genesis preview unavailable');
  await store(page);
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

async function offline() {
  const page = await (await caches.open(cacheName)).match('/');
  if (!page) return Response.error();
  const headers = new Headers(page.headers);
  headers.delete('Content-Length');
  headers.delete('Server-Timing');
  const html = await page.text();
  return new Response(html.replace('<body>', '<body data-genesis-offline>'), {headers});
}

async function navigate(request) {
  let page;
  try {
    page = await fetch(request);
  } catch {
    return offline();
  }
  if (page.status === 503 && page.headers.get('Server-Timing') === 'genesis-preview') return offline();
  if (isPreview(page)) {
    // Failure to update a full or disabled cache must never hide the live page.
    await store(page.clone()).catch(() => {});
  }
  return page;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.search || !['/','/index.html'].includes(url.pathname)) return;
  event.respondWith(navigate(request));
});
