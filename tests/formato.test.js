const test = require('node:test'), a = require('node:assert/strict');
const M = require('../docs/cambio-de-formato/motor.js');
test('las duraciones salen de los inicios, en cualquier orden', () => {
  const m = M.mide([{ t: 60, n: 'b', c: 'marcha' }, { t: 0, n: 'a', c: 'parada' }, { t: 90, n: 'c', c: 'sobra' }], 100);
  a.deepEqual(m.pasos.map(p => p.dura), [60, 30, 10]); a.deepEqual([m.hoy, m.despues, m.ahorro], [100, 60, 40]);
});
test('lo marcado después del final no cuenta', () => a.equal(M.mide([{ t: 0, n: 'a', c: 'parada' }, { t: 50, n: 'b', c: 'sobra' }], 40).hoy, 40));
test('el ejemplo cuadra', () => { const m = M.mide(M.EJEMPLO.pasos, M.EJEMPLO.fin); a.equal(m.hoy, 2310); a.equal(m.parada, 130 + 270 + 320 + 305); });
test('el dinero al año', () => { const r = M.anual(1800, 5, 200); a.equal(r.horas, 120); a.equal(r.euros, 24000); });
test('el reloj', () => a.deepEqual([M.reloj(5), M.reloj(65), M.reloj(3725)], ['0:05', '1:05', '1:02:05']));
test('el CSV no deja pasar fórmulas ni rompe columnas', () => { const c = M.csv(M.mide([{ t: 0, n: '=1+1', c: 'parada' }, { t: 5, n: 'a;"b"', c: 'sobra' }], 9)); a.match(c, /'=1\+1;/); a.match(c, /"a;""b"""/); });
