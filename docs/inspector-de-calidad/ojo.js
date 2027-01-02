// La IA trabaja aparte para no parar la página.
import { abre } from './motor.js';
let ojo, cual; const trae = f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); });
let cola = Promise.resolve();
onmessage = ({ data: d }) => { cola = cola.then(async () => { try {
  ojo ||= await abre(await trae('red.wasm'), await trae('datos/red.bin')); if (cual !== d.c) { ojo.carga(await trae(`datos/${d.c}.bin`)); cual = d.c; }
  const t = performance.now(), mapa = ojo.mira(d.px, d.W, d.H); postMessage({ n: d.n, mapa, ms: performance.now() - t }); } catch (e) { postMessage({ n: d.n, error: String(e) }); } }); };
