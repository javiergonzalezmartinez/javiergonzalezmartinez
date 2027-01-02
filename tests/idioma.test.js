const test = require('node:test'), a = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RAIZ = path.join(__dirname, '..', 'docs');
// Las herramientas con versión en inglés. Se añaden aquí según se traducen.
const PAGINAS = ['cambio-de-formato', 'ia-en-la-fabrica', 'compensa-un-mes', 'donde-esta-el-lote', 'sala-de-control', 'examen-de-paradas', 'carne-de-planta', 'donde-pongo-el-almacen'];

const lee = p => fs.readFileSync(path.join(RAIZ, p, 'index.html'), 'utf8');

// Lo que se lee en un idioma: fuera los scripts, los estilos y los <span> del otro idioma.
function texto(html, l) {
  const otro = l === 'en' ? 'es' : 'en';
  // El <title> y la descripción son españoles en el HTML y los traduce el script: aquí no cuentan.
  let h = html.replace(/<head>[\s\S]*?<\/head>/i, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ');
  h = h.replace(new RegExp(`<span lang="${otro}">[\\s\\S]*?</span>`, 'g'), ' ');
  h = h.replace(/<[^>]+>/g, ' ');
  return h.replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
}
const ESPANOL = [' el ', ' la ', ' los ', ' las ', ' del ', ' que ', ' para ', ' con ', ' una ', ' por ', ' más ', ' sin '];
const INGLES = [' the ', ' and ', ' with ', ' that ', ' your ', ' you ', ' this ', ' from ', ' what ', ' when '];
const encuentra = (t, lista) => lista.filter(x => t.includes(x));

test('el conmutador de idioma guarda la elección y avisa a la página', () => {
  const j = fs.readFileSync(path.join(RAIZ, 'idioma.js'), 'utf8');
  a.match(j, /localStorage\.setItem\(CLAVE/);
  a.match(j, /localStorage\.getItem\(CLAVE/);
  a.match(j, /new CustomEvent\('idioma'/);
  a.match(j, /raiz\.lang = guardado/);
});

test('el CSS enseña un solo idioma y hay botón para cambiar', () => {
  const c = fs.readFileSync(path.join(RAIZ, 'comun.css'), 'utf8');
  a.match(c, /html\[lang=es\] \[lang=en\],html\[lang=en\] \[lang=es\]\{display:none\}/);
  a.match(c, /#idioma\{/);
});

PAGINAS.push('cuando-falla-el-motor');
PAGINAS.push('mantenimiento');
for (const p of PAGINAS) {
  test(`${p}: español por defecto, botón de idioma y las dos versiones escritas`, () => {
    const h = lee(p);
    a.match(h, /<html lang="es"[ >]/);
    a.match(h, /<button type="button" id="idioma">English<\/button>/);
    a.match(h, /<script src="\.\.\/idioma\.js"><\/script>/);
    const es = (h.match(/<span lang="es">/g) || []).length, en = (h.match(/<span lang="en">/g) || []).length;
    a.ok(es >= 5, `solo ${es} textos en español`);
    a.equal(en, es, 'cada texto en español tiene su pareja en inglés');
  });

  test(`${p}: el inglés no lleva texto en español y al revés`, () => {
    const h = lee(p);
    a.deepEqual(encuentra(texto(h, 'en'), ESPANOL), [], 'quedan restos en español en el inglés');
    a.deepEqual(encuentra(texto(h, 'es'), INGLES), [], 'quedan restos en inglés en el español');
  });
}

test('cada puesto y cada tarea de IA tienen su versión en inglés', () => {
  const { PUESTOS, REFERENCIA } = require('../docs/ia-en-la-fabrica/datos.js');
  const M = require('../docs/ia-en-la-fabrica/motor.js');
  PUESTOS.forEach(p => {
    a.ok(p.en, `${p.n} sin nombre en inglés`);
    a.equal(p.oit.length, 5, `${p.n} sin la ocupación de la OIT en inglés`);
    p.tareas.forEach(t => { a.ok(t.en && t.en.n && t.en.x, `${p.n} / ${t.n} sin inglés`); });
  });
  REFERENCIA.forEach(r => a.ok(r[3], `${r[0]} sin nombre en inglés`));
  a.equal(M.gradiente(.38, .11), 'Exposición mínima');
  a.equal(M.gradiente(.38, .11, 'en'), 'Minimal exposure');
  a.equal(M.gradiente(.70, .03, 'en'), 'Maximum exposure');
});

test('los consejos del MES salen en inglés, sin restos en español', () => {
  const M = require('../docs/compensa-un-mes/motor.js');
  const r = M.calcula(M.EJEMPLO), en = M.pasos(M.EJEMPLO, r, 'en');
  a.ok(en.length >= 2);
  a.ok(en.every(q => !/[áéíóúñ¿¡«]/.test(q)), en.join(' | '));
  a.notDeepEqual(en, M.pasos(M.EJEMPLO, r));
  a.equal(M.TEXTO_EN[r.veredicto][0], 'Yes, it pays off');
  a.equal(M.TEXTO_EN[M.calcula({ ...M.EJEMPLO, vende: 'no' }).veredicto][0], 'Not yet');
  a.equal(M.TEXTO_EN.depende[0], 'It depends on how you do it');
  r.partes.forEach(p => a.ok(p.n_en, `${p.n} sin nombre en inglés`));
});

test('la nota del resto del lote sale en inglés', () => {
  const M = require('../docs/donde-esta-el-lote/motor.js');
  const c = M.genera(3), g = c.granel.find(x => x.resto);
  a.match(M.registro(c, g.id, 'papel').nota, /^Se añaden 40 kg de resto de G-/);
  a.match(M.registro(c, g.id, 'papel', 'en').nota, /^Adds 40 kg of leftover from G-/);
  a.equal(M.MATERIALES_EN.length, M.MATERIALES.length);
});

test('las averías y las señales de la sala de control están en los dos idiomas', () => {
  const M = require('../docs/sala-de-control/motor.js');
  Object.values(M.SENALES).forEach(s => a.ok(s.en, `${s.n} sin inglés`));
  Object.values(M.AVERIAS).forEach(x => { a.ok(x.en && x.en.n && x.en.porque && x.en.accion, `${x.n} sin inglés`); a.ok(!/[áéíóúñ¿«]/.test(x.en.porque + x.en.accion)); });
  a.equal(M.resumenParte(Array.from({ length: 6 }, () => ({ fallos: 0 }))), 'Seis de seis a la primera.');
  a.equal(M.resumenParte(Array.from({ length: 6 }, () => ({ fallos: 0 })), 'en'), 'Six out of six first time.');
});

test('los consejos del examen de paradas salen en los dos idiomas', () => {
  const M = require('../docs/examen-de-paradas/motor.js');
  const f = M.ejemplo(), r = M.analiza(f.slice(1), M.columnas(f[0]), { horas: 16, coste: 180 });
  const en = M.consejos(r, { coste: 180 }, 'en');
  a.ok(en.length >= 2);
  a.ok(en.every(([t, x]) => !/[áéíóúñ¿«]/.test(t + x)), en.map(x => x[0]).join(' | '));
  a.match(en[0][0], /^Go after/);
  a.equal(M.consejos(r, { coste: 180 })[0][0], 'Ataca «Cambio de formato»');
});

test('el CSV del cambio de formato sale en los dos idiomas', () => {
  const M = require('../docs/cambio-de-formato/motor.js');
  const m = M.mide(M.EJEMPLO.pasos, M.EJEMPLO.fin);
  a.match(M.csv(m), /^﻿Paso;Empieza;Segundos;Qué es/);
  a.match(M.csv(m, 'en'), /^﻿Step;Starts;Seconds;What it is/);
  a.match(M.csv(m, 'en'), /;Machine stopped/);
});

for (const f of fs.readdirSync(path.join(RAIZ, 'carne-de-planta')).filter(f => f.endsWith('.html'))) {
  test(`carne-de-planta/${f}: cada texto está en los dos idiomas`, () => {
    const h = fs.readFileSync(path.join(RAIZ, 'carne-de-planta', f), 'utf8');
    a.equal((h.match(/<span lang="en">/g) || []).length, (h.match(/<span lang="es">/g) || []).length);
    a.deepEqual(encuentra(texto(h, 'en'), ESPANOL), []); a.deepEqual(encuentra(texto(h, 'es'), INGLES), []);
  });
}
