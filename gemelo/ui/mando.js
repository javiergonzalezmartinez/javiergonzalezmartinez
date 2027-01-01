// Tú al mando: un turno de mañana con lo que pasa en un turno de mañana. Las decisiones son órdenes al motor, así que las consecuencias no están escritas.
import { SKUS, LSKU, COMPRAS } from '../motor/datos.js';
import { suma, MIN, HORA, DIA } from '../motor/nucleo.js';
import { b, hora, min, fecha } from './paneles.js';
import { n0, n1, eur } from './graficos.js';

const env = (s, D, h) => s.salidas.find(e => e.t === D * DIA + h * HORA), O = (op, x = {}) => ({ op, ...x });
const hizo = (s, D, id) => { const a = s.averias.filter(q => q.m === id && q.t0 > D * DIA + 7 * HORA && q.t0 < D * DIA + 14 * HORA); return [a.length, suma(a, q => ((q.t1 || s.t) - q.t0) / 60)]; };
// t: hora del turno. pre: lo que pasa. ops: [botón, qué supone, órdenes, puntos de seguridad que cuesta, qué contar al final]
const SUCESOS = [
  { t: 6.2, tit: 'Faltan dos personas', pre: () => [O('faltan', { l: ['S4', 'M3.1'] })], txt: () => 'No han venido quien lleva la celda S4 ni quien pone la junta en la línea de bandejas. Son dos puestos sin los que no se hace una bandeja.', ops: [
    ['Llamar a la ETT', 'Llegan en una hora. Unos 640 €.', [O('ett')], 0, s => `Las bandejas arrancaron casi una hora tarde y hoy van ${n0(s.hoy.buenas.BAN)}.`],
    ['Mover a dos de largueros', 'S4 y bandejas arrancan ya. Los largueros se paran.', [O('mueve', { de: 'M1.0', a: 'S4' }), O('mueve', { de: 'M1.1', a: 'M3.1' })], 0, s => `Bandejas: ${n0(s.hoy.buenas.BAN)}. Largueros: ${n0(s.hoy.buenas['LAR-I'] + s.hoy.buenas['LAR-D'])}, con la línea sin dos personas.`],
    ['Seguir sin ellos', 'Hay bandejas hechas en el almacén.', [], 0, s => `Hoy se han hecho ${n0(s.hoy.buenas.BAN)} bandejas. Quedan ${n1(s.nPT.BAN / s.uso.sku.BAN)} días en el almacén.`]] },
  { t: 7.4, tit: 'La barrera de S3 no rearma', pre: () => [O('averia', { m: 'S3', modo: 3 })], espera: 3, txt: s => `La barrera de seguridad se ha disparado y la celda no arranca. ${s.maq.S3.av ? `Mantenimiento está ${s.maq.S3.av.fase.toLowerCase()}.` : 'Mantenimiento está avisado.'} Quien lleva la celda dice que con un puente en el conector arranca ya.`, ops: [
    ['Esperar al técnico', 'Lo normal son unos veinte minutos.', [], 0, (s, D) => `S3 se paró ${hizo(s, D, 'S3')[0] === 1 ? 'una vez' : `${hizo(s, D, 'S3')[0]} veces`}, ${n0(hizo(s, D, 'S3')[1])} minutos en total.`],
    ['Mandar a dos técnicos', 'Más rápido. Nadie queda libre si falla otra cosa.', [O('refuerza', { m: 'S3' }), O('horas', { p: 1 })], 0, (s, D) => `S3 se paró ${n0(hizo(s, D, 'S3')[1])} minutos en total.`],
    ['Anular la barrera', 'Arranca en cinco minutos.', [O('puentea', { m: 'S3' })], 25, (s, D) => `S3 arrancó antes y luego volvió a fallar: ${hizo(s, D, 'S3')[0]} averías. Mientras tanto, alguien pudo meter el brazo con el robot en marcha.`]] },
  { t: 8.8, tit: 'El camión de las 10:30 viene tarde', pre: (s, D) => [O('retrasa', { e: env(s, D, 10.5)?.id, min: 70 })], txt: (s, D) => `El transportista avisa: 70 minutos de retraso. La carga de ${env(s, D, 10.5)?.id} estará lista en la playa y no habrá quien la lleve.`, ops: [
    ['Llamar a otro camión', 'Llega a su hora. 420 €.', [O('otroCamion', { e: 1 })], 0, (s, D) => res(s, D, 10.5)],
    ['Avisar al cliente y esperar', 'Te da 75 minutos más si se lo dices ahora.', [O('avisa', { e: 1, margen: 75 })], 0, (s, D) => res(s, D, 10.5)],
    ['Esperar sin decir nada', 'A lo mejor recupera.', [], 0, (s, D) => res(s, D, 10.5)]] },
  { t: 9.6, tit: 'Tres puntos de soldadura muy justos', pre: () => [], txt: () => 'Metrología ha abierto tres largueros de S2 y los puntos miden 5,0 mm. El mínimo es 4,9. La celda sigue trabajando.', ops: [
    ['Parar y cambiar electrodos', '22 minutos sin S2.', [O('revisa', { m: 'S2' })], 0, s => `S2 perdió 22 minutos y siguió bien. Largueros derechos soldados hoy: ${n0(s.maq.S2.buenas)}.`],
    ['Seguir y mirarlo a las 14:00', 'No se pierde ni una pieza ahora.', [O('dudosa')], 0, s => `Hoy han aparecido ${n0(s.hoy.defectos['Punto débil'] || 0)} puntos débiles. Alguno puede haber salido en un camión.`]] },
  { t: 10.6, tit: 'El cliente quiere 48 bandejas más', pre: () => [], txt: (s, D) => `Las quiere en el camión de las 13:00, que se prepara dentro de un rato. Ahora mismo hay ${n0(s.nPT.BAN)} hechas y ese camión ya lleva ${n0((env(s, D, 13)?.lin.BAN || 0) * 8)}.`, ops: [
    ['Decir que sí', 'Si no llegan, el camión sale corto y se paga el urgente.', [O('extra', { e: 2, sku: 'BAN', n: 6 })], 0, (s, D) => res(s, D, 13)],
    ['Decir que mañana', 'El cliente se queda como está.', [], 0, (s, D) => `${res(s, D, 13)} Las 48 quedan para mañana.`]] },
  { t: 11.8, tit: 'Casi atropellan a alguien', pre: () => [], txt: () => 'En el cruce del pasillo central, una carretilla ha frenado a un palmo de una persona. No ha pasado nada. El espejo está girado y hay un palé tapando el paso.', ops: [
    ['Parar las carretillas 12 minutos', 'Se quita el palé, se coloca el espejo y se habla con todos.', [O('alto', { min: 12 })], 0, () => 'Todo el transporte paró doce minutos y el cruce quedó arreglado.'],
    ['Quitar el palé y seguir', 'Un minuto.', [O('riesgo')], 10, () => 'El palé ya no está, el espejo sigue girado. En el siguiente turno puede volver a pasar.'],
    ['Apuntarlo para el martes', 'Lo verá la ronda de seguridad.', [O('riesgo'), O('riesgo')], 20, () => 'Esta vez no ha pasado nada. El cruce sigue igual.']] },
  { t: 12.7, tit: 'Se han parado los compresores', pre: () => [O('aire', { min: 50 })], txt: () => 'No hay aire. Prensa, soldadura y montaje se paran. Mantenimiento calcula 50 minutos.', ops: [
    ['Alquilar uno de urgencia', 'Hay aire en 20 minutos. 650 €.', [O('alquila')], 0, s => `Volvió el aire a los veinte minutos. Hoy van ${n0(suma(LSKU, k => s.hoy.buenas[k]))} piezas.`],
    ['Aprovechar para mantenimiento', 'La gente limpia y se adelanta el cambio de electrodos.', [O('revisa', { m: 'S1' })], 0, s => `Se perdieron 50 minutos y S1 sale con electrodos nuevos. Hoy van ${n0(suma(LSKU, k => s.hoy.buenas[k]))} piezas.`]] },
];
function res(s, D, h) { const e = env(s, D, h); if (!e) return ''; return !e.tSal ? `${e.id} todavía no ha salido.` : `${e.id}: ${e.margen && !e.faltan && e.tSal > e.t + 600 ? 'completa y dentro del margen que te dio el cliente' : e.estado.toLowerCase()}${e.faltan ? `, faltaron ${n0(e.faltan)} piezas` : ''}, a las ${hora(e.tSal)}.`; }

export class Mando {
  constructor(sim, ponVel) { this.s = sim; this.ponVel = ponVel; this.on = false; }
  arranca() { const s = this.s(); this.D = s.diaN; this.i = 0; this.dec = []; this.on = true; this.fin = null; this.carta = null; this.c0 = this.gasto(s); s.riesgo = 0; this.ref = suma(LSKU, k => s.uso.sku[k]) / 2; this.pend = null; }
  gasto(s) { return s.coste.urgente + s.coste.mantenimiento + s.coste.personas; }
  prox() { if (!this.on) return 1e15; if (this.pend) return this.pend.t; const e = SUCESOS[this.i]; return this.D * DIA + (e ? e.t : 14) * HORA; }
  manda(o) { const s = this.s(), { op, ...x } = o; if (op === 'averia') return s.interviene('averia', x); if (op === 'aire') return s.interviene('aire', x); if (x.e === 1) x.e = env(s, this.D, 10.5)?.id; if (x.e === 2) x.e = env(s, this.D, 13)?.id; s.interviene('mando', { op, ...x }); }
  paso() { const s = this.s(); if (!this.on || this.carta || s.t < this.prox() - 1) return false; const e = SUCESOS[this.i]; if (this.pend) { this.pend = null; this.carta = e; this.ponVel(0); return true; } if (!e) { this.acaba(); return true; } for (const o of e.pre(s, this.D)) this.manda(o); if (e.espera) { this.pend = { t: s.t + e.espera * MIN }; return false; } this.carta = e; this.ponVel(0); return true; }
  elige(k) { const e = this.carta, o = e.ops[k]; for (const x of o[2]) this.manda(x); this.dec.push({ e, o, t: this.s().t }); this.carta = null; this.i++; }
  acaba() {
    const s = this.s(), D = this.D, sal = [8, 10.5, 13].map(h => env(s, D, h)).filter(Boolean), ok = sal.filter(e => e.estado === 'Completa a tiempo' || (e.tSal && !e.faltan && e.margen && s.t >= e.tSal && e.tSal <= e.t + (10 + e.margen) * MIN)).length, n = suma(LSKU, k => s.hoy.buenas[k]), ext = suma(this.dec, d => suma(d.o[2], x => ({ ett: 637, otroCamion: 420, alquila: 650, horas: 87 }[x.op] || 0))) + s.coste.urgente * 0, urg = s.hoy.urgentes * 950, seg = Math.max(0, 25 - suma(this.dec, d => d.o[3]));
    const p = [['Camiones', ok / Math.max(1, sal.length) * 30, 30, `${ok} de ${sal.length} salieron completos y a su hora`], ['Piezas', Math.min(1, n / this.ref) ** 2 * 25, 25, `${n0(n)} buenas; medio plan son ${n0(this.ref)}`], ['Dinero de más', Math.max(0, 1 - (ext + urg) / 2600) * 20, 20, `${eur(ext + urg)} entre refuerzos, camiones y alquileres`], ['Seguridad', seg, 25, seg === 25 ? 'Ningún riesgo aceptado' : seg > 10 ? 'Aceptaste un riesgo que no hacía falta' : 'Aceptaste riesgos que pueden acabar en un accidente']];
    this.on = false; this.fin = { p, nota: suma(p, x => x[1]) / 10, dec: this.dec.map(d => ({ tit: d.e.tit, op: d.o[0], txt: d.o[4] ? d.o[4](s, D) : '', mal: d.o[3] > 0 })) }; this.ponVel(0);
  }
  carton() { // lo que se ve encima de la nave mientras se juega
    const s = this.s(); if (this.carta) { const e = this.carta; return `<header><h3>${e.tit}</h3><p>${hora(s.t)}, suceso ${this.i + 1} de ${SUCESOS.length}</p></header><p>${e.txt(s, this.D)}</p><div class="ops">${e.ops.map((o, i) => `<button data-a="mandael" data-id="${i}"><b>${o[0]}</b><span>${o[1]}</span></button>`).join('')}</div>`; }
    if (!this.on) return ''; const n = suma(LSKU, k => s.hoy.buenas[k]); return `<header><h3>Tu turno</h3><p>${hora(s.t)} de 14:00</p></header><div class="cifras"><div><b>${n0(n)}</b><span>piezas, de ${n0(this.ref)}</span></div><div><b>${s.hoy.enviosOk}/${s.hoy.envios}</b><span>camiones bien</span></div></div>`;
  }
}
export function mandoPanel(s, u) {
  const M = u.mando, f = M?.fin; if (M?.on) return `<h2>Son las ${hora(s.t)}. Mandas tú</h2><p>Cuando pase algo, el reloj se para y decides. Mientras, puedes mirar la planta por donde quieras.</p>${M.dec.length ? `<h3>Lo que has decidido</h3><ul class="lista">${M.dec.map(d => `<li><span><b>${d.e.tit}</b><br>${d.o[0]}</span><em>${hora(d.t)}</em></li>`).join('')}</ul>` : ''}<div class="fila">${b('dejamando', 'Abandonar el turno')}</div>`;
  if (f) return `<h2>Tu turno: un ${n1(f.nota)}</h2><p>${f.nota >= 8.5 ? 'La planta te quiere de lunes a viernes.' : f.nota >= 6.5 ? 'Un turno decente. Mira dónde se fueron los puntos.' : 'Un turno duro. Mañana hay otro.'}</p>${f.p.map(([n, v, m, x]) => `<div class="barras"><div><span>${n}<small>${x}</small></span><i><b style="width:${Math.max(1, v / m * 100)}%;background:${v / m < .5 ? 'var(--mal)' : 'var(--az)'}"></b></i><strong>${n0(v)} de ${m}</strong></div></div>`).join('')}<h3>Qué pasó con cada decisión</h3><ul class="lista">${f.dec.map(d => `<li><span><b>${d.tit}: ${d.op[0].toLowerCase() + d.op.slice(1)}</b><br><span class="${d.mal ? 'mal' : ''}">${d.txt}</span></span></li>`).join('')}</ul><p class="pie">Las piezas, los camiones y las averías salen de la simulación. El reparto de los puntos es mío.</p><div class="fila">${b('vuelveantes', 'Volver a la planta de antes', '', 'pri')}${b('sigueaqui', 'Seguir desde aquí')}${b('mando', 'Jugar el siguiente turno', 'data-id="empieza"')}</div>`;
  return `<h2>Lleva tú un turno de mañana</h2><p>De 6:00 a 14:00, con lo que pasa en un turno de verdad: gente que falta, una máquina que se para, un camión tarde y un cliente que pide más. Siete decisiones, unos cinco minutos.</p><p>Nada está escrito de antemano. Cada decisión es una orden a la planta, y al final cuentan los camiones, las piezas, el dinero y la seguridad.</p><div class="fila">${b('mando', 'Empezar el turno', 'data-id="empieza"', 'pri')}</div><p class="pie">Se juega sobre tu planta tal y como está. Al terminar puedes volver a como estaba antes.</p>`;
}
