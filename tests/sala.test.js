const test = require('node:test'), a = require('node:assert/strict');
const { SENALES, AVERIAS, crea, paso, turno } = require('../docs/sala-de-control/motor.js');
const corre = (av, seg, s = 7) => { const e = crea(av, s); for (let i = 0; i < seg; i++) paso(e, 1); return e; };
test('en calma no salta ninguna alarma', () => Object.keys(AVERIAS).forEach(k => a.equal(corre(k, 60).alarmas.length, 0)));
test('cada avería deja una huella distinta de alarmas', () => {
  const h = Object.keys(AVERIAS).map(k => { const e = corre(k, 700); return Object.entries(e.activas).filter(x => x[1]).map(x => x.join('')).join(' '); });
  a.equal(new Set(h).size, h.length, h.join(' | ')); h.forEach(x => a.ok(x));
});
test('todas avisan antes de cuatro minutos de planta', () => Object.keys(AVERIAS).forEach(k => a.ok(corre(k, 300).alarmas.length, k)));
test('si se cierra la entrada, el nivel es la primera alarma', () => a.equal(corre('entrada', 900).alarmas.at(-1).k, 'LT'));
test('un turno pasa por las seis averías', () => a.deepEqual(turno(9).sort(), Object.keys(AVERIAS).sort()));
test('los valores caben en su gráfica', () => Object.keys(AVERIAS).forEach(k => { const e = corre(k, 900); for (const s in SENALES) a.ok(e.x[s] >= SENALES[s].min && e.x[s] <= SENALES[s].max, k + s); }));
