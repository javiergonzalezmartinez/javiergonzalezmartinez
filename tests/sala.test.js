const test = require('node:test'), a = require('node:assert/strict');
const { SENALES, AVERIAS, crea, paso, turno, resumenParte } = require('../docs/sala-de-control/motor.js');
const corre = (av, seg, s = 7) => { const e = crea(av, s); for (let i = 0; i < seg; i++) paso(e, 1); return e; };
test('en calma no salta ninguna alarma', () => Object.keys(AVERIAS).forEach(k => a.equal(corre(k, 60).alarmas.length, 0)));
test('cada avería deja una huella distinta de alarmas', () => {
  const h = Object.keys(AVERIAS).map(k => { const e = corre(k, 700); return Object.entries(e.activas).filter(x => x[1]).map(x => x.join('')).join(' '); });
  a.equal(new Set(h).size, h.length, h.join(' | ')); h.forEach(x => a.ok(x));
});
test('todas avisan antes de cuatro minutos de planta', () => Object.keys(AVERIAS).forEach(k => a.ok(corre(k, 300).alarmas.length, k)));
test('si se cierra la entrada, el nivel es la primera alarma', () => a.equal(corre('entrada', 900).alarmas.at(-1).k, 'LT'));
test('un turno pasa por las seis averías', () => a.deepEqual(turno(9).sort(), Object.keys(AVERIAS).sort()));
test('el texto del parte solo dice seis de seis si los seis fueron a la primera', () => {
  a.equal(resumenParte(Array.from({ length: 6 }, () => ({ fallos: 0 }))), 'Seis de seis a la primera.');
  a.equal(resumenParte([{ fallos: 0 }, { fallos: 1 }]), 'A la primera: 1 de 2 averías; 1 diagnóstico equivocado.');
  a.equal(resumenParte(Array.from({ length: 6 }, (_, i) => ({ fallos: i === 0 ? 1 : 0 }))), 'A la primera: 5 de 6 averías; 1 diagnóstico equivocado.');
});
test('los valores caben en su gráfica', () => Object.keys(AVERIAS).forEach(k => { const e = corre(k, 900); for (const s in SENALES) a.ok(e.x[s] >= SENALES[s].min && e.x[s] <= SENALES[s].max, k + s); }));
