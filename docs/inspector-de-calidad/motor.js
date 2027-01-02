// El ojo y las cuentas. El ojo es una red pequeña en WebAssembly (código en inspector/red.c); las cuentas son funciones puras.
// Convoluciones de la red, en orden: [pesos, canales de salida]
const CAPAS = [[864, 32], [288, 32], [512, 16], [1536, 96], [864, 96], [2304, 24], [3456, 144], [1296, 144], [3456, 24], [3456, 144], [3600, 144], [5760, 40], [9600, 240], [6000, 240], [9600, 40], [9600, 240], [2160, 240], [19200, 80], [38400, 480], [4320, 480], [38400, 80], [38400, 480], [4320, 480], [38400, 80], [38400, 480], [12000, 480], [53760, 112], [75264, 672], [16800, 672], [75264, 112], [75264, 672], [16800, 672], [75264, 112]];
export const RASGOS = 152;
export async function abre(wasm, red) {
  const { instance: { exports: e } } = await WebAssembly.instantiate(wasm, {}), F = (p, n) => new Float32Array(e.memory.buffer, p, n);
  const nf = CAPAS.reduce((s, c) => s + 2 * c[1], 0), fl = new Float32Array(red, 0, nf), en = new Int8Array(red, nf * 4), tot = CAPAS.reduce((s, c) => s + c[0] + c[1], 0);
  const pesos = e.pide(tot * 4), P = F(pesos, tot); let a = 0, b = 0, o = 0; // de enteros de 8 bits a coma flotante
  for (const [n, c] of CAPAS) { for (let i = 0; i < n; i++) P[o + i] = en[b + i] * fl[a + i % c]; o += n; for (let i = 0; i < c; i++) P[o + i] = fl[a + c + i]; o += c; a += 2 * c; b += n; }
  const base = e.marca(); let banco = 0, esc = 0, M = 0, tope = base;
  return {
    carga(buf) { // lo que recuerda de las piezas buenas de un producto
      e.suelta(base); const c = new Float32Array(buf, 0, 2 * RASGOS), q = new Int8Array(buf, 8 * RASGOS); M = q.length / RASGOS; esc = e.pide(4 * RASGOS); banco = e.pide(q.length * 4); F(esc, RASGOS).set(c.subarray(0, RASGOS));
      const B = F(banco, q.length); for (let i = 0; i < q.length; i++) B[i] = q[i] * c[RASGOS + i % RASGOS]; tope = e.marca();
    },
    mira(rgba, W, H) { // mapa de rareza, una casilla por cada 8x8 píxeles
      e.suelta(tope); const p = e.pide(W * H * 4); new Uint8Array(e.memory.buffer, p, W * H * 4).set(rgba); const r = e.mira(p, W, H, pesos, banco, M, esc); if (!r) throw new Error('memoria'); return F(r, W * H / 64).slice();
    },
  };
}

// --- Las cuentas ---
export const LISTON = .95; // de salida, el listón que dejaría pasar el 95 % de las piezas buenas de ajuste
export function cuantil(v, p) { const i = (v.length - 1) * p, a = Math.floor(i), b = Math.ceil(i); return v[a] + (v[b] - v[a]) * (i - a); }
export function tasas(prueba, u) { let m = 0, pm = 0, b = 0, pb = 0; for (const [s, mal] of prueba) if (mal) { m++; if (s > u) pm++; } else { b++; if (s > u) pb++; } return { m, pm, b, pb, pilla: pm / m, falsos: pb / b }; }
export function margen(x, n, z = 1.96) { const p = x / n, d = 1 + z * z / n, c = p + z * z / (2 * n), r = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [Math.max(0, (c - r) / d), Math.min(1, (c + r) / d)]; } // intervalo de Wilson, 95 %
// Un día: la IA aparta y una persona repasa lo apartado. Se supone que esa persona no falla.
export function dia({ n, p, escape, repaso }, { pilla, falsos }) {
  const malas = n * p, pilladas = malas * pilla, buenasFuera = (n - malas) * falsos, apartadas = pilladas + buenasFuera;
  return { malas, pilladas, escapan: malas - pilladas, buenasFuera, apartadas, acierto: apartadas ? pilladas / apartadas : 0, coste: (malas - pilladas) * escape + apartadas * repaso, nada: malas * escape, todo: n * repaso };
}
export function barato(caso, prueba) { const S = [...new Set(prueba.map(x => x[0]))].sort((a, b) => a - b); let m = null; for (const u of [S[0] - .01, ...S]) { const c = dia(caso, tasas(prueba, u)).coste; if (!m || c < m.coste) m = { u, coste: c }; } return m; }
export function porTipo(prueba, u) { const t = {}; for (const [s, mal, tipo] of prueba) if (mal) for (const k of new Set(tipo.split(',').map(x => x.trim()))) { const o = t[k] ||= { n: 0, v: 0 }; o.n++; if (s > u) o.v++; } return Object.entries(t).map(([k, o]) => ({ k, ...o })).sort((a, b) => b.v / b.n - a.v / a.n || b.n - a.n); }
export function soloTipo(prueba, u, k) { const l = prueba.filter(([, mal, t]) => mal && t.trim() === k); return { n: l.length, v: l.filter(x => x[0] > u).length }; }
