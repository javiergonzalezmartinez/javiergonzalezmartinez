// La planta que llega en un enlace desde line-sim.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hayPlanta, abrePaquete, deLineSim } from '../gemelo/fab/traida.js';
import { normaliza } from '../gemelo/fab/fabricas.js';
import { Fab, carga, cifras } from '../gemelo/fab/motor.js';
// Un enlace de verdad, sacado con line-sim del histórico de su ejemplo de bicicletas
const ENLACE = '#planta=zjZJBb9sgGIb_CvrO6BMQYzDHTd2tUjtp2iHKgdioQSW2a0irrMp_n-zEXhPPUm4Ywfs832s-4R0Mp1CDgUdP2mDrZIFCAiMUZgWFAEagYoKCBcNRrTSF7XCnBbNew2NzqJP1NdACeS42dA0PwZWp8-WXre8-HcfPDYWP4eqT62JT20jKZt_aLvnKRqCSatafiWDWn4PYrzo0tiL9kQgUXsFACxR2YBhKxTIK5Xu_Fpmk0IDhuaZQgVEU9oNpCYZReAHDTvQc-RBb11li6-QiqRz5vXMukO3Bh8rXLxfIxxmiMB8Jq9v8vpMx878ZF1GBQk0pvMiHHM2GGDloii-anMKfYf3Ww5DpEfGjs3tH2s61trPJN_U1haNmcqJIvkhBMeMwFFrLpX6--fJYBkdsjG6_DcfrhjJUq7sqWoi56EuUQk36mZjry0Gfo8znPSnMJ_2f_XtJLqbbfvJ_nit1_09gKKXOxvTngw0-HcmuCdUFsDsDNAqpp-eoi9suun6fZdlSzU-2fJ29P4HyrnKvL08js2KamTM5n5kvzKxQquK0Of0F';
const paso = (n, o) => ({ n, k: 'p', h: 2, cv: .2, o: 168, d: 7, m: 1, c: 0, g: 0, ...o }), planta = (s, o) => ({ v: 1, n: 'X', t: 10, l: 2, p: [['A', 10]], s, ...o });

test('un enlace de line-sim se abre, se levanta y trabaja', async () => {
  const { D, notas } = deLineSim(await abrePaquete(hayPlanta(ENLACE))), r = normaliza(D); assert.ok(!r.mal, r.mal);
  assert.deepEqual(r.d.puestos.map(p => p.n), ['Unload parts', 'Wheel building', 'Frame preparation', 'Bicycle assembly', 'Road test', 'Packing']); assert.equal(r.d.gente, 5, 'la gente compartida cuenta una vez'); assert.equal(r.d.turnos, 2);
  assert.ok(Math.max(...Object.values(carga(r.d))) < 1); assert.ok(notas.some(n => /1\.000 €/.test(n))); const f = new Fab(r.d, { semilla: 3 }); f.corre(21 * 86400); assert.ok(cifras(f.E.k).n > 20, 'solo ' + cifras(f.E.k).n);
});
test('las esperas son reposo del puesto de antes y los pasos largos, hornadas', () => {
  const { D } = deLineSim(planta([paso('Mezcla'), { n: 'Reposo', k: 'w', h: 6 }, { n: 'Cuarentena', k: 'w', h: 4 }, paso('Horno', { h: 20, x: 1.5 }), { n: 'Retenido', k: 'h', h: 9, r: .1 }])); assert.deepEqual(D.puestos.map(p => p.paso), [10, 0]); assert.deepEqual(D.puestos[1].hor, [1, 30]); assert.equal(D.puestos[0].ciclo, 7200);
});
test('si no cabe, recorta y lo dice', () => {
  const { D, notas } = deLineSim(planta(Array.from({ length: 20 }, (_, i) => paso('P' + i, { h: 1 + i / 10 })), { p: Array.from({ length: 9 }, (_, i) => ['R' + i, 9 - i]), t: 45 })); assert.equal(D.puestos.length, 14); assert.equal(D.prods.length, 6); assert.ok(Math.abs(D.prods.reduce((a, p) => a + p.dem, 0) - 9) < .1); assert.ok(!normaliza(D).mal); assert.ok(notas.some(n => /Caben 14/.test(n)) && notas.some(n => /seis productos/.test(n)));
});
test('un enlace roto o con etiquetas no pasa', async () => {
  assert.equal(hayPlanta('#planta=<b>'), null); await assert.rejects(abrePaquete('zAAAA')); await assert.rejects(abrePaquete('j' + btoa('{"v":2}'))); assert.throws(() => deLineSim(planta([paso('Uno')])));
  const { D } = deLineSim(planta([paso('<img src=x>'), paso('B')], { n: '<script>' })); assert.ok(!/[<>]/.test(JSON.stringify(D)));
});
