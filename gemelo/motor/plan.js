// Planificación: demanda del cliente, máster plan (MPS), capacidad (RCCP), MRP y programa de la prensa.
import { SKUS, LSKU, PIEZAS, TROQUELES, BOBINAS, COMPRAS, PROVEEDORES, CELDAS, LINEAS, PASOS_CAMBIO, SEG_PUNTO, kgGolpe, laborable, labs } from './datos.js';
import { azar, huella, suma, pinza, baja, MIN, HORA, DIA } from './nucleo.js';

export function planInicial(s) {
  const P = s.plan = { dem: [], ruido: [], mps: [], v: 0, congelado: 2, rehace(q) { const z = azar(q.semilla ^ huella('dem')), w0 = Math.floor(q.t / DIA / 7); for (let w = 0; w < 80; w++) { const n = z.n(0, .03), e = z.n(0, 1); if (w >= w0 || !P.dem.length || P.dem.length <= w) { P.dem[w] = Math.round(q.p.coches * labs(w) * (1 + q.p.rampa * w) * (1 + pinza(n, -.06, .06))); P.ruido[w] = e; } } } };
  P.rehace(s); s.uso = usoDiario(s, 0); P.mps = tablaMPS(s);
}
// Lo que se ve hoy de la semana w: firme dos semanas, después el DELFOR se equivoca más cuanto más lejos
export const prevision = (s, w) => { const c = Math.floor(s.t / DIA / 7), k = w - c - 1; return Math.round(s.plan.dem[w] * (k > 0 ? 1 + s.plan.ruido[w] * .012 * k : 1)); };
export function usoDiario(s, w) {
  const c = Math.max(prevision(s, w), 0) / labs(w), sku = {}, pza = {}, bob = {}, comp = {}; for (const b in BOBINAS) bob[b] = 0; for (const k in COMPRAS) comp[k] = 0; for (const p in PIEZAS) pza[p] = 0;
  for (const k of LSKU) { const S = SKUS[k], n = sku[k] = c * S.porCoche; for (const p in S.bom) pza[p] += n * S.bom[p]; for (const q in S.compra) comp[q] += n * S.compra[q]; }
  for (const t in TROQUELES) { const T = TROQUELES[t], p = Object.keys(T.sale)[0]; bob[T.bob] += pza[p] / T.sale[p] * kgGolpe(t) * 1.02; }
  return { coches: c, sku, pza, bob, comp };
}
export function revisaPlan(s) { const w = Math.floor((s.t + 3 * HORA) / DIA / 7); s.uso = usoDiario(s, w); if (s.diaN % 7 < 5 || !s.plan.mps.length) { s.plan.mps = tablaMPS(s); s.plan.v++; } }

const porLlegar = p => p.estado === 'Pedido' || p.estado === 'En camino';
const COMPROMETIDO = [1, 1, .85, .62, .45, .3, .2, .12, .08, .05, .03, .02];
export function tablaMPS(s, n = 10) {
  const w0 = Math.floor((s.t + 3 * HORA) / DIA / 7), out = []; const st = {}, dd = Math.min(5, s.diaN % 7 + (s.t % DIA) / DIA);
  for (const k of LSKU) st[k] = s.nPT[k] + s.nLinea[k] + s.nPint[k] - s.debe[k];
  const inicial = { ...st };
  for (let i = 0; i < n; i++) {
    const w = w0 + i, c = prevision(s, w), fr = i ? 1 : Math.max(0, 1 - dd / labs(w)), f = { w, coches: c, sku: {} };
    for (const k of LSKU) { const S = SKUS[k], dem = c * S.porCoche * fr, obj = c * S.porCoche / labs(w) * (s.p.stockPT + .3), q = Math.max(0, Math.round((dem + (obj - st[k]) * (i ? 1 : .6)) / S.rack) * S.rack), com = c * S.porCoche * fr * COMPROMETIDO[i]; const fin = st[k] + q - dem; f.sku[k] = { dem: Math.round(dem), mps: q, stock: Math.round(fin), com: Math.round(com), atp: Math.round((i ? 0 : inicial[k]) + q - com) }; st[k] = fin; }
    f.rccp = carga(s, f, fr); f.sab = s.sabados.has(w * 7 + 5); out.push(f);
  }
  return out;
}
// Carga frente a capacidad de cada recurso, en horas de una semana
export function carga(s, f, fr = 1) {
  const q = k => f.sku[k].mps, dias = labs(f.w) * fr, tur = (s.p.noche ? 3 : 2) * dias + (s.sabados.has(f.w * 7 + 5) ? 1 : 0), neto = 7.5 * tur, r = {}, v = m => s.maq[m].aj.vel; let g = 0, camb = 0;
  for (const t in TROQUELES) { const T = TROQUELES[t], p = Object.keys(T.sale)[0]; let n = 0; for (const k of LSKU) n += q(k) * (SKUS[k].bom[p] || 0); n /= T.sale[p]; g += n / (T.gpm * s.p.gpm * v('PR1')) / 60; camb += dias / s.p.loteDias; }
  const int = suma(PASOS_CAMBIO.filter(x => x[2]), x => x[1]) * s.p.cambio / 60;
  r.PR1 = { carga: g + camb * int + g * .1, cap: neto * .88 };
  for (const c in CELDAS) { const C = CELDAS[c], S = SKUS[C.sku]; r[c] = { carga: q(C.sku) * (C.carga + C.descarga + C.mig + S.puntos / C.robots * SEG_PUNTO) / 3600 / v(c), cap: neto * .86 }; }
  r.CAT = { carga: suma(LSKU, k => q(k) / SKUS[k].percha) * s.p.pasoCatafo / 3600 / v('CAT'), cap: 8 * tur * .97 };
  for (const l in LINEAS) { const L = LINEAS[l], peor = Math.max(...L.puestos.map(p => suma(p.tareas, t => t[1]))); r[l] = { carga: suma(L.fam, q) * peor / 3600 / v(l), cap: neto * .84 }; }
  for (const k in r) r[k].uso = r[k].cap ? r[k].carga / r[k].cap : 0; return r;
}
// Necesidad de los próximos n días desde hoy
function necesita(s, d0, n, f) { let x = 0; for (let d = d0; d < d0 + n; d++) if (laborable(d)) x += f(usoDiario(s, Math.floor(d / 7))); return x; }
export function mrp(s, adelanto) { // adelanto: en el arranque, pedidos que ya venían de camino
 
  const d = Math.floor(s.t / DIA), r = s.az('mrp'), pend = (f) => suma(s.pedidos, p => porLlegar(p) ? f(p) : 0); s.ultMRP = s.t; const lanza = [];
  const plazo = adelanto || PROVEEDORES.Acero.plazo, quiero = [];
  const cache = {}; const uso = w => cache[w] || (cache[w] = usoDiario(s, w)); const nec = (dias, f) => { let x = 0; for (let e = d; e < d + dias; e++) if (laborable(e)) x += f(uso(Math.floor(e / 7))); return x; };
  for (const b in BOBINAS) {
    let hay = suma(s.bobinas, h => h.ref === b && h.estado === 'libre' ? h.kg : 0) + (s.maq.PR1.bob && s.maq.PR1.bob.ref === b ? s.maq.PR1.bob.kg : 0) + pend(p => p.acero ? p.bobs.filter(x => x === b).length * BOBINAS[b].kg : 0);
    const ss = uso(Math.floor(d / 7)).bob[b] * s.p.ssAcero * (s.fSS || 1), n = nec(plazo + 1, u => u.bob[b]); while (hay < n + ss) { quiero.push({ b, falta: (hay - n) / (uso(Math.floor(d / 7)).bob[b] || 1) }); hay += BOBINAS[b].kg; }
  }
  quiero.sort((a, b) => a.falta - b.falta); let cam = [], kg = 0; const cierra = () => { if (cam.length) lanza.push({ acero: true, prov: 'Acero', bobs: cam, kg }); cam = []; kg = 0; };
  for (const q of quiero) { if (kg + BOBINAS[q.b].kg > 24500) cierra(); cam.push(q.b); kg += BOBINAS[q.b].kg; } if (kg > 14000 || quiero.some(q => q.falta < .5)) cierra();
  for (const c in COMPRAS) { const C = COMPRAS[c], pz = adelanto || C.plazo; if (pz > C.plazo) continue; const hay = s.comp[c].n + pend(p => p.ref === c ? p.palets * C.palet : 0), ss = uso(Math.floor(d / 7)).comp[c] * s.p.ssComp * (s.fSS || 1), n = nec(pz + 1, u => u.comp[c]); if (hay < n + ss) lanza.push({ prov: C.prov, ref: c, palets: C.lote * Math.ceil((n + ss - hay) / (C.lote * C.palet)) }); }
  for (const o of lanza) {
    const V = PROVEEDORES[o.prov], pl = o.acero ? plazo : adelanto || COMPRAS[o.ref].plazo; let dia = d + pl; while (!laborable(dia)) dia++; const prom = dia * DIA + (7 + r.ent(0, 6)) * HORA + r.ent(0, 40) * MIN; let ret = 0; if (r.si(V.tarde / s.p.fiabProv)) ret = Math.max(1, Math.round(r.exp(V.retraso))); let real = dia + ret; while (!laborable(real)) real++;
    const p = { id: `PC-${45000 + (++s.id.ped)}`, ...o, tPed: adelanto ? s.t - 5 * DIA : s.t, prom, t: prom + (real - dia) * DIA, tarde: real > dia, estado: 'Pedido' }; s.pedidos.push(p); if (s.pedidos.length > 160) s.pedidos.shift();
    s.log('ERP', `Pedido ${p.id} a ${V.nombre.toLowerCase()}: ${o.acero ? `${o.bobs.length} bobinas, ${(o.kg / 1000).toFixed(1)} t` : `${o.palets} ${o.palets > 1 ? 'palés' : 'palé'} de ${baja(COMPRAS[o.ref].nombre)}`}`, p.id); const nom = V.nombre, que = o.acero ? `${o.bobs.length} bobinas` : `${o.palets} ${o.palets > 1 ? 'palés' : 'palé'} de ${baja(COMPRAS[o.ref].nombre)}`; s.cad(p.id, p.id, [['erp', 'edi', 'Pedido de compra (ORDERS)', { Pedido: p.id, Proveedor: nom, Material: que, Entrega: `día ${dia + 1}, ${String(Math.floor(prom % DIA / HORA)).padStart(2, '0')}:00` }], ['edi', 'prov', 'Pedido de compra (ORDERS)', { Pedido: p.id, Material: que }]]); vigila(s, p);
  }
  if (!adelanto) s.log('ERP', `MRP nocturno: ${lanza.length} pedidos lanzados`, 'MRP', lanza.length ? 1 : 0);
}
// Dos horas antes, el proveedor avisa de lo que viene en el camión; después, el camión
export function vigila(s, p) { s.en(p.t - 2 * HORA - s.t, () => { if (p.estado !== 'Pedido') return; if (s.t < p.t - 2 * HORA - 1) return vigila(s, p); p.estado = 'En camino'; s.albaran(p); s.en(p.t - s.t, () => { p.estado = 'Llegando'; s.proc(s.camionEntrada(p)); }); }); }

// Proyección de las próximas campañas con el mismo criterio que usa la prensa
export function programaPrensa(s, n = 9, orden = s.plan.orden || []) {
  orden = orden.map(x => ({ ...x })); const bajo = {};
  const m = s.maq.PR1, st = { ...s.nP }, l = []; let t = s.t, act = m.troquel; const int = suma(PASOS_CAMBIO.filter(x => x[2]), x => x[1]) * MIN * s.p.cambio, avanza = seg => { const a = t; while (seg > 0) { const c = s.cal(t); if (!c.ok) { gasta(c.hasta - t, false); t = c.hasta + .1; continue; } const k = Math.min(seg, c.hasta - t); gasta(k, true); t += k + .1; seg -= k; } return [a, t]; };
  const gasta = (k, ab) => { if (!ab) return; for (const p in st) { st[p] -= s.uso.pza[p] * k / (15 * HORA); const d = st[p] / s.uso.pza[p]; if (!bajo[p] || d < bajo[p][0]) bajo[p] = [d, t + k]; if (d < 0 && !bajo[p][2]) bajo[p][2] = t + k; } };
  if (m.quedan > 0) { const T = TROQUELES[act]; const [a, b] = avanza(m.quedan * 60 / (T.gpm * s.p.gpm * m.aj.vel) * 1.12); for (const p in T.sale) st[p] += m.quedan * T.sale[p]; l.push({ t: act, ini: a, fin: b, golpes: m.quedan, curso: true }); }
  for (let v = 0; l.length < n && v < 90; v++) {
    let k = null, cm = 1e9, fijo = orden.shift(); if (fijo) { k = fijo.t; cm = Math.min(...Object.keys(TROQUELES[k].sale).map(p => st[p] / s.uso.pza[p])); } else for (const q in TROQUELES) { if (q === act && m.quedan) { /* puede repetir */ } let c = 1e9; for (const p in TROQUELES[q].sale) c = Math.min(c, st[p] / s.uso.pza[p]); if (c < cm) { cm = c; k = q; } }
    if (cm > .95 && !fijo) { avanza(30 * MIN); continue; } const T = TROQUELES[k], p = Object.keys(T.sale)[0], cont = PIEZAS[p].cont / T.sale[p], g = Math.ceil(s.uso.pza[p] * s.p.loteDias * (fijo?.f || 1) / T.sale[p] / cont) * cont; let ci = null; if (k !== act) ci = avanza(int); const [a, b] = avanza(g * 60 / (T.gpm * s.p.gpm * m.aj.vel) * 1.12); for (const x in T.sale) st[x] += g * T.sale[x]; l.push({ t: k, ini: a, fin: b, cambio: ci, golpes: g, cob: cm, fijo: !!fijo }); act = k;
  }
  l.bajo = bajo; return l;
}
// Explosión MRP por semanas de un material
export function explosion(s, tipo, ref, n = 8) {
  const w0 = Math.floor(s.t / DIA / 7), esB = tipo === 'bob', pl = esB ? PROVEEDORES.Acero.plazo : COMPRAS[ref].plazo, lote = esB ? BOBINAS[ref].kg : COMPRAS[ref].palet * COMPRAS[ref].lote; let st = esB ? suma(s.bobinas, h => h.ref === ref && h.estado === 'libre' ? h.kg : 0) + (s.maq.PR1.bob && s.maq.PR1.bob.ref === ref ? s.maq.PR1.bob.kg : 0) : s.comp[ref].n;
  const hoy = s.diaN % 7, filas = [], ini = st; for (let i = 0; i < n; i++) {
    const u = usoDiario(s, w0 + i), d = esB ? u.bob[ref] : u.comp[ref], bruto = d * (i ? labs(w0 + i) : Math.max(0, labs(w0) - hoy)), ss = d * (esB ? s.p.ssAcero : s.p.ssComp), rec = suma(s.pedidos, p => porLlegar(p) && Math.floor(p.t / DIA / 7) === w0 + i ? (esB ? (p.acero ? p.bobs.filter(x => x === ref).length * lote : 0) : p.ref === ref ? p.palets * COMPRAS[ref].palet : 0) : 0);
    let fin = st + rec - bruto, plan = 0; if (fin < ss && i > Math.floor(pl / 7) - (pl % 7 ? 0 : 1)) { plan = Math.ceil((ss - fin) / lote) * lote; fin += plan; } filas.push({ w: w0 + i, bruto, rec, neto: Math.max(0, bruto + ss - st - rec), plan, fin, ss }); st = fin;
  } return { ini, pl, lote, filas };
}

// ¿Y si...? El mismo máster plan con otra demanda u otros turnos, sin tocar la planta
export function escenario(s, c = {}) {
  const P = Object.create(s), w0 = Math.floor((s.t + 3 * HORA) / DIA / 7); P.p = { ...s.p, ...(c.p || {}) }; P.plan = { ...s.plan, dem: s.plan.dem.map((x, w) => w > w0 && w >= w0 + (c.desde || 1) ? Math.round(x * (c.f || 1)) : x) }; P.sabados = new Set(s.sabados); if (c.sab) for (let i = 0; i < 10; i++) P.sabados.add((w0 + i) * 7 + 5);
  const t = tablaMPS(P), fut = t.slice(1, 7); let peor = null; for (const f of fut) for (const r in f.rccp) if (!peor || f.rccp[r].uso > peor.uso) peor = { r, w: f.w, uso: f.rccp[r].uso }; const cab = Math.floor(P.p.coches * 0 + suma(fut, f => f.coches / labs(f.w)) / fut.length / Math.max(.01, peor.uso)), h = s.p.costeHora, gente = s.gente.filter(p => p.equipo === 'A').length + 4;
  return { t, peor, tope: cab, extra: (c.sab ? gente * 8 * h * 1.5 : 0) + (c.p?.noche && !s.p.noche ? gente * 8 * h * 1.25 * 5 : 0) + (c.p?.agv ? (c.p.agv - s.p.agv) * 45 * 5 : 0) };
}
