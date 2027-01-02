// La página: junta el cálculo, el mapa y los mandos.
(async function () {
  'use strict';
  const $ = s => document.getElementById(s), M = MOTOR, S = SUPUESTOS, en = () => IDIOMA.cual() === 'en', T = (a, b) => en() ? b : a;
  const num = (v, d = 0) => v.toLocaleString(en() ? 'en-GB' : 'es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
  const eur = v => { const a = Math.abs(v); return a >= 1e6 ? T(`${num(v / 1e6, a < 1e7 ? 2 : 1)} M€`, `€${num(v / 1e6, a < 1e7 ? 2 : 1)}M`) : T(`${num(Math.round(v / 1e3) * 1e3)} €`, `€${num(Math.round(v / 1e3) * 1e3)}`); };
  const pc = (v, d = 0) => T(`${num(v * 100, d)} %`, `${num(v * 100, d)}%`);
  // Un porcentaje que no llega a 100 no se redondea hasta 100
  const pcb = v => pc(v < 1 ? Math.min(v, v > .995 ? .999 : .99) : 1, v < 1 && v > .99 ? 1 : 0);
  const horas = h => h < 1 ? T(`${Math.max(5, Math.round(h * 12) * 5)} min`, `${Math.max(5, Math.round(h * 12) * 5)} min`) : T(`${num(h, h < 10 ? 1 : 0)} h`, `${num(h, h < 10 ? 1 : 0)} h`);
  const lista = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + T(/^(i|hi[^e])/i.test(L.at(-1)) ? ' e ' : ' y ', ' and ') + L.at(-1);
  const respira = () => new Promise(ok => setTimeout(ok)), CALMA = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Nombres cortos: «Alacant/Alicante» es largo para el mapa
  const CASTELLANO = { 'Castelló de la Plana/Castellón de la Plana': 'Castellón', 'Alacant/Alicante': 'Alicante', 'Elx/Elche': 'Elche', 'Donostia/San Sebastián': 'San Sebastián', 'Pamplona/Iruña': 'Pamplona', 'Sagunt/Sagunto': 'Sagunto', 'València': 'Valencia', 'Eivissa': 'Ibiza', 'Maó': 'Mahón', 'Vitoria-Gasteiz': 'Vitoria', 'Las Palmas de Gran Canaria': 'Las Palmas', 'Santa Cruz de Tenerife': 'Santa Cruz de Tenerife' };

  async function datos() {
    let b;
    if (window.RED_B64) b = Uint8Array.from(atob(window.RED_B64), x => x.charCodeAt(0)); else { const q = await fetch('red.bin.gz'); if (!q.ok) throw Error(q.status); b = new Uint8Array(await q.arrayBuffer()); }
    if (b[0] === 0x1f && b[1] === 0x8b) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    return M.lee(b);
  }
  let r;
  try { r = await datos(); } catch (e) { console.error(e); $('carga').textContent = T('No se ha podido cargar el mapa. Recarga la página; si sigue igual, actualiza el navegador.', 'The map could not load. Reload the page; if that does not help, update your browser.'); return; }
  const nom = i => CASTELLANO[r.mun.nombre[i]] || r.mun.nombre[i], id = n => r.mun.nombre.indexOf(n);
  const ORIGENES = ['València', 'Barcelona', 'Algeciras', 'Bilbao', 'Vigo', 'Madrid', 'Zaragoza'].map(id), PARTIDA = ORIGENES.slice(0, 3);
  const ALM = [], arb = new Map(), colu = new Map();
  const arbol = m => { if (!arb.has(m)) arb.set(m, M.arbol(r, m)); return arb.get(m); };
  const col = m => { if (!colu.has(m)) colu.set(m, M.columna(r, arbol(m))); return colu.get(m); };
  const mapa = creaMapa($('mapa'), r, tocar);
  for (let i = 0; i < r.cand.length; i++) { ALM.push(col(r.cand[i])); if (i % 4 === 0) { $('avance').value = i / r.cand.length; await respira(); } }

  let sector = 'comida', P = S.parte(sector), orig = PARTIDA.slice(), modo = 'mejor', vista = 0, curva = [], N = 0, mejorN = 0, mia = [], corte = null, cols = [], ev = null, dem, ruta = null, ficha = -1, vez = 0, dia = null, fut = null;
  const IND = M.indice(r); let cli = null;
  const PRUEBAS = { casos: 44, peor: .8 };

  // ---------- Cálculo ----------
  async function calcula() {
    const yo = ++vez; paraDia(); ruta = null; ficha = -1; fut = null; $('futuros').textContent = ''; if (corte) { corte = null; if (modo === 'corte') modo = 'mejor'; }
    if (cli) { P.clientes = cli.t; P.toneladas = cli.total; } else delete P.clientes; dem = M.demanda(r, P); const o = orig.map(col), memo = {}, L = []; let antes = [];
    for (let n = 1; n <= 10; n++) { const b = M.mejorCon(r, P, ALM, o, dem, n, memo, antes); antes = b.S; L.push(b); await respira(); if (yo !== vez) return; }
    curva = L; const ok = L.filter(b => b.ok), q = ok.length ? ok.reduce((a, b) => b.e.total < a.e.total ? b : a) : L.reduce((a, b) => b.e.cubre > a.e.cubre + .001 ? b : a);
    mejorN = q.S.length; N = mejorN; $('carga').hidden = true; red();
  }
  const mejor = n => curva[n - 1];
  // Colores: dos zonas vecinas nunca llevan el mismo
  function colorea(mun) {
    const n = mun.length, d = (a, b) => Math.hypot((r.mun.x[a] - r.mun.x[b]) * .77, r.mun.y[a] - r.mun.y[b]), o = mun.map((_, i) => i).sort((a, b) => mun[a] - mun[b]), c = Array(n).fill(0);
    o.forEach((i, v) => { let b = 0, bd = -1; for (let q = 1; q <= 5; q++) { const m = Math.min(...o.slice(0, v).filter(j => c[j] === q).map(j => d(mun[i], mun[j])), 1e3 - q); if (m > bd) { bd = m; b = q; } } c[i] = b; });
    return c.map(q => 's' + q);
  }
  function red() {
    const muns = modo === 'mia' ? mia : mejor(N).S.map(j => ALM[j].mun); paraDia(true);
    // De más a menos gente servida
    let ar = muns.map(arbol); cols = muns.map(col);
    if (corte) { const cu = cortados(corte); ar = muns.map(m => M.arbol(r, m, cu)); cols = ar.map(a => M.columna(r, a)); }
    const o = corte ? orig.map(m => M.columna(r, M.arbol(r, m, cortados(corte)))) : orig.map(col);
    ev = muns.length ? M.evalua(r, P, cols, o, dem) : null;
    if (ev && modo !== 'mia') { const q = muns.map((_, i) => i).sort((a, b) => ev.gente[b] - ev.gente[a]); cols = q.map(i => cols[i]); ar = q.map(i => ar[i]); ev = M.evalua(r, P, cols, o, dem); }
    red.ar = ar; pinta();
  }
  function cortados(p) {
    const u = new Uint8Array(r.E), R2 = 49;
    for (let e = 0; e < r.E; e++) { if (r.clase[e] === 4) continue; const g = r.geo[e]; for (let i = 0; i < g.length - 2; i += 2) { const ax = (g[i] - p[0]) * 85, ay = (g[i + 1] - p[1]) * 111, bx = (g[i + 2] - p[0]) * 85, by = (g[i + 3] - p[1]) * 111, dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))); if ((ax + t * dx) ** 2 + (ay + t * dy) ** 2 < R2) { u[e] = 1; break; } } }
    return u;
  }
  // Toneladas que pasan por cada tramo, sumando desde los municipios hacia el almacén
  function flujos() {
    const tot = P.toneladas * (ev ? 1 : 0); red.tramos = [];
    return cols.map((c, a) => {
      const t = red.ar[a], f = new Float64Array(r.N); for (let i = 0; i < r.M; i++) if (ev.de[i] === a) f[r.mun.nodo[i]] += dem[i];
      const B = [[], [], [], [], [], []], sube = [];
      for (let v = t.orden.length - 1; v >= 0; v--) { const n = t.orden[v], e = t.por[n]; if (e < 0 || !f[n]) continue; const p = r.ea[e] === n ? r.eb[e] : r.ea[e]; f[p] += f[n]; const q = f[n] / tot; if (q < .00006) continue; const w = Math.sqrt(q); B[Math.min(5, Math.floor(w * 16))].push(r.geo[e]); if (q > .0006) sube.push([t.T[p], t.T[n], p, e, w, t.mar[n]]); }
      red.tramos.push(sube);
      return B.map((g, i) => ({ p: mapa.camino(g), w: [.5, 1.3, 2.3, 3.5, 4.8, 6.4][i] * ($('mapa').clientWidth < 600 ? .72 : 1) })).filter((_, i) => B[i].length);
    });
  }
  const BANDAS = [2, 4, 6];
  function estado() {
    const tono = new Uint8Array(r.M).fill(255), llega = new Float32Array(r.M).fill(1e9); if (!ev) return { alm: [], tono, paleta: [], flujo: [] };
    const c = colorea(cols.map(c => c.mun)), lim = M.limite(P);
    for (let i = 0; i < r.M; i++) { const a = ev.de[i]; if (a < 0) { if (dem[i]) tono[i] = vista ? 4 : 255; continue; } const h = cols[a].h[i]; llega[i] = h; tono[i] = vista ? h > lim ? 4 : h <= 2 ? 0 : h <= 4 ? 1 : h <= 6 ? 2 : 3 : a; }
    const radio = cli ? Float32Array.from(cli.t, v => v ? .035 + Math.sqrt(v / cli.total) * .22 : 0) : null;
    return { radio, alm: cols.map((q, i) => ({ mun: q.mun, color: c[i], nombre: nom(q.mun) })), tono, llega, vista, paleta: vista ? ['b1', 'b2', 'b3', 'b4', 'tarde'] : c, flujo: flujos(), corte, ruta };
  }
  let E = null;

  // ---------- Textos y mandos ----------
  const seg = (caja, L, cual, al) => { caja.replaceChildren(...L.map(([v, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', v === cual); b.onclick = () => al(v); return b; })); };
  const tiempo = P0 => T(`${P0} horas`, `${P0} hours`);
  function pinta() {
    const teclado = document.activeElement && document.activeElement.closest('.seg,.grafico,.fichas'), cual = teclado && [...teclado.children].indexOf(document.activeElement);
    E = estado(); mapa.pon(E); const e = ev, n = cols.length, fal = e && e.cubre < P.servicio;
    seg($('sector'), Object.entries(S.SECTORES).map(([k, v]) => [k, T(v.es, v.en)]), sector, k => { sector = k; const q = { islas: P.islas, plazo: P.plazo, preparacion: P.preparacion, servicio: P.servicio }; P = Object.assign(S.parte(k), q); calcula(); });
    seg($('plazo'), [12, 24, 48].map(h => [h, T(`${h} horas`, `${h} hours`)]), P.plazo, h => { P.plazo = h; P.preparacion = h === 12 ? 8 : 14; calcula(); });
    seg($('vista'), [[0, T('Quién sirve a quién', 'Who serves whom')], [1, T('Cuánto tarda', 'How long it takes')]], vista, v => { vista = v; ruta = null; pinta(); });
    seg($('modo'), [['mejor', T('La mejor red', 'Best network')], ['mia', T('Ponlos tú', 'Place them yourself')], ['corte', T('Cortar una carretera', 'Close a road')]], modo, ponModo);
    $('play').textContent = dia ? T('Parar', 'Stop') : T('Ver salir los camiones', 'Watch the trucks leave');
    $('play').disabled = !e;
    if (!e) { $('cifra').textContent = '…'; $('titular').textContent = T('Toca el mapa para poner tu primer almacén', 'Tap the map to place your first warehouse'); $('detalle').textContent = ''; }
    else {
      const A = cols.map(c => nom(c.mun)); $('cifra').textContent = eur(e.total) + T(' al año', ' a year');
      $('titular').textContent = n === 1 ? T(`Un almacén en ${A[0]}`, `One warehouse in ${A[0]}`) : T(`${n} almacenes: ${lista(A)}`, `${n} warehouses: ${lista(A)}`);
      const quien = cli ? T('de lo que vendes', 'of what you sell') : P.islas ? T('de la gente', 'of people') : T('de la gente de la península', 'of people on the mainland');
      $('detalle').textContent = T(`Entrega en ${P.plazo} horas al ${pcb(e.cubre)} ${quien}.`, `Delivers within ${P.plazo} hours to ${pcb(e.cubre)} ${quien}.`) + (fal ? T(` No llega al ${pc(P.servicio)} que pides.`, ` That misses your ${pc(P.servicio)} target.`) : '') + (modo === 'mejor' && N === mejorN && !fal ? ' ' + razon() : '') + (e.sin ? cli ? T(` ${num(e.sin)} t se quedan sin ruta.`, ` ${num(e.sin)} t have no route.`) : T(` ${num(e.sin)} personas se quedan sin ruta.`, ` ${num(e.sin)} people have no route.`) : '');
    }
    $('ayuda').textContent = { mejor: T('Toca cualquier pueblo para ver quién lo sirve y por dónde va el camión.', 'Tap any town to see who serves it and which way the truck goes.'), mia: T('Toca el mapa para añadir un almacén. Toca uno puesto para quitarlo.', 'Tap the map to add a warehouse. Tap an existing one to remove it.'), corte: T('Toca un punto del mapa: se cierran todas las carreteras en 7 km a la redonda. O prueba uno de estos pasos.', 'Tap a point on the map: every road within 7 km closes. Or try one of these passes.') }[modo];
    $('puertos').hidden = modo !== 'corte'; $('puertos').replaceChildren(...[['Despeñaperros', -3.508, 38.385], ['Somosierra', -3.585, 41.135], ['Huerna', -5.83, 42.97], ['Monegros', -.25, 41.50]].map(([t, x, y]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { corte = [x, y]; ruta = null; red(); }; return b; }));
    compara(); aconseja(); extra(); lee(); grafico(); leyenda(); pintaFicha(); pintaFuturos();
    $('lista').replaceChildren(...(e ? cols.map((c, i) => { const l = document.createElement('li'); l.innerHTML = `<span class="n" style="background:var(--tinta);color:var(--fondo);box-shadow:0 0 0 3px var(--${E.alm[i].color})">${i + 1}</span><b></b>${modo === 'mia' ? '<button type="button"></button>' : '<span class="num"></span>'}<small></small>`; l.children[1].textContent = nom(c.mun); l.lastChild.textContent = cli ? T(`${num(e.t[i])} t al año`, `${num(e.t[i])} t a year`) : T(`${num(e.gente[i] / 1e6, 1)} millones de personas · ${num(e.t[i])} t al año`, `${num(e.gente[i] / 1e6, 1)} million people · ${num(e.t[i])} t a year`); if (modo === 'mia') { const b = l.children[2]; b.textContent = T('Quitar', 'Remove'); b.onclick = () => { mia.splice(i, 1); red(); }; } else l.children[2].textContent = pc(e.gente[i] / e.gente.reduce((a, b) => a + b, 0)); return l; }) : []));
    $('exacto').textContent = T(`En ${PRUEBAS.casos} casos de hasta cuatro almacenes probé todas las combinaciones posibles. La red del mapa nunca costó más de un ${num(PRUEBAS.peor, 1)} % por encima de la mejor.`, `In ${PRUEBAS.casos} cases with up to four warehouses I tried every possible combination. The map’s network never cost more than ${num(PRUEBAS.peor, 1)}% above the best one.`);
    document.title = T('¿Dónde pongo el almacén?', 'Where do I put the warehouse?');
    if (teclado && cual >= 0 && teclado.children[cual]) teclado.children[cual].focus();
  }
  function razon() {
    const a = curva[N - 2], b = curva[N], R = [];
    if (a && a.ok && a.e.total < ev.total * 1.01) R.push(T(`Con uno menos casi empata: ${eur(a.e.total - ev.total)} más al año`, `One fewer is nearly a tie: ${eur(a.e.total - ev.total)} more a year`));
    else if (a) R.push(a.ok ? T(`Con uno menos costaría ${eur(a.e.total - ev.total)} más al año`, `One fewer would cost ${eur(a.e.total - ev.total)} more a year`) : T(`Con uno menos solo llegaría a tiempo al ${pcb(a.e.cubre)}`, `One fewer would only reach ${pcb(a.e.cubre)} on time`));
    if (b && b.e.total > ev.total) R.push(R.length ? T(`con uno más, ${eur(b.e.total - ev.total)} más`, `one more, ${eur(b.e.total - ev.total)} extra`) : T(`Con uno más costaría ${eur(b.e.total - ev.total)} más al año`, `One more would cost ${eur(b.e.total - ev.total)} extra a year`));
    return R.length ? R.join(T(' y ', ' and ')) + '.' : '';
  }
  function compara() {
    const c = $('comparado'); c.textContent = ''; if (!ev) return;
    if (modo === 'mia') {
      const n = cols.length, b = curva[n - 1], m = mejor(mejorN), d = b ? ev.total - b.e.total : 0, cumple = ev.cubre >= P.servicio;
      if (!b) { c.textContent = T('Con más de diez almacenes ya no comparo.', 'I stop comparing beyond ten warehouses.'); return; }
      const mismo = T(n === 1 ? 'un almacén' : `${n} almacenes`, n === 1 ? 'one warehouse' : `${n} warehouses`);
      if (b.ok && !cumple) c.textContent = T(`Tu red no cumple el plazo. Con ${mismo} se puede: ${lista(b.S.map(j => nom(ALM[j].mun)))}.`, `Your network misses the promise. ${mismo[0].toUpperCase() + mismo.slice(1)} can do it: ${lista(b.S.map(j => nom(ALM[j].mun)))}.`);
      else if (!b.ok) c.textContent = T(`Con ${mismo} nadie cumple el ${pc(P.servicio)}. Lo máximo es el ${pcb(Math.max(b.e.cubre, ev.cubre))}.`, `No network with ${mismo} reaches ${pc(P.servicio)}. The most is ${pcb(Math.max(b.e.cubre, ev.cubre))}.`);
      else if (d < b.e.total * .002) c.textContent = d < -1000 ? T(`Has ganado al ordenador por ${eur(-d)} al año.`, `You beat the computer by ${eur(-d)} a year.`) : T(`Has clavado la mejor red con ${mismo}.`, `You nailed the best network with ${mismo}.`);
      else c.textContent = T(`Cuesta ${eur(d)} más al año que la mejor red con ${mismo}: ${lista(b.S.map(j => nom(ALM[j].mun)))}.`, `That costs ${eur(d)} more a year than the best network with ${mismo}: ${lista(b.S.map(j => nom(ALM[j].mun)))}.`);
      if (b.ok && n !== mejorN && m.ok) c.append(T(` La más barata de todas lleva ${mejorN}.`, ` The cheapest of all has ${mejorN}.`));
    } else if (modo === 'corte' && corte) {
      const b = mejor(N).e, d = ev.total - b.total;
      const pierde = b.cubre - ev.cubre;
      c.textContent = d < b.total * .0002 ? T('Con esta red casi no se nota: los camiones tienen otro camino.', 'This network barely notices: the trucks have another way round.') : T(`Si el corte durase un año costaría ${eur(d)} más. Por cada día, ${num(Math.round(d / 365 / 10) * 10)} €. `, `A year-long closure would cost ${eur(d)} more. Per day, €${num(Math.round(d / 365 / 10) * 10)}. `) + (pierde > .0005 ? T(`Un ${pc(pierde, 1)} ${cli ? 'de lo que vendes' : 'de la gente'} deja de llegar a tiempo.`, `${pc(pierde, 1)} ${cli ? 'of what you sell stops arriving' : 'of people stop getting it'} on time.`) : T('Nadie pierde el plazo.', 'Nobody misses the promise.'));
    }
  }
  // Qué haría con la red que ya hay
  function aconseja() {
    const c = $('consejos'); c.replaceChildren(); if (modo !== 'mia') return;
    const boton = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = f; c.append(b); };
    if (!ev) { boton(T('Partir de la mejor red', 'Start from the best network'), () => { mia = mejor(mejorN).S.map(j => ALM[j].mun); red(); }); return; }
    const s = M.siguiente(r, P, cols, ALM, orig.map(col), dem), falla = ev.cubre < P.servicio;
    const dice = (e, abre, n) => { const d = ev.total - e.total, v = abre ? T(`Abrir en ${n}`, `Open in ${n}`) : T(`Cerrar ${n}`, `Close ${n}`); return v + (falla ? T(`: llegas a tiempo al ${pcb(e.cubre)}`, `: ${pcb(e.cubre)} on time`) : T(`: ahorras ${eur(d)} al año`, `: saves ${eur(d)} a year`)); };
    if (s.abre) boton(dice(s.abre.e, true, nom(s.abre.c.mun)), () => { mia.push(s.abre.c.mun); red(); });
    if (s.cierra) boton(dice(s.cierra.e, false, nom(cols[s.cierra.i].mun)), () => { mia.splice(s.cierra.i, 1); red(); });
    if (!s.abre && !s.cierra) { const p = document.createElement('p'); p.textContent = T('Abrir o cerrar uno solo ya no mejora tu red.', 'Opening or closing a single one no longer improves your network.'); c.append(p); }
  }
  function extra() {
    const k = ev && M.kmCamion(P, ev); $('km').textContent = ev ? T(`Los camiones hacen ${num(k / 1e6, 1)} millones de km al año y emiten unas ${num(Math.round(k * .772 / 1e4) * 10)} t de CO₂.`, `Trucks drive ${num(k / 1e6, 1)} million km a year and emit about ${num(Math.round(k * .772 / 1e4) * 10)} t of CO₂.`) : '';
    $('copia').textContent = T('Copiar enlace a este caso', 'Copy a link to this case'); $('comparte').hidden = !!window.RED_B64; $('enlace').hidden = true;
  }

  // ---------- Enlace con el caso ----------
  const CLAVES = ['toneladas', 'eurKm', 'cargaSalida', 'cargaEntrada', 'fijo', 'rotacion', 'valor', 'diasStock', 'preparacion'];
  function enlace() {
    const q = new URLSearchParams({ s: sector, h: P.plazo, c: Math.round(P.servicio * 100) }), b = S.parte(sector); b.preparacion = P.plazo === 12 ? 8 : 14;
    CLAVES.forEach(k => { if (P[k] !== b[k] && !(cli && k === 'toneladas')) q.set(k, P[k]); }); if (P.islas) q.set('i', 1);
    if (orig.join() !== PARTIDA.join()) q.set('o', orig.map(m => ORIGENES.indexOf(m)).join('.')); if (modo === 'mia' && mia.length) q.set('m', mia.map(m => r.mun.nombre[m]).join('|'));
    return location.href.split('#')[0] + '#' + q;
  }
  function abreEnlace() {
    const q = new URLSearchParams(location.hash.slice(1)); if (!S.SECTORES[q.get('s')]) return; sector = q.get('s'); P = S.parte(sector);
    if ([12, 24, 48].includes(+q.get('h'))) P.plazo = +q.get('h'); P.preparacion = P.plazo === 12 ? 8 : 14; const c = +q.get('c'); if (c >= 50 && c <= 100) P.servicio = c / 100;
    CLAVES.forEach(k => { const v = parseFloat(q.get(k)); if (v > 0 && v < 1e9 || (v === 0 && (k === 'diasStock' || k === 'preparacion'))) P[k] = v; }); if (P.preparacion >= P.plazo) P.preparacion = P.plazo === 12 ? 8 : 14;
    P.islas = q.get('i') === '1'; const o = (q.get('o') || '').split('.').filter(Boolean).map(x => ORIGENES[+x]).filter(x => x !== undefined); if (o.length) orig = [...new Set(o)];
    mia = [...new Set((q.get('m') || '').split('|').map(id).filter(x => x >= 0))].slice(0, 20); if (mia.length) modo = 'mia';
  }

  const PARTES = [['salida', '--s1', 'Transporte a los clientes', 'Transport to customers'], ['entrada', '--s3', 'Traer el producto', 'Bringing the product in'], ['fijo', '--s2', 'Almacenes', 'Warehouses'], ['stock', '--s4', 'Existencias', 'Stock']];
  function lee() {
    const m = mejor(mejorN); $('lee-grafico').textContent = m.ok ? T(`Más almacenes acercan el producto al cliente, pero cada uno cuesta y obliga a tener más existencias. Con estos números el equilibrio está en ${mejorN}. Toca una barra para verla en el mapa.`, `More warehouses bring the product closer to customers, but each one costs money and needs more stock. With these numbers the balance is at ${mejorN}. Tap a bar to see it on the map.`)
      : T(`Con hasta diez almacenes no se llega al ${pc(P.servicio)} en ${P.plazo} horas. Lo máximo es el ${pcb(m.e.cubre)}. Baja el objetivo o alarga el plazo.`, `Even ten warehouses cannot reach ${pc(P.servicio)} in ${P.plazo} hours. The most is ${pcb(m.e.cubre)}. Lower the target or allow more time.`);
  }
  function grafico() {
    $('claves').replaceChildren(...PARTES.map(([, c, a, b]) => { const s = document.createElement('span'); s.innerHTML = `<i style="background:var(${c})"></i>`; s.append(T(a, b)); return s; }));
    const mx = Math.max(...curva.map(b => b.e.total));
    $('grafico').replaceChildren(...curva.map((b, i) => {
      const g = document.createElement('button'); g.type = 'button'; g.className = 'barra' + (b.ok ? '' : ' corta') + (i + 1 === mejorN ? ' buena' : ''); g.setAttribute('aria-pressed', i + 1 === cols.length && modo !== 'mia');
      const t = T(`${i + 1} almacenes, ${eur(b.e.total)} al año, a tiempo al ${pcb(b.e.cubre)}`, `${i + 1} warehouses, ${eur(b.e.total)} a year, ${pcb(b.e.cubre)} on time`); g.setAttribute('aria-label', t);
      g.title = t + '\n' + PARTES.map(([k, , a, c]) => `${T(a, c)}: ${eur(b.e[k])}`).join('\n');
      g.innerHTML = `<span class="eur">${num(b.e.total / 1e6, 1)}</span><span class="pila">${PARTES.map(([k, c]) => `<i style="height:${b.e[k] / mx * 96}%;background:var(${c})"></i>`).join('')}</span><span class="no">${i + 1}</span><span class="cu">${pcb(b.e.cubre)}</span>`;
      g.onclick = () => { modo = 'mejor'; corte = null; ruta = null; N = i + 1; red(); }; return g;
    }));
    $('tabla').innerHTML = `<thead><tr><th>${T('Almacenes', 'Warehouses')}</th><th>${T('Dónde', 'Where')}</th>${PARTES.map(p => `<th class="num">${T(p[2], p[3])}</th>`).join('')}<th class="num">Total</th><th class="num">${T('A tiempo', 'On time')}</th></tr></thead><tbody>${curva.map((b, i) => `<tr><td>${i + 1}</td><td>${lista(b.S.map(j => nom(ALM[j].mun)))}</td>${PARTES.map(p => `<td class="num">${eur(b.e[p[0]])}</td>`).join('')}<td class="num"><b>${eur(b.e.total)}</b></td><td class="num">${pcb(b.e.cubre)}</td></tr>`).join('')}</tbody>`;
  }
  function leyenda() {
    const L = vista ? [['b1', T('hasta 2 h', 'up to 2 h')], ['b2', T('2 a 4 h', '2 to 4 h')], ['b3', T('4 a 6 h', '4 to 6 h')], ['b4', T('más de 6 h', 'over 6 h')], ['tarde', T('fuera de plazo', 'too late')]].filter(([c]) => E.tono.includes(E.paleta.indexOf(c))) : [];
    $('leyenda').replaceChildren(...L.map(([c, t]) => { const s = document.createElement('span'); s.innerHTML = `<i style="background:var(--${c})"></i>`; s.append(t); return s; }));
    $('leyenda').append(vista ? T('Horas de camión, con sus descansos', 'Truck hours, breaks included') : T('Cada punto es un municipio y cada línea, la carga que va por esa carretera', 'Each dot is a municipality and each line is the load on that road'));
  }
  function pintaFicha() {
    const f = $('ficha'); f.hidden = ficha < 0 || !ev; if (f.hidden) return; const i = ficha, a = ev.de[i], g = T(`${nom(i)}, ${num(r.mun.pob[i])} habitantes. `, `${nom(i)}, population ${num(r.mun.pob[i])}. `);
    f.textContent = g + (a < 0 ? dem[i] ? T('No tiene ruta.', 'No route.') : cli ? T('No tienes clientes aquí.', 'You have no customers here.') : T('No entra en la cuenta. Activa las islas en «Tus números».', 'Not included. Turn on the islands under “Your numbers”.') : T(`Lo sirve ${nom(cols[a].mun)}, a ${num(cols[a].km[i])} km y ${horas(cols[a].h[i])} de camión. ${cols[a].h[i] <= M.limite(P) ? 'Llega a tiempo.' : 'No llega a tiempo.'}`, `Served from ${nom(cols[a].mun)}, ${num(cols[a].km[i])} km and ${horas(cols[a].h[i])} by truck. ${cols[a].h[i] <= M.limite(P) ? 'On time.' : 'Too late.'}`));
  }
  function ponModo(m) { modo = m; ruta = null; ficha = -1; corte = null; if (m === 'mia' && !mia.length) mia = []; red(); }
  function elige(m) {
    if (modo === 'mia') { if (!mia.includes(m)) mia.push(m); return red(); }
    if (modo === 'corte') { corte = [r.mun.x[m], r.mun.y[m]]; return red(); }
    if (ficha !== m) muestra(m);
  }
  function tocar(q) {
    if (!curva.length || dia) return;
    if (modo === 'mia') { if (q.alm >= 0) mia.splice(q.alm, 1); else if (q.mun >= 0 && !mia.includes(q.mun)) { mia.push(q.mun); } return red(); }
    if (modo === 'corte') { corte = [q.lon, q.lat]; return red(); }
    muestra(ficha === q.mun ? -1 : q.mun);
  }
  function muestra(m) {
    ficha = m; ruta = null; const a = ficha < 0 ? -1 : ev.de[ficha];
    if (a >= 0) { const t = red.ar[a], L = []; let n = r.mun.nodo[ficha]; while (t.por[n] >= 0) { const e = t.por[n]; L.push(r.geo[e]); n = r.ea[e] === n ? r.eb[e] : r.ea[e]; } ruta = mapa.camino(L); }
    E.ruta = ruta; mapa.pon(E); pintaFicha();
  }

  // ---------- El día: salen los camiones ----------
  const volante = h => { let d = 0; for (;;) { if (h <= 4.5) return d + h; if (h <= 5.25) return d + 4.5; if (h <= 9.75) return d + h - .75; if (h <= 20.75) return d + 9; d += 9; h -= 20.75; } };
  function paraDia(calla) { if (!dia) return; cancelAnimationFrame(dia.id); dia = null; if (E) { E.dia = null; mapa.pon(E); } $('reloj').hidden = true; if (!calla) $('play').textContent = T('Ver salir los camiones', 'Watch the trucks leave'); }
  function arranca() {
    if (dia) return paraDia(); if (!ev) return; ruta = null; E.ruta = null; ficha = -1; $('ficha').hidden = true;
    let lejos = 0; for (let i = 0; i < r.M; i++) if (E.llega[i] < 1e9 && E.llega[i] > lejos) lejos = E.llega[i];
    const t0 = performance.now(), fin = lejos + .2, dura = Math.min(14000, 5000 + lejos * 450), tot = ev.gente.reduce((a, b) => a + b, 0) + ev.sin, sal = Math.round(P.preparacion / 2); dia = { h: 0, camiones: [] }; E.dia = dia; $('reloj').hidden = false; $('play').textContent = T('Parar', 'Stop');
    const paso = () => {
      if (!dia) return; const h = CALMA ? fin : Math.min(fin, (performance.now() - t0) / dura * fin); dia.h = h; dia.camiones = []; let g = 0;
      for (let i = 0; i < r.M; i++) if (E.llega[i] <= h) g += cli ? cli.t[i] : r.mun.pob[i];
      { const m = volante(h) * 60; red.tramos.forEach(L => { for (const [a, b, n, e, w] of L) if (a <= m && b > m) { const G = r.geo[e], q = (m - a) / (b - a), s = r.ea[e] === n, k = G.length / 2 - 1, x = (s ? q : 1 - q) * k, i = Math.min(k - 1, Math.floor(x)), f = x - i; dia.camiones.push([G[2 * i] + (G[2 * i + 2] - G[2 * i]) * f, G[2 * i + 1] + (G[2 * i + 3] - G[2 * i + 1]) * f, 1.6 + w * 9]); } }); }
      $('reloj').firstChild.textContent = T(`Hora ${Math.floor(sal + h)}`, `Hour ${Math.floor(sal + h)}`); $('reloj').lastChild.textContent = T(`${pcb(g / tot)} ${cli ? 'de tus entregas, ya en su zona' : 'de la gente, con su pedido cerca'}`, `${pcb(g / tot)} ${cli ? 'of your deliveries are nearby' : 'of people have their order nearby'}`);
      mapa.pinta(); if (h < fin) dia.id = requestAnimationFrame(paso); else dia.id = setTimeout(() => paraDia(), 3500);
    }; paso();
  }

  // ---------- Cuarenta futuros ----------
  async function futuros() {
    const yo = vez, b = $('probar'), p = $('p-futuros'), o = orig.map(col), C = {}, L = {}; b.disabled = true; p.hidden = false; let s = 7, hechos = 0, suma = 0, maxi = 0, falla = 0; const mias = cols.slice(); const az = () => (s = s * 16807 % 2147483647) / 2147483647, u = (a, z) => a + (z - a) * az();
    for (let v = 0; v < 40; v++) {
      const Q = Object.assign({}, P, { eurKm: P.eurKm * u(.75, 1.3), cargaSalida: P.cargaSalida * u(.75, 1.3), fijo: P.fijo * u(.7, 1.4), renta: P.renta * u(.8, 1.25), toneladas: P.toneladas * u(.7, 1.4), valor: P.valor * u(.7, 1.3), diasStock: P.diasStock * u(.7, 1.3) });
      const d = M.demanda(r, Q), memo = {}; let antes = [], m = null, peor = 0;
      for (let n = 1; n <= 10 && peor < 2; n++) { const q = M.mejorCon(r, Q, ALM, o, d, n, memo, antes, true); antes = q.S; if (q.ok) { if (!m || q.e.total < m.e.total) { m = q; peor = 0; } else peor++; } await respira(); if (yo !== vez) { b.disabled = false; p.hidden = true; return; } }
      if (m) { hechos++; const e = M.evalua(r, Q, mias, o, d), x = Math.max(0, e.total / m.e.total - 1); suma += x; maxi = Math.max(maxi, x); if (e.cubre < Q.servicio) falla++; C[m.S.length] = (C[m.S.length] || 0) + 1; m.S.forEach(j => { L[j] = (L[j] || 0) + 1; }); } p.value = v + 1;
    }
    b.disabled = false; p.hidden = true; fut = { C, L, n: hechos, media: suma / hechos, maxi, falla, red: lista(mias.map(c => nom(c.mun))) }; pintaFuturos();
  }
  function pintaFuturos() {
    const c = $('futuros'); if (!fut) { c.textContent = ''; return; }
    if (!fut.n) { c.textContent = T('En ninguno se cumple el plazo que pides.', 'None of them meets your promise.'); return; }
    const fila = (t, v) => `<span>${t}</span><i style="width:${v / fut.n * 100}%"></i><span class="num">${pc(v / fut.n)}</span>`;
    const A = Object.entries(fut.C).sort((a, b) => b[1] - a[1]), B = Object.entries(fut.L).sort((a, b) => b[1] - a[1]).slice(0, 8), q = +A[0][0];
    c.innerHTML = `<p>${A.length === 1 ? T(`En los 40 futuros sale lo mismo: ${q === 1 ? 'un almacén' : q + ' almacenes'}.`, `All 40 futures agree: ${q === 1 ? 'one warehouse' : q + ' warehouses'}.`) : T(`Lo más repetido es ${q === 1 ? 'un almacén' : q + ' almacenes'}, en ${A[0][1]} de ${fut.n}.`, `The most common answer is ${q === 1 ? 'one warehouse' : q + ' warehouses'}, in ${A[0][1]} of ${fut.n}.`)} ${B[0][1] === fut.n ? T(`${nom(ALM[B[0][0]].mun)} aparece siempre.`, `${nom(ALM[B[0][0]].mun)} always shows up.`) : T(`El sitio que más sale es ${nom(ALM[B[0][0]].mun)}.`, `The place that comes up most is ${nom(ALM[B[0][0]].mun)}.`)}</p><p class="ficha">${fut.falla ? T(`La red del mapa (${fut.red}) no cumple el plazo.`, `The network on the map (${fut.red}) misses the promise.`) : T(`La red del mapa (${fut.red}) cuesta de media un <b>${num(fut.media * 100, 1)} %</b> más que la mejor de cada futuro, y un ${num(fut.maxi * 100, 1)} % más en el peor.`, `The network on the map (${fut.red}) costs on average <b>${num(fut.media * 100, 1)}%</b> more than the best one in each future, and ${num(fut.maxi * 100, 1)}% more in the worst.`)}</p><h3>${T('Cuántos', 'How many')}</h3><div class="frec">${Object.entries(fut.C).map(([k, v]) => fila(T(k === '1' ? '1 almacén' : k + ' almacenes', k === '1' ? '1 warehouse' : k + ' warehouses'), v)).join('')}</div><h3>${T('Dónde', 'Where')}</h3><div class="frec">${B.map(([j, v]) => fila(nom(ALM[j].mun), v)).join('')}</div>`;
  }

  // ---------- Tus números ----------
  const CAMPOS = [['toneladas', 'Toneladas al año', 'Tonnes a year', 1], ['eurKm', 'Coste del camión, €/km', 'Truck cost, €/km', .01], ['cargaSalida', 'Carga media al cliente, t por camión', 'Average load to customers, t per truck', .5], ['cargaEntrada', 'Carga media de entrada, t por camión', 'Average inbound load, t per truck', .5], ['fijo', 'Coste fijo de cada almacén, € al año', 'Fixed cost per warehouse, € a year', 1000], ['rotacion', 'Veces que rota el almacén al año', 'Stock turns a year', 1], ['valor', 'Valor del producto, €/kg', 'Product value, €/kg', .1], ['diasStock', 'Días de existencias de seguridad', 'Days of safety stock', 1], ['preparacion', 'Horas de preparar y repartir', 'Hours to prepare and drop off', 1]];
  function formulario() {
    $('campos').replaceChildren(...CAMPOS.map(([k, a, b, st]) => { const l = document.createElement('label'), i = document.createElement('input'); l.append(T(a, b), i); i.type = 'number'; i.disabled = k === 'toneladas' && !!cli; i.inputMode = 'decimal'; i.min = k === 'preparacion' || k === 'diasStock' ? 0 : st; i.step = 'any'; i.value = P[k]; i.onchange = () => { const v = parseFloat(i.value); if (!(v >= +i.min) || (k === 'preparacion' && v >= P.plazo)) { i.value = P[k]; return; } P[k] = v; calcula(); }; return l; }));
    $('servicio').value = P.servicio * 100; $('v-servicio').textContent = pc(P.servicio); $('islas').checked = cli ? cli.islas : P.islas; $('islas').disabled = !!cli;
    $('origenes').replaceChildren(...ORIGENES.map(m => { const b = document.createElement('button'); b.type = 'button'; b.textContent = nom(m); b.setAttribute('aria-pressed', orig.includes(m)); b.onclick = () => { if (orig.includes(m)) { if (orig.length > 1) orig = orig.filter(x => x !== m); } else orig = orig.concat(m); calcula(); }; return b; }));
  }
  const pinta0 = pinta; pinta = function () { formulario(); pinta0(); };
  $('servicio').oninput = e => { $('v-servicio').textContent = pc(e.target.value / 100); }; $('servicio').onchange = e => { P.servicio = e.target.value / 100; calcula(); };
  $('islas').onchange = e => { P.islas = e.target.checked; calcula(); };
  $('volver').onclick = () => { cli = null; $('quitar').hidden = true; $('leidos').textContent = ''; P = S.parte(sector); orig = PARTIDA.slice(); calcula(); };
  $('probar').onclick = futuros; $('play').onclick = arranca; $('mas').onclick = () => mapa.acerca(1.7); $('menos').onclick = () => mapa.acerca(1 / 1.7); $('todo').onclick = () => mapa.todo();
  // ---------- Clientes propios ----------
  function usa() {
    const c = M.leeClientes(r, $('pega').value, IND), p = $('leidos'); if (!c.n) { p.textContent = T('No he reconocido ningún municipio. Escribe, por ejemplo: Madrid; 1200', 'No town recognised. Write, for example: Madrid; 1200'); return; }
    cli = c; $('quitar').hidden = false; calcula().then(() => $('marco').scrollIntoView({ behavior: CALMA ? 'auto' : 'smooth' })); dicho();
  }
  function dicho() { if (!cli) return; const f = cli.fallan; $('leidos').textContent = T(`Cuenta hecha con ${num(cli.n)} ${cli.n === 1 ? 'cliente' : 'clientes'} y ${num(cli.total)} t al año.`, `Using ${num(cli.n)} ${cli.n === 1 ? 'customer' : 'customers'} and ${num(cli.total)} t a year.`) + (f.length ? T(` No he reconocido ${f.length}: ${f.slice(0, 5).join(', ')}${f.length > 5 ? '…' : ''}.`, ` Not recognised, ${f.length}: ${f.slice(0, 5).join(', ')}${f.length > 5 ? '…' : ''}.`) : ''); }
  $('usar').onclick = usa;
  $('ejemplo').onclick = () => { $('pega').value = 'Vigo; 4200\nA Coruña; 2600\nOviedo; 1900\nSantander; 1500\nBilbao; 6800\nSan Sebastián; 2400\nPamplona; 2100\nBurgos; 1700\nValladolid; 2900\nZaragoza; 5200\nLleida; 1300\nBarcelona; 7400\nMadrid; 8800\nTalavera de la Reina; 900\nSalamanca; 1100\nLeón; 1600'; usa(); };
  $('quitar').onclick = () => { cli = null; P.toneladas = S.SECTORES[sector].toneladas; $('quitar').hidden = true; $('leidos').textContent = ''; calcula(); };
  // ---------- Buscar un municipio ----------
  const LL = r.mun.nombre.map(M.llano), cajaB = $('pueblo'), sug = $('sugiere'); let hay = [], sel = 0;
  const cierraB = () => { sug.hidden = true; cajaB.setAttribute('aria-expanded', 'false'); cajaB.removeAttribute('aria-activedescendant'); };
  function sugiere() {
    const t = M.llano(cajaB.value); if (t.length < 2) return cierraB(); const ex = IND.get(t), L = [];
    for (let i = 0; i < r.M; i++) { const p = (' ' + LL[i]).indexOf(' ' + t); if (p >= 0 && i !== ex) L.push([p ? 1 : 0, i]); } L.sort((a, b) => a[0] - b[0] || r.mun.pob[b[1]] - r.mun.pob[a[1]]);
    hay = (ex === undefined ? [] : [ex]).concat(L.map(x => x[1])).slice(0, 6); sel = 0; if (!hay.length) return cierraB(); listaB();
  }
  function listaB() { sug.replaceChildren(...hay.map((i, q) => { const l = document.createElement('li'), s = document.createElement('small'); l.id = 'op' + q; l.setAttribute('role', 'option'); l.setAttribute('aria-selected', q === sel); s.textContent = T(`${num(r.mun.pob[i])} hab.`, `pop. ${num(r.mun.pob[i])}`); l.append(nom(i), s); l.onpointerdown = e => { e.preventDefault(); va(i); }; return l; })); sug.hidden = false; cajaB.setAttribute('aria-expanded', 'true'); cajaB.setAttribute('aria-activedescendant', 'op' + sel); }
  function va(i) { cierraB(); cajaB.value = ''; cajaB.blur(); if (curva.length) { paraDia(); elige(i); } }
  cajaB.oninput = sugiere; cajaB.onblur = cierraB;
  cajaB.onkeydown = e => { if (sug.hidden) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { sel = (sel + (e.key === 'ArrowDown' ? 1 : hay.length - 1)) % hay.length; listaB(); e.preventDefault(); } else if (e.key === 'Enter') { va(hay[sel]); e.preventDefault(); } else if (e.key === 'Escape') cierraB(); };
  $('copia').onclick = async () => { const u = enlace(); try { await navigator.clipboard.writeText(u); $('copia').textContent = cli ? T('Copiado, sin tus clientes', 'Copied, without your customers') : T('Enlace copiado', 'Link copied'); } catch { $('enlace').hidden = false; $('enlace').value = u; $('enlace').select(); } };
  document.addEventListener('idioma', dicho);
  abreEnlace();
  document.addEventListener('idioma', () => { if (curva.length) { const f = ficha; pinta(); ficha = f; } });
  await calcula();
  document.documentElement.dataset.listo = '1';
})();
