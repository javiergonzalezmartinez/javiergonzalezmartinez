const test = require('node:test'), a = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const DIR = path.join(__dirname, '..', 'docs', 'inspector-de-calidad'), PROD = ['capsules', 'pcb1', 'pcb2', 'pcb3', 'pcb4'];
const M = () => import('../docs/inspector-de-calidad/motor.js'), datos = c => JSON.parse(fs.readFileSync(path.join(DIR, 'datos', c + '.json')));
const buf = f => { const b = fs.readFileSync(path.join(DIR, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };

test('las tasas y el día de producción cuadran a mano', async () => {
  const { tasas, dia, margen } = await M(), t = tasas([[1, 0], [3, 0], [2, 1], [4, 1]], 2.5);
  a.deepEqual([t.pilla, t.falsos], [.5, .5]);
  const d = dia({ n: 1000, p: .01, escape: 50, repaso: 1 }, { pilla: .8, falsos: .1 });
  a.ok(Math.abs(d.escapan - 2) < 1e-9 && Math.abs(d.apartadas - 107) < 1e-9 && Math.abs(d.coste - 207) < 1e-9); a.equal(d.nada, 500); a.equal(d.todo, 1000);
  const [x, y] = margen(70, 100); a.ok(Math.abs(x - .604) < .001 && Math.abs(y - .781) < .001);
});

test('el listón más barato no lo mejora ningún otro', async () => {
  const { barato, dia, tasas } = await M();
  for (const c of PROD) { const p = datos(c).prueba, k = { n: 2000, p: .01, escape: 60, repaso: .5 }, m = barato(k, p); for (let u = 1; u < 3; u += .01) a.ok(dia(k, tasas(p, u)).coste >= m.coste - 1e-9); }
});

test('la nota publicada es la de los datos', async () => {
  const { tasas, cuantil, LISTON } = await M(), r = fs.readFileSync(path.join(__dirname, '../inspector/README.md'), 'utf8');
  for (const c of PROD) { const d = datos(c), t = tasas(d.prueba, cuantil(d.ajuste, LISTON)); a.equal(d.ajuste.length, 150); a.ok(r.includes(`| ${t.pm} de ${t.m} | ${t.pb} de ${t.b} |`), `${c}: ${t.pm} de ${t.m}, ${t.pb} de ${t.b}`); }
});

test('cada foto de la página existe y trae su mapa', () => {
  for (const c of PROD) { const d = datos(c); a.equal(d.fotos.filter(f => f.mal).length, 12); a.equal(d.fotos.length, 24);
    for (const f of d.fotos) { a.ok(fs.existsSync(path.join(DIR, 'datos/fotos', `${c}-${f.id}.webp`))); a.equal(Buffer.from(f.mapa, 'base64').length, d.W * d.H / 256); a.ok(d.prueba.some(p => p[0] === f.s && !!p[1] === f.mal)); } }
});

test('la red arranca, es estable y una mancha sube la rareza donde está', async () => {
  const { abre } = await M(), o = await abre(buf('red.wasm'), buf('datos/red.bin')); o.carga(buf('datos/pcb1.bin'));
  const W = 256, H = 256, px = new Uint8Array(W * H * 4).fill(90), uno = o.mira(px, W, H), dos = o.mira(px, W, H); a.equal(uno.length, 1024); a.deepEqual(uno, dos); a.ok(uno.every(Number.isFinite));
  for (let y = 112; y < 144; y++) for (let x = 112; x < 144; x++) px.set([250, 20, 20, 255], (y * W + x) * 4);
  const r = o.mira(px, W, H); let j = 0; r.forEach((v, i) => { if (v - uno[i] > r[j] - uno[j]) j = i; }); a.ok(r[j] > uno[j] && Math.abs(j % 32 - 16) < 6 && Math.abs((j / 32 | 0) - 16) < 6, `${j % 32},${j / 32 | 0}`);
});
