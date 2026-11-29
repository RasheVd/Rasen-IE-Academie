/**
 * Latar halaman depan IE.Academie: kota tinta isometrik orisinal (canvas 2D, tanpa aset luar).
 * Gedung hitam-putih dengan arsir titik, jendela merah, dan coretan kapur rumus Teknik Industri
 * di dinding. Kota digambar sekali ke kanvas tersembunyi; tiap frame hanya digeser pelan
 * (melayang, ikut kursor dan gulir) dan jendela merah berdenyut.
 */
type Win = { x: number; y: number; w: number; h: number; p: number };

const FORMULAS = ['Σx', '∫f(x)dx', 'σ²', 'x̄', 'μ', 'λ', 'P(A|B)', 'Q*', 'EOQ', 'ROP', 'MTBF', '6σ', 'Cpk', 'LP', 'max Z', 'n·p', 'H₀', 'α=0,05', 'Δt', 'OEE', 'TAKT', 'ρ', '√n', 'e⁻λt', 'F(t)', 'MRP', 'ABC'];

function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function mountCity(canvas: HTMLCanvasElement, opts: { reduced: boolean; accent: string }): () => void {
  const ctx = canvas.getContext('2d')!;
  const off = document.createElement('canvas');
  const octx = off.getContext('2d')!;
  let wins: Win[] = [];
  let W = 0, H = 0, dpr = 1, raf = 0, stopped = false, visible = true;
  let px = 0, py = 0, tx = 0, ty = 0;
  const red = opts.accent;

  function halftone(c: CanvasRenderingContext2D, w: number, h: number, step: number, r: number, color: string) {
    c.fillStyle = color;
    for (let y = 0; y < h; y += step) for (let x = (y / step) % 2 ? step / 2 : 0; x < w; x += step) { c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); }
  }

  /** Gambar seluruh kota ke kanvas tersembunyi (lebih besar dari layar untuk ruang gerak). */
  function draw() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(2, r.width); H = Math.max(2, r.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const OW = W * 1.25, OH = H * 1.25;
    off.width = Math.round(OW * dpr); off.height = Math.round(OH * dpr);
    const c = octx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Jalan: abu gelap dengan arsir titik.
    c.fillStyle = '#1b1b21'; c.fillRect(0, 0, OW, OH);
    halftone(c, OW, OH, 7, 1.1, 'rgba(255,255,255,.07)');

    const rand = rng(20261129);
    const tile = Math.max(46, Math.min(78, W / 18));
    const cos = Math.cos(Math.PI / 6), sin = Math.sin(Math.PI / 6);
    const rows = Math.ceil(OH / (tile * sin)) + 8;
    const ox = OW / 2, oy = -OH * 0.55;
    const towers: { sx: number; sy: number; w: number; d: number; h: number }[] = [];
    for (let gy = -rows; gy < rows; gy++) for (let gx = -rows; gx < rows; gx++) {
      if (rand() < 0.12) continue; // jalan dan lapangan
      const sx = ox + (gx - gy) * cos * tile, sy = oy + (gx + gy) * sin * tile;
      if (sx < -tile * 2 || sx > OW + tile * 2 || sy < -tile || sy > OH + tile * 6) continue;
      const w = tile * (0.55 + rand() * 0.3), d = tile * (0.55 + rand() * 0.3);
      const h = tile * (0.8 + Math.pow(rand(), 1.6) * 4.2);
      towers.push({ sx, sy, w, d, h });
    }
    towers.sort((a, b) => a.sy - b.sy);
    wins = [];
    for (const t of towers) tower(c, t, cos, sin, rand);
    // Garis bawah tinta tebal di tepi, gaya panel komik.
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** Satu menara: sisi kiri (gelap), sisi kanan (terang), atap; jendela; coretan rumus. */
  function tower(c: CanvasRenderingContext2D, t: { sx: number; sy: number; w: number; d: number; h: number }, cos: number, sin: number, rand: () => number) {
    const { sx, sy, w, d, h } = t;
    const R = { x: w * cos, y: w * sin };   // arah ke kanan-bawah
    const L = { x: -d * cos, y: d * sin };  // arah ke kiri-bawah
    const base = { x: sx, y: sy };          // sudut belakang di tanah
    const front = { x: sx + R.x + L.x, y: sy + R.y + L.y };
    const up = (p: { x: number; y: number }) => ({ x: p.x, y: p.y - h });
    const ink = '#0d0d12';
    const face = (o: { x: number; y: number }, a: { x: number; y: number }, fill: string, dots: string, side: number) => {
      // o = sudut kiri-atas bidang, a = vektor lebar bidang; tinggi ke bawah = h.
      c.save();
      c.setTransform(dpr * a.x / 100, dpr * a.y / 100, 0, dpr * h / 100, dpr * o.x, dpr * o.y);
      c.fillStyle = fill; c.fillRect(0, 0, 100, 100);
      c.save(); c.scale(1, 100 / h); halftone(c, 100, h, 6, side ? 1 : 1.4, dots); c.restore();
      // Jendela: baris rapat, beberapa merah.
      const rowsN = Math.max(2, Math.floor(h / 13)), colsN = 4 + Math.floor(rand() * 3);
      for (let i = 0; i < rowsN; i++) for (let j = 0; j < colsN; j++) {
        if (rand() < 0.35) continue;
        const x = 8 + j * (84 / colsN), y = 6 + i * (90 / rowsN), ww = 84 / colsN * 0.55, hh = 90 / rowsN * 0.45;
        const lit = rand() < 0.07;
        c.fillStyle = lit ? red : side ? 'rgba(13,13,18,.55)' : 'rgba(255,255,255,.12)';
        c.fillRect(x, y, ww, hh);
        if (lit) {
          const m = c.getTransform();
          const p = m.transformPoint(new DOMPoint(x, y)), q = m.transformPoint(new DOMPoint(x + ww, y + hh));
          wins.push({ x: Math.min(p.x, q.x) / dpr, y: Math.min(p.y, q.y) / dpr, w: Math.abs(q.x - p.x) / dpr + 1, h: Math.abs(q.y - p.y) / dpr + 1, p: rand() * 6.28 });
        }
      }
      c.restore();
      // Coretan kapur: rumus dan garis grafik, mengikuti kemiringan dinding (tidak gepeng).
      if (h > 90 && rand() < 0.75) {
        const len = Math.hypot(a.x, a.y), ux = a.x / len, uy = a.y / len;
        c.setTransform(dpr * ux, dpr * uy, 0, dpr, 0, 0);
        const at = (fx: number, fy: number) => { const X = o.x + a.x * fx, Y = o.y + a.y * fx + h * fy; return { x: X / ux, y: Y - (X / ux) * uy }; };
        c.fillStyle = 'rgba(245,242,234,.92)'; c.strokeStyle = 'rgba(245,242,234,.85)'; c.lineWidth = 1.6; c.lineCap = 'round';
        const n = 1 + Math.floor(rand() * Math.min(4, h / 60));
        for (let k = 0; k < n; k++) {
          const p0 = at(0.1 + rand() * 0.25, 0.12 + (k / n) * 0.75 + rand() * 0.05);
          if (rand() < 0.65) {
            c.font = `800 ${Math.round(Math.min(len, 80) / 5 + rand() * 4)}px "Plus Jakarta Sans", system-ui, sans-serif`;
            c.fillText(FORMULAS[Math.floor(rand() * FORMULAS.length)], p0.x, p0.y);
          } else {
            c.beginPath(); let x = p0.x; c.moveTo(x, p0.y);
            for (let s2 = 0; s2 < 5; s2++) { x += len * 0.1; c.lineTo(x, p0.y - s2 * 3 - rand() * 8); }
            c.stroke();
          }
        }
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    face(up({ x: base.x + L.x, y: base.y + L.y }), R, '#2a2a31', 'rgba(0,0,0,.35)', 1);    // depan-kiri
    face(up(front), { x: -L.x, y: -L.y }, '#e9e5dc', 'rgba(13,13,18,.16)', 0);              // depan-kanan
    // Atap
    const a = up(base), b = up({ x: base.x + R.x, y: base.y + R.y }), f = up(front), l = up({ x: base.x + L.x, y: base.y + L.y });
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(f.x, f.y); c.lineTo(l.x, l.y); c.closePath();
    c.fillStyle = rand() < 0.12 ? red : '#f5f2ea'; c.fill();
    // Garis tinta
    c.strokeStyle = ink; c.lineWidth = 2.2; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(f.x, f.y); c.lineTo(l.x, l.y); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(l.x, l.y + h); c.lineTo(front.x, front.y); c.lineTo(f.x, f.y);
    c.moveTo(front.x, front.y); c.lineTo(b.x, b.y + h); c.lineTo(b.x, b.y); c.stroke();
    // Kotak mesin di atap
    if (rand() < 0.5) {
      const s = 0.3, cx = (a.x + f.x) / 2, cy = (a.y + f.y) / 2, hh = 6 + rand() * 6;
      c.fillStyle = '#d8d3c8'; c.strokeStyle = ink; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(cx - R.x * s, cy - R.y * s - hh); c.lineTo(cx, cy - hh - R.y * s * 0.2); c.lineTo(cx + R.x * s, cy - R.y * s - hh); c.lineTo(cx, cy + R.y * s - hh); c.closePath(); c.fill(); c.stroke();
    }
  }

  function frame(t: number) {
    if (stopped) return;
    raf = requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    px += (tx - px) * 0.05; py += (ty - py) * 0.05;
    const drift = opts.reduced ? 0 : t * 0.006;
    const scroll = Math.min(window.scrollY, H) * 0.25;
    const ox = -(W * 0.125) + Math.sin(drift * 0.02) * W * 0.04 + px * W * 0.03;
    const oy = -(H * 0.125) + Math.cos(drift * 0.017) * H * 0.03 + py * H * 0.03 - scroll;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(off, ox * dpr, oy * dpr);
    // Jendela merah berdenyut
    if (!opts.reduced) {
      ctx.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
      for (const w of wins) {
        const a = 0.5 + 0.5 * Math.sin(t * 0.002 + w.p * 3);
        if (a < 0.6) continue;
        ctx.fillStyle = `rgba(255,255,255,${(a - 0.6) * 0.9})`; ctx.fillRect(w.x, w.y, w.w, w.h);
      }
    }
  }

  const onMove = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; tx = e.clientX / window.innerWidth - 0.5; ty = e.clientY / window.innerHeight - 0.5; };
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0 });
  let timer = 0;
  const ro = new ResizeObserver(() => { clearTimeout(timer); timer = window.setTimeout(() => { draw(); if (opts.reduced) frame(0); }, 120); });
  draw();
  io.observe(canvas); ro.observe(canvas);
  if (opts.reduced) frame(0); else { window.addEventListener('pointermove', onMove, { passive: true }); raf = requestAnimationFrame(frame); }
  // Gambar ulang setelah huruf selesai dimuat, supaya rumus memakai fon situs.
  document.fonts?.ready.then(() => { if (!stopped) { draw(); frame(performance.now()); } });
  return () => { stopped = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); window.removeEventListener('pointermove', onMove); clearTimeout(timer); };
}
