const test = require('node:test'), a = require('node:assert/strict');
const { calcula, EJEMPLO, SUPUESTOS } = require('../docs/compensa-un-mes/motor.js');
test('la cuenta del ejemplo, hecha a mano', () => {
  const r = calcula(EJEMPLO);
  // 3 líneas x 80 h x 48 semanas = 11.520 h; 5 puntos = 576 h x 220 €
  a.equal(Math.round(r.partes[0].recupera), 126720);
  a.equal(r.partes[1].recupera, 25 * 48 * 24 * .5);
  a.equal(r.partes[2].recupera, 6000);
  a.equal(r.inversion, 85000); a.equal(r.cuota, 15300);
  a.ok(Math.abs(r.normal.neto - (r.normal.bruto - 15300)) < 1e-6);
});
test('si no vende más, la capacidad no da dinero', () => { const r = calcula({ ...EJEMPLO, vende: 'no' }); a.equal(r.partes[0].recupera, 0); a.notEqual(r.veredicto, 'si'); });
test('un taller pequeño con sistema recibe un todavía no', () => { const r = calcula({ lineas: 1, horas: 40, margen: 60, vende: 'no', oee: 70, registro: 'excel', papeleo: 4, sueldo: 20, merma: 300, trazas: 0 }); a.equal(r.veredicto, 'no'); a.equal(r.normal.meses, Infinity); });
test('nadie pasa del 90 % de OEE por comprar un MES', () => a.equal(calcula({ ...EJEMPLO, oee: 89 }).puntos, 1));
test('cambiar un supuesto cambia el resultado', () => a.ok(calcula(EJEMPLO, { ...SUPUESTOS, fijo: 400000 }).normal.meses > calcula(EJEMPLO).normal.meses));
