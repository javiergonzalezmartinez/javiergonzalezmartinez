// Reuniones de planta: turno (N1), supervisión (N2), dirección (N3), máster plan, calidad y seguridad. El acta sale de los datos y las acciones cambian la planta.
import { LSKU, SKUS, COMPRAS, LUGARES as L, TROQUELES, BOBINAS, laborable } from './datos.js';
import { suma, MIN, HORA, DIA } from './nucleo.js';
import { PREVISTAS, ESTADOS } from './planta.js';
import { tablaMPS, prevision } from './plan.js';

export const REUNIONES = {
  N1: { nombre: 'Reunión de turno', nivel: 'Nivel 1', dur: 10, lugar: 'tabMontaje' }, N2: { nombre: 'Reunión de supervisión', nivel: 'Nivel 2', dur: 15, lugar: 'tabPlanta' }, N3: { nombre: 'Reunión de dirección', nivel: 'Nivel 3', dur: 20, lugar: 'obeya' },
  MPS: { nombre: 'Comité del máster plan', nivel: 'Semanal', dur: 45, lugar: 'obeya' }, CAL: { nombre: 'Comité de calidad', nivel: 'Semanal', dur: 40, lugar: 'obeya' }, SEG: { nombre: 'Ronda de seguridad y 5S', nivel: 'Semanal', dur: 30, lugar: 'tabPrensas' },
};
const n0 = x => Math.round(x).toLocaleString('es-ES'), pc = x => (x * 100).toFixed(0) + ' %', coma = (x, d = 1) => x.toFixed(d).replace('.', ',');
export function agenda(s) {
  s.fCal = { sold: 1, cat: 1, mon: 1 }; s.proc(diario(s));
}
function* diario(s) {
  for (;;) {
    const d = s.diaN, w = d % 7; for (const k of s.turnosDia(d)) s.en(({ M: 6, T: 14, N: 22 }[k]) * HORA + 9.5 * MIN - (s.t - d * DIA), () => s.p.reuniones && n1(s, k));
    if (laborable(d)) { const a = (h, f, ...x) => s.en(h * HORA - (s.t - d * DIA), () => s.p.reuniones && f(s, ...x)); a(8.25, convoca, 'N2'); a(8.5, n2); a(9, convoca, 'N3'); a(9 + 1 / 3, n3); if (w === 3) { a(12, convoca, 'MPS'); a(12.75, comiteMPS); } if (w === 4) { a(11, convoca, 'CAL'); a(11.66, calidad); } if (w === 1) { a(12, convoca, 'SEG'); a(12.5, seguridad); } }
    yield (d + 1) * DIA - s.t + 1;
  }
}
function convoca(s, tipo) { // las personas van andando al sitio y vuelven
  const R = REUNIONES[tipo], quien = { N2: ['JT', 'PRO', 'MAN', 'CAL', 'LOG', 'PLA'], N3: ['DIR', 'PRO', 'MAN', 'CAL', 'LOG', 'PLA', 'COM', 'ING', 'PRL'], MPS: ['DIR', 'PLA', 'COM', 'PRO', 'LOG'], CAL: ['CAL', 'ING', 'PRO', 'QA'], SEG: ['PRL', 'DIR', 'JT', 'MAN'] }[tipo]; const l = quien.map(q => s.gente.find(p => p.clave === q && p.dentro)).filter(p => p && !p.ocupado); const c = L[R.lugar];
  s.enReunion = { tipo, t0: s.t, t1: s.t + R.dur * MIN }; l.forEach((p, i) => { const a = i / l.length * Math.PI * 2; s.anda(p, [c[0] + Math.cos(a) * (R.lugar === 'obeya' ? 2.9 : 1.8), c[1] + (R.lugar === 'obeya' ? 1 : .9) + Math.sin(a) * (R.lugar === 'obeya' ? 1.7 : 1)], R.nombre); s.en(R.dur * MIN, () => p.dentro && !p.ocupado && s.anda(p, p.puesto, p.equipo === 'Oficina' ? 'En la oficina' : 'En su puesto')); });
}
const quien = (s, c) => { const p = s.gente.find(q => q.clave === c && q.dentro) || s.gente.find(q => q.clave === c); return p; };
const di = (s, c, txt) => { const p = quien(s, c); return { n: p.nombre, rol: p.rol, txt }; };
function perdidas(s, dias = 1) { const t = {}; for (const f of [s.hoy.perdidas, ...(dias ? s.dias.slice(-dias) : []).map(d => d.perdidas)]) for (const k in f) t[k] = (t[k] || 0) + f[k]; return Object.entries(t).map(([k, min]) => { const [m, e, det] = k.split('|'); return { m, e, det, min }; }).sort((a, b) => b.min - a.min); }
const ayer = s => { for (let i = s.dias.length - 1; i >= 0; i--) if (s.dias[i].trabajado) return s.dias[i]; return null; };
const buenas = d => suma(LSKU, k => d.buenas[k]);
function acta(s, tipo, voces, ind, acc) { const a = { id: ++s.id.acc, tipo, t: s.t, voces, ind, acc: acc.map(x => x.id) }; s.actas.push(a); if (s.actas.length > 240) s.actas.shift(); s.log('MES', `Acta de ${REUNIONES[tipo].nombre.toLowerCase()}: ${acc.length} acciones`, 'acta' + a.id, 1); return a; }
function accion(s, txt, resp, dias, clave, efecto) { // no se abre dos veces lo mismo
  const ya = s.acciones.find(a => a.clave === clave && (a.estado === 'Abierta' || s.t - a.cierre < 6 * DIA)); if (ya) return null; const r = s.az('acc'), p = quien(s, resp), a = { id: ++s.id.acc, txt, resp: p.nombre, rol: p.rol, t: s.t, vence: s.t + dias * DIA, clave, estado: 'Abierta', cierre: 0 }; s.acciones.push(a); if (s.acciones.length > 200) s.acciones.shift();
  s.en(dias * DIA * r.entre(.6, r.si(.8) ? 1 : 1.9), () => { a.estado = 'Cerrada'; a.cierre = s.t; a.tarde = s.t > a.vence; const q = efecto && efecto(); a.res = q || ''; s.log('MES', `Acción cerrada: ${txt}`, 'accion', 1); }); return a;
}
const mejora = (m, modo, f) => () => { const x = m.modos.find(q => q.n === modo); const a = x.f; x.f = Math.min(2.4, x.f * f); x.vida *= x.f / a; return `El tiempo entre fallos de «${modo.toLowerCase()}» en ${m.id} sube un ${Math.round((x.f / a - 1) * 100)} %`; };
function contramedida(s, p) {
  const m = s.maq[p.m]; if (!m) return null;
  if (p.e === 'averia') return accion(s, `Análisis de causa y contramedida: ${p.det.toLowerCase()} en ${p.m}`, 'MAN', 4, `av|${p.m}|${p.det}`, mejora(m, p.det, 1.4));
  if (p.e === 'microparo') return accion(s, `Quitar la causa de los microparos de ${p.m}`, 'ING', 5, `mi|${p.m}`, () => { m.microF = Math.max(.45, m.microF * .8); return `Un 20 % menos de microparos en ${p.m}`; });
  if (p.e === 'cambio') return accion(s, 'SMED: pasar un paso interno del cambio de troquel a externo', 'ING', 7, 'smed', () => { const a = s.p.cambio; s.p.cambio = Math.max(.5, a * .94); return `Cambio de troquel un ${Math.round((1 - s.p.cambio / a) * 100)} % más corto`; });
  if (p.e === 'sinMaterial') return accion(s, `Revisar tarjetas kanban y prioridad de transporte hacia ${p.m}`, 'LOG', 2, `mat|${p.m}`, () => 'Prioridades de reparto revisadas');
  if (p.e === 'sinPersona') return accion(s, 'Pedir un refuerzo más para el próximo turno', 'PRL', 1, 'ett', () => { s.refExtra = 1; return 'Un refuerzo más en el siguiente turno'; });
  if (p.e === 'fresado' || p.e === 'bobina') return null; return null;
}
const dice = p => p.e === 'averia' ? `${p.m} parada ${n0(p.min)} min por ${p.det.toLowerCase()}` : `${p.m}: ${n0(p.min)} min de ${ESTADOS[p.e].toLowerCase()}`;

function n1(s, k) {
  const nom = { M: 'mañana', T: 'tarde', N: 'noche' }[k], zonas = [['Prensas', 'JP', ['PR1']], ['Soldadura', 'JS', ['S1', 'S2', 'S3', 'S4']], ['Cataforesis', 'JC', ['CAT']], ['Montaje', 'JM', ['M1', 'M2', 'M3']]], voces = [], acc = [], P = perdidas(s, k === 'M' ? 1 : 0);
  voces.push(di(s, 'JT', `Turno de ${nom}. Faltan ${s.ausentes.length} personas${s.cubiertos && s.cubiertos.length ? `; ${s.cubiertos.map(c => c[1] ? `${c[0].rol} lo cubre ${c[1]}` : `${c[0].rol} se queda sin cubrir`).slice(0, 3).join(', ')}` : ''}.`));
  for (const [z, j, ms] of zonas) { const p = P.find(q => ms.includes(q.m) && q.e !== 'bobina' && q.e !== 'fresado'); let t = p ? `Del turno anterior, lo peor: ${dice(p)}.` : 'Sin pérdidas que contar.'; if (z === 'Prensas') { const m = s.maq.PR1; t += m.quedan > 0 ? ` Seguimos con ${m.troquel}, quedan ${n0(m.quedan)} golpes.` : ''; } if (z === 'Montaje') t += ` Ayer salieron ${n0(ayer(s) ? buenas(ayer(s)) : 0)} piezas buenas.`; voces.push(di(s, j, t)); }
  const bajo = LSKU.filter(q => s.nPT[q] < s.uso.sku[q] * .5); voces.push(di(s, 'EXP', bajo.length ? `Ojo con ${bajo.join(' y ')}: hay menos de medio día en el almacén.` : 'Hay producto terminado para todas las salidas de hoy.'));
  const peor = P.find(p => p.e === 'sinPersona'); if (peor) { const a = contramedida(s, peor); if (a) acc.push(a); }
  acta(s, 'N1', voces, [], acc).turno = nom;
}
function n2(s) {
  const d = ayer(s); if (!d) return; const P = perdidas(s).filter(p => p.e !== 'bobina' && p.e !== 'fresado' && p.e !== 'bloqueada'), acc = [], voces = [], top = P.slice(0, 3); const plan = suma(LSKU, k => s.uso.sku[k]);
  voces.push(di(s, 'PRO', `Ayer hicimos ${n0(buenas(d))} piezas buenas; el plan pedía ${n0(plan)}.${top.length ? ` Las pérdidas grandes: ${top.map(dice).join('; ')}.` : ''}`));
  const av = s.averias.filter(a => s.t - a.t0 < DIA); voces.push(di(s, 'MAN', av.length ? `${av.length} averías en 24 horas, ${n0(suma(av, a => ((a.t1 || s.t) - a.t0) / MIN))} minutos. ${s.lmaq.some(m => m.av) ? `Ahora mismo seguimos en ${s.lmaq.filter(m => m.av).map(m => m.id).join(', ')}.` : 'No queda ninguna abierta.'}` : 'Ninguna avería en 24 horas.'));
  const def = Object.entries(d.defectos).sort((a, b) => b[1] - a[1])[0]; voces.push(di(s, 'CAL', def ? `El defecto que más se repite es ${def[0].toLowerCase()}: ${def[1]} piezas. En retrabajo esperan ${s.colaRT.length}.` : 'Sin defectos que comentar.'));
  const cob = Object.keys(s.nP).map(p => [p, s.nP[p] / s.uso.pza[p]]).sort((a, b) => a[1] - b[1])[0]; voces.push(di(s, 'LOG', `La pieza con menos cobertura es ${cob[0]}: ${coma(cob[1])} días. ${s.zonas.super.ocupados} contenedores en el supermercado.`));
  voces.push(di(s, 'PLA', cob[1] < .3 ? `Pido adelantar el troquel de ${cob[0]} en la prensa.` : 'El programa de la prensa se queda como está.'));
  for (const p of P) { if (acc.length >= 2) break; if (p.min < 12 || p.e === 'sinPersona') continue; const a = contramedida(s, p); if (a) acc.push(a); }
  acta(s, 'N2', voces, [], acc);
}
export function sqdcp(s) { // cinco indicadores con objetivo
  const d = ayer(s); if (!d) return []; const n = buenas(d), o = s.lmaq.map(m => d.oee[m.id]).filter(Boolean), oee = o.length ? suma(o, x => x.oee) / o.length : 0, c = d.coste, total = c.acero + c.componentes + c.personas + c.energia + c.mantenimiento + c.urgente + c.fijos - c.retal;
  return [{ k: 'Seguridad', v: n0(s.sinAcc || 0), u: 'días sin accidentes', ok: !d.accidentes }, { k: 'Calidad', v: n0(d.malas / Math.max(1, n) * 1e6), u: 'ppm internos, máximo 6.000', ok: d.malas / Math.max(1, n) < .006 }, { k: 'Entrega', v: pc(d.envios ? d.enviosOk / d.envios : 1), u: 'camiones completos y a tiempo, objetivo 100 %', ok: d.enviosOk === d.envios }, { k: 'Coste', v: coma(total / Math.max(1, n), 2) + ' €', u: 'por pieza, objetivo 20 €', ok: total / Math.max(1, n) < 20 }, { k: 'Personas', v: pc(d.ausentes / Math.max(1, d.plantilla)), u: 'de ausencias, máximo 8 %', ok: d.ausentes / Math.max(1, d.plantilla) < .08 }];
}
function n3(s) {
  const d = ayer(s); if (!d) return; const ind = sqdcp(s), voces = [], acc = []; const rojo = ind.filter(i => !i.ok);
  voces.push(di(s, 'DIR', rojo.length ? `Tenemos en rojo ${rojo.map(i => i.k.toLowerCase()).join(', ')}. Vamos una por una.` : 'Todo en verde. Revisamos riesgos y acabamos pronto.'));
  if (!ind[2].ok) voces.push(di(s, 'LOG', `Salieron ${d.enviosOk} de ${d.envios} camiones completos. Debemos ${n0(d.debe)} piezas al cliente.`)); if (!ind[1].ok) voces.push(di(s, 'CAL', `${d.malas} piezas a chatarra y ${d.retrabajo} a retrabajo.`)); if (!ind[3].ok) voces.push(di(s, 'PRO', `Lo que encarece la pieza es ${d.coste.urgente ? 'el transporte urgente' : buenas(d) < suma(LSKU, k => s.uso.sku[k]) * .95 ? 'haber hecho menos piezas con la misma gente' : 'la chatarra y la energía'}.`));
  const tarde = s.pedidos.filter(p => p.estado === 'Pedido' && p.tarde && p.prom < s.t + 4 * DIA); voces.push(di(s, 'COM', tarde.length ? `${tarde.length} pedidos vienen tarde: ${tarde.slice(0, 2).map(p => p.id).join(' y ')}.` : 'Los proveedores confirman sus fechas.'));
  for (const p of tarde.slice(0, 1)) { const a = accion(s, `Reclamar ${p.id} y adelantar la entrega un día`, 'COM', .6, 'rec|' + p.id, () => { if (p.estado === 'Pedido' && p.t - DIA > s.t) { p.t -= DIA; const { t } = p; s.en(t - s.t, () => { if (p.estado === 'Pedido' && p.t <= s.t + 1) { p.estado = 'Llegando'; s.proc(s.camionEntrada(p)); } }); return 'El proveedor adelanta un día'; } return 'El proveedor no puede adelantarlo'; }); if (a) acc.push(a); }
  const def = Object.entries(d.defectos).filter(x => x[0] !== 'Rebaba o grieta').sort((a, b) => b[1] - a[1])[0]; if (!ind[1].ok && def) { const k = /Punto/.test(def[0]) ? 'sold' : /Cráter|Capa/.test(def[0]) ? 'cat' : 'mon'; const a = accion(s, `Informe A3 sobre ${def[0].toLowerCase()}`, 'CAL', 6, 'a3|' + k, () => { s.fCal[k] = Math.max(.4, s.fCal[k] * .85); return `Un 15 % menos de ${def[0].toLowerCase()}`; }); if (a) acc.push(a); }
  const debe = suma(LSKU, k => s.debe[k]), baja = LSKU.filter(k => s.nPT[k] < s.uso.sku[k] * .35), sab = s.diaN - s.diaN % 7 + 5; if (s.p.sabado && s.diaN % 7 >= 3 && (debe > 150 || baja.length > 1) && !s.sabados.has(sab)) { s.sabados.add(sab); s.log('RRHH', 'Dirección aprueba turno de mañana el sábado', 'RRHH', 1); voces.push(di(s, 'DIR', 'Abrimos el sábado por la mañana para recuperar.')); }
  acta(s, 'N3', voces, ind, acc);
}
function comiteMPS(s) {
  const t = tablaMPS(s), voces = [], acc = [], w = t[0].w; s.plan.mps = t; s.plan.v++; const c = i => t[i].coches, peor = i => Object.entries(t[i].rccp).sort((a, b) => b[1].uso - a[1].uso)[0];
  voces.push(di(s, 'PLA', `El DELFOR trae ${n0(c(1))} coches la semana que viene y ${n0(c(2))} la siguiente. Congelamos las dos.`)); const [r, x] = peor(1); voces.push(di(s, 'PRO', `El recurso más cargado es ${r}: ${pc(x.uso)} de su capacidad.${x.uso > 1 ? ' Así no llegamos en cinco días.' : x.uso > .9 ? ' Llegamos, pero sin margen.' : ' Hay holgura.'}`));
  const sab = w * 7 + 5, baja = suma(LSKU, k => s.nPT[k] < s.uso.sku[k] * .7 ? 1 : 0); if (s.p.sabado && (x.uso > 1 || baja >= 2) && !s.sabados.has(sab)) { s.sabados.add(sab); voces.push(di(s, 'DIR', 'Aprobado: turno de sábado por la mañana.')); s.log('RRHH', 'Turno de sábado aprobado en el comité del máster plan', 'RRHH', 1); } else voces.push(di(s, 'DIR', s.sabados.has(sab) ? 'El sábado ya estaba aprobado.' : 'No hace falta abrir el sábado.'));
  const kg = suma(s.bobinas, b => b.kg), u = suma(Object.values(s.uso.bob)); voces.push(di(s, 'COM', `Hay acero para ${coma(kg / u)} días y ${s.pedidos.filter(p => p.estado === 'Pedido' && p.acero).length} camiones de bobinas en camino.`)); acta(s, 'MPS', voces, [], acc).foto = t.map(f => ({ w: f.w, coches: f.coches }));
}
function calidad(s) {
  const sem = s.dias.slice(-7), def = {}; for (const d of sem) for (const k in d.defectos) def[k] = (def[k] || 0) + d.defectos[k]; const l = Object.entries(def).sort((a, b) => b[1] - a[1]), rec = s.reclam.filter(r => r.estado === 'Abierta'), acc = [], voces = [di(s, 'CAL', l.length ? `Esta semana: ${l.slice(0, 3).map(([k, n]) => `${k.toLowerCase()} (${n})`).join(', ')}.` : 'Semana sin defectos.'), di(s, 'CAL', rec.length ? `Hay ${rec.length} reclamaciones de cliente abiertas.` : 'Ninguna reclamación de cliente abierta.')];
  const pep = s.cartas.pepita.slice(-40).map(x => x[1]); if (pep.length > 10) { const m = suma(pep) / pep.length, sd = Math.sqrt(suma(pep, x => (x - m) ** 2) / (pep.length - 1)); voces.push(di(s, 'ING', `El diámetro de punto da un Cpk de ${coma((m - 4.9) / 3 / sd, 2)} contra el mínimo de 4,9 mm.`)); }
  if (rec.length) { const a = accion(s, `Informe 8D de ${rec.length} reclamaciones y refuerzo del control final`, 'CAL', 6, '8d', () => { for (const r of rec) r.estado = 'Cerrada'; s.p.escape = Math.max(.008, s.p.escape * .8); return 'Un 20 % menos de defectos escapan al control final'; }); if (a) acc.push(a); } acta(s, 'CAL', voces, [], acc);
}
function seguridad(s) { const r = s.az('seg'), o = r.uno(['Un palé invade el paso de peatones junto al muelle 2', 'Falta un protector en la mesa de rodillos', 'Hay aceite en el suelo junto a la prensa', 'Un extintor está tapado por un contenedor', 'El espejo del cruce del pasillo central está girado']); const a = accion(s, `Corregir: ${o.charAt(0).toLowerCase() + o.slice(1)}`, 'PRL', 2, 'seg|' + o, () => 'Corregido y comprobado'); acta(s, 'SEG', [di(s, 'PRL', `Hallazgo de la ronda: ${o.charAt(0).toLowerCase() + o.slice(1)}.`), di(s, 'JT', `Llevamos ${n0(s.sinAcc || 0)} días sin accidentes con baja.`)], [], a ? [a] : []); }
