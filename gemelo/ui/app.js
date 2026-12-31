// Arranque, reloj, paneles y todo lo que se puede tocar.
import { Planta, ESTADOS, PREVISTAS } from '../motor/planta.js';
import { LSKU } from '../motor/datos.js';
import { suma, DIA, HORA } from '../motor/nucleo.js';
import { Mundo } from '../escena/mundo.js';
import { COLOR_ESTADO } from '../escena/vivo.js';
import { PANELES, PALANCAS, tarjeta, hora, fecha, valor } from './paneles.js';
import { VISITA, MOMENTOS } from './visita.js';
import { Sonido } from './sonido.js';
import { NOMQ, DE_SERIE, PLANTA, ponNombres, limpia } from './nombres.js';
import { ajuste, CAMPOS } from '../motor/ajustes.js';
import { compara as doble, copia } from '../motor/compara.js';
import { Tele } from './tele.js';

const $ = q => document.querySelector(q), movil = () => matchMedia('(max-width:860px)').matches, CLAVE = 'gemelo-v1', TOPE = 84;
const VEL = [[0, 'Pausa', 'Pausa'], [1, '×1', 'Tiempo real'], [10, '×10', 'Diez veces más rápido'], [60, '×60', 'Un minuto por segundo'], [600, '×600', 'Diez minutos por segundo'], [3600, '×3600', 'Una hora por segundo']];
let s, mu, sec = movil() ? null : 'ahora', u = {}, tele, vel = 1, tarj = null, paso = -1, etiq = true, ult = {}, abajo = false, son = new Sonido();
const espera = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
async function corre(p, t, av) { let c = performance.now(); while (p.t < t) { p.corre(Math.min(t, p.t + HORA)); if (performance.now() - c > 14) { av?.(p.t); await espera(); c = performance.now(); } } }
const lee = () => { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; } };
const foto = () => ({ semilla: s.semilla, interv: s.interv, t: Math.min(s.t, TOPE * DIA), nombres: u.nombres, real: u.real });
const guarda = () => { if (!s || s.t > TOPE * DIA) return; try { localStorage.setItem(CLAVE, JSON.stringify(foto())); } catch { /* sin permiso, no se guarda */ } };

async function carga(g) {
  $('#carga').hidden = false; u.nombres = g?.nombres || {}; u.real = g?.real || {}; ponNombres(u.nombres); await espera(); const fin = g && g.t > 8 * DIA && g.t < (TOPE + 1) * DIA ? g.t : 8 * DIA + 8.52 * HORA; let p; try { p = new Planta({}, g?.semilla || 20270111, (g?.interv || []).map(copia)); await corre(p, fin, t => { $('#carga i').style.width = t / fin * 100 + '%'; $('#carga p').textContent = `Jornada ${Math.floor(t / DIA) + 1}`; }); } catch (e) { if (!g) throw e; return carga(null); }
  s = p; if (mu) { location.reload(); return; }
  mu = new Mundo($('#c'), s, movil()); mu.alElegir = o => { tele?.para(); if (o && o.r === undefined && o.ref && !o.id && !o.troquel) o = null; elige(o); }; window.gemelo = { get s() { return s; }, mu, VISITA, ve, abre, corre }; tele = new Tele(() => s, mu, x => { $('#pie-tele').textContent = x || ''; $('#pie-tele').hidden = !x; }); $('#carga').hidden = true; if (!g) mu.vuela([72, 0, 44], movil() ? 98 : 104, -.62, .62, 1, 2.6); else mu.vuela([72, 0, 44], movil() ? 98 : 104, -.62, .62, 1, .01); marcaVel(); abre(sec); requestAnimationFrame(bucle);
}

// ---------- bucle ----------
let antes = 0, tPanel = 0, tGuarda = 0, ocupado = false, golpes = 0, tSold = 0;
function bucle(ms) {
  requestAnimationFrame(bucle); const dt = Math.min(.1, (ms - antes) / 1000 || .016); antes = ms; if (document.hidden) return;
  if (vel && !ocupado) { const fin = s.t + dt * vel, c = performance.now(); while (s.t < fin) { s.corre(Math.min(fin, s.t + 300)); if (performance.now() - c > 22) break; } }
  tele.paso(dt); mu.cuadro(dt, ocupado ? 0 : vel); rotulos(); sonido(ms);
  if (ms - tPanel > (vel > 60 ? 500 : 900)) { tPanel = ms; reloj(); pinta(); pintaTarjeta(); if (paso >= 0) pintaVisita(); } if (ms - tGuarda > 15000) { tGuarda = ms; guarda(); }
}
function sonido(ms) {
  if (!son.on) return; const o = mu.modo === 'pie' ? mu.cam.position : mu.cam.position, d = (x, z) => Math.hypot(o.x - x, o.y, o.z - z), g = s.cuenta.golpes; if (vel && vel <= 10) { const p = s.maq.PR1; if (s.visto(p) === 'produciendo') { const T = 60 / 14 / vel; if (ms / 1000 - golpes > T) { golpes = ms / 1000; son.golpe(d(53, 15)); } } if (ms - tSold > 190) { tSold = ms; for (const [id, x] of [['S1', 87.5], ['S2', 103], ['S3', 118.5], ['S4', 136]]) if (s.visto(s.maq[id]) === 'produciendo' && Math.random() < .4) son.chispa(d(x, 16)); } } son.fondo(vel ? s.lmaq.filter(m => s.visto(m) === 'produciendo').length / s.lmaq.length : 0);
}
function reloj() {
  const c = s.cal(s.t), malo = s.lmaq.filter(m => ['averia', 'sinMaterial', 'sinPersona', 'sinLuz'].includes(s.visto(m))).length; const t = hora(s.t), f = `${PLANTA.nombre ? PLANTA.nombre + ' · ' : ''}${fecha(s.t)}, ${c.motivo === 'cerrado' ? 'cerrado' : PLANTA.nombre && movil() ? { M: 'mañana', T: 'tarde', N: 'noche' }[c.turno] || '' : `turno de ${{ M: 'mañana', T: 'tarde', N: 'noche' }[c.turno] || ''}`}`; if ($('#hora').textContent !== t) $('#hora').textContent = t; if ($('#fecha').textContent !== f) $('#fecha').textContent = f; const a = $('#alerta'); a.hidden = !malo; if (malo) a.textContent = malo === 1 ? '1 máquina parada' : `${malo} máquinas paradas`;
}
function marcaVel() { $('#vel').innerHTML = VEL.map(([v, n, d]) => `<button data-a="vel" data-id="${v}" aria-pressed="${v === vel}" aria-label="${d}" title="${d}">${v ? n : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/></svg>'}</button>`).join(''); }

// ---------- paneles ----------
function abre(k) { sec = k; document.body.classList.toggle('panel', !!k); $('#nav').innerHTML = Object.entries(PANELES).map(([q, p]) => `<button data-a="sec" data-id="${q}" aria-pressed="${q === k}">${p.n}</button>`).join(''); ult.p = ''; if (k) { $('#p').scrollTop = 0; $('#titulo').textContent = PANELES[k].n; $('#nav [aria-pressed=true]').scrollIntoView({ block: 'nearest', inline: 'center' }); pinta(1); } }
function pinta(fuerza) {
  if (!sec) return; const P = $('#cuerpo'), a = document.activeElement; if (!fuerza && (abajo || (P.contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) || String(getSelection()).length)) return; const h = PANELES[sec].f(s, u); if (h === ult.p) return; ult.p = h;
  const x = [...P.querySelectorAll('.scroll')].map(e => e.scrollLeft), foco = P.contains(a) && a.dataset.a ? `[data-a="${a.dataset.a}"]${a.dataset.id ? `[data-id="${CSS.escape(a.dataset.id)}"]` : ''}${a.dataset.v ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}` : a?.id && P.contains(a) ? '#' + a.id : null; P.innerHTML = h; if (!fuerza || fuerza === 2) P.querySelectorAll('.scroll').forEach((e, i) => { e.scrollLeft = x[i] || 0; }); if (foco) P.querySelector(foco)?.focus({ preventScroll: true }); $('#tip').hidden = true;
}
function elige(o) { tarj = o || null; mu.elegido = tarj; if (!tarj) mu.sigue = null; ult.t = ''; $('#tarjeta').hidden = !tarj; pintaTarjeta(); }
function pintaTarjeta() { if (!tarj || abajo) return; const h = tarjeta(s, tarj); if (!h) return elige(null); if (h !== ult.t) { ult.t = h; $('#tarjeta div').innerHTML = h; const b = $('#tarjeta [data-a=sigue]'); if (b) { b.textContent = mu.sigue === tarj ? 'Dejar de seguir' : 'Seguir'; } } }
function busca(id) { const [t, r] = id.split(':'); return id === 'tren' ? s.tren : t === 'veh' ? [...s.flota.carretilla.veh, ...s.flota.agv.veh].find(v => v.id === r) : t === 'per' ? s.gente.find(p => p.id === r) : t === 'hu' ? s.hu.get(r) : s.maq[id]; }
function ve(o, sigue) { if (!o) return; tele.para(); if (mu.modo === 'pie') camina(false); elige(o); const w = mu.donde(o); if (!w) return; const m = s.maq[o.id] === o; mu.baja = 1; mu.vuela(w, m ? Math.max(20, w[3] * 2.1) : 13, .5, .62); if (sigue) mu.sigue = o; if (movil()) abre(null); }
function pintaVisita() { const v = VISITA[paso]; if (!v) return; const h = `<header><h3>${v.n}</h3><p>Parada ${paso + 1} de ${VISITA.length}</p></header><p>${v.f(s)}</p>`; if (h !== ult.v && !abajo) { ult.v = h; $('#visita div').innerHTML = h; } }
function visita(k) { if (k >= 0) tele.para(); paso = k; const v = VISITA[k]; $('#visita').hidden = !v; if (!v) { paso = -1; return; } elige(null); if (mu.modo === 'pie') camina(false); if (movil()) abre(null); else if (v.sec) abre(v.sec); ult.v = ''; pintaVisita(); $('#visita [data-id="-1"]').disabled = !k; mu.baja = 1; $('#visita [data-id="1"]').textContent = k === VISITA.length - 1 ? 'Terminar' : 'Siguiente'; mu.vuela([v.p[0], 0, v.p[1]], v.d, v.az, v.el, 1, 2.2); }
function camina(si) { tele.para(); mu.ponModo(si ? 'pie' : 'vuelo'); document.body.classList.toggle('andando', si); $('#pieb').setAttribute('aria-pressed', si); if (si) { visita(-1); elige(null); if (movil()) abre(null); if (vel > 10) { vel = 1; marcaVel(); } dice(matchMedia('(pointer:coarse)').matches ? 'Anda con la palanca y mira arrastrando el dedo' : 'Anda con W, A, S y D, corre con mayúsculas y mira arrastrando'); } }
let tDice; function dice(t) { const d = $('#dice'); d.textContent = t; d.hidden = false; clearTimeout(tDice); tDice = setTimeout(() => { d.hidden = true; }, 4200); }

async function salta(k) {
  if (ocupado) return; const M = MOMENTOS[k]; ocupado = true; dice('Adelantando el reloj'); await espera(); let fin = s.t + 9 * DIA;
  if (M.ok) { while (s.t < fin && M.ok(s)) s.corre(s.t + 300); let c = performance.now(); while (s.t < fin && !M.ok(s)) { s.corre(s.t + 60); if (performance.now() - c > 14) { reloj(); await espera(); c = performance.now(); } } }
  else { let d = s.diaN; while (!(d * DIA + M.hora > s.t && d % 7 < 5 && (M.dia === undefined || d % 7 === M.dia))) d++; await corre(s, d * DIA + M.hora, reloj); }
  ocupado = false; visita(-1); if (mu.modo === 'pie') camina(false); vel = 1; marcaVel(); reloj(); mu.baja = 0; mu.vuela([M.p[0], 0, M.p[1]], M.d, M.az ?? .45, .6); if (k === 'n2' || k === 'n3' || k === 'mps') { u.acta = null; u.tr = null; if (!movil()) abre('reuniones'); } if (movil()) abre(null); dice(`${fecha(s.t)}, ${hora(s.t)}`); guarda();
}
const OBRERO = globalThis.CODIGO_OBRERO || '';
function gemelos(datos, av) { // en otro hilo si se puede; si no, a trozos en este
  return new Promise((ok, mal) => { let w, url; const aqui = async () => { try { const g = doble(datos); for (;;) { const r = g.next(); if (r.done) return ok(r.value); av(r.value); await espera(); } } catch (e) { mal(e); } }; try { url = URL.createObjectURL(new Blob([OBRERO], { type: 'text/javascript' })); w = new Worker(url); } catch { return aqui(); } w.onerror = e => { e.preventDefault?.(); w.terminate(); aqui(); }; w.onmessage = e => { if (e.data.fin) { w.terminate(); URL.revokeObjectURL(url); ok(e.data.fin); } else av(e.data.va); }; w.postMessage(datos); });
}
async function compara() {
  if (u.prog !== undefined) return; const cam = PALANCAS.filter(x => u.p[x.k] !== s.p[x.k]), cambios = cam.map(x => ({ k: x.k, v: u.p[x.k] })), titulo = cam.map(x => `${x.n}: ${valor(x.k, u.p[x.k])}`).join('. '); u.prog = 0; pinta(2); let r;
  try { r = await gemelos({ semilla: s.semilla, interv: s.interv.map(copia), t: s.t, cambios }, v => { u.prog = v; if (sec === 'probar') pinta(); }); } catch (e) { console.error(e); u.prog = undefined; pinta(2); return dice('No he podido comparar. Prueba otra vez'); } u.prog = undefined;
  const [a, c] = r, md = (l, k) => suma(l, x => x[k]) / l.length, fila = (n, k, f, mejor) => { const d = c.map((x, i) => x[k] - a[i][k]); return [n, md(a, k), md(c, k), f, mejor, d.every(x => x > 0) || d.every(x => x < 0)]; };
  (u.res = u.res || []).unshift({ tit: titulo, f: [fila('Salidas completas y a tiempo', 'env', 'pc', 1), fila('Piezas buenas', 'n', 'n0', 1), fila('Coste por pieza', 'eur', 'eur', -1), fila('De bobina a expedición', 'plazo', 'h', -1), fila('Minutos de avería', 'av', 'min', -1), fila('Chatarra', 'mal', 'pc', -1), fila('Sábados trabajados', 'sab', 'n0', -1)] }); u.res.length = Math.min(4, u.res.length); if (sec === 'probar') { pinta(2); $('.res')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); } else dice('La comparación está lista en «Probar»');
}
function trafico(si) { mu.traf.pon(si); $('#leyenda').hidden = !si; document.body.classList.toggle('trafico', si); if (si) { tele.para(); elige(null); visita(-1); if (mu.modo === 'pie') camina(false); if (movil()) abre(null); mu.baja = 0; mu.vuela([76, 0, 42], movil() ? 105 : 92, 0, 1.25); } }
async function codigo() { const t = JSON.stringify(foto()); try { await navigator.clipboard.writeText(t); dice('Copiado'); } catch { const c = $('#cod'); c.value = t; c.focus(); c.select(); dice('No puedo copiarlo solo. Está seleccionado: cópialo tú'); } }
function trae(t) { // solo se acepta lo que el motor entiende
  let g; try { g = JSON.parse(t); } catch { return 'Ese código está incompleto o no es de aquí.'; } const num = x => typeof x === 'number' && isFinite(x), T = ['param', 'averia', 'proveedor', 'pico', 'gripe', 'luz', 'acero', 'sabado', 'ajuste'];
  if (!g || !num(g.semilla) || !num(g.t) || g.t < 0 || !Array.isArray(g.interv) || g.interv.length > 2000 || !g.interv.every(i => i && T.includes(i.tipo) && num(i.t) && (i.tipo !== 'param' || PALANCAS.some(p => p.k === i.k && (p.op ? p.op.some(o => o[0] === i.v) : num(i.v) && i.v >= p.a - 1e-6 && i.v <= p.b + 1e-6))) && (!['averia', 'ajuste'].includes(i.tipo) || s.maq[i.m]) && (i.tipo !== 'ajuste' || (i.v && ['vel', 'mtbf', 'mttr', 'malas'].every(k => num(i.v[k]) && i.v[k] >= 0 && i.v[k] <= 100) && i.v.vel >= .1 && i.v.mtbf > 0)))) return 'Ese código no es de una planta de aquí.';
  const real = {}; for (const k in s.maq) if (num(g.real?.[k])) real[k] = g.real[k]; const lim = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, limpia(v)])); const n = g.nombres || {}; try { localStorage.setItem(CLAVE, JSON.stringify({ semilla: g.semilla, interv: g.interv, t: g.t, real, nombres: { planta: limpia(n.planta), maq: lim(n.maq), pieza: lim(n.pieza) } })); } catch { return 'Este navegador no deja guardar datos.'; } s = null; location.reload(); return '';
}
const HACE = {
  sec: id => abre(id === sec ? null : id), cierra: () => abre(null), vel: v => { vel = +v; marcaVel(); }, ver: id => { const o = busca(id); if (!o) return dice('Ya no está en la planta'); ve(o, !s.maq[id]); }, detalle: id => { u.maq = id; abre('maquinas'); }, tele: () => { if (tele.on) return tele.para(); trafico(false); elige(null); visita(-1); if (mu.modo === 'pie') camina(false); if (movil()) abre(null); if (vel > 60 || !vel) { vel = 1; marcaVel(); } tele.arranca(); }, trafico: () => trafico(!mu.traf.m.visible), copia: codigo, sigue: () => { tele.para(); if (mu.sigue === tarj) mu.sigue = null; else { mu.sigue = tarj; const w = mu.donde(tarj); if (w) mu.vuela(w, 13, .5, .62, 1, .9); else dice('Ahora no se ve en la nave'); } ult.t = ''; pintaTarjeta(); },
  fuera: () => elige(null), visita: () => visita(0), paso: d => visita(paso + +d >= VISITA.length ? -1 : paso + +d), finvisita: () => visita(-1), pie: () => camina(mu.modo !== 'pie'), son: () => { son.pon(!son.on); $('#sonb').setAttribute('aria-pressed', son.on); }, etiq: () => { etiq = !etiq; $('#etiqb').setAttribute('aria-pressed', etiq); }, casa: () => { if (mu.modo === 'pie') camina(false); elige(null); tele.para(); trafico(false); mu.baja = 0; mu.vuela([72, 0, 44], movil() ? 98 : 104, -.62, .62); },
  salta, filtro: f => { PANELES.ahora.fil = f; pinta(2); }, ui: (_, b) => { const v = b.dataset.v; u[b.dataset.k] = b.dataset.num ? +v : v; if (b.dataset.k === 'tr') u.acta = null; pinta(2); if (['maq', 'acta'].includes(b.dataset.k)) (b.dataset.k === 'acta' ? $('.acta') : $('#p'))?.scrollIntoView?.({ block: 'start' }); if (b.dataset.k === 'maq') $('#p').scrollTop = 0; },
  azar: () => { const l = [...s.piezas.values()].filter(q => q.fin && q.usa && q.destino !== 'Chatarra'), m = l.length ? l : [...s.piezas.values()]; u.pieza = m[Math.floor(Math.random() * m.length)].sn; pinta(2); }, pieza: id => { u.pieza = id; abre('material'); $('.carne')?.scrollIntoView({ block: 'center' }); },
  lio: id => { const [t, m] = id.split(':'); if (t === 'averia' && s.maq[m].av) return dice('Ya está averiada'); s.interviene(t, m ? { m } : {}); guarda(); dice({ averia: 'La avería salta en cuanto la máquina haga la próxima pieza', proveedor: 'Hecho: el acero llega tres días tarde', acero: 'Hecho: colada bloqueada 24 horas', pico: 'Hecho: un 25 % más de pedidos durante cinco días', gripe: 'Hecho: mañana faltará gente', luz: 'Se ha ido la luz durante 45 minutos', sabado: 'Hecho: el sábado se trabaja' }[t]); if (t === 'averia') ve(s.maq[m]); pinta(2); },
  comparar: compara, aplicar: () => { for (const x of PALANCAS) if (u.p[x.k] !== s.p[x.k]) s.interviene('param', { k: x.k, v: u.p[x.k] }); u.p = null; guarda(); pinta(2); dice('Aplicado. La planta tarda unos días en notarlo'); }, deshacer: () => { u.p = null; pinta(2); },
  reinicia: () => { if (!u.seguro) { u.seguro = 1; return pinta(2); } nueva(20270111); }, semilla: () => { if (!u.seguro) { u.seguro = 2; return pinta(2); } nueva(Math.floor(Math.random() * 1e9)); }, noreinicia: () => { u.seguro = 0; pinta(2); },
};
function renombra(t) { ponNombres(u.nombres); document.activeElement?.blur(); rots = null; guarda(); pinta(2); dice(t); }
function nueva(sem) { s = null; try { localStorage.setItem(CLAVE, JSON.stringify({ semilla: sem, interv: [], t: 0, nombres: u.nombres, real: u.real })); } catch { /* */ } location.reload(); }

// ---------- rótulos sobre la nave ----------
const ROT = [['Prensa', 'PR1', 50, 10, 11], ['Soldadura S1', 'S1', 87.5, 5, 17], ['Soldadura S2', 'S2', 103, 5, 17], ['Soldadura S3', 'S3', 118.5, 5, 17], ['Soldadura S4', 'S4', 136, 5, 17], ['Cataforesis', 'CAT', 103, 6.4, 66], ['Montaje M1', 'M1', 50, 4.5, 50], ['Montaje M2', 'M2', 50, 4.5, 60], ['Montaje M3', 'M3', 50, 4.5, 70], ['Bobinas', 0, 26, 3.5, 15], ['Componentes', 0, 25, 6, 33], ['Troqueles', 0, 49, 3, 27], ['Estampado', 0, 71, 4, 20], ['Pintado', 0, 71, 4, 56], ['Terminado', 0, 25, 5, 60], ['Recepción', 0, 0, 7, 17], ['Expedición', 0, 0, 7, 59], ['Sala de reuniones', 0, 100, 5, 88], ['Oficina', 0, 88, 5, 88], ['Comedor', 0, 118, 5, 88], ['Mantenimiento', 0, 139, 4, 68], ['Calidad', 0, 138, 4, 52]]; let rots;
function rotulos() {
  const D = $('#rot'); if (!rots) { D.innerHTML = ROT.map(([n, m]) => m ? `<button data-a="ver" data-id="${m}"><i></i>${NOMQ[m] === DE_SERIE[m] ? n : NOMQ[m]}</button>` : `<span>${n}</span>`).join(''); rots = [...D.children].map(e => ({ e, w: 0 })); for (const r of rots) r.w = r.e.offsetWidth; } const hay = [], ver = etiq && mu.modo === 'vuelo' && !tele.on;
  ROT.forEach(([n, m, x, y, z], i) => { const r = rots[i], p = ver && mu.pantalla(x, y, z); let ok = p && p[0] > 4 && p[0] < mu.w - 4 && p[1] > 56 && p[1] < mu.h - 8 && (m || p[2] < 105) && p[2] < 260; if (ok) { const c = [p[0] - r.w / 2 - 3, p[1] - 34, p[0] + r.w / 2 + 3, p[1]]; if (hay.some(h => c[0] < h[2] && c[2] > h[0] && c[1] < h[3] && c[3] > h[1])) ok = false; else hay.push(c); } if (r.ok !== !!ok) { r.ok = !!ok; r.e.style.visibility = ok ? 'visible' : 'hidden'; } if (ok) r.e.style.transform = `translate(${(p[0] - r.w / 2).toFixed(1)}px,${(p[1] - 30).toFixed(1)}px)`; if (m) { const e = s.visto(s.maq[m]); if (r.s !== e) { r.s = e; r.e.firstChild.style.background = COLOR_ESTADO[e]; r.e.title = ESTADOS[e]; r.e.classList.toggle('mal', e === 'averia'); r.e.setAttribute('aria-label', `${n}: ${ESTADOS[e]}`); } } });
}

// ---------- gestos ----------
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && s) HACE[b.dataset.a]?.(b.dataset.id, b); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.f === 'pieza') { u.pieza = $('#sn').value.trim().toUpperCase(); $('#sn').blur(); pinta(2); }
  const F = e.target.dataset.f, v = q => +$(q).value.replace(',', '.'); if (F === 'maquina') { const id = e.target.dataset.id, d = Object.fromEntries(CAMPOS.map(c => [c[0], v('#c_' + c[0])])); s.interviene('ajuste', { m: id, v: ajuste(id, d) }); const r = v('#c_real'); if (r) u.real[id] = r; else delete u.real[id]; (u.nombres.maq = u.nombres.maq || {})[id] = limpia($('#nm').value); renombra(`${NOMQ[id]}: guardado`); }
  if (F === 'nombres') { u.nombres.planta = limpia($('#np').value); u.nombres.pieza = Object.fromEntries([...e.target.querySelectorAll('[data-sku]')].map(i => [i.dataset.sku, limpia(i.value)])); renombra('Nombres guardados'); }
  if (F === 'trae') { u.malcod = trae($('#cod').value.trim()); if (u.malcod) pinta(2); } });
document.addEventListener('input', e => { const k = e.target.dataset?.p; if (!k) return; const x = PALANCAS.find(q => q.k === k); if (x.op) { u.p[k] = x.op.find(o => String(o[0]) === e.target.value)[0]; e.target.blur(); pinta(2); } else { u.p[k] = +e.target.value; e.target.parentNode.querySelector('output').textContent = x.f(u.p[k]); } });
document.addEventListener('change', e => { if (e.target.dataset?.u) { u[e.target.dataset.u] = e.target.value; pinta(2); } else if (e.target.dataset?.p) pinta(2); });
addEventListener('pointerdown', () => { abajo = true; }, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { setTimeout(() => { abajo = false; }, 60); }, true);
const tip = e => { const q = e.target.closest?.('[data-t]'), T = $('#tip'); if (!q) { T.hidden = true; return; } T.textContent = q.dataset.t; T.hidden = false; const w = T.offsetWidth; T.style.left = Math.max(6, Math.min(innerWidth - w - 6, e.clientX - w / 2)) + 'px'; T.style.top = Math.max(6, e.clientY - 44) + 'px'; }; addEventListener('pointermove', tip); addEventListener('pointerdown', tip);
addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) || !s) return; if (e.key === 'Escape') { if (mu.modo === 'pie') camina(false); else if (tele.on) tele.para(); else if (paso >= 0) visita(-1); else if (tarj) elige(null); } if (e.key === ' ' && !/BUTTON|A/.test(document.activeElement?.tagName)) { e.preventDefault(); HACE.vel(vel ? 0 : 1); } });
{ const j = $('#joy'), b = $('#joy i'); let id = null; const m = e => { if (e.pointerId !== id) return; const r = j.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 44); mu.palanca = [x / d * k, y / d * k]; b.style.transform = `translate(${x / d * k * 34}px,${y / d * k * 34}px)`; }; j.addEventListener('pointerdown', e => { id = e.pointerId; j.setPointerCapture(id); m(e); }); j.addEventListener('pointermove', m); for (const n of ['pointerup', 'pointercancel']) j.addEventListener(n, () => { id = null; mu.palanca = [0, 0]; b.style.transform = ''; }); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { guarda(); if (son.on) son.pon(false), $('#sonb').setAttribute('aria-pressed', false); } }); addEventListener('pagehide', guarda);
carga(lee()).catch(e => { console.error(e); $('#carga').hidden = false; $('#carga h1').textContent = 'No se ha podido abrir la planta'; $('#carga p').textContent = 'Hace falta un navegador con gráficos 3D (WebGL). Prueba con otro navegador o reinicia este.'; });
