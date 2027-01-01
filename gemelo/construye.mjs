// Une todo en una sola página: docs/gemelo-digital/index.html
// Uso: npm install --no-save three@0.188.0 esbuild@0.28.2 && node gemelo/construye.mjs
import { build, transform } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const aqui = f => new URL(f, import.meta.url), f64 = f => readFileSync(aqui('../docs/fuentes/' + f)).toString('base64');
const js = (await build({ entryPoints: [aqui('ui/entrada.js').pathname], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', legalComments: 'none' })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const ob = (await build({ entryPoints: [aqui('motor/obrero.js').pathname], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', legalComments: 'none' })).outputFiles[0].text;
const fu = [['Barlow', 400, 'barlow-latin-400-normal.woff2'], ['Barlow', 600, 'barlow-latin-600-normal.woff2'], ['Barlow Condensed', 700, 'barlow-condensed-latin-700-normal.woff2']].map(([n, p, f]) => `@font-face{font-family:'${n}';font-weight:${p};font-display:swap;src:url(data:font/woff2;base64,${f64(f)}) format('woff2')}`).join('');
const css = fu + (await transform(readFileSync(aqui('ui/estilo.css'), 'utf8'), { loader: 'css', minify: true, target: 'es2022' })).code.trim();
mkdirSync(aqui('../docs/gemelo-digital/'), { recursive: true });
const h = readFileSync(aqui('ui/pagina.html'), 'utf8').replace('/*CSS*/', () => css).replace('/*OBRERO*/', () => 'var CODIGO_OBRERO=' + JSON.stringify(ob).replace(/<\/script/gi, '<\\/script') + ';').replace('/*JS*/', () => '/* three.js, licencia MIT, © 2010-2026 three.js authors */\n' + js); writeFileSync(aqui('../docs/gemelo-digital/index.html'), h); console.log(`docs/gemelo-digital/index.html, ${(h.length / 1024).toFixed(0)} KB`);
