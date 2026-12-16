'use strict';

const {execSync} = require('node:child_process');
const {readFileSync} = require('node:fs');
const {setTimeout: delay} = require('node:timers/promises');

// Only a refused connection means the port is available. Never follow redirects
// or open an unrelated application that happens to use our preview port.
async function probe(address, page) {
  try {
    const response = await fetch(address, {redirect:'error', signal:AbortSignal.timeout(2000)});
    if (response.status !== 200 || !/^text\/html\b/i.test(response.headers.get('content-type')) ||
        response.headers.has('content-encoding') || Number(response.headers.get('content-length')) !== page.length) {
      await response.body?.cancel();
      return false;
    }
    return page.equals(Buffer.from(await response.arrayBuffer()));
  } catch (err) {
    return err.cause?.code === 'ECONNREFUSED' ? null : false;
  }
}

async function ensurePreview(address, page, start) {
  let ready = await probe(address, page);
  if (ready === null) {
    start();
    for (let i = 0; i < 20 && ready === null; ++i) {
      await delay(75);
      ready = await probe(address, page);
    }
  }
  return ready === true;
}

if (require.main === module) {
  const address = 'http://127.0.0.1:43127/';
  const page = readFileSync(__dirname + '/index.html');
  ensurePreview(address, page, () => {
    console.log('Keep this window open during preview. Press Ctrl+C to stop.');
    process.once('SIGINT', () => process.exit(0));
    require('./server.cjs');
  }).then(ready => {
    if (!ready) process.exit(1); // start.cmd opens the offline file.
    execSync(`start "" "${address}"`, {stdio:'ignore'});
    process.exitCode = 0;
  }).catch(() => process.exit(1));
}

module.exports = {ensurePreview};
