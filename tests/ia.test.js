const test = require('node:test'), a = require('node:assert/strict');
const { PUESTOS } = require('../docs/ia-en-la-fabrica/datos.js');
const { clase, reparto, gradiente } = require('../docs/ia-en-la-fabrica/motor.js');
test('cada semana de ejemplo suma 40 horas', () => PUESTOS.forEach(p => a.equal(reparto(p.tareas).total, 40, p.n)));
test('la regla de las dos preguntas', () => {
  a.equal(clase({ d: false, r: false }), 'tuya'); a.equal(clase({ d: false, r: true }), 'tuya');
  a.equal(clase({ d: true, r: true }), 'medias'); a.equal(clase({ d: true, r: false }), 'ia');
});
test('las categorías coinciden con las que publica la OIT', () => {
  const oit = { 1321: 'Exposición mínima', 2141: 'Exposición mínima', 3122: 'Exposición mínima', 4322: 'Exposición media', 7543: 'Exposición mínima', 3115: 'No expuesto', 8183: 'No expuesto', 8211: 'Exposición mínima', 3323: 'Exposición mínima', 4311: 'Exposición máxima', 2421: 'Exposición media', 2263: 'No expuesto' };
  PUESTOS.forEach(p => a.equal(gradiente(p.oit[2], p.oit[3]), oit[p.oit[0]], p.n));
});
