const test = require('node:test'), a = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RAIZ = path.join(__dirname, '..', 'docs');
const lee = p => fs.readFileSync(path.join(RAIZ, p), 'utf8');

// Las seis herramientas de la portada.
const HERRAMIENTAS = ['ia-en-la-fabrica', 'donde-esta-el-lote', 'sala-de-control', 'examen-de-paradas', 'compensa-un-mes', 'cambio-de-formato'];
// Las que llevan dentro algo de la parte comercial y por eso se abren en modo pro.
const CON_E2B = ['compensa-un-mes', 'examen-de-paradas', 'cambio-de-formato'];
const COMERCIAL = /e2building|e2b\b|pack f[aá]brica|proyectos@/i;

test('la versión del perfil no lleva nada de la parte comercial', () => {
  const h = lee('perfil/index.html');
  a.doesNotMatch(h, COMERCIAL);
  a.match(h, /<html lang="es">/);
  a.match(h, /<button type="button" id="idioma">English<\/button>/);
  a.match(h, /<meta name="robots" content="noindex">/);
});

test('la portada completa sigue con su parte comercial, sin tocar', () => {
  const h = lee('index.html');
  a.match(h, /https:\/\/e2building\.com\//);
  a.match(h, /proyectos@e2building\.com/);
  a.match(h, /Pack Fábrica/);
});

test('la versión del perfil enlaza las seis herramientas y las que llevan e2b van en modo pro', () => {
  const h = lee('perfil/index.html');
  for (const p of HERRAMIENTAS) a.ok(h.includes(`href="../${p}/`), `no enlaza ${p}`);
  for (const p of CON_E2B) a.ok(h.includes(`href="../${p}/?modo=pro"`), `${p} debería ir con ?modo=pro`);
});

test('limpio.js solo actúa con modo=pro y quita lo marcado con data-e2b', () => {
  const j = lee('limpio.js');
  a.match(j, /URLSearchParams/);
  a.match(j, /get\('modo'\) === 'pro'/);
  a.match(j, /\[data-e2b\]/);
  for (const p of CON_E2B) a.match(lee(`${p}/index.html`), /<script src="\.\.\/limpio\.js"><\/script>/, `${p} no carga limpio.js`);
});

test('todo lo comercial que queda en las herramientas está marcado con data-e2b', () => {
  for (const p of HERRAMIENTAS) {
    const h = lee(`${p}/index.html`).replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
    h.split('\n').forEach((linea, i) => {
      if (COMERCIAL.test(linea)) a.match(linea, /data-e2b/, `${p}, línea ${i + 1}: falta data-e2b`);
    });
  }
});
