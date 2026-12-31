// Las órdenes de quien manda el turno. Cada una toca la planta de verdad: por eso las consecuencias salen solas.
import { SKUS, CELDAS } from './datos.js';
import { suma, MIN, HORA, DIA } from './nucleo.js';
export const ORDENES = {
  faltan(s, i) { for (const p of i.l) if (s.cob[p]) { s.cob[p] = { p: null, ef: 0 }; } s.log('RRHH', `Dos personas no han venido: ${i.l.join(' y ')} sin cubrir`, 'RRHH', 2); },
  ett(s) { s.coste.personas += 2 * 8 * s.p.costeHora * 1.6; s.en(55 * MIN, () => { for (const k in s.cob) if (/^(PR1|S\d|M\d\.\d)$/.test(k) && !s.cob[k].ef) s.cob[k] = { p: { nombre: 'Refuerzo ETT' }, ef: .85 }; s.log('RRHH', 'Llegan dos refuerzos de ETT', 'RRHH', 1); }); },
  mueve(s, i) { const a = s.cob[i.a], d = s.cob[i.de]; if (!a || !d) return; s.cob[i.a] = { p: d.p, ef: (d.ef || .9) * .92 }; s.cob[i.de] = { p: null, ef: 0 }; if (d.p?.clave && d.p.dentro) { const q = s.gente.find(x => x.clave === i.a); if (q) s.anda(d.p, q.puesto, `Cubre ${q.rol}`); } s.log('RRHH', `${d.p?.nombre || 'Una persona'} pasa de ${i.de} a ${i.a}`, 'RRHH', 1); },
  apano(s, i) { const m = s.maq[i.m]; m.apano = 1; if (m.av) m.av.apano = 1; },
  refuerza(s, i) { const m = s.maq[i.m]; if (m.av) m.av.dos = 1; else m.dos = 1; },
  puentea(s, i) { const m = s.maq[i.m]; m.apano = 2; if (m.av) m.av.apano = 2; s.riesgo = (s.riesgo || 0) + 1; s.log('PRL', `Barrera anulada en ${i.m}`, i.m, 2); },
  retrasa(s, i) { const e = s.salidas.find(x => x.id === i.e); if (e && !e.tSal) { e.tardeCam = i.min; s.log('WMS', `El camión de ${e.id} avisa: llega ${i.min} minutos tarde`, e.id, 2); } },
  otroCamion(s, i) { const e = s.salidas.find(x => x.id === i.e); if (e) { e.tardeCam = 0; s.coste.urgente += 420; s.log('ERP', `Se contrata otro camión para ${e.id}: 420 €`, e.id, 1); } },
  avisa(s, i) { const e = s.salidas.find(x => x.id === i.e); if (e) { e.avisado = 1; if (i.margen) e.margen = i.margen; s.cad(e.id, e.id, [['erp', 'edi', 'Retraso avisado', { Entrega: e.id }], ['edi', 'cli', 'Retraso avisado', { Entrega: e.id }]]); } },
  dudosa(s) { s.fDuda = 3.4; s.en(9 * HORA, () => { s.fDuda = 1; }); },
  extra(s, i) { const e = s.salidas.find(x => x.id === i.e); if (e && !e.alb) { e.lin[i.sku] += i.n; e.extra = i.n; s.log('EDI', `El cliente añade ${i.n * SKUS[i.sku].rack} ${SKUS[i.sku].nombre.toLowerCase()} a ${e.id}`, e.id, 1); } },
  prioriza(s, i) { const m = s.maq[SKUS[i.sku].linea]; m.prioriza = { sku: i.sku, hasta: s.t + 5 * HORA }; },
  horas(s, i) { s.coste.personas += i.p * 2 * s.p.costeHora * 1.75; },
  alto(s, i) { s.altoHasta = s.t + i.min * MIN; s.log('PRL', `Todas las carretillas paradas ${i.min} minutos: se separa el paso de personas`, 'PRL', 1); },
  riesgo(s) { s.riesgo = (s.riesgo || 0) + 1; },
  aire(s, i) { s.sinAireHasta = s.t + i.min * MIN; s.durAire = i.min * MIN; },
  alquila(s) { s.coste.mantenimiento += 650; s.sinAireHasta = Math.min(s.sinAireHasta, s.t + 20 * MIN); s.durAire = 40 * MIN; },
  revisa(s, i) { const m = s.maq[i.m]; m.golpes = 150; m.prev = 'Revisión de electrodos'; s.en(22 * MIN, () => { m.prev = null; }); },
  cuenta(s, i) { s.cuentaYa(i.c, 'persona'); },
};
