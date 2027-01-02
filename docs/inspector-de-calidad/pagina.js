import { cuantil, tasas, margen, dia, barato, porTipo, soloTipo, LISTON } from './motor.js';
const $ = s => document.querySelector(s), en = () => document.documentElement.lang === 'en', T = (a, b) => en() ? b : a;
const num = (x, d = 0) => x.toLocaleString(en() ? 'en-GB' : 'es-ES', { maximumFractionDigits: d, minimumFractionDigits: d, useGrouping: 'always' }), eur = (x, d = 0) => en() ? '€' + num(x, d) : num(x, d) + '\u00a0€', pc = (x, d = 0) => en() ? num(x * 100, d) + '%' : num(x * 100, d) + '\u00a0%';
const PROD = {
  capsules: { n: ['Cápsulas', 'Capsules'], ud: ['bandejas', 'trays'], caso: { n: 2000, p: .01, escape: 60, repaso: .5 } },
  pcb1: { n: ['Sensor, por delante', 'Sensor, front'], ud: ['placas', 'boards'], caso: { n: 3000, p: .01, escape: 25, repaso: .6 } },
  pcb2: { n: ['Sensor, por detrás', 'Sensor, back'], ud: ['placas', 'boards'], caso: { n: 3000, p: .01, escape: 25, repaso: .6 } },
  pcb3: { n: ['Detector de obstáculos', 'Obstacle detector'], ud: ['placas', 'boards'], caso: { n: 3000, p: .01, escape: 25, repaso: .6 } },
  pcb4: { n: ['Cargador de batería', 'Battery charger'], ud: ['placas', 'boards'], caso: { n: 3000, p: .01, escape: 25, repaso: .6 } } };
const TIPO = { bubble: ['burbuja', 'bubble'], discolor: ['cambio de color', 'discolouration'], scratch: ['arañazo', 'scratch'], leak: ['fuga', 'leak'], misshape: ['deformación', 'misshapen'], bent: ['patilla doblada', 'bent pin'], melt: ['zona fundida', 'melted area'], missing: ['falta una pieza', 'missing part'], burnt: ['quemado', 'burnt'], dirt: ['suciedad', 'dirt'], damage: ['golpe', 'damage'], extra: ['sobra algo', 'extra part'], 'wrong place': ['pieza mal colocada', 'misplaced part'] };
const tipo = k => (TIPO[k] || [k, k])[+en()], tipos = s => [...new Set(s.split(','))].map(k => tipo(k.trim())).join(', '), nom = c => PROD[c].n[+en()], ud = c => PROD[c].ud[+en()];
const D = {}, E = { c: 'capsules', u: {}, caso: {}, ronda: null };
const carga = async c => { if (!D[c]) { const r = await fetch(`datos/${c}.json`); if (!r.ok) throw new Error(c); const d = await r.json(); for (const f of d.fotos) f.m = Uint8Array.from(atob(f.mapa), x => x.charCodeAt(0)); D[c] = d; E.u[c] = d.sale = cuantil(d.ajuste, LISTON); E.caso[c] = { ...PROD[c].caso }; } return D[c]; };
const foto = (c, f) => `datos/fotos/${c}-${f.id}.webp`;
const baraja = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Calor: lo raro en ámbar, y un aro donde más
function calor(cv, mapa, w, h, d, u, j) {
  cv.width = d.W; cv.height = d.H; const x = cv.getContext('2d'), p = document.createElement('canvas'); p.width = w; p.height = h; const q = p.getContext('2d'), im = q.createImageData(w, h);
  for (let i = 0; i < mapa.length; i++) { const v = Math.max(0, Math.min(1, (mapa[i] / u - .9) / .35)); im.data.set([255, 176, 0, v * 190], i * 4); }
  q.putImageData(im, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(p, 0, 0, d.W, d.H);
  if (j !== undefined) aro(x, (j % (d.W / 8) + .5) * 8, ((j / (d.W / 8) | 0) + .5) * 8, '#ffb000');
}
function aro(x, a, b, c) { for (const [g, k] of [[9, '#000'], [5, c]]) { x.lineWidth = g; x.strokeStyle = k; x.beginPath(); x.arc(a, b, 34, 0, 7); x.stroke(); } }
function calorFoto(cv, f, d, u) {
  calor(cv, Float32Array.from(f.m, v => v / 200), d.W / 16, d.H / 16, d, u, f.s > u ? f.j : undefined); const w = d.W / 16, S = new Set(f.defecto), x = cv.getContext('2d'); // recuadro blanco: el defecto de verdad, según los autores
  while (S.size) { const pila = [S.values().next().value]; S.delete(pila[0]); let a = w, b = 1e9, c = 0, e = 0; // un recuadro por defecto
    while (pila.length) { const i = pila.pop(), q = i % w, r = i / w | 0; a = Math.min(a, q); b = Math.min(b, r); c = Math.max(c, q); e = Math.max(e, r); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const k = i + u * w + v; if (q + v >= 0 && q + v < w && S.delete(k)) pila.push(k); } }
    x.beginPath(); x.roundRect(a * 16 - 5, b * 16 - 5, (c - a + 1) * 16 + 10, (e - b + 1) * 16 + 10, 8); x.lineWidth = 6; x.strokeStyle = '#000'; x.stroke(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke(); }
}

// 1. El duelo
async function ronda() {
  const c = E.c, d = await carga(c); if (c !== E.c) return; const buenas = baraja(d.fotos.filter(f => !f.mal)), malas = baraja(d.fotos.filter(f => f.mal)), k = 3 + (Math.random() * 4 | 0); // entre 3 y 6 malas: no se puede ir contando
  E.ronda = { c, l: baraja([...malas.slice(0, k), ...buenas.slice(0, 10 - k)]), i: 0, tu: [], ms: [], t: 0, visto: false }; pintaRonda();
}
function pintaRonda(foco) {
  const r = E.ronda; if (!r) return; const d = D[r.c], f = r.l[r.i], fin = r.i >= r.l.length; $('#mesa').hidden = fin; $('#final').hidden = !fin; if (fin) return final(foco);
  $('#paso').textContent = T(`Foto ${r.i + 1} de 10`, `Photo ${r.i + 1} of 10`); const im = $('#pieza'); im.width = d.W; im.height = d.H; if (!im.src.endsWith(foto(r.c, f))) { im.onload = () => { r.t = performance.now(); }; im.src = foto(r.c, f); } im.alt = T(`${nom(r.c)}, foto para revisar`, `${nom(r.c)}, photo to inspect`);
  $('#marca').hidden = !r.visto; $('#decide').hidden = r.visto; $('#sigue').hidden = !r.visto; const v = $('#veredicto');
  if (r.visto) { const u = d.sale, ia = f.s > u, tu = r.tu[r.i], x = (ok, q) => `<li class="${ok ? 'si' : 'no'}"><b>${q}</b> ${ok ? T('acierta', 'got it right') : T('falla', 'got it wrong')}</li>`; calorFoto($('#marca'), f, d, u);
    v.innerHTML = `<p class="verdad">${f.mal ? T(`Tenía defecto: ${tipos(f.tipo)}.`, `It was defective: ${tipos(f.tipo)}.`) : T('Estaba bien.', 'It was fine.')}</p><ul>${x(tu === f.mal, T('Tú:', 'You:'))}${x(ia === f.mal, T('La IA:', 'The AI:'))}</ul>${ia ? `<p>${f.mal ? T('En blanco, el defecto. El aro marca lo que la IA ha visto más raro.', 'White box: the defect. The ring marks what looked oddest to the AI.') : T('El aro marca lo que la ha confundido.', 'The ring marks what confused it.')}</p>` : f.mal ? `<p>${T('En blanco, el defecto. A la IA no le ha parecido bastante raro.', 'White box: the defect. It did not look odd enough to the AI.')}</p>` : ''}`; $('#sigue').textContent = r.i === 9 ? T('Ver el resultado', 'See the result') : T('Siguiente foto', 'Next photo'); if (foco) $('#sigue').focus({ preventScroll: true }); }
  else { v.innerHTML = `<p>${T('¿Ves algo raro? Decide antes que la IA.', 'Anything odd? Decide before the AI does.')}</p>`; if (foco) $('#mal').focus({ preventScroll: true }); const s = r.l[r.i + 1]; if (s) new Image().src = foto(r.c, s); }
}
function responde(mal) { const r = E.ronda; if (!r || r.visto) return; r.tu.push(mal); r.ms.push(r.t ? performance.now() - r.t : 0); r.visto = true; pintaRonda(true); }
function final(foco) {
  const r = E.ronda, u = D[r.c].sale, tu = r.l.filter((f, i) => r.tu[i] === f.mal).length, ia = r.l.filter(f => f.s > u === f.mal).length, seg = r.ms.reduce((a, b) => a + b, 0) / 1e4, ti = r.l.filter((f, i) => f.mal && !r.tu[i]).length, ii = r.l.filter(f => f.mal && f.s <= u).length;
  $('#final').innerHTML = `<h2 tabindex="-1">${tu > ia ? T('Ganas tú', 'You win') : tu < ia ? T('Gana la IA', 'The AI wins') : T('Empate', 'A draw')}</h2><div class="dos"><div><p class="cifra">${tu}/10</p><p>${T('Tú', 'You')}. ${ti ? T(`Se te ${ti > 1 ? 'escapan' : 'escapa'} ${ti}.`, `${ti} slipped past you.`) : T('No se te escapa ninguna.', 'Nothing slipped past you.')}</p></div><div><p class="cifra">${ia}/10</p><p>${T('La IA', 'The AI')}. ${ii ? T(`Se le ${ii > 1 ? 'escapan' : 'escapa'} ${ii}.`, `${ii} slipped past it.`) : T('No se le escapa ninguna.', 'Nothing slipped past it.')}</p></div></div><p>${T(`Has tardado ${num(seg, 1)} segundos por foto. Diez fotos son pocas para saber quién es mejor: más abajo está la nota de la IA con todas.`, `You took ${num(seg, 1)} seconds per photo. Ten photos are too few to tell who is better: the AI’s full result is further down.`)}</p><div class="fila"><button class="boton" id="otra">${T('Otras diez', 'Ten more')}</button></div>`;
  $('#otra').onclick = ronda; if (foco) { $('#final h2').focus({ preventScroll: true }); $('#final').scrollIntoView({ block: 'center' }); }
}

// 2. Pinta un defecto: la IA mira en directo
let obrero, cuenta = 0, lienzoDe = null, pintado = false; const pide = {};
function mira(px, c) { if (!obrero) { obrero = new Worker(new URL('ojo.js', import.meta.url), { type: 'module' }); obrero.onmessage = ({ data: d }) => { const p = pide[d.n]; delete pide[d.n]; d.error ? p[1](new Error(d.error)) : p[0](d); }; obrero.onerror = e => { for (const k in pide) { pide[k][1](e); delete pide[k]; } obrero = null; }; }
  return new Promise((a, b) => { pide[++cuenta] = [a, b]; obrero.postMessage({ n: cuenta, c, px, W: D[c].W, H: D[c].H }, [px.buffer]); }); }
let prueba = 0, ultimo = null;
async function lienzo(otra) {
  const c = E.c, d = await carga(c); if (c !== E.c) return; const l = d.fotos.filter(f => !f.mal && f.s <= d.sale); if (otra) prueba++; const f = l[prueba % l.length], cv = $('#lienzo'), im = new Image(); im.src = foto(c, f); await im.decode(); if (c !== E.c) return;
  cv.width = d.W; cv.height = d.H; cv.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0); lienzoDe = c; pintado = false; ultimo = null; $('#visto').hidden = true; dictamen();
}
function dictamen() {
  const p = $('#dictamen'); if (!ultimo) { p.textContent = T('Esta pieza está bien. Píntale algo con el dedo o el ratón.', 'This piece is fine. Draw something on it with your finger or mouse.'); return; }
  if (ultimo.est === 'mirando') { p.textContent = T('Mirando la foto. La primera vez descarga la IA, 1 MB.', 'Looking at the photo. The first time it downloads the AI, 1 MB.'); return; }
  if (ultimo.est === 'mal') { p.textContent = T('La IA no ha podido arrancar en este navegador. Recarga la página o prueba con otro.', 'The AI could not start in this browser. Reload the page or try another one.'); return; }
  const r = ultimo.s / D[ultimo.c].sale; p.innerHTML = (r > 1 ? T(`<b>La aparta.</b> Rareza ${num(r * 100)}, con el listón en 100. El aro marca dónde.`, `<b>Set aside.</b> Oddness ${num(r * 100)}, with the bar at 100. The ring marks where.`) : T(`<b>La deja pasar.</b> Rareza ${num(r * 100)}, con el listón en 100.${ultimo.pintado ? ' Prueba con algo más grande o en otro sitio.' : ''}`, `<b>Let through.</b> Oddness ${num(r * 100)}, with the bar at 100.${ultimo.pintado ? ' Try something bigger or somewhere else.' : ''}`)) + ' ' + T(`Ha tardado ${num(ultimo.ms / 1000, 1)} segundos en tu aparato.`, `It took ${num(ultimo.ms / 1000, 1)} seconds on your device.`);
}
async function examina() {
  const c = lienzoDe; if (!c || ultimo?.est === 'mirando') return; const d = D[c], cv = $('#lienzo'), px = cv.getContext('2d').getImageData(0, 0, d.W, d.H).data, yo = ultimo = { est: 'mirando', c, pintado }; $('#examina').disabled = true; dictamen();
  try { const r = await mira(px, c); if (ultimo !== yo) return; let j = 0; r.mapa.forEach((v, i) => { if (v > r.mapa[j]) j = i; }); ultimo = { c, s: r.mapa[j], ms: r.ms, pintado: yo.pintado }; calor($('#visto'), r.mapa, d.W / 8, d.H / 8, d, d.sale, r.mapa[j] > d.sale ? j : undefined); $('#visto').hidden = false; } catch (e) { console.error(e); if (ultimo === yo) ultimo = { est: 'mal' }; } finally { $('#examina').disabled = false; dictamen(); }
}
{ const cv = $('#lienzo'); let a = null; const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  const traza = p => { const x = cv.getContext('2d'), t = document.querySelector('[name=trazo]:checked').value, [g, k] = { raya: [5, '#e8e8e8'], mancha: [30, '#2a1c12'], tapa: [64, null] }[t]; x.lineCap = 'round'; x.lineWidth = g; if (k) x.strokeStyle = k; else if (a[0] === p[0] && a[1] === p[1]) { const q = x.getImageData(6, 6, 1, 1).data; x.strokeStyle = cv.dataset.fondo = `rgb(${q[0]},${q[1]},${q[2]})`; } else x.strokeStyle = cv.dataset.fondo; x.beginPath(); x.moveTo(...a); x.lineTo(p[0] + .01, p[1]); x.stroke(); a = p; pintado = true; if (ultimo) { ultimo = null; } $('#visto').hidden = true; };
  cv.addEventListener('pointerdown', e => { if (e.button || !lienzoDe) return; cv.setPointerCapture(e.pointerId); a = pos(e); traza(a); e.preventDefault(); }); cv.addEventListener('pointermove', e => { if (a) traza(pos(e)); }); const suelta = () => { if (a) { a = null; $('#examina').disabled = false; examina(); } }; cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta); }

// 3. El listón y lo que cuesta
function nube() {
  const d = D[E.c], cv = $('#nube'), r = cv.getBoundingClientRect(), k = devicePixelRatio || 1, W = r.width, H = r.height; if (!W) return; cv.width = W * k; cv.height = H * k; const x = cv.getContext('2d'); x.scale(k, k); const sonda = cv.nextElementSibling, col = n => { sonda.style.color = `var(${n})`; return getComputedStyle(sonda).color; }, u = E.u[E.c], [lo, hi] = rango(d), X = v => 8 + (v - lo) / (hi - lo) * (W - 16), cab = {};
  x.fillStyle = col('--aparta'); x.fillRect(X(u), 0, W - X(u), H); const mid = H / 2; x.strokeStyle = col('--raya'); x.beginPath(); x.moveTo(0, mid); x.lineTo(W, mid); x.stroke();
  const paso = 6, filas = Math.floor((mid - 12) / paso); for (const [v, mal] of [...d.prueba].sort((a, b) => a[0] - b[0])) { const q = Math.round(X(v) / paso), c = q + (mal ? 'm' : 'b'), n = cab[c] = (cab[c] ?? -1) + 1, f = Math.min(n, filas); x.fillStyle = mal ? col('--mal') : col('--bien'); x.beginPath(); x.arc(q * paso, mal ? mid + 8 + f * paso : mid - 8 - f * paso, 2.5, 0, 7); x.fill(); }
  x.strokeStyle = col('--tinta'); x.lineWidth = 2; x.beginPath(); x.moveTo(X(u), 0); x.lineTo(X(u), H); x.stroke();
}
const rango = d => { const v = d.prueba.map(p => p[0]); return [Math.min(...v) - .01, Math.max(...v) + .01]; };
function cuentas() {
  const c = E.c, d = D[c]; if (!d) return; const u = E.u[c], t = tasas(d.prueba, u), a = margen(t.pm, t.m), b = margen(t.pb, t.b), k = E.caso[c], q = dia(k, t), [lo, hi] = rango(d), g = $('#liston'); g.min = lo; g.max = hi; g.step = (hi - lo) / 400; g.value = u; g.setAttribute('aria-valuetext', T(`Pilla el ${pc(t.pilla)} de los defectos y aparta el ${pc(t.falsos)} de las buenas`, `Catches ${pc(t.pilla)} of defects and sets aside ${pc(t.falsos)} of good pieces`));
  $('#notas').innerHTML = `<div><p class="cifra">${pc(t.pilla)}</p><p>${T(`de los defectos, pillados: ${t.pm} de ${t.m} fotos. Con tan pocas, el valor real estará entre el ${pc(a[0])} y el ${pc(a[1])}.`, `of defects caught: ${t.pm} of ${t.m} photos. With so few, the true value is probably between ${pc(a[0])} and ${pc(a[1])}.`)}</p></div><div><p class="cifra">${pc(t.falsos)}</p><p>${T(`de las buenas, apartadas por error: ${t.pb} de ${t.b}. El valor real estará entre el ${pc(b[0])} y el ${pc(b[1])}.`, `of good pieces set aside by mistake: ${t.pb} of ${t.b}. The true value is probably between ${pc(b[0])} and ${pc(b[1])}.`)}</p></div>`;
  const mx = Math.max(q.coste, q.nada, q.todo, 1), f = (n, v, z) => `<div class="barra${z ? ' ia' : ''}"><span>${n}</span><b>${eur(v)}</b><i style="width:${Math.max(.5, v / mx * 100)}%"></i></div>`;
  $('#dinero').innerHTML = f(T('No mirar nada', 'No inspection'), q.nada) + f(T('La IA aparta y una persona repasa', 'The AI sets aside, a person checks'), q.coste, 1) + f(T('Que una persona lo mire todo', 'A person checks everything'), q.todo);
  const de = q.acierto * 100; $('#lectura').innerHTML = `<p>${T(`Al día aparta ${num(q.apartadas)} ${ud(c)}. De cada 100 apartadas, solo ${num(de)} ${Math.round(de) === 1 ? 'tiene' : 'tienen'} defecto de verdad, porque las buenas son muchas más.`, `It sets aside ${num(q.apartadas)} ${ud(c)} a day. Out of every 100, only ${num(de)} ${Math.round(de) === 1 ? 'is' : 'are'} truly defective, because good ones far outnumber bad ones.`)}</p><p>${T(`Se le escapan ${num(q.escapan, 1)} al día de ${num(q.malas, 1)}.`, `${num(q.escapan, 1)} a day slip through out of ${num(q.malas, 1)}.`)}</p>`;
  if (de >= 50) $('#lectura p').textContent = T(`Al día aparta ${num(q.apartadas)} ${ud(c)}. De cada 100 apartadas, ${num(de)} tienen defecto de verdad.`, `It sets aside ${num(q.apartadas)} ${ud(c)} a day. Out of every 100, ${num(de)} are truly defective.`);
  nube(); const l = porTipo(d.prueba, u); $('#tipos').innerHTML = l.map(o => `<tr><th scope="row">${tipo(o.k)}</th><td class="tira"><i style="width:${o.v / o.n * 100}%"></i></td><td class="num">${T(`${o.v} de ${o.n}`, `${o.v} of ${o.n}`)}</td></tr>`).join('');
  const s = soloTipo(d.prueba, u, 'bubble'), S = d.sitio.filter(x => x[0] > u), ok = S.filter(x => x[1]).length; $('#sitio').textContent = (c === 'capsules' && s.n ? T(`Cuando el único defecto es una burbuja pilla ${s.v} de ${s.n}. `, `When a bubble is the only defect it catches ${s.v} of ${s.n}. `) : '') + (S.length ? T(`De los defectos que pilla, en ${ok} de ${S.length} señala el sitio del fallo.`, `Of the defects it catches, in ${ok} of ${S.length} it points at the right spot.`) : '');
}
function campos() { const k = E.caso[E.c]; $('#c-n').value = k.n; const t = v => String(v).replace('.', en() ? '.' : ','); $('#c-p').value = t(+(k.p * 100).toFixed(2)); $('#c-escape').value = t(k.escape); $('#c-repaso').value = t(k.repaso); }
for (const [id, f] of Object.entries({ n: v => v, p: v => Math.min(100, v) / 100, escape: v => v, repaso: v => v })) $('#c-' + id).addEventListener('input', e => { const v = parseFloat(e.target.value.replace(',', '.')); if (!(v >= 0) || !isFinite(v) || !D[E.c]) return; E.caso[E.c][id] = f(v); cuentas(); });
$('#liston').addEventListener('input', e => { E.u[E.c] = +e.target.value; cuentas(); });
$('#barato').onclick = () => { E.u[E.c] = barato(E.caso[E.c], D[E.c].prueba).u; cuentas(); }; $('#sale').onclick = () => { E.u[E.c] = D[E.c].sale; cuentas(); };

// Todo junto
function pestanas() { $('#productos').innerHTML = Object.keys(PROD).map(c => `<button type="button" data-c="${c}" aria-pressed="${c === E.c}"><img src="datos/mini-${c}.webp" width="120" height="80" alt=""><span>${nom(c)}</span></button>`).join(''); document.querySelectorAll('.cual').forEach(x => { x.textContent = nom(E.c); }); const d = D[E.c]; if (d) $('#aprendidas').textContent = num(d.aprendidas); }
async function elige(c) { E.c = c; pestanas(); try { await carga(c); if (c !== E.c) return; campos(); pestanas(); cuentas(); await Promise.all([ronda(), lienzo()]); } catch (e) { console.error(e); $('#veredicto').innerHTML = `<p>${T('No se han podido cargar las fotos. Recarga la página.', 'The photos could not be loaded. Reload the page.')}</p>`; } }
$('#productos').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.c !== E.c) { const c = b.dataset.c; elige(c); document.querySelector(`#productos [data-c=${c}]`).focus({ preventScroll: true }); } };
$('#bien').onclick = () => responde(false); $('#mal').onclick = () => responde(true); $('#sigue').onclick = () => { const r = E.ronda; r.i++; r.visto = false; r.t = 0; pintaRonda(true); };
$('#examina').onclick = examina; $('#limpia').onclick = () => lienzo(); $('#otrapieza').onclick = () => lienzo(true);
document.addEventListener('idioma', () => { document.title = T('Inspector de calidad con IA', 'AI quality inspector'); pestanas(); if (D[E.c]) { campos(); cuentas(); pintaRonda(); dictamen(); } });
addEventListener('resize', () => D[E.c] && nube()); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => D[E.c] && nube());
elige('capsules');
