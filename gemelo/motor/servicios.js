// Lo que nadie enseña en una visita: el aire, el agua, los envases que vuelven vacíos y los obstáculos del pasillo.
import { SKUS, LSKU, MUELLES } from './datos.js';
import { ruta, recta } from './rutas.js';
import { suma, MIN, HORA, DIA } from './nucleo.js';

export const FAMS = ['LAR', 'TRA', 'BAN'], CARTON = 11; // € por usar un envase de cartón cuando no queda del bueno
const porDia = (s, f) => suma(LSKU, k => SKUS[k].fam === f ? s.uso.sku[k] / SKUS[k].rack : 0);
export function conServicios(Planta) {
  const P = Planta.prototype;
  P.servicios0 = function () { this.env = {}; this.vaciosHasta = 0; this.fuga = .25; this.sinAireHasta = 0; this.sinVertidoHasta = 0; this.obst = []; this.nObst = 0; for (const f of FAMS) this.env[f] = { aqui: Math.ceil(porDia(this, f) * 3.2), cli: [], total: 0, carton: 0 }; this.agua = { ph: 8.4, lodos: 620, m3: 0 }; };
  // Un contenedor vacío para empezar a llenar. Si no queda, cartón
  P.cogeEnvase = function (k) { const e = this.env[SKUS[k].fam]; if (e.aqui > 0) { e.aqui--; return false; } e.carton++; this.hoy.carton = (this.hoy.carton || 0) + 1; this.coste.componentes += CARTON; if (e.carton % 25 === 1) this.log('WMS', `No quedan contenedores vacíos de ${SKUS[k].nombre.toLowerCase()}: se usa cartón`, 'ENVASES', 1); return true; };
  // El camión que viene a cargar trae de vuelta los vacíos de hace dos días
  P.traeVacios = function (c, e) {
    const l = {}; let n = 0; if (this.t < this.vaciosHasta) return l; for (const f of FAMS) { const E = this.env[f]; for (const x of E.cli) { if (this.t - x.t < 2 * DIA || n >= 40) break; const q = Math.min(x.n, 40 - n); x.n -= q; n += q; l[f] = (l[f] || 0) + q; } E.cli = E.cli.filter(x => x.n > 0); } c.vacios = n; return l;
  };
  P.bajaVacios = function* (c, l, M) { // pilas de cuatro, directas a la zona de envases
    let pend = 0; const s = this; for (const f of FAMS) { let n = l[f] || 0; while (n > 0) { const q = Math.min(5, n); n -= q; pend++; const h = this.nuevaHU('vacio', { id: `VAC-${String(++this.id.cont).padStart(6, '0')}`, ref: f, nombre: 'Contenedores vacíos', n: q, x: M.x - 6, z: M.z }); this.proc((function* () { yield s.lleva('carretilla', h, [M.x - 6, M.z], [26 + (pend % 3) * 2, 69], 7); s.env[f].aqui += q; s.borraHU(h); pend--; })()); } }
    if (c.vacios) { this.log('WMS', `${c.mat} trae ${c.vacios} contenedores vacíos de vuelta`, c.id); this.msg('esc', 'wms', 'Vacíos devueltos', c.id, { Matrícula: c.mat, Contenedores: c.vacios }); } yield Math.min(8, Math.ceil((c.vacios || 0) / 5)) * 45;
  };
  // De vez en cuando alguien deja algo en medio del pasillo
  P.obstaculos = function* () { const r = this.az('obst'), D = ['Un palé olvidado', 'Una traspaleta mal aparcada', 'Un cartón en el suelo', 'Dos personas hablando en el pasillo']; for (;;) { yield r.exp(55 * MIN); if (!this.cal(this.t).ok) continue; const [x, z] = r.uno([[77.6, 48 + r.entre(0, 22)], [64.8, 46 + r.entre(0, 26)], [70, 40], [100 + r.entre(0, 20), 40], [77.6, 24 + r.entre(0, 10)]]); const o = { x, z, que: r.uno(D), t: this.t, fin: this.t + r.ln(8 * MIN, .5) }; this.obst.push(o); this.nObst++; this.en(o.fin - this.t, () => { this.obst.splice(this.obst.indexOf(o), 1); }); } };
  P.topa = function (r) { // primer obstáculo en la ruta y a cuántos metros
    let m = null; for (const o of this.obst) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], L = r.ac[i] - r.ac[i - 1]; if (L < .1) continue; const u = ((o.x - a[0]) * (b[0] - a[0]) + (o.z - a[1]) * (b[1] - a[1])) / L; if (u < 0 || u > L || Math.hypot(a[0] + (b[0] - a[0]) * u / L - o.x, a[1] + (b[1] - a[1]) * u / L - o.z) > .7) continue; const d = r.ac[i - 1] + u; if (d > 3 && (!m || d < m.d)) m = { o, d }; } return m;
  };
  P.hasta = function (r, d) { const p = [r.pts[0]]; for (let i = 1; i < r.pts.length; i++) { if (r.ac[i] < d) p.push(r.pts[i]); else { const a = r.pts[i - 1], b = r.pts[i], u = (d - r.ac[i - 1]) / (r.ac[i] - r.ac[i - 1]); p.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); break; } } return recta(p); };
  P.potAire = function () { let n = 0; for (const m of this.lmaq) if (this.visto(m) === 'produciendo') n += m.tipo === 'prensa' ? 2.2 : m.tipo === 'soldadura' ? 2.6 : m.tipo === 'montaje' ? .9 : 1.4; const pide = n + 18 * this.fuga; const falla = this.t < this.sinAireHasta; return { pide, presion: falla ? Math.max(1.8, 7 - (this.t - (this.sinAireHasta - this.durAire)) / 60) : 7 - Math.max(0, pide - 13) * .12, uno: !falla, dos: !falla && pide > 9.5, kW: falla ? 0 : 18 + pide * 6.2, fuga: 18 * this.fuga }; };
  P.obrasAgua = function* () { const r = this.az('agua'); for (;;) { yield HORA; const on = this.visto(this.maq.CAT) === 'produciendo', A = this.agua; A.ph += (8.4 - A.ph) * .3 + r.n(0, .07); if (this.t < this.sinVertidoHasta) A.ph = 10.6 + r.n(0, .1); if (on) { A.m3 += 3.1; A.lodos += 11; } if (A.lodos > 1900) { A.lodos = 0; this.coste.mantenimiento += 240; this.log('WMS', 'Un gestor autorizado se lleva los lodos de la depuradora', 'AGUA'); } } };
}
export const diaEnv = porDia;
