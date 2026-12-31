// Ajuste automático: mueve los paros cortos de cada máquina hasta que el OEE del gemelo se parece al medido.
import { Planta } from './planta.js';
import { suma, DIA, HORA } from './nucleo.js';
import { copia } from './compara.js';
export function* calibra({ semilla, interv, t, real, vueltas = 8, dias = 12 }) {
  const ids = Object.keys(real), mic = Object.fromEntries(ids.map(k => [k, 1])), fin = t + dias * DIA, d0 = Math.floor(t / DIA) + 2, hist = []; let mejor = null, cam = 0, c0 = 1; const ant = {}; // cada vuelta corrige con la pendiente que midió la anterior
  for (let v = 0; v < vueltas; v++) { const p = new Planta({}, semilla, interv.map(copia)); p.mudo = true; while (p.t < t) { p.corre(Math.min(t, p.t + DIA / 2)); yield (v + p.t / fin) / vueltas; } for (const k of ids) p.interviene('ajuste', { m: k, v: { ...p.maq[k].aj, micro: mic[k] } }); c0 = p.p.cambio; if (cam) p.interviene('param', { k: 'cambio', v: cam }); while (p.t < fin) { p.corre(Math.min(fin, p.t + DIA / 2)); yield (v + p.t / fin) / vueltas; }
    const o = {}; for (const k of ids) { const l = p.dias.filter(d => d.d >= d0 && d.oee[k]).map(d => d.oee[k].oee); o[k] = l.length ? suma(l) / l.length * 100 : 0; } const err = suma(ids, k => Math.abs(o[k] - real[k])) / ids.length; hist.push(err); if (!mejor || err < mejor.err) mejor = { err, o, cam, mic: { ...mic } }; if (mejor.err < .8) break; if (real.PR1 > o.PR1 + 1) cam = Math.max(.3, Math.round((cam || c0) * Math.max(.45, ((100 - real.PR1) / (100 - o.PR1)) ** 1.35) * 20) / 20); for (const k of ids) { const lo = x => Math.log((100 - x) / Math.max(2, x)), x = Math.log(mic[k]), y = lo(o[k]), a = ant[k]; let q = a && Math.abs(x - a[0]) > .05 ? (y - a[1]) / (x - a[0]) : .38; q = Math.max(.15, Math.min(1.2, q)); ant[k] = [x, y]; mic[k] = Math.max(.05, Math.min(40, Math.exp(x + Math.max(-1.9, Math.min(1.3, (lo(real[k]) - y) / q))))); } }
  return { ...mejor, antes: hist[0], hist };
}
