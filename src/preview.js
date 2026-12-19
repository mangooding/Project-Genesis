(() => {
  'use strict';
  if (location.protocol !== 'http:' || !['127.0.0.1','localhost'].includes(location.hostname) ||
      !['/','/index.html'].includes(location.pathname) || location.search || !navigator.serviceWorker) return;

  if (document.body.hasAttribute('data-genesis-offline')) {
    const note = document.createElement('button');
    note.id = 'previewStatus';
    note.textContent = '正在使用离线副本，启动本机服务后刷新可更新。 ×';
    note.title = '关闭提示';
    note.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99;max-width:calc(100% - 24px);white-space:normal;padding:9px 14px;color:var(--gold);background:var(--panel);border:1px solid var(--amber);border-radius:10px;font-size:13px';
    note.onclick = () => note.remove();
    document.body.append(note);
    return;
  }

  // Only our local server opts in. Opening the same HTML on another site does nothing.
  const nav = performance.getEntriesByType('navigation')[0];
  if (nav?.serverTiming?.some(entry => entry.name === 'genesis-preview')) {
    navigator.serviceWorker.register('/preview-worker.js').catch(() => {
      console.warn('此浏览器未启用本机离线副本。仍可直接打开 index.html。');
    });
  }
})();
