/* Everything is loaded: open the journal. */
(async () => {
  await Store.start();
  const t = location.hash.slice(1); if (VIEWS[t]) V.tab = t;
  render(true);
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
