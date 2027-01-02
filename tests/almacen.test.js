const test = require('node:test'), a = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const D = path.join(__dirname, '../docs/donde-pongo-el-almacen');
const M = require(D + '/motor.js'), S = require(D + '/supuestos.js');
const r = M.lee(zlib.gunzipSync(fs.readFileSync(D + '/red.bin.gz')));
const id = n => { const i = r.mun.nombre.indexOf(n); a.ok(i >= 0, n); return i; }, col = n => M.columna(r, M.arbol(r, typeof n === 'string' ? id(n) : n));
const cols = r.cand.map(c => col(c)), ORIG = ['València', 'Barcelona', 'Algeciras'].map(col);

test('están los 8.132 municipios y todos tienen ruta desde Madrid', () => {
  a.equal(r.M, 8132); const m = col('Madrid');
  a.ok(r.mun.pob.reduce((x, y) => x + y) > 48e6);
  a.deepEqual(r.mun.nombre.filter((_, i) => !(m.km[i] < Infinity)), []);
});

test('las distancias desde Jaén se parecen a las de la tabla de la Guía Michelin', () => {
  const T = { 'A Coruña': 937, Albacete: 258, 'Almería': 216, Badajoz: 363, Barcelona: 778, Bilbao: 729, Burgos: 573, 'Cádiz': 341, Cuenca: 372, Girona: 884, Huelva: 337, 'León': 663, Madrid: 334, Murcia: 332, Oviedo: 778, Salamanca: 513, Sevilla: 246, Soria: 564, Teruel: 480, 'València': 427, Zaragoza: 664 };
  const j = col('Jaén'), e = Object.entries(T).map(([n, k]) => Math.abs(j.km[id(n)] / k - 1));
  a.ok(e.reduce((x, y) => x + y) / e.length < .03); a.ok(Math.max(...e) < .09);
});

test('el reloj del camión respeta pausas y descansos', () => {
  a.equal(M.reloj(4 * 60, 0), 4); a.equal(M.reloj(6 * 60, 0), 6.75);
  a.equal(M.reloj(9 * 60, 0), 9.75); a.equal(M.reloj(10 * 60, 0), 10 + 11.75); a.equal(M.reloj(60, 120), 3);
});

test('las partidas suman el total y las toneladas cuadran', () => {
  const P = S.parte('comida'), d = M.demanda(r, P), e = M.evalua(r, P, [col('Madrid'), col('Sevilla')], ORIG, d);
  a.ok(Math.abs(e.salida + e.entrada + e.fijo + e.stock - e.total) < 1);
  a.ok(Math.abs(e.t[0] + e.t[1] - P.toneladas) < .01); a.ok(e.cubre <= 1);
  // Existencias a mano: 200.000 t / 365 × 6 días × √2 × 2.000 €/t × 20 %
  a.ok(Math.abs(e.stock - 200000 / 365 * 6 * Math.SQRT2 * 2000 * .2) < 1);
});

test('con dos almacenes, ninguna pareja sale más barata que la elegida', () => {
  const P = S.parte('comida'), d = M.demanda(r, P), b = M.mejorCon(r, P, cols, ORIG, d, 2); a.ok(b.ok);
  for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j += 3) { const e = M.evalua(r, P, [cols[i], cols[j]], ORIG, d); a.ok(e.cubre < P.servicio || e.total >= b.e.total - 1); }
});

test('desde la península no se llega a Canarias en 24 horas', () => {
  const P = Object.assign(S.parte('comida'), { islas: true, servicio: 1 }), d = M.demanda(r, P), b = M.mejorCon(r, P, cols, ORIG, d, 3, null, [], true);
  a.ok(!b.ok || b.S.some(j => [35, 38].includes(r.mun.prov[cols[j].mun])));
});

test('cortar carreteras nunca acorta el viaje', () => {
  const c = new Uint8Array(r.E); for (let e = 0; e < r.E; e += 7) c[e] = 1;
  const x = M.arbol(r, id('Madrid')), y = M.arbol(r, id('Madrid'), c); for (let i = 0; i < r.N; i++) a.ok(y.T[i] >= x.T[i] - 1e-6);
});

test('el orden de llegada pone siempre antes el cruce del que se viene', () => {
  const t = M.arbol(r, id('Madrid')), v = new Int32Array(r.N).fill(-1); t.orden.forEach((n, i) => { v[n] = i; });
  for (const n of t.orden) { const e = t.por[n]; if (e >= 0) a.ok(v[r.ea[e] === n ? r.eb[e] : r.ea[e]] < v[n]); }
});

test('lee los clientes pegados, con nombres en castellano y números con coma o punto', () => {
  const c = M.leeClientes(r, 'Ciudad\tToneladas\nLa Coruña\t1.250,5\nAlicante; 300\nXyz; 4\nPalma de Mallorca 200\nMadrid,1200\n"Vigo",85.5 t', M.indice(r));
  a.equal(c.n, 5); a.deepEqual(c.fallan, ['Xyz']); a.equal(c.islas, true); a.ok(Math.abs(c.total - 3036) < 1e-6);
  a.equal(c.t[id('A Coruña')], 1250.5); a.equal(c.t[id('Alacant/Alicante')], 300); a.equal(c.t[id('Madrid')], 1200);
  const P = S.parte('comida'); P.clientes = c.t; P.toneladas = c.total; const e = M.evalua(r, P, [col('Madrid')], ORIG, M.demanda(r, P));
  a.ok(Math.abs(e.t[0] - c.total) < 1e-6);
});

test('el consejo de abrir o cerrar mejora de verdad la red', () => {
  const P = S.parte('comida'), d = M.demanda(r, P), red = ['Bilbao', 'Sevilla', 'Huelva'].map(col), e = M.evalua(r, P, red, ORIG, d), s = M.siguiente(r, P, red, cols, ORIG, d);
  a.ok(s.abre.e.total < e.total); a.ok(s.cierra.e.total < e.total); a.ok(['Sevilla', 'Huelva'].map(id).includes(red[s.cierra.i].mun));
});
