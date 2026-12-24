/* Runs before the first paint: every page starts behind the colour the last one faded to, and opens once it is drawn. */
(() => {
  const root = document.documentElement;
  try {
    const sky = sessionStorage.getItem('pib-curtain');
    if (sky) root.style.setProperty('--curtain', sky);
  } catch {
    /* starts from the water colour */
  }
  root.dataset.curtain = 'held';
  setTimeout(() => {
    if (root.dataset.curtain === 'held') root.dataset.curtain = 'open';
  }, 2500);
  /* A browser can pair a saved old script with a new one, which leaves the page blank. Fetch a matching set and load once more. */
  addEventListener(
    'error',
    e => {
      if ((e.target !== window && e.target.tagName !== 'SCRIPT') || document.querySelector('#controls *')) return;
      try {
        if (Date.now() - (sessionStorage.getItem('pib-retry') ?? 0) < 60000) return;
        sessionStorage.setItem('pib-retry', Date.now());
      } catch {
        return;
      }
      const map = document.querySelector('script[type=importmap]'),
        files = map ? Object.values(JSON.parse(map.textContent).imports) : [];
      Promise.allSettled(files.map(f => fetch(f, { cache: 'reload' }))).then(() => location.reload());
    },
    true,
  );
  addEventListener('pageshow', e => {
    if (e.persisted) root.dataset.curtain = 'open';
  });
})();
