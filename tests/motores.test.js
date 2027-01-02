const test = require('node:test'), a = require('node:assert/strict');
const M = require('../docs/cuando-falla-el-motor/motor.js');
const b = v => Buffer.from(Uint8Array.from(v)).toString('base64');
// Motores a mano: el caso malo de la IA es justo lo que queda, con tope en 125.
const motor = (id, vida, pliegue, error = 0) => {
  const q = Array.from({ length: vida }, (_, t) => Math.max(0, Math.min(125, vida - t - 1 + error)));
  return { id, vida, pliegue, p: b([...q, ...q, ...q]) };
};
const flota = (vidas, error) => M.abre({ sensores: [], motores: vidas.map((v, i) => motor(i + 1, v, i % 2, error)) });
const C = { parada: 100, fallo: 1000, aviso: 0 };

test('parar antes cuesta la parada; no llegar cuesta el fallo', () => {
  const m = { vida: 200 };
  a.deepEqual(M.fin(m, 199, C), { vuelos: 199, coste: 100, falla: false });
  a.deepEqual(M.fin(m, 200, C), { vuelos: 200, coste: 1000, falla: true });
});
test('el cruce es el primer vuelo en que la predicción baja del listón', () => {
  const [m] = flota([200]);
  a.equal(m.cruce[10], 190); a.equal(m.cruce[0], 200); a.equal(m.cruce[125], 1);
});
test('una IA perfecta apura hasta el último vuelo bueno, igual que la bola de cristal', () => {
  const r = M.compara(flota([150, 200, 250, 300]), C);
  a.equal(r.umbral, 1); a.equal(r.ia.fallos, 0); a.equal(r.ia.porMil, r.bola.porMil);
  a.equal(r.bola.porMil, 400 / (900 - 4) * 1000);
  a.equal(M.veredicto(r).que, 'si');
});
test('con aviso de diez vuelos, la regla se adelanta diez vuelos', () => a.equal(M.compara(flota([150, 200, 250, 300]), { ...C, aviso: 10 }).umbral, 11));
test('si fallar cuesta lo mismo que parar, lo mejor es no parar y la IA no ahorra', () => {
  const r = M.compara(flota([150, 200, 250, 300]), { ...C, fallo: 100 });
  a.equal(r.umbral, -1); a.equal(r.ia.porMil, r.romper.porMil); a.equal(M.veredicto(r).que, 'igual');
});
test('la regla de un motor no depende de su propio grupo', () => {
  // El grupo 1 tiene una IA que promete 20 vuelos de más; el 0 aprende de él y se pasa de prudente.
  const ms = M.abre({ sensores: [], motores: [motor(1, 200, 0), motor(2, 210, 0), motor(3, 200, 1, 20), motor(4, 210, 1, 20)] });
  const r = M.compara(ms, C);
  a.equal(r.paraIA(ms[0]), 200 - 21); a.ok(r.paraIA(ms[2]) >= 200);
  a.equal(r.ia.fallos, 2);
});

const D = require('../docs/cuando-falla-el-motor/datos.js');
test('están todos los motores de la NASA y ninguna predicción se sale de su sitio', () => {
  a.deepEqual(D.flotas.map(f => [f.motores.length, f.casos.length]), [[100, 100], [260, 259], [100, 100], [249, 248]]);
  for (const f of D.flotas) for (const m of M.abre(f)) {
    a.equal(m.alto.length, m.vida);
    for (let t = 0; t < m.vida; t++) a.ok(m.bajo[t] <= m.medio[t] && m.medio[t] <= m.alto[t] && m.alto[t] <= 125);
  }
});
test('el error publicado es el que sale de los casos', () => {
  for (const f of D.flotas) {
    const e = Math.sqrt(f.casos.reduce((s, c) => s + (c[2] - Math.min(125, c[4])) ** 2, 0) / f.casos.length);
    a.ok(Math.abs(e - f.examen.rmse) < .2, `${f.id}: ${e} y ${f.examen.rmse}`);
  }
});
test('ningún grupo se queda en «125 siempre»: las tres predicciones se acercan a cero al final de la vida', () => {
  for (const f of D.flotas) for (const g of [0, 1, 2, 3, 4]) for (const k of ['bajo', 'medio', 'alto']) {
    const v = M.abre(f).filter(m => m.pliegue === g).map(m => m[k][m.vida - 1]);
    a.ok(v.reduce((x, y) => x + y) / v.length < 30, `${f.id}, grupo ${g}, ${k}`);
  }
});
test('los motivos suman lo que dice la IA y corresponden al vuelo que se enseña', () => {
  for (const f of D.flotas) {
    let d = 0, n = 0;
    for (const m of M.abre(f)) for (let t = m.vida; t > 0; t -= 10) {
      const q = m.porque(t); a.equal(q.vuelo, t);
      d += Math.abs(Math.min(125, Math.max(0, q.base + q.partes.reduce((s, p) => s + p[1], 0))) - m.medio[t - 1]); n++;
    }
    a.ok(d / n < 2, `${f.id}: se van ${d / n} vuelos de media`);
  }
});
