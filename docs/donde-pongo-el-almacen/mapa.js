// El mapa: proyección, dibujo por capas, mover y acercar.
(function () {
  'use strict';
  const KX = Math.cos(40 * Math.PI / 180), EC = .78;
  // Canarias va en un recuadro, como en los mapas del tiempo
  const px = (x, y) => x < -12.5 && y < 31 ? -9.72 * KX + (x + 18.25) * KX * EC * 1.14 : x * KX;
  const py = (x, y) => x < -12.5 && y < 31 ? -(34.24 + (y - 27.55) * EC) : -y;
  const CAJA = [px(-18.3, 27.5), py(-18.3, 29.5), px(-13.25, 27.5), py(-13.25, 27.5)];

  window.creaMapa = function (lienzo, r, alTocar) {
    const c = lienzo.getContext('2d'); let W = 0, H = 0, D = 1, k = 1, ox = 0, oy = 0, k0 = 1, est = null, col = {}, base = null, pide = 0, rutaP = null;
    const X = Float64Array.from(r.mun.x, (x, i) => px(x, r.mun.y[i])), Y = Float64Array.from(r.mun.y, (y, i) => py(r.mun.x[i], y));
    const traza = (p, g) => { for (let i = 0; i < g.length; i += 2) { const a = px(g[i], g[i + 1]), b = py(g[i], g[i + 1]); i ? p.lineTo(a, b) : p.moveTo(a, b); } };
    const junta = (L, cierra) => { const p = new Path2D(); L.forEach(g => { traza(p, g); if (cierra) p.closePath(); }); return p; };
    const costa = junta(r.costa, 1), prov = junta(r.provincias), vec = junta(r.vecinos.filter(g => !(g[0] < -12.5 && g[1] < 31)), 1);
    const vias = [0, 1, 2, 3].map(q => { const p = new Path2D(); for (let e = 0; e < r.E; e++) if (r.clase[e] === q) traza(p, r.geo[e]); return p; });
    const radio = Float32Array.from(r.mun.pob, v => .0062 + Math.sqrt(v) * .000118);
    const colores = () => { const s = getComputedStyle(lienzo), d = document.createElement('i'); lienzo.parentNode.append(d); for (const n of ['mar', 'tierra', 'fuera', 'via', 'prov', 'nulo', 's1', 's2', 's3', 's4', 's5', 'b1', 'b2', 'b3', 'b4', 'tarde', 'tinta', 'fondo']) { d.style.color = `var(--${n})`; col[n] = getComputedStyle(d).color; } d.remove(); col.f = s.fontFamily; };
    const LIM = { x0: px(-9.72, 40), x1: px(4.45, 40), y0: -43.95, y1: -34.12 };
    function encaja() {
      k0 = Math.min(W / (LIM.x1 - LIM.x0), H / (LIM.y1 - LIM.y0)) * .985; k = k0;
      ox = W / 2 - k * (LIM.x0 + LIM.x1) / 2; oy = H / 2 - k * (LIM.y0 + LIM.y1) / 2;
    }
    const marca = () => lienzo.closest('.mapa').classList.toggle('libre', k > k0 * 1.05);
    function mide() {
      const b = lienzo.getBoundingClientRect(); if (!b.width) return;
      const z = k / k0, cx = (W / 2 - ox) / k, cy = (H / 2 - oy) / k, antes = W;
      W = b.width; H = b.height; D = Math.min(2, devicePixelRatio || 1); lienzo.width = W * D; lienzo.height = H * D; encaja();
      if (antes && z > 1.05) { k = k0 * z; ox = W / 2 - cx * k; oy = H / 2 - cy * k; }
      pinta(true);
    }
    const pon = g => g.setTransform(k * D, 0, 0, k * D, ox * D, oy * D);
    // Capa de fondo, guardada aparte para que la animación no la repita
    function fondo() {
      base = base || document.createElement('canvas'); if (base.width !== lienzo.width || base.height !== lienzo.height) { base.width = lienzo.width; base.height = lienzo.height; }
      const g = base.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = col.mar; g.fillRect(0, 0, base.width, base.height); pon(g);
      const z = k / k0, u = 1 / k; g.lineJoin = g.lineCap = 'round';
      g.fillStyle = col.fuera; g.fill(vec); g.fillStyle = col.tierra; g.fill(costa);
      g.strokeStyle = col.prov; g.lineWidth = u; g.stroke(prov);
      g.strokeStyle = col.via; if (z > 2.4) { g.globalAlpha = .6; g.lineWidth = .6 * u; g.stroke(vias[3]); g.lineWidth = .8 * u; g.stroke(vias[2]); } g.globalAlpha = z > 2 ? .9 : .55; g.lineWidth = .8 * u; g.stroke(vias[1]); g.globalAlpha = 1; g.lineWidth = (z > 2 ? 2 : 1.1) * u; g.stroke(vias[0]);
      g.strokeStyle = col.nulo; g.lineWidth = u; g.strokeRect(CAJA[0], CAJA[1], CAJA[2] - CAJA[0], CAJA[3] - CAJA[1]);
    }
    // est: { alm:[{mun,color}], tono:Uint8 por municipio (índice en paleta), paleta:[nombres], flujo:[[{p,w}]], corte, ruta, dia }
    function pinta(todo) {
      if (todo) pide = 2; else if (!pide) pide = 1;
      if (pinta.id) return; pinta.id = requestAnimationFrame(() => { pinta.id = 0; const t = pide; pide = 0; if (!W) return; if (t === 2 || !base) fondo(); dibuja(); });
    }
    function dibuja() {
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(base, 0, 0); if (!est) return; pon(c);
      const u = 1 / k, z = k / k0, gr = Math.pow(z, -.45); c.lineJoin = c.lineCap = 'round';
      const dia = est.dia, P = est.paleta.map(() => new Path2D()), nul = new Path2D();
      for (let i = 0; i < r.M; i++) {
        const t = est.tono[i]; if (t === 255) continue;
        const x = X[i], y = Y[i], s = (est.radio || radio)[i] * gr * (k0 < 60 ? 1.15 : 1), p = dia && est.llega[i] > dia.h ? nul : P[t]; p.moveTo(x + s, y); p.arc(x, y, s, 0, 7);
      }
      c.fillStyle = col.nulo; c.globalAlpha = .55; c.fill(nul);
      c.globalAlpha = .62; P.forEach((p, q) => { c.fillStyle = col[est.paleta[q]]; c.fill(p); });
      c.globalAlpha = 1;
      if (!est.ruta) est.flujo.forEach((F, a) => { c.strokeStyle = est.vista ? col.tinta : col[est.alm[a].color]; c.globalAlpha = dia ? .4 : est.vista ? .55 : .95; F.forEach(f => { c.lineWidth = f.w * u * Math.pow(z, .35); c.stroke(f.p); }); });
      c.globalAlpha = 1;
      if (est.ruta) { c.strokeStyle = col.fondo; c.lineWidth = 7 * u; c.stroke(est.ruta); c.strokeStyle = col.tinta; c.lineWidth = 3.5 * u; c.stroke(est.ruta); }
      if (dia) { c.fillStyle = col.tinta; for (const q of dia.camiones) { c.beginPath(); c.arc(px(q[0], q[1]), py(q[0], q[1]), q[2] * u, 0, 7); c.fill(); } }
      if (est.corte) { const a = px(...est.corte), b = py(...est.corte), s = 11 * u; c.beginPath(); c.arc(a, b, s, 0, 7); c.fillStyle = col.tarde; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5 * u; c.stroke(); c.beginPath(); c.moveTo(a - s * .5, b); c.lineTo(a + s * .5, b); c.stroke(); }
      // Almacenes con número y nombre
      c.setTransform(D, 0, 0, D, 0, 0); const ya = []; c.font = '600 15px Barlow,sans-serif'; c.textBaseline = 'middle';
      est.alm.forEach((a, q) => ya.push([X[a.mun] * k + ox - 13, Y[a.mun] * k + oy - 13, 26, 26]));
      est.alm.forEach((a, q) => {
        const x = X[a.mun] * k + ox, y = Y[a.mun] * k + oy;
        c.beginPath(); c.arc(x, y, 13, 0, 7); c.fillStyle = col.tinta; c.fill(); c.lineWidth = 3; c.strokeStyle = est.vista ? col.fondo : col[a.color]; c.stroke();
        c.fillStyle = col.fondo; c.textAlign = 'center'; c.fillText(q + 1, x, y + .5);
        const w = c.measureText(a.nombre).width, op = [[x + 18, y], [x - 18 - w, y], [x - w / 2, y - 24], [x - w / 2, y + 24]];
        const l = op.find(([lx, ly]) => lx > 4 && lx + w < W - 4 && ly > 12 && ly < H - 12 && !ya.some(b => lx < b[0] + b[2] && lx + w > b[0] && ly - 10 < b[1] + b[3] && ly + 10 > b[1]));
        if (l) { ya.push([l[0] - 2, l[1] - 10, w + 4, 20]); c.textAlign = 'left'; c.lineWidth = 4; c.strokeStyle = col.fondo; c.strokeText(a.nombre, l[0], l[1]); c.fillStyle = col.tinta; c.fillText(a.nombre, l[0], l[1]); }
      });
    }
    function acerca(f, x = W / 2, y = H / 2) { const n = Math.max(k0, Math.min(k0 * 30, k * f)); f = n / k; ox = x - (x - ox) * f; oy = y - (y - oy) * f; k = n; sujeta(); marca(); pinta(true); }
    function sujeta() {
      if (k <= k0 * 1.001) { encaja(); return; }
      const f = (o, a, b, T) => { const i = a * k + o, e = b * k + o; if (e - i < T) return o; return i > T * .3 ? o - (i - T * .3) : e < T * .7 ? o + (T * .7 - e) : o; };
      ox = f(ox, LIM.x0, LIM.x1, W); oy = f(oy, LIM.y0, LIM.y1, H);
    }
    // Toque: el municipio más poblado cerca del dedo, o el más cercano
    function cerca(x, y) {
      let b = -1, bv = -1, n = -1, nd = 1e9;
      for (let i = 0; i < r.M; i++) { const d = Math.hypot(X[i] * k + ox - x, Y[i] * k + oy - y); if (d < nd) { nd = d; n = i; } if (d < 14) { const v = Math.sqrt(r.mun.pob[i]) * (1 - d / 20); if (v > bv) { bv = v; b = i; } } }
      return b >= 0 ? b : nd < 40 ? n : -1;
    }
    const dedos = new Map(); let mov = 0, dist = 0;
    const en = e => { const b = lienzo.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    lienzo.addEventListener('pointerdown', e => { dedos.set(e.pointerId, en(e)); mov = dedos.size > 1 ? 99 : 0; dist = 0; if (k > k0 * 1.05 || e.pointerType === 'mouse') lienzo.setPointerCapture(e.pointerId); });
    lienzo.addEventListener('pointermove', e => {
      const a = dedos.get(e.pointerId); if (!a) return; const p = en(e);
      if (dedos.size === 1) { mov += Math.hypot(p[0] - a[0], p[1] - a[1]); if (mov > 6 && k > k0 * 1.05) { ox += p[0] - a[0]; oy += p[1] - a[1]; sujeta(); pinta(true); } }
      dedos.set(e.pointerId, p);
      if (dedos.size === 2) { const [q, s] = [...dedos.values()], d = Math.hypot(q[0] - s[0], q[1] - s[1]); if (dist) acerca(d / dist, (q[0] + s[0]) / 2, (q[1] + s[1]) / 2); dist = d; }
    });
    const suelta = e => { const a = dedos.get(e.pointerId); dedos.delete(e.pointerId); dist = 0; if (e.type === 'pointerup' && a && mov < 7) { const [x, y] = en(e), al = est ? est.alm.findIndex(w => Math.hypot(X[w.mun] * k + ox - x, Y[w.mun] * k + oy - y) < 20) : -1; alTocar({ mun: cerca(x, y), alm: al, lon: (x - ox) / k / KX, lat: -(y - oy) / k }); } };
    lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);
    // Pellizco en iPhone: se evita que amplíe la página entera
    lienzo.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
    lienzo.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey && k <= k0 * 1.05) return; e.preventDefault(); acerca(Math.exp(-e.deltaY * .0016), ...en(e)); }, { passive: false });
    lienzo.addEventListener('dblclick', e => acerca(2, ...en(e)));
    lienzo.addEventListener('keydown', e => { const m = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (m && k > k0 * 1.05) { ox += m[0]; oy += m[1]; sujeta(); pinta(true); e.preventDefault(); } else if (e.key === '+') acerca(1.5); else if (e.key === '-') acerca(1 / 1.5); });
    new ResizeObserver(mide).observe(lienzo);
    const tema = () => { colores(); pinta(true); };
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tema); new MutationObserver(tema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    colores(); mide(); if (document.fonts) document.fonts.ready.then(() => pinta());
    return {
      pon: e => { est = e; pinta(); }, pinta, acerca, todo: () => { encaja(); marca(); pinta(true); },
      camino: L => { const p = new Path2D(); L.forEach(g => traza(p, g)); return p; }
    };
  };
})();
