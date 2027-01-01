// Red de pasillos: cruces, enganche al pasillo más cercano y camino más corto (Dijkstra).
import { PASILLOS } from './datos.js';
const nodos = [], arcos = [];
const nodo = (x, z) => { let i = nodos.findIndex(n => Math.abs(n[0] - x) < 0.05 && Math.abs(n[1] - z) < 0.05); if (i < 0) { i = nodos.push([x, z]) - 1; arcos.push([]); } return i; };
const enPasillo = PASILLOS.map(() => []);
PASILLOS.forEach((a, i) => {
  const ha = a[1] === a[3]; enPasillo[i].push(nodo(a[0], a[1]), nodo(a[2], a[3]));
  PASILLOS.forEach((b, j) => { if (i === j) return; const hb = b[1] === b[3]; if (ha === hb) return; const h = ha ? a : b, v = ha ? b : a; if (v[0] >= h[0] - .01 && v[0] <= h[2] + .01 && h[1] >= v[1] - .01 && h[1] <= v[3] + .01) enPasillo[i].push(nodo(v[0], h[1])); });
});
const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
enPasillo.forEach((l, i) => { const h = PASILLOS[i][1] === PASILLOS[i][3] ? 0 : 1; const u = [...new Set(l)].sort((p, q) => nodos[p][h] - nodos[q][h]); for (let k = 1; k < u.length; k++) { const d = dist(nodos[u[k - 1]], nodos[u[k]]); arcos[u[k - 1]].push([u[k], d]); arcos[u[k]].push([u[k - 1], d]); } enPasillo[i] = u; });
const cerca = new Map();
function engancha(p) { // punto del pasillo más cercano y sus dos cruces vecinos
  let mejor = null;
  PASILLOS.forEach((a, i) => { const x = Math.min(Math.max(p[0], a[0]), a[2]), z = Math.min(Math.max(p[1], a[1]), a[3]), d = Math.hypot(p[0] - x, p[1] - z); if (!mejor || d < mejor.d) mejor = { d, i, q: [x, z] }; });
  return mejor;
}
export function ruta(a, b) { // lista de puntos [x,z] y longitud en metros
  const k = a[0].toFixed(1) + ',' + a[1].toFixed(1) + '>' + b[0].toFixed(1) + ',' + b[1].toFixed(1); let r = cerca.get(k); if (r) return r;
  const ea = engancha(a), eb = engancha(b); let medio;
  if (ea.i === eb.i) medio = [ea.q, eb.q];
  else {
    const D = nodos.map(() => 1e9), P = nodos.map(() => -1), hecho = new Set();
    for (const n of enPasillo[ea.i]) D[n] = dist(ea.q, nodos[n]);
    for (;;) { let u = -1; for (let i = 0; i < D.length; i++) if (!hecho.has(i) && D[i] < 1e9 && (u < 0 || D[i] < D[u])) u = i; if (u < 0) break; hecho.add(u); for (const [v, w] of arcos[u]) if (D[u] + w < D[v]) { D[v] = D[u] + w; P[v] = u; } }
    let f = -1; for (const n of enPasillo[eb.i]) { const d = D[n] + dist(nodos[n], eb.q); if (f < 0 || d < D[f] + dist(nodos[f], eb.q)) f = n; }
    const c = []; for (let n = f; n >= 0; n = P[n]) c.unshift(nodos[n]); medio = [ea.q, ...c, eb.q];
  }
  return guarda(k, [a, ...medio, b]);
}
export const CRUCES = nodos.map((n, i) => [n[0], n[1], arcos[i].length]);
function cruces(r) { const c = []; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], m = r.ac[i] - r.ac[i - 1]; if (m < .1) continue; nodos.forEach((n, j) => { if (arcos[j].length < 3 || c.some(q => q[0] === j)) return; const u = ((n[0] - a[0]) * (b[0] - a[0]) + (n[1] - a[1]) * (b[1] - a[1])) / m; if (u < -.1 || u > m + .1) return; const x = a[0] + (b[0] - a[0]) * u / m, z = a[1] + (b[1] - a[1]) * u / m; if (Math.hypot(x - n[0], z - n[1]) < .3) c.push([j, r.ac[i - 1] + u]); }); } return c; }
function guarda(k, pts) { const l = [pts[0]]; for (const p of pts) { const u = l[l.length - 1]; if (Math.hypot(p[0] - u[0], p[1] - u[1]) > 0.05) l.push(p); } const r = recta(l); r.cr = cruces(r); if (cerca.size > 6000) cerca.clear(); cerca.set(k, r); return r; }
export function recta(pts) { const ac = [0]; for (let i = 1; i < pts.length; i++) ac.push(ac[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, ac, m: ac[ac.length - 1] }; }
// Trayecto de camión: redondea las esquinas para que gire como un camión y no como una torre de ajedrez
export function curva(pts, R = 9) {
  const l = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1], u = Math.hypot(a[0] - b[0], a[1] - b[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(R, u / 2, v / 2), p = [b[0] + (a[0] - b[0]) * r / u, b[1] + (a[1] - b[1]) * r / u], q = [b[0] + (c[0] - b[0]) * r / v, b[1] + (c[1] - b[1]) * r / v]; for (let k = 0; k <= 8; k++) { const t = k / 8, w = 1 - t; l.push([w * w * p[0] + 2 * w * t * b[0] + t * t * q[0], w * w * p[1] + 2 * w * t * b[1] + t * t * q[1]]); } } l.push(pts[pts.length - 1]); return recta(l);
}
// Posición y rumbo a lo largo de una ruta, con f entre 0 y 1
export function enRuta(r, f, sal = {}) {
  const d = Math.max(0, Math.min(1, f)) * r.m; let i = 1; while (i < r.ac.length - 1 && r.ac[i] < d) i++;
  const a = r.pts[i - 1], b = r.pts[i] || a, s = (r.ac[i] - r.ac[i - 1]) || 1, u = Math.max(0, Math.min(1, (d - r.ac[i - 1]) / s));
  sal.x = a[0] + (b[0] - a[0]) * u; sal.z = a[1] + (b[1] - a[1]) * u; sal.rumbo = Math.atan2(b[0] - a[0], b[1] - a[1]); return sal;
}
