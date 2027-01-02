// El cálculo, sin pantalla: lee la red de carreteras, busca rutas, reparte municipios y elige almacenes.
// Funciona igual en el navegador y en node (pruebas en tests/almacen.test.js).
(function (raiz) {
  'use strict';
  const ESCALA = 1000;

  // ---------- Lectura de red.bin ----------
  function lee(buf) {
    const u = new Uint8Array(buf), dv = new DataView(u.buffer, u.byteOffset);
    const nh = dv.getUint32(0, true), txt = new TextDecoder();
    const h = JSON.parse(txt.decode(u.subarray(4, 4 + nh)));
    let p = 4 + nh; const ini = h.t.map(n => { const a = p; p += n; return a; });
    const v = () => { let r = 0, s = 1, b; do { b = u[p++]; r += (b & 127) * s; s *= 128; } while (b > 127); return r; };
    const z = () => { const n = v(); return n & 1 ? -(n + 1) / 2 : n / 2; };
    const N = h.n, E = h.e, M = h.m;
    const x = new Float64Array(N), y = new Float64Array(N);
    p = ini[0];
    for (let i = 0, a = 0, b = 0; i < N; i++) { a += z(); b += z(); x[i] = a / ESCALA; y[i] = b / ESCALA; }
    const ea = new Int32Array(E), eb = new Int32Array(E), min = new Float32Array(E), km = new Float32Array(E), clase = new Uint8Array(E), geo = new Array(E);
    for (let e = 0, a = 0; e < E; e++) {
      a += v(); ea[e] = a; eb[e] = a + v(); min[e] = v() / 10; km[e] = v() / 10;
      const c = v(); clase[e] = c % 5; const n = (c - c % 5) / 5;
      const g = new Float32Array(2 * n + 4); g[0] = x[a]; g[1] = y[a];
      for (let k = 1, gx = Math.round(x[a] * ESCALA), gy = Math.round(y[a] * ESCALA); k <= n; k++) { gx += z(); gy += z(); g[2 * k] = gx / ESCALA; g[2 * k + 1] = gy / ESCALA; }
      g[2 * n + 2] = x[eb[e]]; g[2 * n + 3] = y[eb[e]]; geo[e] = g;
    }
    // Vecinos de cada cruce, en formato compacto
    const gr = new Int32Array(N + 1);
    for (let e = 0; e < E; e++) { gr[ea[e] + 1]++; gr[eb[e] + 1]++; }
    for (let i = 0; i < N; i++) gr[i + 1] += gr[i];
    const pos = gr.slice(), ve = new Int32Array(2 * E);
    for (let e = 0; e < E; e++) { ve[pos[ea[e]]++] = e; ve[pos[eb[e]]++] = e; }
    const nombres = txt.decode(u.subarray(ini[2], ini[2] + h.t[2])).split('\n');
    const nodo = new Int32Array(M), pob = new Int32Array(M), prov = new Uint8Array(M), kmL = new Float32Array(M), mx = new Float32Array(M), my = new Float32Array(M);
    p = ini[1];
    for (let i = 0, a = 0; i < M; i++) {
      a += v(); nodo[i] = a; pob[i] = v(); prov[i] = v(); kmL[i] = v() / 10;
      mx[i] = x[a] + z() / ESCALA; my[i] = y[a] + z() / ESCALA;
    }
    const lineas = k => { p = ini[k]; const n = v(), R = []; for (let i = 0; i < n; i++) { const m = v(), g = new Float32Array(2 * m); let a = 0, b = 0; for (let j = 0; j < m; j++) { a += z(); b += z(); g[2 * j] = a / ESCALA; g[2 * j + 1] = b / ESCALA; } R.push(g); } return R; };
    return { N, E, M, x, y, ea, eb, min, km, clase, geo, gr, ve, mun: { nombre: nombres, nodo, pob, prov, kmL, x: mx, y: my }, costa: lineas(3), provincias: lineas(4), vecinos: lineas(5), cand: h.cand };
  }

  // Canarias, Ceuta y Melilla, Baleares: fuera de la península
  const fuera = pr => pr === 7 || pr === 35 || pr === 38 || pr === 51 || pr === 52;

  // ---------- Camino más corto desde un municipio a todos ----------
  // Devuelve por cruce: minutos al volante, minutos en barco, km y tramo por el que se llega.
  // `orden` es el de llegada: hay tramos de 0 minutos y el tiempo solo no basta para saber quién va antes.
  function arbol(r, mun, cortados) {
    const { N, gr, ve, ea, eb, min, km, clase } = r;
    const T = new Float64Array(N).fill(Infinity), mar = new Float32Array(N), K = new Float32Array(N), por = new Int32Array(N).fill(-1), orden = new Int32Array(N), listo = new Uint8Array(N); let hechos = 0;
    const o = r.mun.nodo[mun]; T[o] = r.mun.kmL[mun] * 1.5; K[o] = r.mun.kmL[mun];
    let hn = [o], hk = [T[o]], n = 1;
    while (n) {
      const u = hn[0], ku = hk[0]; n--;
      if (n) {
        const ln = hn[n], lk = hk[n]; let i = 0;
        for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (hk[c] >= lk) break; hn[i] = hn[c]; hk[i] = hk[c]; i = c; }
        hn[i] = ln; hk[i] = lk;
      }
      if (ku > T[u] || listo[u]) continue; listo[u] = 1; orden[hechos++] = u;
      for (let q = gr[u]; q < gr[u + 1]; q++) {
        const e = ve[q]; if (cortados && cortados[e]) continue;
        const w = ea[e] === u ? eb[e] : ea[e], t = ku + min[e];
        if (t < T[w]) {
          T[w] = t; por[w] = e; K[w] = K[u] + km[e]; mar[w] = mar[u] + (clase[e] === 4 ? min[e] : 0);
          let i = n++; for (; i;) { const f = (i - 1) >> 1; if (hk[f] <= t) break; hn[i] = hn[f]; hk[i] = hk[f]; i = f; } hn[i] = w; hk[i] = t;
        }
      }
    }
    return { mun, T, mar, K, por, orden: orden.subarray(0, hechos) };
  }

  // Horas de reloj de un camión con un conductor (Reglamento CE 561/2006):
  // 45 minutos de pausa cada 4,5 h al volante y 11 h de descanso cada 9 h.
  function reloj(volante, mar) {
    if (!(volante < Infinity)) return Infinity;
    const h = volante / 60, dias = Math.max(0, Math.ceil(h / 9 - 1e-9) - 1), resto = h - 9 * dias;
    return h + dias * 11.75 + (resto > 4.5 ? .75 : 0) + mar / 60;
  }

  // Columna de un almacén: horas y km hasta cada municipio. Los últimos km, por carretera local a 40 km/h.
  function columna(r, a) {
    const { M } = r, { nodo, kmL } = r.mun, h = new Float32Array(M), km = new Float32Array(M);
    for (let i = 0; i < M; i++) {
      const n = nodo[i], mar = a.mar[n]; h[i] = reloj(a.T[n] - mar + kmL[i] * 1.5, mar); km[i] = a.T[n] < Infinity ? a.K[n] + kmL[i] : Infinity;
    }
    h[a.mun] = Math.min(h[a.mun], .3); km[a.mun] = 8;
    return { mun: a.mun, h, km };
  }

  // ---------- Costes ----------
  // Renta de nave en €/m² y mes, por provincia. Ver «fuente» en la página.
  const RENTA = { 28: 7.15, 8: 9.25, 48: 6.75, 46: 5.65 };
  const RENTA_RESTO = 4.5;
  const renta = pr => RENTA[pr] || RENTA_RESTO;

  // Reparte las toneladas del año según población
  function demanda(r, P) {
    const d = new Float64Array(r.M); let s = 0;
    if (P.clientes) { d.set(P.clientes); return d; }
    for (let i = 0; i < r.M; i++) if (P.islas || !fuera(r.mun.prov[i])) { d[i] = r.mun.pob[i]; s += d[i]; }
    for (let i = 0; i < r.M; i++) d[i] *= P.toneladas / s;
    return d;
  }
  // €/t de traer el producto hasta el almacén, desde los orígenes a partes iguales, más la nave que ocupa cada tonelada
  const m2Tonelada = P => 1 / P.rotacion * P.m2;
  const entrada = (P, r, colsOrigen, mun) => colsOrigen.reduce((s, c) => s + c.km[mun], 0) / colsOrigen.length * P.eurKm / P.cargaEntrada;
  const nave = (P, r, mun) => renta(r.mun.prov[mun]) * 12 * P.renta * m2Tonelada(P);
  // Existencias de seguridad: crecen con la raíz del número de almacenes
  const stock = (P, n) => P.toneladas / 365 * P.diasStock * Math.sqrt(n) * P.valor * 1000 * P.tasa;
  const limite = P => P.plazo - P.preparacion;

  // Cuentas de una red concreta: qué almacén sirve a cada municipio y qué cuesta
  function evalua(r, P, cols, origen, dem) {
    const W = P.clientes || r.mun.pob, n = cols.length, lim = limite(P), ent = cols.map(c => entrada(P, r, origen, c.mun)), nv = cols.map(c => nave(P, r, c.mun));
    const de = new Int16Array(r.M).fill(-1), t = new Float64Array(n), gente = new Float64Array(n);
    let salida = 0, traer = 0, alquiler = 0, dentro = 0, total = 0, horas = 0, sin = 0;
    for (let i = 0; i < r.M; i++) {
      if (!dem[i]) continue;
      let b = -1, cb = Infinity, llega = false;
      for (let j = 0; j < n; j++) {
        const c = cols[j].km[i] * P.eurKm / P.cargaSalida + ent[j] + nv[j], ok = cols[j].h[i] <= lim;
        if ((ok && !llega) || (ok === llega && c < cb)) { b = j; cb = c; llega = ok; }
      }
      if (b < 0 || cb === Infinity) { sin += W[i]; total += W[i]; continue; }
      de[i] = b; t[b] += dem[i]; gente[b] += W[i]; total += W[i];
      salida += dem[i] * cols[b].km[i] * P.eurKm / P.cargaSalida; traer += dem[i] * ent[b]; alquiler += dem[i] * nv[b];
      horas += W[i] * cols[b].h[i]; if (llega) dentro += W[i];
    }
    const fijo = n * P.fijo + alquiler, st = stock(P, n);
    return { n, de, t, gente, salida, entrada: traer, fijo, stock: st, total: salida + traer + fijo + st, cubre: dentro / total, horas: horas / (total - sin || 1), sin };
  }

  // ---------- Búsqueda ----------
  // Por municipio y candidato, €/año. Fuera de plazo se suma un castigo por tonelada.
  // El reparto elige primero a quien llega a tiempo, por eso el castigo base nunca es cero.
  function matriz(r, P, cols, origen, dem, castigo) {
    const J = cols.length, I = []; for (let i = 0; i < r.M; i++) if (dem[i]) I.push(i);
    const C = new Float64Array(I.length * J), lim = limite(P);
    for (let j = 0; j < J; j++) {
      const c = cols[j], b = entrada(P, r, origen, c.mun) + nave(P, r, c.mun), k = P.eurKm / P.cargaSalida;
      for (let q = 0; q < I.length; q++) { const i = I[q]; C[q * J + j] = dem[i] * ((c.km[i] < Infinity ? c.km[i] * k : 1e5) + b + (c.h[i] <= lim ? 0 : castigo)); }
    }
    return { C, J, n: I.length };
  }
  // Añadir el que más ahorra y luego cambiar uno por otro mientras mejore
  // (intercambio rápido de Whitaker, 1983, para el problema de la p-mediana).
  // Con dos almacenes se prueban todas las parejas, que son pocas.
  function parejas(m) {
    const { C, J, n } = m; let b = Infinity, S = [0, 1]; const t = new Float64Array(J);
    for (let a = 0; a < J; a++) {
      t.fill(0);
      for (let i = 0; i < n; i++) { const o = i * J, x = C[o + a]; for (let j = a + 1; j < J; j++) { const c = C[o + j]; t[j] += c < x ? c : x; } }
      for (let j = a + 1; j < J; j++) if (t[j] < b) { b = t[j]; S = [a, j]; }
    }
    return { S, coste: b };
  }
  function busca(m, p, inicio) {
    if (p === 2) return parejas(m);
    const { C, J, n } = m, S = (inicio || []).slice(0, p), en = new Uint8Array(J); S.forEach(j => { en[j] = 1; });
    const c1 = new Float64Array(n), c2 = new Float64Array(n), a1 = new Int16Array(n);
    const asigna = () => { let s = 0; for (let i = 0; i < n; i++) { let x = Infinity, y = Infinity, a = -1; for (let k = 0; k < S.length; k++) { const c = C[i * J + S[k]]; if (c < x) { y = x; x = c; a = k; } else if (c < y) y = c; } c1[i] = x; c2[i] = y; a1[i] = a; s += x; } return s; };
    let coste = asigna();
    while (S.length < p) {
      const g = new Float64Array(J);
      for (let i = 0; i < n; i++) { const x = S.length ? c1[i] : 1e15, o = i * J; for (let j = 0; j < J; j++) { const c = C[o + j]; if (c < x) g[j] += x - c; } }
      let b = -1; for (let j = 0; j < J; j++) if (!en[j] && (b < 0 || g[j] > g[b])) b = j;
      S.push(b); en[b] = 1; coste = asigna();
    }
    const gana = new Float64Array(J), pierde = new Float64Array(J * p);
    for (let v = 0; v < 60; v++) {
      gana.fill(0); pierde.fill(0);
      for (let i = 0; i < n; i++) {
        const o = i * J, x = c1[i], y = c2[i], k = a1[i] * J;
        for (let j = 0; j < J; j++) { const c = C[o + j]; if (c < x) gana[j] += x - c; else pierde[k + j] += (c < y ? c : y) - x; }
      }
      let mejor = -1e-6 * Math.abs(coste), bj = -1, bk = -1;
      for (let j = 0; j < J; j++) if (!en[j]) for (let k = 0; k < p; k++) { const d = pierde[k * J + j] - gana[j]; if (d < mejor) { mejor = d; bj = j; bk = k; } }
      if (bj < 0) break;
      en[S[bk]] = 0; en[bj] = 1; S[bk] = bj; coste = asigna();
    }
    return { S, coste };
  }

  // Retoque final con las cuentas de verdad: prueba a mover cada almacén a cualquier otro sitio.
  function pule(r, P, cols, origen, dem, b) {
    for (let v = 0; v < 6; v++) {
      let m = null;
      for (let k = 0; k < b.S.length; k++) for (let j = 0; j < cols.length; j++) {
        if (b.S.includes(j)) continue;
        const S = b.S.slice(); S[k] = j; const e = evalua(r, P, S.map(q => cols[q]), origen, dem);
        if (e.cubre >= P.servicio && e.total < (m || b).e.total - 1) m = { S, e, ok: true };
      }
      if (!m) break; b = m;
    }
    return b;
  }

  // La red más barata con p almacenes que cumple el servicio pedido. Si no se puede, la que más cubre.
  const CASTIGOS = [0, 15, 40, 100, 250, 700, 2500, 20000];
  function mejorCon(r, P, cols, origen, dem, p, memo, antes, rapido) {
    const M = memo || {}; let ult = null;
    for (const c of CASTIGOS) {
      const m = M[c] || (M[c] = matriz(r, P, cols, origen, dem, c));
      const vistos = {}; let b = null;
      for (const ini of p < 3 ? [[]] : [[], antes || [], (antes || []).slice(1), ult ? ult.S : []]) {
        const k = ini.join(); if (vistos[k]) continue; vistos[k] = 1;
        const s = busca(m, p, ini), e = evalua(r, P, s.S.map(j => cols[j]), origen, dem), ok = e.cubre >= P.servicio;
        if (!b || (ok && !b.ok) || (ok === b.ok && (ok ? e.total < b.e.total : e.cubre > b.e.cubre))) b = { S: s.S, e, ok };
      }
      if (b.ok) return !rapido && p > 1 && p < 6 ? pule(r, P, cols, origen, dem, b) : b;
      if (!ult || b.e.cubre > ult.e.cubre) ult = b;
    }
    return ult;
  }

  // ---------- Clientes propios ----------
  const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  // Índice de nombres: oficial, cada mitad de los bilingües y el artículo delante. Si se repite, gana el más poblado.
  function indice(r) {
    const m = new Map(), pon = (k, i) => { if (k && (!m.has(k) || r.mun.pob[m.get(k)] < r.mun.pob[i])) m.set(k, i); };
    r.mun.nombre.forEach((n, i) => [n].concat(n.split(/[/-]/).length > 1 ? n.split('/').concat(n.split('-')) : []).forEach(x => pon(llano(x), i)));
    for (const [a, b] of [['la coruna', 'a coruna'], ['gerona', 'girona'], ['lerida', 'lleida'], ['orense', 'ourense'], ['ibiza', 'eivissa'], ['mahon', 'mao'], ['palma de mallorca', 'palma'], ['las palmas', 'las palmas de gran canaria'], ['tenerife', 'santa cruz de tenerife'], ['hospitalet de llobregat', 'l hospitalet de llobregat'], ['san sebastian', 'donostia'], ['vitoria', 'vitoria gasteiz']]) if (m.has(b)) m.set(a, m.get(b));
    return m;
  }
  // «1.250,5», «1250.5», «1.250»: el último separador es decimal salvo que le sigan tres cifras justas
  function cifra(t) {
    const a = t.lastIndexOf('.'), b = t.lastIndexOf(','), p = Math.max(a, b); if (p < 0) return +t;
    const otro = a >= 0 && b >= 0, rep = t.split(t[p]).length > 2, miles = !otro && (rep || t.length - p - 1 === 3);
    return miles ? +t.replace(/[.,]/g, '') : +(t.slice(0, p).replace(/[.,]/g, '') + '.' + t.slice(p + 1));
  }
  // Una línea por cliente: municipio y toneladas al año. Vale pegar dos columnas de una hoja de cálculo.
  function leeClientes(r, texto, ind) {
    const t = new Float64Array(r.M), fallan = []; let n = 0, total = 0;
    texto.split(/\r?\n/).forEach((l, q) => {
      l = l.trim(); if (!l) return; const m = l.match(/^"?(.*?)"?\s*[;\t,:|]?\s*"?(\d[\d.,]*)"?\s*(?:t|tn|toneladas|tonnes)?\.?$/i);
      if (!m) { if (q) fallan.push(l); return; }
      const i = ind.get(llano(m[1])), v = cifra(m[2].replace(/[.,]$/, '')); if (i === undefined || !(v > 0)) { fallan.push(m[1].trim() || l); return; }
      t[i] += v; total += v; n++;
    });
    return { t, n, total, fallan, islas: t.some((v, i) => v && fuera(r.mun.prov[i])) };
  }

  // Con la red que ya hay: el sitio que más conviene abrir y el que más conviene cerrar
  function siguiente(r, P, mias, cands, origen, dem) {
    const e0 = evalua(r, P, mias, origen, dem), mejora = (e, m) => { const a = e.cubre >= P.servicio, b = m.cubre >= P.servicio; return a !== b ? a : a ? e.total < m.total : e.cubre > m.cubre + 1e-9; };
    let abre = null, cierra = null;
    for (const c of cands) { if (mias.some(x => x.mun === c.mun)) continue; const e = evalua(r, P, mias.concat(c), origen, dem); if (!abre || mejora(e, abre.e)) abre = { c, e }; }
    if (mias.length > 1) mias.forEach((c, i) => { const e = evalua(r, P, mias.filter((_, j) => j !== i), origen, dem); if (!cierra || mejora(e, cierra.e)) cierra = { i, e }; });
    return { abre: abre && mejora(abre.e, e0) ? abre : null, cierra: cierra && mejora(cierra.e, e0) ? cierra : null };
  }
  // Transporte entre €/km: los km de camión del año
  const kmCamion = (P, e) => (e.salida + e.entrada) / P.eurKm;

  const api = { llano, indice, leeClientes, siguiente, kmCamion, lee, arbol, reloj, columna, demanda, evalua, matriz, busca, mejorCon, entrada, nave, stock, limite, renta, fuera, RENTA, RENTA_RESTO };
  if (typeof module !== 'undefined') module.exports = api; else raiz.MOTOR = api;
})(typeof self !== 'undefined' ? self : this);
