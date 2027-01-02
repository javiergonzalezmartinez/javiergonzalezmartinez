// Puntúa las fotos de ajuste y de prueba con el mismo motor que la web.
// Uso: node mide.mjs SALIDA producto [parte/partes]   (pide sharp para leer las fotos)
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { abre } from '../docs/inspector-de-calidad/motor.js';
const [, , dir, cls, parte = '0/1'] = process.argv, [k, n] = parte.split('/').map(Number), lee = f => { const b = readFileSync(`${dir}/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const sharp = createRequire(process.env.MODULOS || import.meta.url)('sharp');
const m = JSON.parse(readFileSync(`${dir}/${cls}.meta.json`)), ojo = await abre(readFileSync(new URL('../docs/inspector-de-calidad/red.wasm', import.meta.url)), lee('red.bin')); ojo.carga(lee(`${cls}.bin`));
const t0 = Date.now(), sal = [];
for (const [i, f] of m.fotos.entries()) { if (i % n !== k) continue;
  const px = await sharp(`${dir}/fotos/${cls}/${f.id}.webp`).ensureAlpha().raw().toBuffer(), r = ojo.mira(px, m.W, m.H); let j = 0; for (let q = 0; q < r.length; q++) if (r[q] > r[j]) j = q;
  sal.push({ id: f.id, s: +r[j].toFixed(4), j, mapa: Buffer.from(Uint8Array.from(r, v => Math.min(255, v * 200))).toString('base64') }); }
writeFileSync(`${dir}/${cls}.${k}.json`, JSON.stringify(sal)); console.log(cls, parte, sal.length, ((Date.now() - t0) / sal.length).toFixed(0), 'ms por foto');
