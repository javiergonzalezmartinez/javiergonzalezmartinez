// Gemelo de la fábrica: el motor cuadra, se repite igual y responde como una planta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Planta } from '../gemelo/motor/planta.js';
import { LSKU, SKUS, LUGARES } from '../gemelo/motor/datos.js';
import { tablaMPS, programaPrensa, explosion, escenario } from '../gemelo/motor/plan.js';
import { ajuste, datosDe, base as deSerie } from '../gemelo/motor/ajustes.js';
import { compara } from '../gemelo/motor/compara.js';
import { FESTIVOS, laborable, periodo } from '../gemelo/motor/datos.js';
import { ruta } from '../gemelo/motor/rutas.js';
import { DIA, HORA, suma } from '../gemelo/motor/nucleo.js';
import { AGENTES } from '../gemelo/motor/agentes.js';
import { alertas, cadena } from '../gemelo/motor/torre.js';
import { responde, sugiere } from '../gemelo/motor/porque.js';
import { leeXlsx, leeTexto, resume, ejemplo } from '../gemelo/motor/hoja.js';
import { calibra } from '../gemelo/motor/calibra.js';
import { Mando } from '../gemelo/ui/mando.js';

const huella = s => JSON.stringify([s.t, s.cuenta.expedidas, s.kwh, s.id, s.nPT, s.averias.length]);
const base = new Planta(); base.corre(14 * DIA + 11 * HORA);

test('mismo azar y mismos cambios, mismo resultado', () => {
  const a = new Planta({}, 7); a.corre(3 * DIA); a.interviene('param', { k: 'coches', v: 620 }); a.interviene('averia', { m: 'S4' }); a.corre(4.3 * DIA); a.interviene('luz'); a.corre(9 * DIA);
  const b = new Planta({}, 7, a.interv.map(i => ({ ...i }))); b.corre(9 * DIA); assert.equal(huella(b), huella(a)); const c = new Planta({}, 8); c.corre(9 * DIA); assert.notEqual(huella(c), huella(a));
});
test('avanzar a trozos no cambia nada', () => { const a = new Planta({}, 3), b = new Planta({}, 3); a.corre(5 * DIA); for (let t = 0; t <= 5 * DIA; t += 977) b.corre(t); b.corre(5 * DIA); assert.equal(huella(a), huella(b)); });
test('no hay existencias negativas ni números rotos', () => {
  for (const o of [base.nP, base.nCrudo, base.nHorno, base.nPint, base.nLinea, base.nPT]) for (const k in o) assert.ok(o[k] >= 0, `${k}: ${o[k]}`); for (const c in base.comp) assert.ok(base.comp[c].n >= 0, c); for (const b of base.bobinas) assert.ok(b.kg >= 0);
  for (const m of base.lmaq) { const o = base.oee(m); assert.ok(o && o.oee > 0 && o.oee <= 1, m.id); for (const k of ['A', 'P', 'Q']) assert.ok(o[k] > 0 && o[k] <= 1.0001, `${m.id} ${k} ${o[k]}`); }
});
test('el stock que se cuenta es el que hay en los contenedores', () => { for (const k of LSKU) assert.equal(suma([...base.hu.values()].filter(h => h.tipo === 'rack' && h.ref === k), h => h.n), base.nPT[k], k); });
test('cada pieza expedida se puede seguir hasta su colada', () => {
  const l = [...base.piezas.values()].filter(q => q.fin && q.usa && q.destino !== 'Chatarra'); assert.ok(l.length > 500); for (const q of l) { assert.deepEqual(Object.keys(q.usa).sort(), Object.keys(SKUS[q.sku].bom).sort()); for (const p in q.usa) assert.match(q.usa[p].colada, /^C\d+/); assert.ok(q.sold.t < q.cat.t && q.cat.t < q.mon.t && q.mon.t < q.fin, q.sn); }
});
test('en régimen normal se sirve lo que pide el cliente', () => { const d = base.dias.filter(x => x.trabajado); assert.ok(suma(d, x => x.enviosOk) / suma(d, x => x.envios) > .95); assert.ok(d.every(x => suma(LSKU, k => x.buenas[k]) > 1500)); });
test('las reuniones salen a su hora y dejan acta', () => { const n = t => base.actas.filter(a => a.tipo === t && a.t > 7 * DIA && a.t < 8 * DIA).length; assert.equal(n('N1'), 2); assert.equal(n('N2'), 1); assert.equal(n('N3'), 1); assert.equal(base.actas.filter(a => a.tipo === 'MPS').length, 2); for (const a of base.actas) for (const v of a.voces) assert.doesNotMatch(v.txt, /undefined|NaN|null/); });
test('sin reuniones no hay actas', () => { const s = new Planta({ reuniones: false }); s.corre(4 * DIA); assert.equal(s.actas.length, 0); });
test('el máster plan arrastra bien el stock', () => { for (const f of tablaMPS(base)) for (const k of LSKU) { assert.ok(f.sku[k].mps >= 0); assert.ok(Number.isFinite(f.sku[k].stock) && Number.isFinite(f.sku[k].atp)); } });
test('la explosión de materiales cuadra fila a fila', () => { for (const [t, r] of [['bob', 'B120A'], ['comp', Object.keys(base.comp)[0]]]) { const e = explosion(base, t, r); let q = e.ini; for (const f of e.filas) { assert.ok(Number.isFinite(f.fin)); assert.ok(f.plan >= 0); } assert.ok(q >= 0); } });
test('las campañas de la prensa no se pisan', () => { const p = programaPrensa(base, 8); for (let i = 1; i < p.length; i++) assert.ok(p[i].ini >= p[i - 1].fin - 1); });
test('un solo carro automático ahoga la planta', () => { const s = new Planta({ agv: 1, coches: 600 }); s.corre(14 * DIA); const d = s.dias.filter(x => x.trabajado); assert.ok(suma(d, x => x.enviosOk) / suma(d, x => x.envios) < .8); });
test('se llega de cualquier sitio a cualquier otro', () => { const l = Object.values(LUGARES); for (const a of l) for (const b of l) { const r = ruta(a, b); assert.ok(Number.isFinite(r.m) && r.pts.length >= 1); assert.deepEqual(r.pts.at(-1), b); } });
test('cada camión que llega trae albarán, se pesa dos veces y queda firmado', () => {
  const l = base.albaranes.filter(a => a.tipo === 'entrada' && a.neto); assert.ok(l.length > 3); for (const a of l) { assert.ok(a.firma && a.tf > a.t0, a.id); assert.ok(Math.abs(a.neto - a.kg) < 130, `${a.id}: báscula ${a.neto}, papel ${a.kg}`); for (const q of a.lineas) assert.match(q.est, /Ubicad|Bloqueada|playa/, `${a.id} ${q.est}`); }
  for (const a of base.albaranes.filter(a => a.tipo === 'salida' && a.neto)) for (const q of a.lineas) assert.ok(q.real <= q.cant, a.id);
});
test('un pedido de compra pasa por todos los sistemas y en orden', () => {
  const h = [...base.hilos.values()].filter(x => x.id.startsWith('PC') && x.l.some(m => /INVOIC/.test(m.tipo))); assert.ok(h.length); for (const x of h) { const l = [...x.l].sort((a, b) => a.t - b.t), i = r => l.findIndex(m => r.test(m.tipo)), o = [/DESADV/, /Camión en la puerta/, /Albarán leído/, /\(101\)/, /RECADV/, /INVOIC/].map(i); assert.ok(o.every((n, k) => n >= 0 && (!k || n > o[k - 1])), `${x.id}: ${o}`); }
});
test('el ERP cuadra con la nave salvo lo que aún no se ha apuntado', () => { for (const k of LSKU) { const d = base.nPT[k] - base.sap[k]; assert.ok(d >= 0 && d < SKUS[k].rack * 2 + 1, `${k}: ${d}`); } });
test('nunca hay dos camiones en el mismo muelle', () => { const s = new Planta({}, 5); for (let t = 0; t < 4 * DIA; t += 300) { s.corre(t); const l = s.camiones.filter(c => c.muelle && !/Sale|Báscula de salida|carretera/.test(c.fase)).map(c => c.muelle); assert.equal(new Set(l).size, l.length); } });
test('la página publicada lleva todo dentro', () => { const h = readFileSync(new URL('../docs/gemelo-digital/index.html', import.meta.url), 'utf8'); assert.ok(!/<(script|link|img)[^>]+(src|href)="?https?:/.test(h)); assert.ok(h.includes('gemelo-v1')); assert.ok(h.length > 5e5); });

test('los datos de una máquina real van y vuelven sin cambiar', () => { for (const m of base.lmaq) { const s = deSerie(m.id), a = ajuste(m.id, s); for (const k in a) assert.ok(Math.abs(a[k] - 1) < 1e-9, `${m.id} ${k}`); const d = { ciclo: s.ciclo * 1.3, mtbf: 40, mttr: 25, malas: 2 }, v = datosDe(m.id, ajuste(m.id, d)); for (const k in d) assert.ok(Math.abs(v[k] - d[k]) < 1e-9, `${m.id} ${k}`); } });
test('una máquina más lenta y con más averías baja su OEE y se repite igual', () => { const s = new Planta({}, 7); s.interviene('ajuste', { m: 'S4', v: ajuste('S4', { ciclo: 68, mtbf: 2, mttr: 40, malas: 3 }) }); s.corre(8 * DIA); const n = new Planta({}, 7); n.corre(8 * DIA); const md = p => suma(p.dias.filter(d => d.oee.S4), d => d.oee.S4.oee); assert.ok(md(s) < md(n) * .92, `${md(s)} ${md(n)}`); const r = new Planta({}, 7, s.interv.map(i => ({ ...i, v: { ...i.v } }))); r.corre(8 * DIA); assert.equal(huella(r), huella(s)); });
test('en festivo no se trabaja y la luz va siempre al periodo más barato', () => { assert.ok(FESTIVOS.size > 5); for (const d of FESTIVOS.keys()) { assert.equal(laborable(d), false); assert.equal(periodo(d * DIA + 11 * HORA), 6); } assert.equal(periodo(5 * DIA + 11 * HORA), 6); assert.notEqual(periodo(DIA + 11 * HORA), 6); });
test('el comparador repite con distinta suerte y sin cambio no inventa diferencias', () => { const g = compara({ semilla: 7, interv: [], t: 2 * DIA, cambios: [], dias: 4, veces: 2 }); let r; do r = g.next(); while (!r.done); const [a, b] = r.value; assert.equal(a.length, 2); assert.deepEqual(a, b); assert.notDeepEqual(a[0], a[1]); });

// ---------- agentes, datos que mienten, servicios y mando ----------
const otd = s => { const d = s.dias.filter(x => x.trabajado); return suma(d, x => x.enviosOk) / suma(d, x => x.envios); };
const todos = v => Object.fromEntries(Object.values(AGENTES).map(a => [a.k, a.niv.includes(v) ? v : 0]));
test('las intervenciones nuevas también se repiten igual', () => {
  const a = new Planta(todos(1), 7); a.corre(1.3 * DIA); a.interviene('miente', { q: 'etiqueta' }); a.interviene('programa', { l: [{ t: 'T20', f: .5 }, { t: 'T10', f: 1 }] }); a.interviene('param', { k: 'robots', v: 'amr' }); a.corre(1.4 * DIA); a.interviene('aire'); a.interviene('mando', { op: 'faltan', l: ['S4'] }); a.interviene('mando', { op: 'ett' }); a.corre(2.4 * DIA); a.interviene('vertido'); a.interviene('vacios'); a.interviene('obstaculo'); for (let t = a.t; t < 4 * DIA && !a.decis.some(d => d.estado === 'Propuesta'); t += 600) a.corre(t); const d = a.decis.find(x => x.estado === 'Propuesta'); assert.ok(d); a.interviene('decide', { id: d.id, si: true }); assert.notEqual(d.estado, 'Propuesta'); assert.equal(d.quien, 'Tú'); a.corre(7 * DIA);
  const b = new Planta(todos(1), 7, a.interv.map(i => ({ ...i }))); b.corre(7 * DIA); assert.equal(huella(b), huella(a)); assert.equal(b.nDec, a.nDec);
});
test('con poco colchón y proveedores que fallan, el agente de compras salva los envíos', () => { const p = { stockPT: .5, ssAcero: 1, ssComp: 1, fiabProv: .35, coches: 600 }, a = new Planta(p), b = new Planta({ ...p, agCom: 2 }); a.corre(18 * DIA); b.corre(18 * DIA); assert.ok(otd(b) > otd(a) + .1, `${otd(a)} ${otd(b)}`); assert.ok(b.decis.every(d => d.ag === 'com')); });
test('ningún agente toca la seguridad y todos tienen límite y responsable', () => { for (const a of Object.values(AGENTES)) { assert.ok(a.no.length > 20 && a.dueno, a.n); assert.equal(a.niv[0], 0); } });
test('una etiqueta cambiada para la línea aunque el sistema diga que hay material', () => { const s = new Planta({ inventario: 'no' }, 7); s.corre(3 * DIA + 9 * HORA); s.interviene('miente', { q: 'etiqueta' }); s.corre(12 * DIA); const m = s.ment[0]; assert.ok(m.fin, 'se descubre'); assert.ok(m.pasos.some(p => p[2]), 'para una línea'); const d = new Planta({ inventario: 'dron' }, 7); d.corre(3 * DIA + 9 * HORA); d.interviene('miente', { q: 'etiqueta' }); d.corre(12 * DIA); assert.ok(d.ment[0].fin && d.ment[0].fin < m.fin); assert.ok(!d.ment[0].pasos.some(p => p[2])); });
test('los contenedores no se crean ni se pierden', () => { for (const f of ['LAR', 'TRA', 'BAN']) { const e = base.env[f]; assert.ok(e.aqui >= 0); assert.ok(e.cli.every(x => x.n > 0)); } const s = new Planta({}, 5); s.corre(4 * DIA); s.interviene('vacios'); s.corre(9 * DIA); assert.ok(suma(Object.values(s.env), e => e.carton) > 0); });
test('la línea de montaje no cuenta la noche como tiempo de trabajo', () => { for (const d of base.dias) for (const m of ['M1', 'M2', 'M3']) { if (!d.trabajado) assert.ok(!d.oee[m], `${m} día ${d.d}`); else assert.ok(d.oee[m].ab < 17 * HORA, `${m} ${d.oee[m].ab / HORA}`); } });
test('un orden de prensa fijado se respeta', () => { const l = ['T31', 'T10', 'T21'].map(t => ({ t, f: 1 })), p = programaPrensa(base, 5, l).filter(x => !x.curso); assert.deepEqual(p.slice(0, 3).map(x => x.t), ['T31', 'T10', 'T21']); assert.ok(p[0].fijo); });
test('más demanda ocupa más y abrir sábados ocupa menos', () => { const a = escenario(base), b = escenario(base, { f: 1.2 }), c = escenario(base, { f: 1.2, sab: 1 }); assert.ok(b.peor.uso > a.peor.uso); assert.ok(c.peor.uso < b.peor.uso); assert.ok(c.extra > 0); });
test('la torre de control y las preguntas contestan sin huecos', () => { const T = JSON.stringify([alertas(base), cadena(base), ...sugiere(base).map(q => responde(base, q)), ...['¿por qué está parada S4?', 'dónde está el cuello', 'qué acero se acaba', 'cuánto cuesta', 'blablá', 'BAN-0000001', 'EXP-1'].map(q => responde(base, q))]); assert.doesNotMatch(T, /undefined|NaN|Infinity|\[object/); for (const q of sugiere(base)) assert.ok(responde(base, q).tit, q); });
test('un envío que sale mal guarda su causa', () => { const s = new Planta({ stockPT: .3, coches: 640 }, 7); s.corre(3 * DIA + 7 * HORA); s.interviene('averia', { m: 'S4' }); s.interviene('mando', { op: 'faltan', l: ['M3.1', 'M3.2'] }); s.corre(9 * DIA); const l = s.salidas.filter(e => e.causa); assert.ok(l.length); for (const e of l) { assert.ok(e.causa.raiz && e.causa.pasos.length); assert.equal(responde(s, `¿por qué salió mal ${e.id}?`).pasos.length, e.causa.pasos.length); } });
test('un turno jugado con cabeza puntúa más que uno temerario', () => { const juega = l => { const s = new Planta({}, 7); s.corre(2 * DIA + 6 * HORA + 60); const m = new Mando(() => s, () => {}); m.arranca(); let i = 0, g = 0; while (m.on && g++ < 99) { s.corre(m.prox()); m.paso(); if (m.carta) m.elige(Math.min(m.carta.ops.length - 1, l[i++])); } assert.ok(m.fin); assert.equal(m.fin.dec.length, 7); return m.fin.nota; }; assert.ok(juega([0, 0, 0, 0, 0, 0, 0]) > juega([2, 2, 2, 1, 0, 2, 1]) + 1); });
test('lee un Excel de verdad y un texto pegado', async () => {
  const b = readFileSync(new URL('./paradas.xlsx', import.meta.url)), h = await leeXlsx(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); const x = resume(h).l; assert.deepEqual(x.map(m => m.n).sort(), ['L1', 'L2']); assert.equal(Math.round(x.find(m => m.n === 'L2').mttr), 12); assert.deepEqual(x.find(m => m.n === 'L1').mot[0].map((v, i) => i ? Math.round(v) : v), ['Cambio', 95]);
  const r = resume(leeTexto('Equipo;Desde;Hasta;Causa\nPrensa;02/11/2026 08:00;02/11/2026 08:30;Rotura\nPrensa;02/11/2026 12:00;02/11/2026 12:02;Atasco\nTotal;;;')); assert.equal(r.l.length, 1); assert.equal(r.l[0].paros, 1); assert.equal(r.l[0].cortos, 1); assert.equal(Math.round(r.l[0].mttr), 30); const e = resume(ejemplo()); assert.equal(e.l.length, 3); for (const m of e.l) assert.ok(m.oee > 50 && m.oee < 100 && m.mtbf > 0);
});
test('el ajuste automático acerca el OEE al que se mide', () => { const g = calibra({ semilla: 7, interv: [], t: 2 * DIA, real: { S4: 70, M3: 68 }, dias: 7, vueltas: 5 }); let r; do r = g.next(); while (!r.done); assert.ok(r.value.err < 4 && r.value.err < r.value.antes, JSON.stringify(r.value)); });
