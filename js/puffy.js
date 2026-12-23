const A = document.createElement('canvas'), B = document.createElement('canvas'), a = A.getContext('2d'), b = B.getContext('2d');
/** Paints a flat drawing off screen, then rounds it with one soft light from the top left. Shading the finished picture means no parts can poke through each other. `paint` may call its second argument to finish a layer, so what comes next gets an unbroken edge of its own. */
export function puffy(c, L, paint, k = 1) {
  const m = c.getTransform(), s = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)), R = Math.ceil(L * s), n = R * 2; if (n < 4) return;
  if (A.height < n) A.width = A.height = B.width = B.height = n + 64;
  const x = Math.floor(m.e), y = Math.floor(m.f), u = L * s;
  a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.globalAlpha = 1; a.clearRect(0, 0, n, n);
  const finish = () => {
    a.save(); a.setTransform(1, 0, 0, 1, 0, 0); a.globalAlpha = 1;
    const rim = (dx, dy, col) => {
      b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, n, n); b.fillStyle = col; b.fillRect(0, 0, n, n); b.globalCompositeOperation = 'destination-out'; b.drawImage(A, 0, 0, n, n, dx * u, dy * u, n, n);
      a.globalCompositeOperation = 'source-atop'; a.drawImage(B, 0, 0, n, n, 0, 0, n, n);
    };
    rim(-.008, -.028, `rgba(44,24,92,${.16 * k})`);
    const g = a.createLinearGradient(0, R - u * .4, 0, R + u * .38); g.addColorStop(0, `rgba(255,255,255,${.16 * k})`); g.addColorStop(.45, 'rgba(255,255,255,0)'); g.addColorStop(.55, 'rgba(44,24,92,0)'); g.addColorStop(1, `rgba(44,24,92,${.1 * k})`);
    a.fillStyle = g; a.fillRect(0, 0, n, n);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(A, 0, 0, n, n, x - R, y - R, n, n); c.restore();
    a.globalCompositeOperation = 'source-over'; a.clearRect(0, 0, n, n); a.restore();
  };
  a.save(); a.setTransform(m.a, m.b, m.c, m.d, R + m.e - x, R + m.f - y); paint(a, finish); a.restore(); finish();
}
