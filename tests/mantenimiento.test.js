const test = require('node:test'), a = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const DIR = path.join(__dirname, '..', 'docs', 'mantenimiento'), F = require('../docs/mantenimiento/fichas.js'), M = require('../docs/mantenimiento/motor.js'), D = require('../docs/mantenimiento/datos.js');
const C = { ...M.BASE, hora: 500 }, P = F.PRUEBAS, cerca = (x, y, e = .01) => a.ok(Math.abs(x - y) <= Math.abs(y) * e, `${x} y ${y}`);
const pieza = o => ({ beta: 3, eta: 10000, precio: 100, hp: 2, ha: 20, pf: 1000, ve: .8, plazo: 5, t: { f: 'rodadura', p: { vibracion: 'x|x' } }, ...o });

test('93 piezas en ocho máquinas, cada una con su foto, su sitio en el modelo y sus textos en dos idiomas', () => {
  a.equal(F.maquinas.length, 8); a.equal(F.maquinas.flatMap(m => m.piezas).length, 93);
  for (const m of F.maquinas) {
    const g = fs.readFileSync(path.join(DIR, 'modelos', m.id + '.glb')), nodos = JSON.parse(g.subarray(20, 20 + g.readUInt32LE(12)).toString()).nodes.map(n => n.name);
    for (const f of [m.id, m.id + '-despiece', 'mini-' + m.id]) a.ok(fs.existsSync(path.join(DIR, 'fotos', f + '.webp')), f);
    for (const p of m.piezas) { a.ok(fs.existsSync(path.join(DIR, 'fotos', `${m.id}-${p.id}.webp`)), m.id + ' ' + p.id); a.ok(nodos.includes(p.id), 'falta en el 3D: ' + m.id + ' ' + p.id); }
  }
  const mira = o => { for (const v of Object.values(o)) { if (typeof v === 'string' && v.includes(' ')) { const q = v.split('|'); a.equal(q.length, 2, v); a.notEqual(q[0], q[1]); } else if (v && typeof v === 'object') mira(v); } }; mira(F);
});
test('vida media de Weibull y coste de dejar romper', () => {
  cerca(M.gamma(5), 24, 1e-9); cerca(M.gamma(.5), Math.sqrt(Math.PI), 1e-9); cerca(M.vida(pieza({ beta: 1 })), 10000, 1e-9);
  cerca(M.correctivo(pieza({ beta: 1 }), C), (115 + 20 * 538) / 10000 * 4000, 1e-9);
});
test('cambiar antes solo ayuda si la pieza se desgasta', () => {
  a.equal(M.preventivo(pieza({ beta: 1 }), C).t, Infinity);
  const p = M.preventivo(pieza(), C); a.ok(p.t > 1000 && p.t < 10000); a.ok(p.coste < M.correctivo(pieza(), C));
  const cu = M.curva(pieza(), C, 4000, 6); cerca(cu.at(-1).coste, M.correctivo(pieza(), C));   // esperar sin fin es dejar romper
});
test('el óptimo por horas coincide con una simulación directa', () => {
  const p = pieza(), T = M.preventivo(p, C).t, { rota, avisada } = M.costes(p, C); let s = 7, h = 0, e = 0; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 200000; i++) { const x = p.eta * (-Math.log(r())) ** (1 / p.beta); h += Math.min(x, T); e += x < T ? rota : avisada; }
  cerca(e / h * C.horas, M.preventivo(p, C).coste, .02);
});
test('vigilar: más lecturas pillan más, nunca por encima de los fallos que avisan', () => {
  const p = pieza(), q = [2000, 500, 100, 8].map(c => M.pilla(p, 'vibracion', c).p); q.forEach((v, i) => { a.ok(v <= p.ve); if (i) a.ok(v >= q[i - 1]); });
  a.equal(M.predictivo(pieza({ pf: 0 }), C, P), null);
});
test('en cada máquina la mezcla no cuesta más que llevarlo todo igual, y la seguridad no se decide por dinero', () => {
  for (const m of F.maquinas) { const { total: t, filas } = M.plan(m, {}, P); for (const k of ['correctivo', 'preventivo', 'predictivo']) a.ok(t.mezcla <= t[k] * 1.03, m.id + ' ' + k); for (const f of filas) a.equal(f.que === 'legal', !!f.p.t.legal); }
});
test('los mismos diez años salen igual con la misma semilla y la mezcla evita averías', () => {
  let x = 0, y = 0; for (const m of F.maquinas) { const c = { hora: m.hora, PRUEBAS: P }, pl = M.plan(m, c, P); a.deepEqual(M.simula(pl, c, 4), M.simula(pl, c, 4)); for (let s = 1; s < 6; s++) { const r = M.simula(pl, c, s); x += r.correctivo.averias; y += r.mezcla.averias; } } a.ok(y < x / 2, `${y} y ${x}`);
});
test('la avería: las pistas son de la pieza rota, equivocarse cuesta y siempre se puede acertar', () => {
  for (const m of F.maquinas) for (let s = 1; s < 40; s++) {
    const c = M.averia(m, s), t = Object.keys(c.rota.t.p)[0]; a.equal(M.prueba(c, t, P).pista, c.rota.t.p[t]); a.equal(M.prueba(c, t, P), null);
    const mal = m.piezas.find(p => p.tipo !== c.rota.tipo); a.equal(M.señala(c, mal.id), false); a.equal(c.min, P[t].min + M.ABRIR); a.equal(M.señala(c, c.rota.id), true); a.ok(c.acabada);
  }
});
test('los rodamientos de la NASA: cuatro rotos, los cuatro avisan antes, y antes que la vibración general', () => {
  const rotos = D.ensayos.flatMap(e => e.cojinetes).filter(c => c.roto); a.equal(rotos.length, 4); a.equal(D.ensayos.flatMap(e => e.cojinetes).length, 12);
  for (const c of rotos) { a.ok(c.aviso.golpe >= 24 && c.aviso.golpe <= 92); a.ok(c.aviso.golpe > c.aviso.nivel); a.equal(c.oye.length, 4); }
  for (const e of D.ensayos) for (const c of e.cojinetes) { a.equal(c.golpe.length, e.t.length); a.equal(Buffer.from(c.e, 'base64').length, e.te.length * 400); if (c.roto) for (const q of [0, 1, 2, 3]) a.ok(fs.existsSync(path.join(DIR, 'sonido', `e${e.id}-c${c.n}-${q}.mp3`))); }
});
test('el error de las fresas es el que sale de las medidas', () => {
  for (const k of ['minutos', 'reloj', 'corriente', 'todos']) { const e = D.fresas.juegos.flatMap(j => j.vb.map((v, i) => v == null ? null : Math.abs(v - j[k][i]))).filter(v => v != null); a.equal(e.length, D.fresas.medidas); a.ok(Math.abs(e.reduce((x, y) => x + y) / e.length - D.fresas.error[k]) < .001, k); }
});
test('la página está en los dos idiomas', () => {
  const h = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), n = l => (h.match(new RegExp(`<span lang="${l}">`, 'g')) || []).length; a.ok(n('es') > 40); a.equal(n('es'), n('en'));
  for (const q of ['aria', 'placeholder']) a.equal((h.match(new RegExp(`data-es-${q}`, 'g')) || []).length, (h.match(new RegExp(`data-en-${q}`, 'g')) || []).length);
});
