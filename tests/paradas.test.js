const test = require('node:test'), a = require('node:assert/strict'), fs = require('node:fs');
const L = require('../docs/examen-de-paradas/lector.js'), M = require('../docs/examen-de-paradas/motor.js');
const cerca = (x, y) => a.ok(Math.abs(x - y) < 1e-6, `${x} no es ${y}`);
test('CSV con punto y coma, comillas y saltos dentro', () => a.deepEqual(L.csv('\uFEFFa;b\r\n"x;1";"di ""no""\nya"\r\n\r\n'), [['a', 'b'], ['x;1', 'di "no"\nya']]));
test('lee un Excel de verdad, salta la hoja vacía y cruza la medianoche', async () => {
  const b = fs.readFileSync(__dirname + '/paradas.xlsx'), f = await L.xlsx(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  a.equal(f[0][4], 'Causa & motivo');
  const col = M.columnas(f[0]); a.deepEqual([col.fecha, col.maquina, col.inicio, col.fin, col.motivo, col.minutos], [0, 1, 2, 3, 4, -1]);
  const r = M.analiza(f.slice(1), col, { horas: 8, coste: 0 });
  cerca(r.total, 127); a.equal(r.motivos[0].nom, 'Cambio'); a.equal(r.motivos[0].veces, 2); a.equal(r.dias, 4); a.equal(r.malas.sinMotivo, 1);
  a.equal(new Date(M.dia(f[1][0]) * 864e5).toISOString().slice(0, 10), '2026-11-03');
});
test('OEE contra la cuenta hecha a mano', () => {
  const r = M.analiza([['01/12/2026', 'A', '60', 'x']], { fecha: 0, maquina: 1, minutos: 2, motivo: 3, inicio: -1, fin: -1 }, { horas: 8, piezas: 6300, malas: 63, ritmo: 1000 });
  cerca(r.disp, 7 / 8); cerca(r.rend, .9); cerca(r.cal, .99); cerca(r.oee, 7 / 8 * .9 * .99);
});
test('sin piezas no hay OEE', () => a.equal(M.analiza([['', 'A', '60', 'x']], { fecha: 0, maquina: 1, minutos: 2, motivo: 3, inicio: -1, fin: -1 }, { horas: 8 }).oee, null));
test('números y fechas como los escribe la gente', () => { cerca(M.numero('1.234,5'), 1234.5); cerca(M.numero('12,5 min'), 12.5); cerca(M.numero('7.5'), 7.5); a.equal(M.dia('31/02/2026'), null); a.equal(M.dia('1-12-26'), M.dia('2026-12-01')); });
test('rendimiento superior al 100 % deja el OEE sin calcular a la vista', () => {
  const r = M.analiza([['01/12/2026', 'A', '60', 'x']], { fecha: 0, maquina: 1, minutos: 2, motivo: 3, inicio: -1, fin: -1 }, { horas: 8, piezas: 10000, malas: 0, ritmo: 1000 });
  a.ok(r.rend > 1.001); a.equal(M.oeeMostrable(r), false);
});
test('rendimiento dentro del umbral permite mostrar el OEE', () => {
  const r = M.analiza([['01/12/2026', 'A', '60', 'x']], { fecha: 0, maquina: 1, minutos: 2, motivo: 3, inicio: -1, fin: -1 }, { horas: 8, piezas: 7000, malas: 0, ritmo: 1000 });
  a.ok(r.rend <= 1.001); a.equal(M.oeeMostrable(r), true);
});
test('cuenta lo que está mal apuntado', () => {
  const r = M.analiza([['1/12/26', 'A', '10', ''], ['1/12/26', 'A', '10', 'Otros'], ['1/12/26', 'A', '', 'x'], ['1/12/26', 'A', '10', 'atasco']], { fecha: 0, maquina: 1, minutos: 2, motivo: 3, inicio: -1, fin: -1 }, { horas: 8 });
  a.deepEqual([r.malas.sinMotivo, r.malas.vago, r.malas.sinDuracion, r.n], [1, 1, 1, 3]); cerca(r.nota, 2.5);
});
test('el ejemplo da un diagnóstico', () => { const f = M.ejemplo(), r = M.analiza(f.slice(1), M.columnas(f[0]), { horas: 16, coste: 180 }); a.ok(r.disp > .5 && r.disp < 1); a.ok(M.consejos(r, { coste: 180 }).length >= 2); });
