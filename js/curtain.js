/* Runs before the first paint: every page starts behind the colour the last one faded to, and opens once it is drawn. */
(() => {
  const root = document.documentElement;
  try { const sky = sessionStorage.getItem('pib-curtain'); if (sky) root.style.setProperty('--curtain', sky); } catch { /* starts from the water colour */ }
  root.dataset.curtain = 'held'; setTimeout(() => { if (root.dataset.curtain === 'held') root.dataset.curtain = 'open'; }, 2500);
  addEventListener('pageshow', e => { if (e.persisted) root.dataset.curtain = 'open'; });
})();
