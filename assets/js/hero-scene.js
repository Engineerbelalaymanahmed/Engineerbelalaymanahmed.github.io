// Golden particle field for the hero. Canvas 2D, no libraries, ~4KB.
// Particles drift, link to their neighbours and lean toward the pointer.
// The loop stops when the hero leaves the viewport or the tab is hidden, and
// under prefers-reduced-motion it paints a single static frame instead.
export function initHeroScene(canvas) {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;
  const RM = matchMedia('(prefers-reduced-motion:reduce)');
  const LINK = 132, LINK2 = LINK * LINK, PULL = 190, PULL2 = PULL * PULL;
  let w = 0, h = 0, pts = [], raf = 0, on = false, visible = false;
  const pointer = { x: -9e4, y: -9e4, active: false };

  const build = () => {
    const n = Math.round(Math.min(88, Math.max(26, (w * h) / 24000)));
    pts = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.24, vy: (Math.random() - 0.5) * 0.24,
      r: Math.random() * 1.5 + 0.7
    }));
  };

  const resize = () => {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    w = Math.max(1, box.width); h = Math.max(1, box.height);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    if (!RM.matches) draw();
  };

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < LINK2) {
          const al = (1 - Math.sqrt(d2) / LINK) * 0.34;
          ctx.strokeStyle = 'rgba(181,138,69,' + al.toFixed(3) + ')';
          ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      if (pointer.active) {
        const dx = a.x - pointer.x, dy = a.y - pointer.y, d2 = dx * dx + dy * dy;
        if (d2 < PULL2 * 1.4) {
          const al = Math.max(0, 1 - Math.sqrt(d2) / (PULL * 1.18)) * 0.55;
          ctx.strokeStyle = 'rgba(213,183,126,' + al.toFixed(3) + ')';
          ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(pointer.x, pointer.y); ctx.stroke();
        }
      }
    }
    for (const p of pts) {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      ctx.fillStyle = 'rgba(213,183,126,.72)'; ctx.fill();
    }
  };

  const step = () => {
    for (const p of pts) {
      if (pointer.active) {
        const dx = pointer.x - p.x, dy = pointer.y - p.y, d = Math.hypot(dx, dy) || 1;
        if (d < PULL) { p.vx += (dx / d) * 0.014; p.vy += (dy / d) * 0.014; }
      }
      p.x += p.vx; p.y += p.vy;
      p.vx *= 0.994; p.vy *= 0.994;
      if (p.x < -24) p.x = w + 24; else if (p.x > w + 24) p.x = -24;
      if (p.y < -24) p.y = h + 24; else if (p.y > h + 24) p.y = -24;
    }
    draw();
    raf = requestAnimationFrame(step);
  };

  const start = () => { if (!on && visible && !document.hidden && !RM.matches) { on = true; raf = requestAnimationFrame(step); } };
  const stop = () => { if (on) { cancelAnimationFrame(raf); on = false; } };

  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; visible ? start() : stop(); }), { threshold: 0 }).observe(canvas);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : (visible && start()));
  const hero = canvas.closest('.hero') || canvas.parentElement;
  hero.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.active = true;
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { pointer.active = false; }, { passive: true });
  RM.addEventListener('change', () => { RM.matches ? (stop(), draw()) : start(); });
  addEventListener('resize', resize, { passive: true });
  resize(); draw(); start();
}
