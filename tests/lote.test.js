const test = require('node:test'), a = require('node:assert/strict');
const M = require('../docs/donde-esta-el-lote/motor.js');
test('los minutos del MES vienen de la misma fuente y son 2', () => a.equal(M.MINUTOS.mes, 2));
test('todos los casos tienen solución, trampa y algo que no hay que retirar', () => {
  for (let s = 1; s <= 400; s++) {
    const c = M.genera(s), f = M.afectados(c);
    const conResto = c.granel.find(g => g.resto);
    a.ok(f.granel.has(conResto.id) && !conResto.mp.includes(c.malo.id));
    a.ok(f.terminado.size >= 3 && f.terminado.size < 12);
    const errata = M.registro(c, c.errata, 'excel').mp;
    a.ok(errata.some(m => m.endsWith('O')) && !errata.includes(c.malo.id));
    a.deepEqual(M.registro(c, c.errata, 'papel').mp, c.granel.find(g => g.id === c.errata).mp);
    a.equal(new Set(c.mp.map(m => m.id)).size, 9);
  }
});
test('la misma semilla da el mismo caso', () => a.deepEqual(M.genera(5), M.genera(5)));
test('evalúa lo que se escapa y lo que sobra', () => {
  const c = M.genera(3), mal = [...M.afectados(c).terminado], bien = c.terminado.map(p => p.id).filter(x => !mal.includes(x));
  a.ok(M.evalua(c, mal, 10).perfecto);
  const e = M.evalua(c, [...mal.slice(1), bien[0]], 10);
  a.deepEqual([e.escapados, e.demas, e.perfecto], [[mal[0]], [bien[0]], false]);
  a.ok(e.clientesEnRiesgo.length);
});
