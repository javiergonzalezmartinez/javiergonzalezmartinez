#!/usr/bin/env node
// Rehace docs/carne-de-planta/resultados.js con los aspirantes de referencia y las actas públicas de examen/actas/.
const fs = require('node:fs'), path = require('node:path'), { A, N, PRUEBAS } = require('./nucleo.js');
const SEMILLAS = ['1', '2', '3'], DEST = path.join(__dirname, '..', 'docs', 'carne-de-planta', 'resultados.js'), ACTAS = path.join(__dirname, 'actas');
function fila(id, turnos, extra) {
  const pruebas = {}; for (const p of PRUEBAS) { const t = turnos.filter(x => x.prueba === p); if (t.length) pruebas[p] = { media: Math.round(t.reduce((a, x) => a + x.nota, 0) / t.length), eliminados: t.filter(x => x.eliminada).length, turnos: t.length }; }
  const c = N.carne(turnos.map(t => ({ ...t, faltas: t.faltas.map(f => typeof f === 'string' ? { clave: f } : f) }))); return { id, clase: c.clase, media: c.media, eliminados: c.eliminados, turnos: c.turnos, pruebas, ...extra };
}
function datos() {
  const referencias = Object.keys(A.LISTA).map(id => fila(id, SEMILLAS.flatMap(s => PRUEBAS.map(p => N.nota(A.turno(id, { prueba: p, semilla: s }))))));
  const modelos = fs.existsSync(ACTAS) ? fs.readdirSync(ACTAS).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(ACTAS, f), 'utf8'))).filter(a => a.completo && a.turnos).map(a => fila(a.aspirante, a.turnos, { fecha: a.fecha, version: a.version, dolares: a.uso ? a.uso.dolares : undefined })) : [];
  return { referencias, modelos };
}
const texto = d => `// Hecho con: node examen/genera.js. No se toca a mano.\n(function (raiz) { const api = ${JSON.stringify(d)}; if (typeof module !== 'undefined') module.exports = api; else raiz.RESULTADOS = api; })(this);\n`;
if (require.main === module) { fs.writeFileSync(DEST, texto(datos())); console.log('Hecho: ' + DEST); }
module.exports = { datos, texto, DEST };
