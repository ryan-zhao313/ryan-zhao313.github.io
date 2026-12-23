/* Runs before the first paint, so a new day starts behind the same colour the old one faded to. */
(() => {
  const root = document.documentElement; let sky = null;
  try { sky = sessionStorage.getItem('pib-curtain'); sessionStorage.removeItem('pib-curtain'); } catch { /* private mode */ }
  if (sky) { root.style.setProperty('--curtain', sky); root.dataset.curtain = 'held'; setTimeout(() => { root.dataset.curtain = 'open'; }, 2500); }
  const still = e => { if (root.dataset.curtain === 'shut' || root.dataset.curtain === 'held') e.viewTransition?.skipTransition(); };
  addEventListener('pageswap', still); addEventListener('pagereveal', still);
  addEventListener('pageshow', e => { if (e.persisted) delete root.dataset.curtain; });
})();
