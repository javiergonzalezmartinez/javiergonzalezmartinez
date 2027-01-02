{
  const F = FICHAS, M = MOTOR, D = DATOS, $ = id => document.getElementById(id), en = () => IDIOMA.cual() === 'en';
  const t = s => { const i = s.indexOf('|'); return i < 0 ? s : en() ? s.slice(i + 1) : s.slice(0, i); }, P = F.PRUEBAS;
  const num = (v, d = 0) => v.toLocaleString(en() ? 'en-GB' : 'es-ES', { maximumFractionDigits: d, minimumFractionDigits: d, useGrouping: 'always' });
  const eur = v => en() ? '€' + num(v) : num(v) + ' €', pct = v => num(v * 100) + (en() ? '%' : ' %'), MAQ = Object.fromEntries(F.maquinas.map(m => [m.id, m]));
  const foto = (m, p) => `fotos/${m}${p ? '-' + p : ''}.webp`, baja = s => s[0].toLowerCase() + s.slice(1);
  const NOM = { correctivo: 'Dejar que rompa|Let it break', preventivo: 'Cambiar por horas|Change by hours', predictivo: 'Vigilar y cambiar al avisar|Watch, change on warning', legal: 'Revisión obligatoria|Mandatory check', mezcla: 'Lo mejor para cada pieza|Best for each part' };
  const CORTO = { correctivo: 'Correctivo|Corrective', preventivo: 'Preventivo|Preventive', predictivo: 'Predictivo|Predictive', legal: 'Obligatorio|Mandatory', mezcla: 'Mezcla|Mix' };
  const REPUESTO = { guardar: 'Tenerlo en la estantería|Keep one on the shelf', pactar: 'Pactar la entrega con el proveedor|Agree delivery with the supplier', pedir: 'Pedirlo al avisar|Order it on warning', repara: 'Se repara, no se guarda|Repaired, not stocked' };
  const VISTAS = { bomba: [.62, .38], cinta: [.6, .42], compresor: [.5, .32], cnc: [.55, .3], prensa: [.6, .26], robot: [.35, .22], reductor: [-.55, .42], ventilador: [2.55, .34] };
  const Q = new URLSearchParams(location.search), E = { m: MAQ[Q.get('m')] ? Q.get('m') : 'bomba', p: null, conf: { horas: 4000, prog: .25 }, hora: {}, cambios: {}, semilla: 3 };
  E.p = MAQ[E.m].piezas.some(p => p.id === Q.get('p')) ? Q.get('p') : 'rodamiento_delantero'; if (!MAQ[E.m].piezas.some(p => p.id === E.p)) E.p = MAQ[E.m].piezas[0].id;
  const ficha = (m, id) => { const p = MAQ[m].piezas.find(x => x.id === id); return { ...p, ...E.cambios[m + '/' + id] }; };
  const maq = m => ({ ...MAQ[m], piezas: MAQ[m].piezas.map(p => ficha(m, p.id)) });
  const conf = m => ({ ...E.conf, hora: E.hora[m] || MAQ[m].hora }), decide = (m, id) => M.decide(ficha(m, id), conf(m), P);
  // Las horas de marcha se dicen como las diría alguien del taller.
  function cada(h) { const s = h / E.conf.horas * 52; const r = h < 100 ? num(h) + ' h' : num(Math.round(h / (h > 3000 ? 100 : 10)) * (h > 3000 ? 100 : 10)) + ' h', dd = s * 7; const q = s > 78 ? num(s / 52, s > 260 ? 0 : 1) + t(' años| years') : s > 9 ? num(s / 4.35) + t(' meses| months') : s >= 1.6 ? num(s) + t(' semanas| weeks') : dd >= 1.6 ? num(dd) + t(' días| days') : dd > .7 ? t('un día|one day') : ''; return q ? `${r} (${q})` : r; }
  const queHacer = d => d.que === 'legal' ? t('Probar y apuntar cuando diga el fabricante|Test and log as the maker says') : d.que === 'correctivo' ? t('Cambiarla cuando falle|Replace it when it fails') : d.que === 'preventivo' ? t('Cambiarla a las |Replace at ') + cada(d.pre.t) : `${t(P[d.pred.tec].n)}${d.pred.sensor ? t(', con sensor fijo|, with a fixed sensor') : t(' cada | every ') + cada(d.pred.cada)}`;
  const barras = (l, max) => l.map(b => `<div class="${b.gana ? 'gana' : ''}"><span>${b.n}</span><b>${b.v}</b><div class="pista"><i style="width:${Math.max(.5, b.x / max * 100)}%;--c:${b.c}"></i></div>${b.nota ? `<span class="nota">${b.nota}</span>` : ''}</div>`).join('');

  // ---- máquina y ficha
  let visor = null, tocado = false;
  function tira() { $('tira').innerHTML = F.maquinas.map(m => `<button type="button" data-m="${m.id}" aria-pressed="${m.id === E.m}"><img src="fotos/mini-${m.id}.webp" alt="" width="85" height="64">${t(m.n)}</button>`).join(''); }
  $('tira').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) elige(b.dataset.m); });
  function pintaFicha() {
    const d = decide(E.m, E.p), p = d.p, max = Math.max(d.cor, d.pre.coste, d.pred ? d.pred.coste : 0), v = k => `var(--${k})`;
    const op = d.que === 'legal' ? '' : `<div class="barras">${barras([
      { n: t(NOM.correctivo), x: d.cor, v: eur(d.cor), c: v('correctivo'), gana: d.que === 'correctivo' },
      { n: t(NOM.preventivo), x: d.pre.coste, v: eur(d.pre.coste), c: v('preventivo'), gana: d.que === 'preventivo' },
      ...(d.pred ? [{ n: t(NOM.predictivo), x: d.pred.coste, v: eur(d.pred.coste), c: v('predictivo'), gana: d.que === 'predictivo' }] : [])], max)}</div><p class="nota">${t('Coste al año, con supuestos de partida.|Yearly cost, on starting assumptions.')}${d.pred ? '' : t(' Esta pieza no avisa: no se puede vigilar.| This part gives no warning, so it cannot be watched.')}</p>`;
    $('ficha').innerHTML = `<div class="cab"><img src="${foto(E.m, p.id)}" alt="" width="480" height="400"><div><h2>${t(p.n)}</h2><p class="nota">${t(F.FAMILIAS[p.t.f])}</p></div></div><p>${t(p.t.hace)}</p>
      <dl><div><dt>${t('Cómo falla|How it fails')}</dt><dd>${t(p.t.falla)}</dd></div><div><dt>${t('Cómo avisa|How it warns')}</dt>${Object.entries(p.t.p).slice(0, 2).map(([k, x]) => `<dd>${t(P[k].n)}: ${baja(t(x))}</dd>`).join('')}</div><div><dt>${t('Cómo alargarle la vida|How to make it last')}</dt><dd>${t(p.t.previene)}</dd></div></dl>
      ${op}<p class="veredicto" style="--c:${v(d.que)}">${d.que === 'legal' ? t('Seguridad: se prueba siempre, sin mirar el coste.|Safety: always tested, whatever the cost.') : queHacer(d) + '.'}</p>
      <div class="pasa"><button type="button" class="boton claro" data-paso="-1">${t('Anterior|Previous')}</button><button type="button" class="boton claro" data-paso="1">${t('Siguiente|Next')}</button></div>`;
  }
  $('ficha').addEventListener('click', ev => { const b = ev.target.closest('[data-paso]'); if (!b) return; const l = MAQ[E.m].piezas, i = l.findIndex(p => p.id === E.p); pieza(l[(i + +b.dataset.paso + l.length) % l.length].id); });
  const apunta = () => { try { const u = new URL(location); u.searchParams.set('m', E.m); u.searchParams.set('p', E.p); history.replaceState(null, '', u); } catch { /* sin historial no se comparte el enlace */ } };
  function pieza(id, mueve = true) { E.p = id; if (mueve) { tocado = true; apunta(); } pintaFicha(); detalle(); tabla(); if (visor) visor.marca(tocado ? id : null); }
  const poster = () => { const i = $('poster'); i.src = foto(E.m, $('abre').value > 50 ? 'despiece' : ''); i.alt = t(MAQ[E.m].n); };
  const rotulo = () => { $('mq-n').textContent = t(MAQ[E.m].n); $('mq-q').textContent = t(MAQ[E.m].que); };
  async function modelo() {
    if (!visor) return; const id = E.m;
    try { const d = window.MODELOS ? Uint8Array.from(atob(window.MODELOS[id]), c => c.charCodeAt(0)).buffer : await (await fetch(`modelos/${id}.glb`)).arrayBuffer(); if (id !== E.m) return; if (await visor.carga(d, VISTAS[id])) { $('poster').hidden = true; $('escena').querySelector('canvas').style.visibility = ''; visor.marca(tocado ? E.p : null); } }
    catch (e) { console.error(e); $('poster').hidden = false; }
  }
  function elige(id, p) { E.m = id; E.p = p || MAQ[id].piezas[0].id; tocado = !!p; apunta(); tira(); rotulo(); if (visor) $('escena').querySelector('canvas').style.visibility = 'hidden'; $('poster').hidden = false; poster(); modelo(); pintaFicha(); plan(); }
  $('abre').addEventListener('input', () => { const k = $('abre').value / 100; if (visor) visor.despieza(k); });
  window.monta3d = () => {
    try { visor = VISOR.crea($('escena'), { alTocar: p => pieza(p) }); } catch (e) { console.error(e); return; }   // sin WebGL se queda la foto
    $('escena').querySelector('canvas').style.visibility = 'hidden'; $('escena').querySelector('canvas').setAttribute('aria-hidden', 'true'); visor.despieza($('abre').value / 100); modelo();
  };

  // ---- gráficas
  const lienzo = (id, ml = 46, mb = 30, mt = 14, mr = 14) => { const s = $(id), W = s.clientWidth || 600, H = s.clientHeight || 290; s.setAttribute('viewBox', `0 0 ${W} ${H}`); return { s, W, H, x0: ml, x1: W - mr, y0: H - mb, y1: mt }; };
  const ruta = l => l.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  const txt = (x, y, s, c = 's', a = 'start') => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a}">${s}</text>`;
  const pasos = (max, n = 5) => { const b = 10 ** Math.floor(Math.log10(max / n)), k = [1, 2, 5, 10].find(q => max / (b * q) <= n) * b, l = []; for (let v = 0; v <= max * 1.0001; v += k) l.push(v); return l; };
  function mueve(id, fn) { const s = $(id); s.addEventListener('pointermove', ev => { const q = s.getBoundingClientRect(); fn((ev.clientX - q.left) / q.width * s.viewBox.baseVal.width); }); s.addEventListener('pointerdown', ev => { const q = s.getBoundingClientRect(); fn((ev.clientX - q.left) / q.width * s.viewBox.baseVal.width); }); }

  // ---- rodamientos de verdad
  const R = []; D.ensayos.forEach(e => e.cojinetes.filter(c => c.roto).forEach(c => R.push({ e, c, esp: Uint8Array.from(atob(c.e), x => x.charCodeAt(0)) })));
  const PARTE = { exterior: 'pista exterior|outer race', interior: 'pista interior|inner race', rodillo: 'rodillo|roller' }, ORD = ['Primer|First', 'Segundo|Second', 'Tercer|Third'];
  let r = R.findIndex(x => x.e.id === 2), k = 0, anda = null, suena = -1;
  const MOM = ['Sano|Healthy', 'Primer aviso|First warning', 'A medio camino|Halfway there', 'Casi roto|Nearly broken'];
  const golpeEn = (x, h) => { const i = x.e.t.findIndex(v => v >= h); return x.c.golpe[i < 0 ? x.c.golpe.length - 1 : i]; };
  function dura(h) { return h >= 48 ? [num(h / 24, h < 240 ? 1 : 0), t(' días| days')] : [num(h, h < 10 ? 1 : 0), t(' horas| hours')]; }
  function botonesR() {
    $('ensayos').innerHTML = R.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === r}">${t(ORD[x.e.id - 1])} ${t('ensayo|test')}: ${t(PARTE[x.c.roto])}</button>`).join('');
    $('sonidos').innerHTML = MOM.map((m, i) => `<button type="button" data-i="${i}" aria-pressed="${i === suena}">${t(m)}</button>`).join('');
    $('marcha').textContent = anda ? t('Parar|Pause') : t('Dar marcha|Run it');
  }
  function rodamiento() {
    const x = R[r], h = x.e.te[k], queda = x.e.horas - h, g = golpeEn(x, h), av = x.c.aviso.golpe; $('hora').max = x.e.te.length - 1; $('hora').value = k; const [a, b] = dura(queda);
    $('r-donde').textContent = t('Le quedan|Time left'); $('r-queda').textContent = queda < .3 ? t('Se acabó|It is over') : a + b; $('hora').setAttribute('aria-valuetext', num(h) + ' h');
    $('r-dice').textContent = queda > av ? t(`Lleva ${num(h)} horas y suena como el primer día. Nada que hacer.|After ${num(h)} hours it sounds like day one. Nothing to do.`) : queda > av * .4 ? t(`Los golpes se han multiplicado por ${num(g, g < 10 ? 1 : 0)}. Hay tiempo para pedir el recambio y elegir el día.|The knocks are ${num(g, g < 10 ? 1 : 0)} times stronger. There is time to order the part and pick the day.`) : t(`Golpea ${num(g, g < 10 ? 1 : 0)} veces más que de nuevo. Hay que pararlo ya.|It knocks ${num(g, g < 10 ? 1 : 0)} times harder than when new. Stop it now.`);
    espectro(x, h); nivel(x, h);
  }
  function espectro(x, h) {
    const L = lienzo('g-espectro', 14), n = 400, X = f => L.x0 + f / 800 * (L.x1 - L.x0), Y = v => L.y0 - v / 255 * (L.y0 - L.y1 - 26), f0 = D.golpes[x.c.roto]; let s = '';
    for (const v of [0, 200, 400, 600, 800]) s += txt(X(v), L.H - 8, v, 's', v === 800 ? 'end' : v ? 'middle' : 'start');
    for (const q of [1, 2, 3]) { const f = f0 * q; if (f < 800) s += `<line x1="${X(f)}" x2="${X(f)}" y1="${L.y1 + 20}" y2="${L.y0}" stroke="var(--predictivo)" stroke-dasharray="3 4" opacity=".8"/>`; }
    s += txt(X(f0) - 6, L.y1 + 12, t(`Golpe de la ${t(PARTE[x.c.roto])}|${t(PARTE[x.c.roto])} knock`).replace('de la rodillo', 'del rodillo').replace(/^./, c => c.toUpperCase()), '', X(f0) > 200 ? 'end' : 'start');
    const pts = []; for (let i = 2; i < n; i++) pts.push([X(i * 2 + 1), Y(x.esp[k * n + i])]);
    s += `<path d="${ruta(pts)}L${X(800)} ${L.y0}L${X(4)} ${L.y0}Z" fill="var(--tinta)" opacity=".14"/><path d="${ruta(pts)}" fill="none" stroke="var(--tinta)" stroke-width="1.6" stroke-linejoin="round"/><line x1="${L.x0}" x2="${L.x1}" y1="${L.y0}" y2="${L.y0}" stroke="var(--gris)"/>`;
    L.s.innerHTML = s; L.s.setAttribute('aria-label', t('Ritmos de golpe del rodamiento en el momento elegido|Knock rates of the bearing at the chosen moment')); $('e-nota').textContent = t('Golpes por segundo. Más alto es más fuerte|Knocks per second. Taller is stronger'); $('t-espectro').textContent = '';
  }
  function nivel(x, h) {
    const L = lienzo('g-nivel', 40, 30, 16, 20), T = x.e.t, fin = x.e.horas, X = v => L.x0 + v / fin * (L.x1 - L.x0), mx = Math.max(10, ...x.e.cojinetes.flatMap(c => c.golpe)) * 1.15, Y = v => L.y0 - Math.log(Math.max(.7, v) / .7) / Math.log(mx / .7) * (L.y0 - L.y1); let s = '';
    for (const v of [1, 2, 5, 10, 20, 50]) if (v < mx) s += `<line x1="${L.x0}" x2="${L.x1}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v === 2 ? 'var(--tinta)' : 'var(--raya)'}" ${v === 2 ? 'stroke-dasharray="5 4"' : ''}/>` + txt(L.x0 - 7, Y(v) + 5, '×' + v, v === 2 ? '' : 's', 'end');
    for (const v of pasos(fin, L.W < 420 ? 3 : 5)) s += txt(X(v), L.H - 8, num(v) + (v ? '' : ' h'), 's', v ? 'middle' : 'start');
    s += txt(L.x0 + 6, Y(2) - 7, t('Aviso|Warning'), '');
    for (const c of x.e.cojinetes) if (c !== x.c) s += `<path d="${ruta(c.golpe.map((v, i) => [X(T[i]), Y(v)]))}" fill="none" stroke="var(--gris)" stroke-width="1.5"/>`;
    s += `<path d="${ruta(x.c.golpe.map((v, i) => [X(T[i]), Y(v)]))}" fill="none" stroke="var(--predictivo)" stroke-width="2.6" stroke-linejoin="round"/>`;
    s += `<line x1="${X(h)}" x2="${X(h)}" y1="${L.y1}" y2="${L.y0}" stroke="var(--tinta)"/><circle cx="${X(h)}" cy="${Y(golpeEn(x, h))}" r="6" fill="var(--predictivo)" stroke="var(--fondo)" stroke-width="2"/>`;
    L.s.innerHTML = s; L.s.setAttribute('aria-label', t('Subida de los golpes a lo largo del ensayo|Growth of the knocks over the test')); $('n-nota').textContent = t('Azul, el que se rompió. Gris, los otros tres del mismo eje|Blue, the one that broke. Grey, the other three on the same shaft'); $('t-nivel').textContent = t(`A las ${num(h)} h: por ${num(golpeEn(x, h), 1)}|At ${num(h)} h: times ${num(golpeEn(x, h), 1)}`);
    L.s._x = v => (v - L.x0) / (L.x1 - L.x0) * fin;
  }
  mueve('g-nivel', v => { const x = R[r], h = $('g-nivel')._x(v); k = x.e.te.reduce((b, q, i) => Math.abs(q - h) < Math.abs(x.e.te[b] - h) ? i : b, 0); rodamiento(); });
  const calla = () => { $('audio').pause(); suena = -1; }, frena = () => { clearInterval(anda); anda = null; };
  $('ensayos').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { r = +b.dataset.i; k = 0; frena(); calla(); botonesR(); rodamiento(); } });
  $('hora').addEventListener('input', () => { k = +$('hora').value; if (anda) { frena(); botonesR(); } rodamiento(); });
  $('marcha').addEventListener('click', () => { if (anda) frena(); else { const n = R[r].e.te.length - 1; if (k >= n) k = 0; anda = setInterval(() => { k++; rodamiento(); if (k >= n) { frena(); botonesR(); } }, 130); } botonesR(); });
  $('sonidos').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const i = +b.dataset.i, x = R[r]; if (suena === i) { calla(); botonesR(); return; } frena(); suena = i; const h = x.c.oye[i]; k = x.e.te.reduce((a, q, j) => Math.abs(q - h) < Math.abs(x.e.te[a] - h) ? j : a, 0); $('audio').src = (window.SONIDOS || {})[`e${x.e.id}-c${x.c.n}-${i}`] || `sonido/e${x.e.id}-c${x.c.n}-${i}.mp3`; $('audio').play().catch(() => { calla(); botonesR(); }); botonesR(); rodamiento(); });
  $('audio').addEventListener('ended', () => { suena = -1; botonesR(); });
  function avisos() {
    const max = Math.max(...R.map(x => x.c.aviso.golpe)), h = v => num(v, v < 10 ? 1 : 0) + ' h';
    $('avisos').innerHTML = R.map(x => `<div><span><b>${t(ORD[x.e.id - 1])} ${t('ensayo|test')}, ${t(PARTE[x.c.roto])}</b></span><b>${h(x.c.aviso.golpe)}</b><div class="pista"><i style="width:${x.c.aviso.golpe / max * 100}%;--c:var(--predictivo)"></i></div><span>${t('Mirando si vibra más en general|Checking overall vibration')}</span><b>${h(x.c.aviso.nivel)}</b><div class="pista"><i style="width:${x.c.aviso.nivel / max * 100}%"></i></div></div>`).join('');
    const c = R.map(x => x.c.aviso.ciego), otros = D.ensayos.flatMap(e => e.cojinetes).filter(x => !x.roto), dan = otros.filter(x => x.aviso.golpe !== null).length;
    $('ciego').textContent = t(`En ${dan} de los ${otros.length} rodamientos que no acabaron rotos también salta el aviso cerca del final, porque la vibración viaja por el eje: dice que hay uno dañado, y el que más golpea dice cuál. Si el listón se elige sin mirar el ensayo que se examina, tres avisos quedan casi igual y el del rodillo salta ${num(Math.max(...c))} horas antes de la rotura, demasiado pronto para fiarse.|In ${dan} of the ${otros.length} bearings that did not end up broken the warning also fires near the end, because vibration travels along the shaft: it says one is damaged, and the loudest says which. If the threshold is chosen without looking at the test being judged, three warnings barely move and the roller’s fires ${num(Math.max(...c))} hours before failure, too early to trust.`);
  }

  // ---- fresas
  const J = D.fresas.juegos; let j = Math.max(0, J.findIndex(x => x.caso === 11));
  function fresas() {
    const e = D.fresas.error, mm = v => num(v, 3) + ' mm', max = e.minutos;
    $('errores').innerHTML = barras([{ n: t('Solo los minutos de corte|Cutting minutes only'), x: e.minutos, v: mm(e.minutos), c: 'var(--gris)' }, { n: t('Minutos, material y tipo de corte|Minutes, material and type of cut'), x: e.reloj, v: mm(e.reloj), c: 'var(--preventivo)' }, { n: t('Lo mismo y la corriente del motor|The same plus motor current'), x: e.corriente, v: mm(e.corriente), c: 'var(--predictivo)' }, { n: t('Lo mismo y cinco sensores|The same plus five sensors'), x: e.todos, v: mm(e.todos), c: 'var(--gris)', nota: t(`Error medio del desgaste en ${D.fresas.medidas} medidas. Menos es mejor.|Mean wear error over ${D.fresas.medidas} measurements. Lower is better.`) }], max);
    $('juego').innerHTML = J.map((x, i) => `<option value="${i}">${i + 1}. ${x.acero ? t('Acero|Steel') : t('Fundición|Cast iron')}, ${num(x.prof, 2)} mm</option>`).join(''); $('juego').value = j; grFresa();
  }
  function grFresa() {
    const x = J[j], L = lienzo('g-fresa', 44, 30, 16, 18), mX = Math.max(...x.min) * 1.04, mY = Math.max(.6, ...x.vb.filter(v => v != null), ...x.corriente, ...x.reloj) * 1.08, X = v => L.x0 + v / mX * (L.x1 - L.x0), Y = v => L.y0 - v / mY * (L.y0 - L.y1); let s = '';
    for (const v of pasos(mY, 4)) s += `<line x1="${L.x0}" x2="${L.x1}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--raya)"/>` + txt(L.x0 - 7, Y(v) + 5, num(v, 1), 's', 'end'); for (const v of pasos(mX, 5)) s += txt(X(v), L.H - 8, num(v) + (v ? '' : ' min'), 's', v ? 'middle' : 'start');
    for (const [q, c] of [['reloj', 'preventivo'], ['corriente', 'predictivo']]) s += `<path d="${ruta(x[q].map((v, i) => [X(x.min[i]), Y(v)]))}" fill="none" stroke="var(--${c})" stroke-width="2.4" stroke-linejoin="round"/>`;
    x.vb.forEach((v, i) => { if (v != null) s += `<circle cx="${X(x.min[i])}" cy="${Y(v)}" r="5" fill="var(--tinta)" stroke="var(--papel)" stroke-width="2"/>`; });
    L.s.innerHTML = s; L.s.setAttribute('aria-label', t('Desgaste medido y predicho según los minutos de corte|Measured and predicted wear by cutting minutes')); $('t-fresa').innerHTML = `<span class="que" style="--c:var(--tinta)">${t('Medido, en mm|Measured, in mm')}</span> &nbsp; <span class="que" style="--c:var(--preventivo)">${t('Reloj|Clock')}</span> &nbsp; <span class="que" style="--c:var(--predictivo)">${t('Reloj y corriente|Clock and current')}</span>`;
    L.s._x = v => (v - L.x0) / (L.x1 - L.x0) * mX;
  }
  mueve('g-fresa', v => { const x = J[j], h = $('g-fresa')._x(v), i = x.min.reduce((b, q, n) => Math.abs(q - h) < Math.abs(x.min[b] - h) ? n : b, 0); $('t-fresa').textContent = t(`Minuto ${num(x.min[i])}: medido ${x.vb[i] == null ? 'sin medir' : num(x.vb[i], 2)}, reloj ${num(x.reloj[i], 2)}, con corriente ${num(x.corriente[i], 2)} mm|Minute ${num(x.min[i])}: measured ${x.vb[i] == null ? 'not taken' : num(x.vb[i], 2)}, clock ${num(x.reloj[i], 2)}, with current ${num(x.corriente[i], 2)} mm`); });
  $('juego').addEventListener('change', () => { j = +$('juego').value; grFresa(); });

  // ---- plan
  let PL = null;
  function plan() {
    const m = E.m, c = conf(m); PL = M.plan(maq(m), c, P); const T = PL.total, n = q => PL.filas.filter(f => f.que === q).length, max = T.correctivo;
    $('pl-titulo').textContent = t(`El plan: ${baja(t(MAQ[m].n))}|The plan: ${baja(t(MAQ[m].n))}`);
    const un = (v, s, p) => num(v) + ' ' + t(v === 1 ? s : p);
    $('pl-dice').textContent = t(`Vigila ${un(n('predictivo'), 'pieza', 'piezas')}${n('correctivo') ? ',' : ' y'} cambia ${num(n('preventivo'))} por horas${n('correctivo') ? ` y deja romper ${num(n('correctivo'))}` : ''}${n('legal') ? `. ${n('legal') > 1 ? num(n('legal')) + ' más van' : 'Otra va'} por norma` : ''}. Ahorras ${eur(T.correctivo - T.mezcla)} al año frente a esperar a que rompa todo.|Watch ${un(n('predictivo'), '|part', '|parts')}${n('correctivo') ? ',' : ' and'} change ${num(n('preventivo'))} by hours${n('correctivo') ? ` and let ${num(n('correctivo'))} break` : ''}${n('legal') ? `. ${n('legal') > 1 ? num(n('legal')) + ' more follow' : 'One more follows'} safety rules` : ''}. That saves ${eur(T.correctivo - T.mezcla)} a year against waiting for everything to fail.`);
    $('c-maquina').innerHTML = F.maquinas.map(x => `<option value="${x.id}">${t(x.n)}</option>`).join(''); $('c-maquina').value = m;
    $('c-hora').value = c.hora; $('c-horas').value = c.horas; $('c-prog').value = c.prog * 100; $('o-hora').textContent = eur(c.hora); $('o-horas').textContent = num(c.horas) + ' h'; $('o-prog').textContent = pct(c.prog);
    $('totales').innerHTML = barras(['correctivo', 'preventivo', 'predictivo', 'mezcla'].map(q => ({ n: q === 'mezcla' ? t(NOM.mezcla) : t('Todo: |All: ') + baja(t(NOM[q])), x: T[q], v: eur(T[q]), c: `var(--${q})`, gana: q === 'mezcla' })), max) + `<p class="nota">${n('legal') ? t('Las revisiones obligatorias van en las cuatro.|Mandatory checks are in all four.') : ''}</p>`;
    lineas(); tabla(); detalle();
  }
  function lineas() {
    const s = M.simula(PL, { ...conf(E.m), PRUEBAS: P }, E.semilla), consum = PL.filas.filter(f => f.p.eta < 500).map(f => baja(t(f.p.n)));
    $('lineas').innerHTML = M.MANERAS.map(q => `<div class="linea"><b>${t(CORTO[q])}</b><div class="tiempo" role="img" aria-label="${num(s[q].averias)} ${t('averías|breakdowns')}">${s[q].eventos.map(e => `<i class="k-${e.tipo}" style="left:${(e.t * 100).toFixed(2)}%"></i>`).join('')}</div><span>${num(s[q].averias)} ${t(s[q].averias === 1 ? 'avería|breakdown' : 'averías|breakdowns')}<br>${eur(s[q].coste)}</span></div>`).join('');
    $('suerte-nota').textContent = t('Una tirada al azar: la suerte cambia, la media es la de arriba.|One random run: luck varies, the average is the one above.') + (consum.length ? t(` Sin contar: ${consum.join(', ')}.| Leaves out: ${consum.join(', ')}.`) : '');
  }
  function tabla() {
    if (!PL) return; const cab = ['Pieza|Part', 'Qué conviene|Best approach', 'Qué hacer|What to do', 'Al año|Per year', 'Recambio|Spare'].map(t);
    $('tabla').tHead.innerHTML = `<tr>${cab.map((c, i) => `<th${i === 3 ? ' class="num"' : ''}>${c}</th>`).join('')}</tr>`;
    $('tabla').tBodies[0].innerHTML = [...PL.filas].sort((a, b) => b.cor - a.cor).map(f => `<tr class="${f.p.id === E.p ? 'marcada' : ''}"><td><button type="button" data-p="${f.p.id}"><img src="${foto(E.m, f.p.id)}" alt="" width="54" height="45" loading="lazy">${t(f.p.n)}</button></td><td data-l="${cab[1]}"><span class="que" style="--c:var(--${f.que})">${t(CORTO[f.que])}</span></td><td data-l="${cab[2]}">${queHacer(f)}</td><td class="num" data-l="${cab[3]}">${eur(f.coste)}</td><td data-l="${cab[4]}">${f.repuesto ? t(REPUESTO[f.repuesto]) : t('Según el fabricante|As the maker says')}</td></tr>`).join('');
  }
  $('tabla').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { pieza(b.dataset.p); $('detalle').scrollIntoView({ block: 'start', behavior: 'smooth' }); } });
  $('c-maquina').addEventListener('change', () => elige($('c-maquina').value));
  $('c-hora').addEventListener('input', () => { E.hora[E.m] = +$('c-hora').value; plan(); pintaFicha(); }); $('c-horas').addEventListener('input', () => { E.conf.horas = +$('c-horas').value; plan(); pintaFicha(); }); $('c-prog').addEventListener('input', () => { E.conf.prog = $('c-prog').value / 100; plan(); pintaFicha(); });
  for (const i of ['c-hora', 'c-horas', 'c-prog']) $(i).addEventListener('change', almacen);
  $('suerte').addEventListener('click', () => { E.semilla++; lineas(); });
  $('csv').addEventListener('click', () => {
    const q = v => '"' + String(v).replace(/"/g, '""') + '"', s = en() ? ',' : ';', l = [['Máquina|Machine', 'Pieza|Part', 'Qué conviene|Best approach', 'Qué hacer|What to do', 'Cuidados|Care', 'Coste al año (€)|Yearly cost (€)', 'Si se deja romper (€)|If left to break (€)', 'Recambio|Spare'].map(t), ...PL.filas.map(f => [t(MAQ[E.m].n), t(f.p.n), t(CORTO[f.que]), queHacer(f), t(f.p.t.previene), Math.round(f.coste), Math.round(f.cor), f.repuesto ? t(REPUESTO[f.repuesto]) : ''])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + l.map(x => x.map(q).join(s)).join('\r\n')], { type: 'text/csv' })); a.download = `plan-${E.m}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  // Una pieza con los números de quien la mira. Los mandos de vida, precio y horas van en escala logarítmica alrededor del valor de partida.
  const LOG = { eta: 10, precio: 10, ha: 8 }, alMando = (k, v) => 50 + 50 * Math.log(v / MAQ[E.m].piezas.find(p => p.id === E.p)[k]) / Math.log(LOG[k]), delMando = (k, x) => MAQ[E.m].piezas.find(p => p.id === E.p)[k] * LOG[k] ** ((x - 50) / 50);
  const redondo = v => { const b = 10 ** Math.max(-1, Math.floor(Math.log10(v)) - 1); return Math.round(v / b) * b; };
  const FORMA = b => b < 1.15 ? t('Por sorpresa, a cualquier edad|By surprise, at any age') : b < 2.2 ? t('Se desgasta, con mucha variación|Wears out, widely spread') : b < 3.3 ? t('Se desgasta|Wears out') : t('Casi siempre a la misma edad|Nearly always at the same age');
  function detalle() {
    const d = decide(E.m, E.p), p = d.p, c = { ...M.BASE, ...conf(E.m) }; $('d-titulo').textContent = t(p.n);
    for (const q of ['eta', 'precio', 'ha']) $('d-' + q).value = alMando(q, p[q]); $('d-beta').value = p.beta;
    $('do-eta').textContent = cada(p.eta); $('do-precio').textContent = eur(p.precio); $('do-ha').textContent = num(p.ha, p.ha < 10 ? 1 : 0) + ' h'; $('do-beta').textContent = FORMA(p.beta); $('d-vuelve').hidden = !E.cambios[E.m + '/' + E.p];
    $('d-dice').textContent = d.que === 'legal' ? t('Es una pieza de seguridad. La cuenta está para que la veas, no para decidir con ella.|This is a safety part. The sums are there to look at, not to decide with.') : d.que === 'correctivo' ? t('Cambiarla antes no ahorra: o falla por sorpresa a cualquier edad, o su avería cuesta poco. Ten una a mano.|Changing it early saves nothing: either it fails by surprise at any age, or its failure is cheap. Keep one handy.') : d.que === 'preventivo' ? t(`Sale a cuenta cambiarla a las ${cada(d.pre.t)}, aunque siga funcionando.|It pays to change it at ${cada(d.pre.t)}, even if it still works.`) : t(`${t(P[d.pred.tec].n)} lo ve venir unas ${num(d.pred.util / .85)} horas antes y pilla ${num(d.pred.pilla * 10)} de cada 10 fallos.|${t(P[d.pred.tec].n)} sees it coming about ${num(d.pred.util / .85)} hours ahead and catches ${num(d.pred.pilla * 10)} in 10 failures.`);
    const L = lienzo('g-curva', 62, 30, 20, 18), cu = M.curva(p, c, 160, 2), tope = Math.max(d.cor * 1.7, d.pre.coste * 2.2), mX = p.eta * 2, X = v => L.x0 + v / mX * (L.x1 - L.x0), Y = v => L.y0 - Math.min(v, tope) / tope * (L.y0 - L.y1); let s = '';
    for (const v of pasos(tope, 4)) s += `<line x1="${L.x0}" x2="${L.x1}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--raya)"/>` + txt(L.x0 - 7, Y(v) + 5, eur(v), 's', 'end'); for (const v of pasos(mX, L.W < 420 ? 3 : 5)) s += txt(X(v), L.H - 8, num(v) + (v ? '' : ' h'), 's', v ? 'middle' : 'start');
    const raya = (v, col, n, sube) => `<line x1="${L.x0}" x2="${L.x1}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--${col})" stroke-width="2" stroke-dasharray="6 4"/>` + txt(L.x1, Y(v) + (sube ? -7 : 18), n, '', 'end');
    s += raya(d.cor, 'correctivo', t('Dejar que rompa|Let it break'), true); if (d.pred) s += raya(d.pred.coste, 'predictivo', t('Vigilar|Watch'), d.pred.coste < d.pre.coste ? Y(d.pred.coste) > L.y0 - 24 : true);
    s += `<path d="${ruta(cu.filter(q => q.coste <= tope).map(q => [X(q.t), Y(q.coste)]))}" fill="none" stroke="var(--preventivo)" stroke-width="3" stroke-linejoin="round"/>`;
    if (d.pre.t < mX) s += `<circle cx="${X(d.pre.t)}" cy="${Y(d.pre.coste)}" r="7" fill="var(--preventivo)" stroke="var(--fondo)" stroke-width="2"/>`;
    L.s.innerHTML = s; L.s.setAttribute('aria-label', t('Coste al año según cada cuánto se cambia|Yearly cost by how often it is changed')); $('t-curva').textContent = d.pre.t < mX ? t(`Lo más barato por horas: cambiarla a las ${cada(d.pre.t)}, ${eur(d.pre.coste)} al año|Cheapest by hours: change it at ${cada(d.pre.t)}, ${eur(d.pre.coste)} a year`) : t('La curva no tiene un punto bajo: cambiarla antes no ayuda|The curve has no low point: changing it early does not help');
    L.s._x = v => (v - L.x0) / (L.x1 - L.x0) * mX; L.s._cu = cu;
  }
  mueve('g-curva', v => { const g = $('g-curva'), h = g._x(v), q = g._cu.reduce((a, b) => Math.abs(b.t - h) < Math.abs(a.t - h) ? b : a); $('t-curva').textContent = t(`Cambiándola a las ${cada(q.t)}: ${eur(q.coste)} al año|Changing it at ${cada(q.t)}: ${eur(q.coste)} a year`); });
  const toca = o => { const q = E.m + '/' + E.p; E.cambios[q] = { ...E.cambios[q], ...o }; plan(); pintaFicha(); };
  for (const q of ['eta', 'precio', 'ha']) $('d-' + q).addEventListener('input', () => toca({ [q]: redondo(delMando(q, +$('d-' + q).value)) })); $('d-beta').addEventListener('input', () => toca({ beta: +$('d-beta').value }));
  $('d-vuelve').addEventListener('click', () => { delete E.cambios[E.m + '/' + E.p]; plan(); pintaFicha(); });

  // ---- la avería
  let A = null, racha = { n: 0, min: 0 };
  function nueva(s = Math.floor(Math.random() * 1e9), m = F.maquinas[s % F.maquinas.length]) { A = M.averia(m, s); pintaA(); }
  function pintaA() {
    const m = A.maquina, hora = conf(m.id).hora; $('a-foto').src = foto(m.id); $('a-foto').alt = t(m.n); $('a-maquina').textContent = t(m.n); $('a-dice').textContent = t(A.rota.t.dice).replace(/\.$/, '');
    $('a-min').textContent = num(A.min) + ' min'; $('a-coste').textContent = t(`buscando. Van ${eur(A.min / 60 * hora)} de parada|searching. Downtime so far: ${eur(A.min / 60 * hora)}`);
    $('a-pistas').innerHTML = A.hechas.map(h => `<p class="${h.pista ? 'si' : 'no'}"><span>${t(P[h.tec].n)}</span><span>${t(h.pista || P[h.tec].nada)}</span></p>`).join('') + A.dichas.filter(id => m.piezas.find(p => p.id === id).tipo !== A.rota.tipo).map(id => `<p class="no"><span>${t('Abierta|Opened')}</span><span>${t(m.piezas.find(p => p.id === id).n)}: ${t('estaba bien.|it was fine.')}</span></p>`).join('');
    $('a-pruebas').innerHTML = Object.entries(P).map(([q, x]) => `<button type="button" data-t="${q}" ${A.hechas.some(h => h.tec === q) ? 'disabled' : ''}>${t(x.n)}<small>${x.min} min</small></button>`).join('');
    $('a-piezas').innerHTML = m.piezas.map(p => `<button type="button" data-p="${p.id}" ${A.dichas.includes(p.id) ? 'disabled' : ''}><img src="${foto(m.id, p.id)}" alt="" width="70" height="58" loading="lazy">${t(p.n)}</button>`).join('');
    $('a-juega').hidden = A.acabada; $('a-fin').hidden = !A.acabada;
    if (A.acabada) {
      const p = A.rota, d = M.decide(p, { ...conf(m.id) }, P), media = racha.min / racha.n, r = d.que === 'predictivo' ? t(`Con ${baja(t(P[d.pred.tec].n))} se podía haber visto unas ${num(d.pred.util / .85)} horas antes.|${t(P[d.pred.tec].n)} could have shown it about ${num(d.pred.util / .85)} hours earlier.`) : d.que === 'preventivo' ? t(`Cambiándola a las ${cada(d.pre.t)}, lo normal es que no hubiera llegado a romper.|Changed at ${cada(d.pre.t)}, it would most likely not have broken.`) : d.que === 'legal' ? t('Es una pieza de seguridad: sus pruebas periódicas están para esto.|It is a safety part: this is what its regular tests are for.') : t('Esta no compensa vigilarla: lo que ayuda es tener el recambio a mano.|Not worth watching this one: what helps is having the spare at hand.');
      $('a-fin').innerHTML = `<img src="${foto(m.id, p.id)}" alt="" width="480" height="400"><h3>${t('Era esto: |It was this: ')}${baja(t(p.n))}</h3><p>${t(p.t.falla)}</p><p>${t(`Ahora quedan ${num(p.ha, p.ha % 1 ? 1 : 0)} horas de reparación. En total, unos ${eur((A.min / 60 + p.ha) * hora + p.precio)}.|Now come ${num(p.ha, p.ha % 1 ? 1 : 0)} hours of repair. In all, about ${eur((A.min / 60 + p.ha) * hora + p.precio)}.`)}</p><p><b>${r}</b></p><p class="nota">${t(`Llevas ${num(racha.n)} ${racha.n === 1 ? 'avería' : 'averías'}, con ${num(media)} minutos de media.|${num(racha.n)} ${racha.n === 1 ? 'fault' : 'faults'} found, ${num(media)} minutes on average.`)}</p><div class="fila"><button type="button" class="boton" id="a-otra">${t('Otra avería|Another fault')}</button></div>`;
      $('a-otra').addEventListener('click', () => { nueva(); $('averia').scrollIntoView({ block: 'start' }); });
    }
  }
  $('a-pruebas').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b && M.prueba(A, b.dataset.t, P)) pintaA(); });
  $('a-piezas').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (M.señala(A, b.dataset.p)) { racha.n++; racha.min += A.min; } pintaA(); });

  // ---- almacén
  const liso = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function filtros() {
    const a = $('familia').value, b = $('decision').value; $('familia').innerHTML = `<option value="">${t('Todos|All')}</option>` + Object.entries(F.FAMILIAS).map(([q, n]) => `<option value="${q}">${t(n)}</option>`).join(''); $('familia').value = a;
    $('decision').innerHTML = `<option value="">${t('Todo|Any')}</option>` + ['predictivo', 'preventivo', 'correctivo', 'legal'].map(q => `<option value="${q}">${t(CORTO[q])}</option>`).join(''); $('decision').value = b;
  }
  let todas = false; $('mas').addEventListener('click', () => { todas = true; almacen(); });
  function almacen() {
    const q = liso($('busca').value.trim()).split(/\s+/).filter(Boolean), fa = $('familia').value, de = $('decision').value; let n = 0; const l = []; // de entrada se ven 24; el resto, al pedirlo
    for (const m of F.maquinas) for (const p of m.piezas) {
      n++; if (fa && p.t.f !== fa) continue; const d = decide(m.id, p.id); if (de && d.que !== de) continue; const tx = liso([p.n, m.n, p.t.hace, p.t.falla, p.t.dice, ...Object.values(p.t.p)].map(t).join(' ')); if (!q.every(w => tx.includes(w))) continue;
      l.push(`<button type="button" data-m="${m.id}" data-p="${p.id}"><img src="${foto(m.id, p.id)}" alt="" width="480" height="400" loading="lazy"><b>${t(p.n)}</b><small>${t(m.n)}, ${eur(p.precio)}</small><span class="que" style="--c:var(--${d.que})">${t(CORTO[d.que])}</span></button>`);
    }
    $('almacen').innerHTML = l.slice(0, todas ? l.length : 24).join(''); $('mas').hidden = todas || l.length <= 24; $('mas').textContent = t(`Ver las ${l.length}|Show all ${l.length}`); $('cuantas').textContent = l.length ? t(`${num(l.length)} de ${num(n)} piezas. Toca una para verla en su máquina. Precios supuestos.|${num(l.length)} of ${num(n)} parts. Tap one to see it in its machine. Assumed prices.`) : t('Ninguna pieza encaja. Prueba con otra palabra.|No part matches. Try another word.');
  }
  for (const i of ['busca', 'familia', 'decision']) $(i).addEventListener('input', almacen);
  $('almacen').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.m !== E.m) elige(b.dataset.m, b.dataset.p); else pieza(b.dataset.p); $('maquinas').querySelector('.taller').scrollIntoView({ block: 'start', behavior: 'smooth' }); });

  const TITULO = 'Taller de mantenimiento|Maintenance workshop';
  function todo() { document.title = t(TITULO); tira(); rotulo(); poster(); pintaFicha(); botonesR(); rodamiento(); avisos(); fresas(); plan(); pintaA(); filtros(); almacen(); }
  for (let s = 1; !A || A.rota.id !== 'rodamientos_salida'; s++) A = M.averia(MAQ.reductor, s);
  k = R[r].e.te.findIndex(h => R[r].e.horas - h <= R[r].c.aviso.golpe * .8);
  document.addEventListener('idioma', todo);
  let ancho = innerWidth; addEventListener('resize', () => { if (innerWidth !== ancho) { ancho = innerWidth; rodamiento(); grFresa(); detalle(); } });
}
