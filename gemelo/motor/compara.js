// Dos plantas gemelas desde el mismo instante, una con el cambio y otra sin él, repetidas con varias suertes.
import { Planta } from './planta.js';
import { LSKU } from './datos.js';
import { suma, DIA } from './nucleo.js';
export function balance(s, d0) { const d = s.dias.filter(x => x.d >= d0), n = suma(d, x => suma(LSKU, k => x.buenas[k])), c = {}; for (const x of d) for (const k in x.coste) c[k] = (c[k] || 0) + x.coste[k]; const tot = c.acero + c.componentes + c.personas + c.energia + c.mantenimiento + c.urgente + c.fijos - c.retal, w = d.filter(x => x.plazo); return { env: suma(d, x => x.enviosOk) / Math.max(1, suma(d, x => x.envios)), n, eur: tot / Math.max(1, n), plazo: suma(w, x => x.plazo) / Math.max(1, w.length), av: suma(d, x => x.minAveria), sab: d.filter(x => x.trabajado && x.d % 7 === 5).length, mal: suma(d, x => x.malas) / Math.max(1, n) }; }
export const copia = i => ({ ...i, ...(i.v && typeof i.v === 'object' ? { v: { ...i.v } } : {}) });
export function* compara({ semilla, interv, t, cambios, comun = [], dias = 28, veces = 3 }) {
  const d0 = Math.floor(t / DIA) + 1, fin = (d0 + dias) * DIA, r = [[], []], tot = veces * 2; let n = 0;
  for (let k = 0; k < veces; k++) for (const con of [0, 1]) { const p = new Planta({}, semilla, interv.map(copia)); p.mudo = true; const va = function* (h) { while (p.t < h) { p.corre(Math.min(h, p.t + DIA / 2)); yield (n + p.t / fin) / tot; } }; yield* va(t); if (k) p.desvia(k); for (const c of comun) p.interviene('param', { ...c }); if (con) for (const c of cambios) p.interviene('param', { ...c }); yield* va(fin); r[con].push(balance(p, d0)); n++; }
  return r;
}
