// Datos de máquina en unidades de planta. Sirven para que alguien meta los suyos: cada dato se convierte en un multiplicador del motor.
import { MODOS, CELDAS, LINEAS, SKUS, TROQUELES, SEG_PUNTO, PARAMS } from './datos.js';
import { suma } from './nucleo.js';
const tipo = id => id === 'PR1' ? 'prensa' : id === 'CAT' ? 'catafo' : id[0] === 'S' ? 'soldadura' : 'montaje';
export function base(id) {
  const M = MODOS[tipo(id)], tasa = suma(M, m => 1 / m[1]), r = { mtbf: 1 / tasa, mttr: suma(M, m => m[3] / m[1]) / tasa };
  if (id === 'PR1') { const l = Object.values(TROQUELES); r.ciclo = 60 / (suma(l, t => t.gpm) / l.length); r.malas = .25; } else if (id === 'CAT') { r.ciclo = PARAMS.pasoCatafo; r.malas = .75; }
  else if (CELDAS[id]) { const c = CELDAS[id]; r.ciclo = c.carga + c.descarga + c.mig + SKUS[c.sku].puntos / c.robots * SEG_PUNTO; r.malas = .45; } else { const P = LINEAS[id].puestos; r.ciclo = Math.max(...P.map(p => suma(p.tareas, t => t[1]))); r.malas = (1 - .9984 ** P.filter(p => p.usa).length) * 100; } return r;
}
export const CAMPOS = [['ciclo', 'Tiempo de ciclo', 's', id => id === 'PR1' ? 'por golpe, media de los troqueles' : id === 'CAT' ? 'entre percha y percha' : 'por pieza', 1, 600], ['mtbf', 'Horas de marcha entre averías', 'h', () => 'solo las que paran la máquina', .2, 2000], ['mttr', 'Lo que se tarda en reparar', 'min', () => 'sin contar el aviso ni el camino', .5, 600], ['malas', 'Piezas malas', '%', () => 'del total que hace esta máquina', 0, 40]];
// De los datos escritos a los multiplicadores
export function ajuste(id, d) { const b = base(id), p = (x, a, z) => Math.max(a, Math.min(z, x)); return { vel: p(b.ciclo / d.ciclo, .1, 10), mtbf: p(d.mtbf / b.mtbf, .01, 100), mttr: p(d.mttr / b.mttr, .02, 60), malas: p(d.malas / b.malas, 0, 80) }; }
export function datosDe(id, aj) { const b = base(id); return { ciclo: b.ciclo / aj.vel, mtbf: b.mtbf * aj.mtbf, mttr: b.mttr * aj.mttr, malas: b.malas * aj.malas }; }
