import { useEffect, useRef } from 'react';

const COLOURS = ['#e8483b', '#ffd24a', '#7cc6f2', '#a8e0b5', '#d65fa0', '#d4a531'];
const DURATION = 1800;

/** One short confetti burst on a canvas. Callers skip it under prefers-reduced-motion. */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = (canvas.width = canvas.clientWidth * dpr);
    const h = (canvas.height = canvas.clientHeight * dpr);
    const parts = Array.from({ length: 90 }, () => ({
      x: w / 2,
      y: h * 0.35,
      vx: (Math.random() - 0.5) * 18 * dpr,
      vy: (-Math.random() * 16 - 6) * dpr,
      r: (Math.random() * 5 + 4) * dpr,
      a: Math.random() * Math.PI,
      va: (Math.random() - 0.5) * 0.4,
      c: COLOURS[Math.floor(Math.random() * COLOURS.length)]!,
    }));
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = (t - t0) / DURATION;
      ctx.clearRect(0, 0, w, h);
      if (k >= 1) return;
      ctx.globalAlpha = 1 - k * k;
      for (const p of parts) {
        p.vy += 0.5 * dpr;
        p.x += p.vx;
        p.y += p.vy;
        p.a += p.va;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={ref} data-testid="confetti" aria-hidden className="pointer-events-none fixed inset-0 h-full w-full" />;
}
