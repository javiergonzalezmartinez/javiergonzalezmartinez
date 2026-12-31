// Cámara automática: busca lo que está pasando y va de un sitio a otro, girando despacio.
import { ESTADOS } from '../motor/planta.js';
import { REUNIONES } from '../motor/reuniones.js';
import { LUGARES as L, SKUS, TROQUELES, laborable } from '../motor/datos.js';
import { HORA, DIA } from '../motor/nucleo.js';
import { NOMQ } from './nombres.js';
export class Tele {
  constructor(s, mu, di) { this.s = s; this.mu = mu; this.di = di; this.on = false; this.vistos = []; }
  arranca() { this.on = true; this.f = 0; this.vistos = []; this.mu.baja = 0; }
  para() { if (!this.on) return; this.on = false; this.mu.orbita = 0; this.mu.sigue = null; this.di(null); }
  // Cada plano: clave, interés, sitio, distancia, texto y, si se mueve, a quién seguir
  planos() {
    const s = this.s(), l = [], M = (id, i, x, d = 24) => l.push([id, i, this.mu.donde(s.maq[id]), d, x]);
    for (const m of s.lmaq) if (m.av) M(m.id, 9, `${NOMQ[m.id]}, parada por ${m.av.modo.toLowerCase()}. ${m.av.tec ? `${m.av.tec}: ${m.av.fase.toLowerCase()}` : m.av.fase}`, 19); const P = s.maq.PR1; if (s.visto(P) === 'cambio') M('PR1', 8, `Cambio de troquel: entra el ${P.cambioA}. ${P.fase}`, 24); else if (s.visto(P) === 'produciendo') M('PR1', 4, `La prensa saca ${TROQUELES[P.troquel].nombre.toLowerCase()}. Quedan ${Math.round(P.quedan).toLocaleString('es-ES')} golpes`, 24);
    for (const id of ['S1', 'S2', 'S3', 'S4']) if (s.visto(s.maq[id]) === 'produciendo') M(id, 3, `Los robots de ${NOMQ[id]} sueldan ${SKUS[s.maq[id].sku].nombre.toLowerCase()}`, 14); if (s.visto(s.maq.CAT) === 'produciendo') { l.push(['ban', 4, [95, 0, 70], 17, 'Las piezas entran en los baños antes de pintarse']); l.push(['hor', 3, [109, 0, 54], 22, `Dentro del horno, ${Math.round(s.maq.CAT.bano.horno)} °C`]); }
    for (const id of ['M1', 'M2', 'M3']) if (s.visto(s.maq[id]) === 'produciendo') l.push([id, 3, [54, 0, s.maq[id].z], 15, `${NOMQ[id]}: ${s.maq[id].buenas} piezas buenas hoy`]);
    for (const c of s.camiones) if (c._x !== undefined && c._x > -125) l.push([c.tipo + (c.fase === 'Descarga' || c.fase === 'Carga'), c.fase === 'Descarga' || c.fase === 'Carga' ? 7 : 5, [c._x + 4, 0, c._z], 27, `Camión ${c.mat}: ${c.fase.toLowerCase()}`, c.mov ? c : null]); const R = s.enReunion; if (R && s.t < R.t1 && s.t > R.t0) l.push(['reu', 9, [L[REUNIONES[R.tipo].lugar][0], 0, L[REUNIONES[R.tipo].lugar][1]], 13, REUNIONES[R.tipo].nombre]);
    for (const f of [s.flota.carretilla, s.flota.agv]) for (const v of f.veh) if (v.mov && v.carga) l.push([f.tipo, 4, this.mu.donde(v), 13, `${v.id} lleva ${(v.carga.nombre || 'material').toLowerCase()}`, v]); for (const p of s.gente) if (p.ocupado && p.mov) l.push(['tec', 7, this.mu.donde(p), 9, `${p.nombre} va a reparar`, p]);
    const t = s.t % DIA; if (s.cal(s.t).motivo === 'descanso') l.push(['des', 8, [116, 0, 89], 17, 'Descanso: el comedor se llena']); if (!l.length) l.push(['gen', 1, [72, 0, 44], 95, !laborable(s.diaN) || t < 6 * HORA || t > 22 * HORA ? 'La planta está cerrada' : 'La nave entera']); return l.filter(x => x[2]);
  }
  paso(dt) {
    if (!this.on) return; this.f -= dt; if (this.f > 0) return; const l = this.planos(); l.sort((a, b) => (b[1] - (this.vistos.includes(b[0]) ? 8 - this.vistos.indexOf(b[0]) : 0)) - (a[1] - (this.vistos.includes(a[0]) ? 8 - this.vistos.indexOf(a[0]) : 0)));
    const [k, , w, d, x, o] = l[0]; this.vistos = [k, ...this.vistos.filter(q => q !== k)].slice(0, 7); this.f = 11; const mu = this.mu, az = (this.n = (this.n || 0) + 1) % 2 ? .75 : -.7; mu.sigue = null; mu.vuela(w, d, az, d > 60 ? .6 : .36 + (this.n % 3) * .09, 1, 2.4); mu.orbita = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : az > 0 ? -.045 : .045; if (o) mu.sigue = o; this.di(x);
  }
}
