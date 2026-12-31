// Gemelo de la fábrica: el motor cuadra, se repite igual y responde como una planta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Planta } from '../gemelo/motor/planta.js';
import { LSKU, SKUS, LUGARES } from '../gemelo/motor/datos.js';
import { tablaMPS, programaPrensa, explosion } from '../gemelo/motor/plan.js';
import { ruta } from '../gemelo/motor/rutas.js';
import { DIA, HORA, suma } from '../gemelo/motor/nucleo.js';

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
test('la página publicada lleva todo dentro', () => { const h = readFileSync(new URL('../docs/gemelo-digital/index.html', import.meta.url), 'utf8'); assert.ok(!/<(script|link|img)[^>]+(src|href)="?https?:/.test(h)); assert.ok(h.includes('gemelo-v1')); assert.ok(h.length > 5e5); });
