// Núcleo de simulación por eventos: reloj, cola de prioridad, procesos (generadores) y azar repetible.
export const MIN = 60, HORA = 3600, DIA = 86400, SEM = 604800;

export function azar(semilla) { // mulberry32
  let a = semilla >>> 0;
  const u = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let g = null;
  const r = {
    u, desvia(k) { a = Math.imul(a ^ k, 0x9E3779B1) >>> 0; g = null; }, // otra suerte a partir de aquí
    entre: (x, y) => x + (y - x) * u(),
    ent: (x, y) => Math.floor(x + (y - x + 1) * u()),
    si: p => u() < p,
    n(m = 0, s = 1) { if (g !== null) { const z = g; g = null; return m + s * z; } const p = Math.sqrt(-2 * Math.log(1 - u())), q = 2 * Math.PI * u(); g = p * Math.sin(q); return m + s * p * Math.cos(q); },
    // lognormal con media m y coeficiente de variación cv
    ln(m, cv) { const s2 = Math.log(1 + cv * cv); return m * Math.exp(r.n(0, Math.sqrt(s2)) - s2 / 2); },
    weib: (beta, media) => media / gamma(1 + 1 / beta) * Math.pow(-Math.log(1 - u()), 1 / beta),
    exp: m => -m * Math.log(1 - u()),
    uno: l => l[Math.floor(u() * l.length)],
  };
  return r;
}
export function gamma(z) { // Lanczos
  const c = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  z -= 1; let x = 0.99999999999980993; for (let i = 0; i < 8; i++) x += c[i] / (z + i + 1);
  const t = z + 7.5; return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}
export const huella = txt => { let h = 2166136261; for (let i = 0; i < txt.length; i++) h = Math.imul(h ^ txt.charCodeAt(i), 16777619); return h >>> 0; };

export class Sim {
  constructor() { this.t = 0; this.h = []; this.n = 0; this.hechos = 0; }
  en(dt, fn, tras = 0) { // programa fn dentro de dt segundos
    const e = { t: this.t + (dt > 0 ? dt : 0), n: tras + this.n++, fn }, h = this.h; let i = h.push(e) - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (h[p].t < e.t || (h[p].t === e.t && h[p].n < e.n)) break; h[i] = h[p]; i = p; }
    h[i] = e;
  }
  _saca() {
    const h = this.h, r = h[0], e = h.pop(), n = h.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && (h[c + 1].t < h[c].t || (h[c + 1].t === h[c].t && h[c + 1].n < h[c].n))) c++; if (e.t < h[c].t || (e.t === h[c].t && e.n < h[c].n)) break; h[i] = h[c]; i = c; } h[i] = e; } return r;
  }
  corre(hasta) { while (this.h.length && this.h[0].t <= hasta) { const e = this._saca(); this.t = e.t; this.hechos++; e.fn(); } if (hasta > this.t) this.t = hasta; }
  // Un proceso cede un número (espera esos segundos) o una función a la que se le pasa «sigue».
  proc(gen) {
    const sigue = v => { const r = gen.next(v); if (r.done) return; const y = r.value; if (typeof y === 'number') this.en(y, sigue); else y(sigue); };
    this.en(0, sigue);
  }
}
// Recurso con cola por prioridad (menor número, antes)
export class Recurso {
  constructor(sim, n) { this.sim = sim; this.libre = n; this.cola = []; this.n = 0; }
  pide(prio = 5) { return sigue => { if (this.libre > 0) { this.libre--; this.sim.en(0, sigue); } else { this.cola.push({ prio, n: this.n++, sigue }); this.cola.sort((a, b) => a.prio - b.prio || a.n - b.n); } }; }
  suelta() { const s = this.cola.shift(); if (s) this.sim.en(0, s.sigue); else this.libre++; }
}
export const suma = (l, f = x => x) => { let s = 0; for (const x of l) s += f(x); return s; };
export const baja = t => /^.[A-Z0-9]/.test(t || '') ? t : (t || '').charAt(0).toLowerCase() + (t || '').slice(1); // en minúscula, salvo siglas
export const pinza = (x, a, b) => x < a ? a : x > b ? b : x;
