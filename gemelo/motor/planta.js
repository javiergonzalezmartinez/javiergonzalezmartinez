// La planta: del camión de acero que entra al camión de piezas que sale. Cada bobina, contenedor, pieza, persona y carretilla es un objeto.
import { Sim, Recurso, azar, huella, suma, pinza, MIN, HORA, DIA } from './nucleo.js';
import * as D from './datos.js';
import { ruta, recta, curva } from './rutas.js';
import { conSistemas } from './sistemas.js';
import { planInicial, revisaPlan, mrp, programaPrensa, usoDiario } from './plan.js';
import { personal, conPersonas } from './personas.js';
import { agenda } from './reuniones.js';
import { agentes, nivel, secuencia, reparto, resuelve, adelanta } from './agentes.js';
import { conVerdad } from './averdad.js';
import { conServicios } from './servicios.js';
import { ORDENES } from './mando.js';
import { causaDe } from './porque.js';

const { SKUS, LSKU, PIEZAS, TROQUELES, BOBINAS, COMPRAS, MODOS, LINEAS, CELDAS, LUGARES: L, MUELLES, KG_PALE } = D;
export const ESTADOS = {
  produciendo: 'Produciendo', cambio: 'Cambio de troquel', bobina: 'Cambio de bobina', averia: 'Avería', microparo: 'Microparo', sinMaterial: 'Sin material', bloqueada: 'Salida llena', sinPersona: 'Sin operario',
  fresado: 'Fresado de electrodos', completo: 'Plan cubierto', reunion: 'Reunión de turno', descanso: 'Descanso', cerrado: 'Fuera de turno', preventivo: 'Preventivo', sinLuz: 'Sin tensión', vaciado: 'Vaciando la línea', sinAire: 'Sin aire comprimido', sinVertido: 'Agua fuera de límite',
};
// Paradas previstas: no cuentan en el OEE
export const PREVISTAS = new Set(['reunion', 'descanso', 'cerrado', 'preventivo', 'completo', 'vaciado']);

class Zona { // huecos con posición fija en el plano
  constructor(nombre, xs, zs, alturas, alto, pre = '') { this.nombre = nombre; this.xs = xs; this.zs = zs; this.n = alturas; this.h = []; for (let k = 0; k < alturas; k++) zs.forEach((z, j) => xs.forEach((x, i) => this.h.push({ x, z, y: k * alto, hu: null, i, j, k, cod: `${pre}-${'ABCDEFGHJKLMNPQRSTUVWXYZ'[j]}${String(i + 1).padStart(2, '0')}-${k + 1}` }))); } // cod: la etiqueta que lee el escáner
  mete(hu) { const s = this.h.find(q => !q.hu); if (s) { s.hu = hu; hu.hueco = s; } hu.zona = this.nombre; return s ? [s.x, s.z] : [this.h[0].x, this.h[0].z]; }
  get ocupados() { let n = 0; for (const q of this.h) if (q.hu) n++; return n; }
}
const serie = (a, b, p) => { const l = []; for (let x = a; x <= b + 1e-6; x += p) l.push(+x.toFixed(2)); return l; };

export class Planta extends Sim {
  constructor(params = {}, semilla = 20270111, interv = []) {
    super(); this.sistemas0(); this.p = { ...D.PARAMS, ...params }; this.semilla = semilla; this.interv = []; this._az = {};
    this.id = { bob: 0, cont: 0, pza: 0, ped: 0, env: 0, alb: 4900012000, acc: 0, camion: 0 };
    this.hu = new Map(); this.piezas = new Map(); this.reg = []; this.nReg = 0; this.actas = []; this.acciones = []; this.reclam = []; this.incidentes = [];
    this.sabados = new Set(); this.maq = {}; this.lmaq = []; this.camiones = []; this.dias = []; this.salidas = []; this.averias = []; this.cartas = { rebaba: [], pepita: [], capa: [], par: [], fuga: [] };
    this.zonas = {
      bobinas: new Zona('bobinas', serie(-25.5, -5, 2.9), serie(3.6, 19.6, 3.2), 1, 2, 'BO'), componentes: new Zona('componentes', serie(-29, -4.2, 1.65), [27.4, 33.7], 3, 1.7, 'CO'),
      super: new Zona('super', serie(67.4, 75.2, 1.95), serie(5.5, 35.2, 1.48), 2, 1, 'SU'), crudo: new Zona('crudo', serie(67.4, 75.2, 1.95), serie(64, 75.4, 1.42), 2, 1.15, 'SO'), pintado: new Zona('pintado', serie(67.4, 75.2, 1.95), serie(49.6, 61, 1.42), 2, 1.15, 'PI'),
      terminado: new Zona('terminado', serie(-36.4, -4, 2.03), [47, 48.35, 53, 54.35, 59, 60.35, 65, 66.35, 71, 72.35], 3, 1.1, 'PT'), cuarentena: new Zona('cuarentena', serie(20.4, 24, 1.7), serie(54.5, 60, 1.5), 1, 1, 'CU'),
    };
    this.bobinas = []; this.conts = {}; this.nP = {}; for (const r in PIEZAS) { this.conts[r] = []; this.nP[r] = 0; }
    this.crudo = {}; this.pintado = {}; this.pt = {}; this.nCrudo = {}; this.nHorno = {}; this.nPint = {}; this.nLinea = {}; this.nPT = {}; this.debe = {};
    for (const s of LSKU) { this.crudo[s] = []; this.pintado[s] = []; this.pt[s] = []; this.nCrudo[s] = this.nHorno[s] = this.nPint[s] = this.nLinea[s] = this.nPT[s] = this.debe[s] = 0; }
    this.comp = {}; for (const c in COMPRAS) this.comp[c] = { palets: [], n: 0, oculto: 0 }; this.repuestos = {}; this.pedidos = []; this.stockMin = {};
    this.troq = {}; for (const t in TROQUELES) this.troq[t] = { golpes: Math.round(this.az('troquel').entre(4000, 34000)), vida: 42000, total: 0, en: 'estante', afilando: 0 };
    this.coste = this.costeCero(); this.kwh = 0; this.gas = 0; this.dia0(); this.cuenta = { bobinasKg: 0, retalKg: 0, buenas: 0, chatarra: {}, expedidas: 0, hechas: {}, golpes: 0, soldadas: {}, consumo: {} };
    for (const s of LSKU) { this.cuenta.hechas[s] = this.cuenta.chatarra[s] = this.cuenta.soldadas[s] = 0; }
    this.calAhora = { ok: false, motivo: 'cerrado' }; this.sinLuzHasta = 0; this.pico = null; this.gripe = null;
    this.creaMaquinas(); this.creaFlotas(); this.verdad0(); planInicial(this); this.servicios0(); personal(this); this.stockInicial(); this.libro0(); for (let k = 1; k <= 12; k++) mrp(this, k); this.arranca(); agenda(this); agentes(this);
    for (let k = 0; k < interv.length;) { const g = [interv[k++]]; while (interv[k]?.t === g[0].t) g.push(interv[k++]); this.en(g[0].t, () => g.forEach(i => this.aplica(i)), 1e12); } // al repetir, cada cambio va después de todo lo que pasó en ese mismo segundo, como cuando se hizo
  }
  az(n) { return this._az[n] || (this._az[n] = azar(this.semilla ^ huella(n))); }
  dia0() { this.hoy = { malas: 0, buenas: {}, envios: 0, enviosOk: 0, pedidas: 0, servidas: 0, urgentes: 0, averias: 0, minAveria: 0, accidentes: 0, ausentes: 0, plantilla: 0, plazo: [], perdidas: {}, defectos: {}, perchas: 0, perchasVacias: 0, retrabajo: 0, coches: 0, luz: {}, cede: 0 }; for (const s of LSKU) this.hoy.buenas[s] = 0; }
  costeCero() { return { acero: 0, componentes: 0, personas: 0, energia: 0, mantenimiento: 0, chatarra: 0, urgente: 0, fijos: 0, venta: 0, retal: 0 }; }
  log(sis, txt, obj, nivel = 0) { this.nReg++; this.reg.push({ t: this.t, sis, txt, obj, nivel }); if (this.reg.length > 1600) this.reg.splice(0, 400); }
  doc() { return ++this.id.alb; }
  get diaN() { return Math.floor(this.t / DIA); }

  // ---------- calendario ----------
  turnosDia(d) { const w = d % 7; return d < 0 || D.FESTIVOS.has(d) ? [] : w < 5 ? (this.p.noche ? ['M', 'T', 'N'] : ['M', 'T']) : w === 5 && this.sabados.has(d) ? ['M'] : []; }
  cal(t, continuo) {
    const d = Math.floor(t / DIA);
    for (const e of [d - 1, d]) for (const k of this.turnosDia(e)) {
      const [a, b] = D.TURNOS[k], q = t - (e * DIA + a * HORA); if (q < 0 || q >= (b - a) * HORA) continue;
      const ini = t - q, fin = ini + (b - a) * HORA;
      if (!continuo) { if (this.p.reuniones && q < 10 * MIN) return { ok: false, motivo: 'reunion', hasta: ini + 10 * MIN, turno: k }; if (q >= 4 * HORA && q < 4 * HORA + 20 * MIN) return { ok: false, motivo: 'descanso', hasta: ini + 4 * HORA + 20 * MIN, turno: k }; }
      return { ok: true, turno: k, hasta: continuo ? fin : q < 4 * HORA ? ini + 4 * HORA : fin };
    }
    for (let e = d; ; e++) for (const k of this.turnosDia(e)) { const s = e * DIA + D.TURNOS[k][0] * HORA; if (s > t) return { ok: false, motivo: 'cerrado', hasta: s }; if (e > d + 9) return { ok: false, motivo: 'cerrado', hasta: t + DIA }; }
  }
  *calendario() { for (;;) { const c = this.cal(this.t + 0.01); for (const m of this.lmaq) this.acumula(m); this.calAhora = c; yield Math.min(c.hasta, (Math.floor(this.t / DIA) + 1) * DIA) - this.t + 0.02; } }

  // ---------- máquinas ----------
  creaMaquinas() {
    const nueva = (id, tipo, nombre, zona, x, z, continuo) => {
      const modos = MODOS[tipo].map(([n, mtbf, beta, mttr, senal, rep]) => { const m = { n, mtbf, beta, mttr, senal, rep, f: 1, uso: 0, vida: 0, veces: 0, min: 0 }; m.vida = this.az('av' + id).weib(beta, mtbf * HORA); m.uso = m.vida * this.az('av' + id).entre(0, .8); if (rep && !this.repuestos[rep]) this.repuestos[rep] = { n: 2, min: 1, pedido: 0 }; return m; });
      const m = { id, tipo, nombre, zona, x, z, continuo, modos, estado: 'cerrado', desde: 0, detalle: '', acum: {}, buenas: 0, malas: 0, ideal: 0, micro: this.az('mi' + id).exp(1500), microF: 1, aj: { vel: 1, mtbf: 1, mttr: 1, malas: 1, micro: 1 }, kwh: 0, hist: [], ciclo: { t0: 0, t1: 1 } };
      this.maq[id] = m; this.lmaq.push(m); return m;
    };
    Object.assign(nueva('PR1', 'prensa', 'Prensa progresiva de 800 t', 'Prensas', 50, 15), { troquel: 'T11', cambioDe: null, bob: null, sig: null, golpe: 0, quedan: 0, fase: '' });
    for (const [id, c] of Object.entries(CELDAS)) Object.assign(nueva(id, 'soldadura', `Celda ${id} · ${SKUS[c.sku].nombre}`, 'Soldadura', c.x, 18), { sku: c.sku, inv: {}, pend: {}, golpes: 0, fresados: 0, puntos: 0, carro: null });
    Object.assign(nueva('CAT', 'catafo', 'Línea de cataforesis', 'Cataforesis', 105, 61, true), { perchas: [], avance: 0, a0: 0, v: 0, inv: {}, pend: {}, bano: { solidos: 19.4, volt: 262, temp: 31.5, ph: 5.8, horno: 175 }, sal: {} });
    for (const [id, l] of Object.entries(LINEAS)) Object.assign(nueva(id, 'montaje', l.nombre, 'Montaje', 48, l.z), { L: l, sku: l.fam[0], pu: [], entrada: [], pendE: {}, lado: {}, caja: {}, para: false });
  }
  acumula(m) {
    const dt = this.t - m.desde; if (dt <= 0) return; const ini = m.desde; m.desde = this.t;
    const c = this.calAhora, e = c.ok || m.continuo || (m.estado === 'produciendo' && m.tipo !== 'montaje') ? m.estado : c.motivo; m.acum[e] = (m.acum[e] || 0) + dt; { const h = m.hist, u = h[h.length - 1]; if (u && u[0] === e && ini - u[2] < 1) u[2] = this.t; else h.push([e, ini, this.t, m.detalle]); while (h[0][2] < this.t - 1.4 * DIA) h.shift(); }
    const k = D.KW[m.tipo], kw = e === 'cerrado' ? k.espera * .12 : e === 'produciendo' || e === 'vaciado' ? k.marcha : nivel(this, 'ene') ? k.espera * .4 : k.espera, q = kw * dt / HORA; m.kwh += q; this.kwh += q; this.luz(q, (ini + this.t) / 2);
    if (m.tipo === 'catafo' && e !== 'cerrado') { const g = 420 * dt / HORA; this.gas += g; this.coste.energia += g * this.p.tarifaGas; }
    if (!PREVISTAS.has(e) && e !== 'produciendo') { const h = this.hoy.perdidas, kk = m.id + '|' + e + (e === 'averia' ? '|' + m.detalle : ''); h[kk] = (h[kk] || 0) + dt / MIN; }
  }
  luz(q, t) { const p = D.periodo(t); this.coste.energia += q * this.p.tarifaLuz * D.FACTOR_LUZ[p]; this.hoy.luz[p] = (this.hoy.luz[p] || 0) + q; }
  pon(m, e, det = '') { if (m.estado === e && m.detalle === det) return; this.acumula(m); m.estado = e; m.detalle = det; }
  visto(m) { const c = this.calAhora; return c.ok || m.continuo || (m.estado === 'produciendo' && m.tipo !== 'montaje') || m.estado === 'averia' || m.estado === 'preventivo' ? m.estado : c.motivo; }
  *lista(m, puesto) { // espera a que haya turno, tensión y persona
    for (;;) {
      if (this.t < this.sinLuzHasta) { this.pon(m, 'sinLuz'); yield this.sinLuzHasta - this.t; continue; }
      if (this.t < this.sinAireHasta && m.tipo !== 'catafo') { this.pon(m, 'sinAire'); yield Math.min(120, this.sinAireHasta - this.t); continue; }
      if (m.prev) { this.pon(m, 'preventivo', m.prev); yield 60; continue; }
      const c = this.cal(this.t, m.continuo); if (!c.ok) { if (m.planP && (yield* this.aprovecha(m, c))) continue; this.pon(m, c.motivo); yield c.hasta - this.t + 0.1; continue; }
      if (puesto && this.cob[puesto] && !this.cob[puesto].ef) { this.pon(m, 'sinPersona'); yield 60; continue; }
      return;
    }
  }
  // El hueco sin producción en el que se hace lo que el agente dejó apuntado
  *aprovecha(m, c) { const mo = m.planP, dur = (mo.mttr * .6 + 4) * MIN; if (c.motivo !== 'cerrado' && dur > c.hasta - this.t + 9 * MIN) return false; m.planP = null; this.pon(m, 'preventivo', mo.n); m.prev = mo.n; yield dur; m.prev = null; this.renueva(m, mo); this.coste.mantenimiento += mo.rep ? 150 : 55; if (mo.rep && this.repuestos[mo.rep].n > 0) this.repuestos[mo.rep].n--; this.log('GMAO', `${m.id}: ${mo.n.toLowerCase()} cambiado en un hueco sin producción`, m.id, 1); return true; }
  ef(puesto) { const c = this.cob[puesto]; return c && c.ef ? c.ef : 1; }
  *desgasta(m, seg) { // tras cada ciclo: microparos y averías
    if (m.fuerza) { const mo = m.fuerza; m.fuerza = null; yield* this.averia(m, mo); }
    m.micro -= seg; if (m.micro <= 0) { const r = this.az('mi' + m.id); m.micro = r.exp({ prensa: 1500, soldadura: 430, catafo: 5200, montaje: 900 }[m.tipo] / m.microF / m.aj.micro); this.pon(m, 'microparo'); yield r.exp({ prensa: 55, soldadura: 26, catafo: 60, montaje: 38 }[m.tipo]) * Math.max(1, m.aj.micro / 8); }
    for (const mo of m.modos) { mo.uso += seg; if (mo.uso >= mo.vida) yield* this.averia(m, mo); }
  }
  renueva(m, mo) { mo.uso = 0; mo.vida = this.az('av' + m.id).weib(mo.beta, mo.mtbf * HORA * mo.f * m.aj.mtbf); }
  *averia(m, mo) {
    const t0 = this.t, r = this.az('rep'); this.pon(m, 'averia', mo.n); mo.veces++; this.hoy.averias++;
    const av = { id: this.averias.length + 1, m: m.id, modo: mo.n, t0, t1: null, fase: 'Avisado', tec: null }; this.averias.push(av); if (this.averias.length > 400) this.averias.shift(); m.av = av;
    this.log('PLC', `${m.nombre}: alarma por ${mo.n.toLowerCase()}`, m.id, 2); this.log('GMAO', `Orden de trabajo OT-${String(7000 + av.id)} abierta, prioridad alta`, m.id, 1); const ot = av.ot = `OT-${7000 + av.id}`; this.cad(ot, m.id, [['plc', 'mes', 'Alarma', { Máquina: m.id, Fallo: mo.n, ...(mo.senal ? { Señal: mo.senal } : {}) }], ['mes', 'gmao', 'Aviso de avería', { Máquina: m.id, Fallo: mo.n, Orden: ot }]]);
    yield this.tecnicos.pide(m.tipo === 'prensa' || m.tipo === 'catafo' ? 1 : 2);
    const p = this.tomaTecnico(); av.tec = p ? p.nombre : 'Guardia'; av.fase = 'En camino'; this.msg('gmao', 'esc', 'Aviso al técnico', m.id, { Orden: ot, Técnico: av.tec, Máquina: m.id }, ot); if (p) { yield this.anda(p, [m.x + (m.tipo === 'catafo' ? -24 : 0), m.zTec || m.z + 6], `Repara ${m.id}`); } else yield 180;
    av.fase = 'Diagnóstico'; yield r.ln(4 * MIN, .5);
    if (mo.rep) { const q = this.repuestos[mo.rep]; if (q.n > 0) q.n--; else { av.fase = 'Esperando repuesto'; this.log('GMAO', `Sin repuesto: ${mo.rep}. Se pide urgente`, m.id, 2); this.coste.mantenimiento += 350; yield r.ln(110 * MIN, .3); } this.coste.mantenimiento += 140; this.msg('gmao', 'erp', 'Consumo de repuesto', mo.rep, { Orden: ot, Repuesto: mo.rep, Quedan: q.n }, ot); if (q.n <= q.min && !q.pedido) { q.pedido = 1; this.en(4 * DIA, () => { q.n += 2; q.pedido = 0; this.log('GMAO', `Entran 2 uds. de ${mo.rep} en el almacén de repuestos`, 'taller'); }); } }
    av.fase = 'Reparación'; const ap = av.apano || m.apano || 0, dur = r.ln(mo.mttr * MIN * m.aj.mttr, .45) * (ap ? .25 : av.dos || m.dos ? .6 : 1); av.fin = this.t + dur; yield dur;
    av.t1 = this.t; av.fase = 'Cerrada'; mo.min += (this.t - t0) / MIN; this.hoy.minAveria += (this.t - t0) / MIN; this.coste.mantenimiento += 60; this.renueva(m, mo); if (ap) mo.vida = 75 * MIN + r.entre(0, 60 * MIN); m.apano = m.dos = 0; if (p) this.dejaTecnico(p); this.tecnicos.suelta(); m.av = null;
    this.log('GMAO', `OT-${7000 + av.id} cerrada: ${mo.n.toLowerCase()} en ${m.id}, ${Math.round((this.t - t0) / MIN)} min parada`, m.id, 1); this.cad(ot, m.id, [['esc', 'gmao', 'Reparación terminada', { Orden: ot, Parada: `${Math.round((this.t - t0) / MIN)} min` }], ['gmao', 'mes', 'Máquina disponible', { Máquina: m.id }]]);
  }
  *preventivo() { // cada noche, a las 22:15, con la planta parada
    yield 22.25 * HORA;
    for (;;) {
      const d = this.diaN, w = d % 7; if (this.p.mantenimiento !== 'correctivo' && !(this.p.noche && w < 4)) {
        const c = []; for (const m of this.lmaq) for (const mo of m.modos) { if (mo.beta < 1.35) continue; const real = mo.uso / mo.vida, calendario = mo.uso / (mo.mtbf * HORA * mo.f * m.aj.mtbf); const g = this.p.mantenimiento === 'predictivo' ? real : calendario; if (g > (this.p.mantenimiento === 'predictivo' ? .84 : .62)) c.push({ m, mo, g }); }
        c.sort((a, b) => b.g - a.g); this.otPrev = [];
        for (const { m, mo } of c.slice(0, w === 4 ? 9 : 4)) { m.prev = mo.n; this.otPrev.push({ m: m.id, n: mo.n, t: this.t }); this.log('GMAO', `Preventivo en ${m.id}: ${mo.n.toLowerCase()}`, m.id); this.en(100 * MIN, () => { this.renueva(m, mo); m.prev = null; this.coste.mantenimiento += 95; }); }
        for (const t in this.troq) { const q = this.troq[t]; if (q.golpes > q.vida * .9 && q.en === 'estante') { q.en = 'matricería'; this.log('GMAO', `Troquel ${t} a matricería: ${q.golpes} golpes desde el último afilado`, t, 1); this.coste.mantenimiento += 900; this.en(20 * HORA, () => { q.en = 'estante'; q.golpes = 0; this.log('GMAO', `Troquel ${t} afilado y de vuelta al estante`, t); }); } }
      }
      yield DIA;
    }
  }

  // ---------- transporte ----------
  creaFlotas() {
    const f = (tipo, n, x, z, vel) => ({ tipo, vel, cola: [], n: 0, veh: Array.from({ length: n }, (_, i) => ({ id: `${tipo === 'agv' ? 'AGV' : 'CAR'}-${i + 1}`, tipo, x: x + i * 1.6, z, mov: null, carga: null, bat: 60 + i * 13, libre: true, viajes: 0, m: 0, cargando: false, auto: tipo === 'carretilla' && i < this.p.sinConductor })) });
    this.flota = { carretilla: f('carretilla', this.p.carretillas, 20, 43.3, 2.6), agv: f('agv', this.p.agv, 80, 43.2, 1.3) };
    this.ocupa = {}; this.espera = {}; this.paso = new Float32Array(210 * 94);
    this.carroB = { x: -1.5, z: 11.5, mov: null, libre: new Recurso(this, 1), carga: null }; this.grua = { x: -15, z: 12, mov: null, libre: new Recurso(this, 1), carga: null, viajes: 0 };
    this.tecnicos = new Recurso(this, this.p.tecnicos); this.tecnicos.n0 = this.p.tecnicos; this.tren = { x: -3, z: 30.5, mov: null, carga: null, id: 'TREN', tipo: 'tren', viajes: 0 };
  }
  lleva(tipo, hu, de, a, prio = 5) { return sigue => { const f = this.flota[tipo]; f.cola.push({ hu, de, a, prio, n: f.n++, sigue, t: this.t }); this.msg(hu.tipo === 'bobina' || hu.tipo === 'palet' || hu.tipo === 'rack' || hu.tipo === 'cont' ? 'wms' : 'mes', 'flota', 'Orden de transporte', hu.id, { Bulto: hu.id, Contenido: hu.nombre || '', Vehículo: tipo === 'agv' ? 'AGV' : 'Carretilla', Prioridad: prio }, hu.hilo); f.cola.sort((x, y) => x.prio - y.prio || x.n - y.n); this.reparte(f); }; }
  reparte(f) {
    while (f.cola.length) { if (nivel(this, 'tra')) { const [o, v] = reparto(this, f); if (!v) return; f.cola.splice(f.cola.indexOf(o), 1); v.libre = false; this.proc(this.viaje(f, v, o)); continue; } const o = f.cola[0]; let v = null, dm = 1e9; for (const q of f.veh) if (q.libre && !q.fuera) { const d = Math.abs(q.x - o.de[0]) + Math.abs(q.z - o.de[1]); if (d < dm) { dm = d; v = q; } } if (!v) return; f.cola.shift(); v.libre = false; this.proc(this.viaje(f, v, o)); }
  }
  // Cada cruce lo ocupa un vehículo cada vez: quien llega después espera a que quede libre
  cede(r, vel) {
    let e = 0, donde = -1; const L = this.ocupa, t = this.t; for (let k = 0; k < 14; k++) { let c = false; for (const [n, d] of r.cr) { const a = t + e + (d - 2.4) / vel, b = t + e + (d + 2.4) / vel; for (const o of L[n] || []) if (a < o[1] && b > o[0]) { e += o[1] - a + .4; donde = n; c = true; break; } if (c) break; } if (!c || e > 60) break; }
    for (const [n, d] of r.cr) { const l = (L[n] || []).filter(o => o[1] > t); l.push([t + e + (d - 2.4) / vel, t + e + (d + 2.4) / vel]); L[n] = l; } if (donde >= 0) { this.espera[donde] = (this.espera[donde] || 0) + e; this.hoy.cede += e / MIN; } return e;
  }
  pisa(r) { const g = this.paso; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], m = r.ac[i] - r.ac[i - 1], n = Math.ceil(m); for (let k = 0; k < n; k++) { const x = Math.floor(a[0] + (b[0] - a[0]) * k / n) + 60, z = Math.floor(a[1] + (b[1] - a[1]) * k / n); if (x >= 0 && x < 210 && z >= 0 && z < 94) g[z * 210 + x]++; } } }
  *mueve(v, a, vel) { let r = ruta([v.x, v.z], a); if (r.m > .1) { while (this.t < this.altoHasta) yield 20; const amr = v.tipo === 'agv' && this.p.robots === 'amr'; v.esq = null; if (v.tipo === 'agv' && this.obst.length) { const k = this.topa(r); if (k && amr) { v.esq = k.d; this.hoy.esquiva = (this.hoy.esquiva || 0) + 1; yield 4; } else if (k) { const q = this.hasta(r, k.d - 2.6); v.mov = { r: q, t0: this.t, t1: this.t + q.m / vel }; yield q.m / vel; const u = q.pts[q.pts.length - 1]; v.x = u[0]; v.z = u[1]; v.mov = null; v.m += q.m; const t0 = this.t; v.cede = true; v.atasco = k.o.que; while (this.obst.includes(k.o)) yield 15; v.cede = false; v.atasco = null; this.hoy.obst = (this.hoy.obst || 0) + (this.t - t0) / MIN; r = ruta([v.x, v.z], a); } } let e = this.cede(r, vel); if (amr) e = Math.min(e, 7); if (e) { v.cede = true; yield e; v.cede = false; } this.pisa(r); v.mov = { r, t0: this.t, t1: this.t + r.m / vel }; yield r.m / vel; } v.x = a[0]; v.z = a[1]; v.mov = null; v.m += r.m; }
  *viaje(f, v, o) { const vel = f.tipo === 'agv' ? this.p.robots === 'amr' ? 1.5 : f.vel : v.auto ? 1.6 : f.vel;
    if (f.tipo === 'carretilla') { const c = this.cal(this.t, true); if (!c.ok && !o.siempre) yield Math.max(0, c.hasta - this.t); }
    yield* this.mueve(v, o.de, vel * 1.15); v.hace = 'Cogiendo'; yield 22; o.hu.llevado = v; v.carga = o.hu; if (o.hu.hueco) { o.hu.hueco.hu = null; o.hu.hueco = null; } v.hace = `${o.hu.nombre || o.hu.id}`;
    yield* this.mueve(v, o.a, vel); yield 20; o.hu.llevado = null; v.carga = null; o.hu.x = o.a[0]; o.hu.z = o.a[1]; v.viajes++; v.hace = ''; this.msg('flota', 'wms', 'Entregado', o.hu.id, { Bulto: o.hu.id, Vehículo: v.id, Ubicación: o.hu.destino || '' }, o.hu.hilo); v.bat -= f.tipo === 'agv' ? .5 : .32; this.en(0, o.sigue); if (v.x < -58.2) yield* this.mueve(v, [-41.5, v.z], vel);
    if (v.bat < 22) { v.cargando = true; yield* this.mueve(v, f.tipo === 'agv' ? [81, 44] : [20, 43.8], vel); yield (f.tipo === 'agv' ? 16 : 24) * MIN; v.bat = 92; v.cargando = false; }
    else if (nivel(this, 'tra') && !f.cola.length && v.bat < 70) { v.cargando = true; yield* this.mueve(v, f.tipo === 'agv' ? [81, 44] : [20, 43.8], vel); yield 5 * MIN; v.bat = Math.min(92, v.bat + 22); v.cargando = false; }
    v.libre = true; this.reparte(f);
  }
  *conGrua(de, a, hu) {
    const g = this.grua; yield g.libre.pide(); const t = (x, z, X, Z) => Math.max(Math.abs(x - X) / .75, Math.abs(z - Z) / .45);
    let d = t(g.x, g.z, de[0], de[1]); g.mov = { de: [g.x, g.z], a: de, t0: this.t, t1: this.t + d }; yield d; g.x = de[0]; g.z = de[1]; g.mov = { baja: 1, t0: this.t, t1: this.t + 34 }; yield 34; if (hu) { hu.llevado = g; g.carga = hu; if (hu.hueco) { hu.hueco.hu = null; hu.hueco = null; } }
    d = t(g.x, g.z, a[0], a[1]); g.mov = { de: [g.x, g.z], a, t0: this.t, t1: this.t + d }; yield d; g.x = a[0]; g.z = a[1]; g.mov = { baja: 1, t0: this.t, t1: this.t + 38 }; yield 38; if (hu) { hu.llevado = null; g.carga = null; hu.x = a[0]; hu.z = a[1]; hu.y = 0; } g.mov = null; g.viajes++; g.libre.suelta();
  }
  // Entre el almacén y la prensa, la bobina cruza la calle en un carro sobre raíles
  *desliza(h, a, seg) { h.mov = { de: [h.x, h.z], a, t0: this.t, t1: this.t + seg }; yield seg; h.x = a[0]; h.z = a[1]; h.mov = null; }
  *cruza(h, ida) {
    const c = this.carroB; yield c.libre.pide(); const A = L.carroBob, B = [40, 11.5], va = function* (s, p) { const d = Math.abs(p[0] - c.x) / .8; if (d) { c.mov = { de: [c.x, c.z], a: p, t0: s.t, t1: s.t + d }; yield d; c.x = p[0]; c.mov = null; } };
    yield* va(this, ida ? A : B); if (ida) yield* this.conGrua([h.x, h.z], A, h); else yield* this.desliza(h, B, 25); h.llevado = c; c.carga = h; yield* va(this, ida ? B : A); h.llevado = null; c.carga = null; h.x = c.x; h.z = c.z;
    if (ida) yield* this.desliza(h, L.cunaBob, 25); else yield* this.conGrua(A, h.vuelve, h); c.libre.suelta();
  }
  nuevaHU(tipo, o) { const h = { id: '', tipo, n: 0, x: 0, y: 0, z: 0, hueco: null, llevado: null, t: this.t, ...o }; this.hu.set(h.id, h); return h; }
  borraHU(h) { if (h.hueco) { h.hueco.hu = null; h.hueco = null; } this.hu.delete(h.id); }

  // ---------- existencias de arranque ----------
  creaBobina(tipo, prov = 'Acero') {
    const r = this.az('acero'), B = BOBINAS[tipo], kg = Math.round(B.kg * r.entre(.94, 1.04)), n = ++this.id.bob;
    return this.nuevaHU('bobina', { id: `BOB-${String(n).padStart(5, '0')}`, ref: tipo, nombre: `Bobina ${B.nombre}`, kg, kg0: kg, colada: `C${r.ent(210000, 289999)}`, prov, esp: +(B.esp + r.n(0, .012)).toFixed(3), rm: Math.round((B.calidad === 'DP780' ? 815 : B.calidad === 'HC420LA' ? 505 : 312) + r.n(0, 11)), estado: 'libre', hist: [[this.t, 'Existencia inicial']] });
  }
  stockInicial() {
    const u = usoDiario(this, 0), r = this.az('ini');
    for (const b in BOBINAS) { let kg = u.bob[b] * (this.p.ssAcero + 2); while (kg > 0) { const h = this.creaBobina(b); const [x, z] = this.zonas.bobinas.mete(h); h.x = x; h.z = z; this.bobinas.push(h); kg -= h.kg; } }
    for (const c in COMPRAS) { let n = u.comp[c] * (this.p.ssComp + 3); while (n > 0) { this.entraPalet(c); n -= COMPRAS[c].palet; } }
    for (const p in PIEZAS) { let n = u.pza[p] * r.entre(.9, 1.7); while (n > 0) { const h = this.nuevoCont(p); h.n = PIEZAS[p].cont; h.bob = this.bobinas.find(b => b.ref === TROQUELES[PIEZAS[p].troquel].bob); h.bob = { id: h.bob.id, colada: h.bob.colada, t: 0 }; h.golpe0 = 1; this.nP[p] += h.n; const [x, z] = this.zonas.super.mete(h); h.x = x; h.z = z; this.conts[p].push(h); n -= h.n; } }
    const lote = (sku, dest, zona, cap, dias, clave, hasta) => { let n = Math.ceil(u.sku[sku] * dias / cap); while (n--) { const h = this.nuevaHU(zona === 'terminado' ? 'rack' : 'carro', { id: `${zona === 'terminado' ? 'RCK' : 'CAR'}-${String(++this.id.cont).padStart(6, '0')}`, ref: sku, nombre: SKUS[sku].nombre, pzas: [], cap, pint: hasta > 0 }); for (let i = 0; i < cap; i++) { const q = this.nuevaPieza(sku, null, hasta); h.pzas.push(q); q.hu = h.id; } h.n = cap; dest[sku].push(h); clave[sku] += cap; const [x, z] = this.zonas[zona].mete(h); h.x = x; h.z = z; } };
    for (const s of LSKU) { lote(s, this.crudo, 'crudo', SKUS[s].carro, .1, this.nCrudo, 0); lote(s, this.pintado, 'pintado', SKUS[s].carro, .28, this.nPint, 1); lote(s, this.pt, 'terminado', SKUS[s].rack, 1.0, this.nPT, 2); }
    this.iniciales = suma(LSKU, s => this.nCrudo[s] + this.nPint[s] + this.nPT[s]);
  }
  entraPalet(c) { const h = this.nuevaHU('palet', { id: `PAL-${String(++this.id.cont).padStart(6, '0')}`, ref: c, nombre: COMPRAS[c].nombre, n: COMPRAS[c].palet }); const [x, z] = this.zonas.componentes.mete(h); h.x = x; h.z = z; this.comp[c].palets.push(h); this.comp[c].n += h.n; return h; }
  nuevoCont(p) { return this.nuevaHU('cont', { id: `CNT-${String(++this.id.cont).padStart(6, '0')}`, ref: p, nombre: PIEZAS[p].nombre, cap: PIEZAS[p].cont }); }
  nuevaPieza(sku, cel, etapa = 0) {
    const n = ++this.id.pza, q = { sn: `${sku}-${String(n).padStart(7, '0')}`, sku, t0: this.t, etapa, h: [], def: null, hu: null }; this.piezas.set(q.sn, q);
    if (n % 5000 === 0) for (const [k, v] of this.piezas) if (v.fin && this.t - v.fin > 4 * DIA) this.piezas.delete(k); return q;
  }

  arranca() {
    this.proc(this.calendario()); this.proc(this.prensa()); for (const id in CELDAS) this.proc(this.celda(this.maq[id])); this.proc(this.catafo());
    for (const id in LINEAS) { const m = this.maq[id]; m.entrada = m.L.puestos.map(() => new Hueco(this)); m.pu = m.L.puestos.map(() => ({ hace: '', pza: null, t0: 0, t1: 1 })); m.L.puestos.forEach((p, i) => this.proc(this.puesto(m, i))); this.reponLado(m, true); }
    this.proc(this.trenLogistico()); this.proc(this.preventivo()); this.proc(this.noche()); this.proc(this.expediciones()); this.proc(this.laboratorio()); this.colaRT = []; this.proc(this.retrabajo()); this.proc(this.chatarra()); this.proc(this.obstaculos()); this.proc(this.obrasAgua()); this.proc(this.cuentaCiclica());
  }

  // ---------- prensa ----------
  cobertura(t) { const u = this.uso, o = TROQUELES[t].sale; let c = 1e9; for (const p in o) c = Math.min(c, this.nP[p] / (u.pza[p] || 1)); return c; }
  eligeTroquel() {
    let mejor = null; const cand = []; for (const t in TROQUELES) { const q = this.troq[t]; if (q.afila && q.en === 'estante' && this.cobertura(t) > 1) { q.afila = 0; q.en = 'matricería'; this.coste.mantenimiento += 900; this.log('GMAO', `Troquel ${t} a matricería antes de tiempo: ${q.golpes} golpes`, t, 1); this.en(20 * HORA, () => { q.en = 'estante'; q.golpes = 0; }); } if (q.en !== 'matricería' && q.golpes > q.vida * 1.02) { q.en = 'matricería'; this.log('GMAO', `Troquel ${t} retirado por rebaba: ${q.golpes} golpes sin afilar`, t, 2); this.coste.mantenimiento += 1500; this.en(30 * HORA, () => { q.en = 'estante'; q.golpes = 0; }); } if (q.en === 'matricería') continue; if (!this.bobinas.some(b => b.ref === TROQUELES[t].bob && b.estado === 'libre') && !(this.maq.PR1.bob && this.maq.PR1.bob.ref === TROQUELES[t].bob)) continue; const c = this.cobertura(t); if (c <= .95) cand.push({ t, c }); if (!mejor || c < mejor.c) mejor = { t, c }; }
    const ord = this.plan.orden; let f = 1, man = false; while (ord && ord.length) { const x = ord[0]; if (this.troq[x.t].en === 'matricería' || !(this.bobinas.some(b => b.ref === TROQUELES[x.t].bob && b.estado === 'libre') || this.maq.PR1.bob?.ref === TROQUELES[x.t].bob)) { ord.shift(); this.log('MES', `No se puede hacer ${x.t}: falta troquel o acero. Se pasa a la siguiente`, 'PR1', 1); continue; } mejor = { t: x.t, c: this.cobertura(x.t) }; f = x.f || 1; man = true; ord.shift(); break; }
    if (!mejor || (mejor.c > .95 && !man)) return null; if (!man) { const q = secuencia(this, mejor, cand); mejor = q; f = q.f; } const o = TROQUELES[mejor.t].sale, p = Object.keys(o)[0];
    const cont = PIEZAS[p].cont / o[p], g = Math.ceil(this.uso.pza[p] * this.p.loteDias * f / o[p] / cont) * cont; return { t: mejor.t, golpes: g, c: mejor.c };
  }
  *prensa() {
    const m = this.maq.PR1, r = this.az('prensa'); m.hu = {}; this.troq[m.troquel].en = 'prensa';
    for (;;) {
      yield* this.lista(m, 'PR1'); const s = this.eligeTroquel();
      if (!s) { const falta = Object.keys(TROQUELES).some(t => this.cobertura(t) < .95); this.pon(m, falta ? 'sinMaterial' : 'completo', falta ? 'Falta acero o troquel' : ''); yield 120; continue; }
      if (s.t !== m.troquel) yield* this.cambio(m, s.t);
      m.quedan = s.golpes; m.lote = s.golpes; m.orden = `OF-${200000 + (++this.id.ped)}`; const T = TROQUELES[s.t], Q = this.troq[s.t], kg = D.kgGolpe(s.t);
      this.log('MES', `Arranca ${m.orden}: ${s.golpes} golpes de ${T.nombre} (cobertura ${s.c.toFixed(1)} días)`, 'PR1'); this.cad(m.orden, m.orden, [['erp', 'mes', 'Orden de fabricación', { Orden: m.orden, Troquel: s.t, Golpes: s.golpes, Pieza: T.nombre }], ['mes', 'plc', 'Receta de la prensa', { Troquel: s.t, Fuerza: `${T.tn} t`, Cadencia: `${Math.round(T.gpm * this.p.gpm)} golpes/min`, Avance: `${T.avance * 1000} mm` }]]);
      while (m.quedan > 0) {
        yield* this.lista(m, 'PR1'); if (Q.golpes > Q.vida * 1.03) break;
        if (!m.bob || m.bob.kg < kg) { if (!(yield* this.ponBobina(m, T.bob))) break; }
        if (m.bob.kg < 1100 && !m.sig && m.quedan * kg > m.bob.kg) this.preparaBobina(m, T.bob);
        this.pon(m, 'produciendo', s.t); const seg = 60 / (T.gpm * this.p.gpm * m.aj.vel); m.ciclo = { t0: this.t, t1: this.t + seg }; yield seg;
        m.golpe++; m.quedan--; Q.golpes++; Q.total++; m.bob.kg -= kg; this.cuenta.golpes++; this.cuenta.bobinasKg += kg; this.coste.acero += kg * BOBINAS[T.bob].eur; m.ideal += seg;
        const reb = .035 + .10 * Math.pow(Q.golpes / Q.vida, 1.6) + r.n(0, .008), mala = r.si(.0025 * m.aj.malas) || reb > .16; m.reb = reb; m.fuerza_t = T.tn * (1 + r.n(0, .012)) * (m.bob.rm / { B180: 815, B150: 505, B200: 505, B120: 312, B120A: 312 }[m.bob.ref]);
        if (mala) { m.malas++; this.cuenta.retalKg += kg; this.hoy.defectos['Rebaba o grieta'] = (this.hoy.defectos['Rebaba o grieta'] || 0) + 1; this.coste.chatarra += kg * .6; }
        else { m.buenas++; this.cuenta.retalKg += kg * .28; this.coste.retal += kg * .28 * .27; for (const p in T.sale) { let h = m.hu[p]; if (!h) { h = m.hu[p] = this.nuevoCont(p); h.x = 61 + (p === 'P10D' ? 1.7 : 0); h.z = 15; h.bob = { id: m.bob.id, colada: m.bob.colada, t: m.bob.tEntrada || 0 }; h.golpe0 = m.golpe; h.reb = reb; } h.n += T.sale[p]; this.nP[p] += T.sale[p]; if (h.n >= h.cap) { m.hu[p] = null; h.hilo = m.orden; this.cad(m.orden, h.id, [['plc', 'mes', 'Contador de golpes', { Orden: m.orden, Hechos: m.lote - m.quedan, Quedan: m.quedan }], ['mes', 'wms', 'Contenedor lleno', { Contenedor: h.id, Pieza: PIEZAS[p].nombre, Cantidad: h.n, Colada: h.bob.colada }]]); this.guardaCont(h); } } }
        if (m.golpe % 120 === 0) this.carta('rebaba', reb, s.t);
        yield* this.desgasta(m, seg);
      }
      for (const p in m.hu) if (m.hu[p]) { const h = m.hu[p]; m.hu[p] = null; if (h.n) this.guardaCont(h); else this.borraHU(h); }
      this.log('ERP', `Notificación de ${m.orden}: ${s.golpes - m.quedan} golpes, movimiento 101, doc. ${this.doc()}`, 'PR1'); this.msg('mes', 'erp', 'Orden terminada (101)', m.orden, { Orden: m.orden, Golpes: s.golpes - m.quedan, Pedidos: s.golpes }, m.orden);
    }
  }
  guardaCont(h) { const self = this; this.proc((function* () { h.y = 0; const a = self.zonas.super.mete(h), hueco = h.hueco; h.destino = hueco?.cod; h.hueco = null; yield self.lleva('carretilla', h, [h.x, h.z], a, 4); h.hueco = hueco; h.x = a[0]; h.z = a[1]; self.conts[h.ref].push(h); self.log('WMS', `${h.id} (${h.n} × ${h.ref}) ubicado en supermercado`, h.id); self.msg('esc', 'wms', 'Ubicado', h.id, { Contenedor: h.id, Hueco: hueco?.cod || 'suelo' }, h.hilo); })()); }
  carta(k, v, ref) { const l = this.cartas[k]; l.push([this.t, v, ref]); if (l.length > 160) l.shift(); }
  preparaBobina(m, tipo) { const b = this.sacaBobina(tipo); if (!b) return; m.sig = b; b.prep = true; const s = this; this.proc((function* () { yield* s.cruza(b, true); b.prep = false; })()); }
  sacaBobina(tipo) { const i = this.bobinas.findIndex(b => b.ref === tipo && b.estado === 'libre'); return i < 0 ? null : this.bobinas.splice(i, 1)[0]; }
  *ponBobina(m, tipo) {
    this.pon(m, 'bobina', 'Cambio de bobina'); if (m.bob) { this.borraHU(m.bob); this.cuenta.retalKg += Math.max(0, m.bob.kg); m.bob = null; }
    let b = m.sig; if (b && b.ref !== tipo) { b.sinUso = 1; this.devuelve(b); b = null; } m.sig = null;
    if (!b) { b = this.sacaBobina(tipo); if (!b) { this.log('MES', `No queda acero ${tipo}: la prensa se queda sin bobina`, 'PR1', 2); return false; } yield* this.cruza(b, true); }
    while (b.prep) yield 10; b.y = 0; yield* this.desliza(b, [40, 15], 40); yield 4 * MIN; m.bob = b; b.hist.push([this.t, 'Montada en la prensa']); { const doc = this.mov(261, b.ref, b.kg, 'kg', b.id, `Salida de ${b.id}, colada ${b.colada}, a fabricación: movimiento 261`); this.cad(m.orden, b.id, [['esc', 'mes', 'Bobina montada', { Bobina: b.id, Colada: b.colada, Máquina: 'PR1' }], ['mes', 'erp', 'Consumo de material (261)', { Documento: doc, Material: BOBINAS[b.ref].nombre, Cantidad: `${Math.round(b.kg)} kg`, Orden: m.orden }]]); } return true;
  }
  devuelve(b) { const s = this; this.proc((function* () { const a = s.zonas.bobinas.mete(b), q = b.hueco; b.hueco = null; while (b.prep) yield 10; if (b.sinUso) { b.vuelve = a; yield* s.cruza(b, false); b.sinUso = 0; b.hueco = q; s.bobinas.unshift(b); return; } b.vuelve = a; s.mov(262, b.ref, b.kg, 'kg', b.id, `${b.id} vuelve al almacén con ${Math.round(b.kg)} kg: movimiento 262`); yield* s.cruza(b, false); b.hueco = q; b.hist.push([s.t, `Vuelve al almacén con ${Math.round(b.kg)} kg`]); s.bobinas.unshift(b); })()); }
  *cambio(m, t) {
    const de = m.troquel, r = this.az('cambio'); m.cambioDe = de; m.cambioA = t; m.pasos = []; const t0 = this.t; this.pon(m, 'cambio', `${de} por ${t}`); this.log('MES', `Cambio de troquel: sale ${de}, entra ${t}`, 'PR1', 1);
    if (m.bob && m.bob.ref !== TROQUELES[t].bob) { const b = m.bob; m.bob = null; if (b.kg > 350) this.devuelve(b); else { this.cuenta.retalKg += b.kg; this.borraHU(b); } } if (m.sig && m.sig.ref !== TROQUELES[t].bob) { m.sig.sinUso = 1; this.devuelve(m.sig); m.sig = null; }
    this.troq[t].en = 'prensa'; this.troq[de].en = 'cambio';
    for (const [n, min, int] of D.PASOS_CAMBIO) { if (!int) continue; const d = r.ln(min * MIN * this.p.cambio, .22) / this.ef('PR1'); m.pasos.push({ n, t0: this.t, t1: this.t + d }); m.fase = n; yield d; if (this.troq[de].en === 'cambio' && n.startsWith('Meter')) this.troq[de].en = 'estante'; }
    m.troquel = t; m.fase = ''; m.cambioDe = null; const kg = D.kgGolpe(t) * 5; this.cuenta.retalKg += kg; this.coste.chatarra += kg * .6; m.ultCambio = (this.t - t0) / MIN; (m.cambios = m.cambios || []).push([this.t, de, t, m.ultCambio]); if (m.cambios.length > 60) m.cambios.shift();
    this.log('QMS', `Primera pieza de ${t} conforme. Cambio en ${m.ultCambio.toFixed(0)} min`, 'PR1', 1); this.msg('qms', 'mes', 'Primera pieza conforme', t, { Troquel: t, Cambio: `${m.ultCambio.toFixed(0)} min` });
  }

  // ---------- soldadura ----------
  pideCont(m, p) { // contenedor del supermercado a pie de celda
    const l = this.conts[p]; if (!l.length) return; const h = l.shift(); m.pend[p] = (m.pend[p] || 0) + 1; const s = this, i = Object.keys(SKUS[m.sku].bom).indexOf(p), n = (m.inv[p] || []).length + m.pend[p];
    this.proc((function* () { const a = [m.x - 4.4 + i * 5.2 + (n > 1 ? 1.8 : 0), 31.6]; yield s.lleva('carretilla', h, [h.x, h.z], a, 3); m.pend[p]--; (m.inv[p] = m.inv[p] || []).push(h); s.log('WMS', `${h.id} entregado en ${m.id}`, h.id); })());
  }
  *celda(m) {
    const c = CELDAS[m.id], S = SKUS[c.sku], r = this.az('sol' + m.id), porRobot = S.puntos / c.robots, tSold = porRobot * D.SEG_PUNTO + c.mig; let sinMat = 0;
    for (;;) {
      yield* this.lista(m, m.id);
      for (const p in S.bom) if ((m.inv[p] || []).length + (m.pend[p] || 0) < 2) this.pideCont(m, p);
      const falta = Object.keys(S.bom).find(p => suma(m.inv[p] || [], h => h.n) < S.bom[p]);
      if (falta) { this.pon(m, 'sinMaterial', falta); if (++sinMat === 20) this.log('MES', `${m.id} espera ${PIEZAS[falta].nombre.toLowerCase()}`, m.id, 1); yield 15; continue; } sinMat = 0;
      if (this.nCrudo[c.sku] > this.uso.sku[c.sku] * .2 + S.carro) { this.pon(m, this.nPint[c.sku] + this.nHorno[c.sku] > this.uso.sku[c.sku] * .42 ? 'completo' : 'bloqueada'); yield 30; continue; }
      const V = m.aj.vel, ef = this.ef(m.id) * V, tc = r.ln(c.carga * 1.18, .2) / ef + tSold / V + r.ln(c.descarga * 1.15, .2) / ef;
      this.pon(m, 'produciendo', c.sku); m.ciclo = { t0: this.t, t1: this.t + tc, carga: c.carga / ef, sold: tSold / V }; yield tc;
      const q = this.nuevaPieza(c.sku), usa = {}; for (const p in S.bom) { let n = S.bom[p]; while (n > 0) { const h = m.inv[p][0]; if (!usa[p]) usa[p] = { hu: h.id, bob: h.bob.id, colada: h.bob.colada, tb: h.bob.t }; const k = Math.min(n, h.n); h.n -= k; n -= k; this.nP[p] -= k; if (!h.n) { m.inv[p].shift(); this.borraHU(h); } } } q.usa = usa;
      m.golpes += porRobot; m.puntos += S.puntos; const w = m.golpes / 150, cap = (m.fresados % 25) / 25, pep = 6.05 - .38 * w - .22 * cap + r.n(0, .2), I = 9.4 + .35 * w + r.n(0, .08); q.sold = { c: m.id, t: this.t, pep: +pep.toFixed(2), kA: +I.toFixed(2), op: this.quien(m.id) };
      if (S.puntos && this.cuenta.soldadas[c.sku] % 25 === 0) this.carta('pepita', pep, m.id); this.cuenta.soldadas[c.sku]++; m.ideal += (c.carga + tSold + c.descarga) / V;
      const mal = pep < 5.0 || r.si(.0045 * m.aj.malas * this.fq('sold') * (this.fDuda || 1)); if (mal) { this.msg('plc', 'qms', 'Punto débil', q.sn, { Pieza: q.sn, Diámetro: `${pep.toFixed(2)} mm`, Celda: m.id }); q.def = 'Punto débil'; this.hoy.defectos['Punto débil'] = (this.hoy.defectos['Punto débil'] || 0) + 1; if (r.si(nivel(this, 'cal') ? .93 : .75)) { m.malas++; this.tira(q, 'Punto débil detectado en celda'); } }
      if (!q.fin) { m.buenas++; if (!m.carro) { m.carro = this.nuevaHU('carro', { id: `CAR-${String(++this.id.cont).padStart(6, '0')}`, ref: c.sku, nombre: S.nombre, pzas: [], cap: S.carro, x: m.x + 5.2, z: 27.4 }); } m.carro.pzas.push(q); q.hu = m.carro.id; m.carro.n++; this.nCrudo[c.sku]++; if (m.carro.n >= S.carro) { const h = m.carro; m.carro = null; this.cad(null, h.id, [['plc', 'mes', 'Carro lleno', { Carro: h.id, Pieza: S.nombre, Cantidad: h.n }], ['mes', 'qms', 'Medidas de soldadura', { Carro: h.id, 'Punto menor': `${q.sold.pep} mm`, Corriente: `${q.sold.kA} kA` }]]); this.aZona(h, 'crudo', this.crudo, 4); } }
      if (m.golpes >= 150) { m.golpes = 0; m.fresados++; this.pon(m, 'fresado', m.fresados % 25 ? '' : 'Cambio de capuchones'); yield m.fresados % 25 ? 12 : 4 * MIN; }
      yield* this.desgasta(m, tc);
    }
  }
  fq(k) { return (this.fCal && this.fCal[k]) || 1; }
  aZona(h, zona, lista, prio, tipo = 'agv') { const s = this; this.proc((function* () { const a = s.zonas[zona].mete(h), q = h.hueco; h.destino = q?.cod; h.hueco = null; yield s.lleva(tipo, h, [h.x, h.z], a, prio); h.hueco = q; lista[h.ref].push(h); })()); }
  tira(q, porque) { q.fin = this.t; q.destino = 'Chatarra'; q.h.push([this.t, porque]); this.cuenta.chatarra[q.sku]++; this.hoy.malas++; this.coste.chatarra += SKUS[q.sku].precio * .45; this.msg('mes', 'erp', 'Pieza a chatarra', q.sn, { Pieza: q.sn, Motivo: porque }); }
  quien(p) { const c = this.cob[p]; return c && c.p ? c.p.nombre : 'Sin asignar'; }

  // ---------- cataforesis ----------
  *catafo() {
    const m = this.maq.CAT, r = this.az('cat');
    for (;;) {
      let c = this.cal(this.t, true); if (!m.perchas.length && !c.ok) { if (m.planP && (yield* this.aprovecha(m, c))) continue; this.pon(m, 'cerrado'); yield c.hasta - this.t + .1; continue; }
      if (this.t < this.sinLuzHasta) { this.pon(m, 'sinLuz'); yield this.sinLuzHasta - this.t; this.sobrecuece(m, 20); } while (m.prev && !m.perchas.length) { this.pon(m, 'preventivo', m.prev); yield 60; }
      c = this.cal(this.t, true); let carga = null;
      for (const s of LSKU) if (suma(m.inv[s] || [], h => h.n) + (m.pend[s] || 0) * SKUS[s].carro < SKUS[s].percha * 2 && this.crudo[s].length) this.traeCrudo(m, s);
      const seco = this.t < this.sinVertidoHasta; if (seco && !m.perchas.length) { this.pon(m, 'sinVertido'); yield 120; continue; }
      if (c.ok && !seco) {
        this.hoy.perchas++; m.lleno = false; let llenos = 0, k = null, cm = 1e9; for (const s of LSKU) { const n = suma(m.inv[s] || [], h => h.n), cob = (this.nPint[s] + this.nHorno[s] + this.nPT[s]) / this.uso.sku[s]; if (this.nPint[s] + this.nHorno[s] > this.uso.sku[s] * .55) { llenos++; continue; } if (n < SKUS[s].percha) continue; if (cob < cm) { cm = cob; k = s; } }
        if (k) { const S = SKUS[k]; carga = { sku: k, a0: m.avance, pzas: [], t: this.t }; while (carga.pzas.length < S.percha) { const h = m.inv[k][0]; carga.pzas.push(h.pzas.shift()); h.n--; if (!h.n) { m.inv[k].shift(); this.borraHU(h); } } m.perchas.push(carga); this.nCrudo[k] -= S.percha; this.nHorno[k] += S.percha; m.ideal += this.p.pasoCatafo / m.aj.vel; }
        else if (llenos === LSKU.length) m.lleno = true; else this.hoy.perchasVacias++;
      }
      const paso = this.p.pasoCatafo / m.aj.vel; this.pon(m, !c.ok || seco ? 'vaciado' : m.lleno ? 'completo' : 'produciendo', carga ? carga.sku : 'percha vacía'); m.a0 = m.avance; m.ciclo = { t0: this.t, t1: this.t + paso }; yield paso; m.avance += D.PASO_M; m.a0 = m.avance;
      const B = m.bano; B.solidos += r.n(-.004, .012); B.volt += (262 - B.volt) * .03 + r.n(0, .8); B.temp = 31.5 + r.n(0, .25); B.ph = 5.8 + r.n(0, .02); B.horno = 175 + r.n(0, .9);
      while (m.perchas.length && m.avance - m.perchas[0].a0 >= 91) {
        const h = m.perchas.shift(), S = SKUS[h.sku]; this.nHorno[h.sku] -= h.pzas.length; let ok = 0, um = 0;
        for (const q of h.pzas) { q.cat = { t: this.t, um: +(20.5 + (B.volt - 262) * .06 + (B.solidos - 19.4) * 1.4 + r.n(0, .9)).toFixed(1), volt: Math.round(B.volt), horno: Math.round(B.horno) }; um = q.cat.um; let d = null; if (h.quemada) d = 'Sobrecocción'; else if (q.cat.um < 16) d = 'Capa fina'; else if (r.si(.0075 * m.aj.malas * this.fq('cat'))) d = 'Cráter o escurrido';
          if (d) { this.hoy.defectos[d] = (this.hoy.defectos[d] || 0) + 1; if (d === 'Sobrecocción' && r.si(.3)) { this.tira(q, d); m.malas++; continue; } q.def = q.def || d; if (r.si(.7)) { m.malas++; this.aRetrabajo(q, d); continue; } }
          ok++; m.buenas++; let k = m.sal[h.sku]; if (!k) { k = m.sal[h.sku] = this.nuevaHU('carro', { id: `CAR-${String(++this.id.cont).padStart(6, '0')}`, ref: h.sku, nombre: S.nombre, pzas: [], cap: S.carro, pint: true, x: 82, z: 50.4 + LSKU.indexOf(h.sku) * 1.6 }); } k.pzas.push(q); q.hu = k.id; k.n++; this.nPint[h.sku]++; if (k.n >= S.carro) { m.sal[h.sku] = null; this.aZona(k, 'pintado', this.pintado, 2); } }
        if (++this.id.env % 6 === 0) { this.carta('capa', um, h.sku); this.msg('plc', 'qms', 'Medida de la capa', h.sku, { Espesor: `${um} micras`, Tensión: `${Math.round(B.volt)} V`, Horno: `${Math.round(B.horno)} °C` }); }
      }
      const t0 = this.t; yield* this.desgasta(m, paso); if (this.t - t0 > 15 * MIN) this.sobrecuece(m, (this.t - t0) / MIN);
    }
  }
  sobrecuece(m, min) { let n = 0; for (const h of m.perchas) { const d = m.avance - h.a0; if (d > 60 && d < 80) { h.quemada = true; n++; } } if (n) this.log('QMS', `Horno parado ${Math.round(min)} min con ${n} perchas dentro: piezas a revisión por sobrecocción`, 'CAT', 2); }
  traeCrudo(m, s) { const h = this.crudo[s].shift(); m.pend[s] = (m.pend[s] || 0) + 1; const me = this; this.proc((function* () { const i = LSKU.indexOf(s); yield me.lleva('agv', h, [h.x, h.z], [80.6 + (i % 2) * 1.8, 71 + (i >> 1) * 2.2], 1); m.pend[s]--; (m.inv[s] = m.inv[s] || []).push(h); })()); }
  *laboratorio() { const m = this.maq.CAT; yield 7 * HORA; for (;;) { if (this.cal(this.t, true).ok) { const B = m.bano, bajo = B.solidos < 18.9; if (bajo) B.solidos += .9; else if (B.solidos > 20.2) B.solidos -= .7; this.log('QMS', `Laboratorio: sólidos ${B.solidos.toFixed(1)} %, pH ${B.ph.toFixed(2)}, ${Math.round(B.volt)} V${bajo ? '. Se añade pasta' : ''}`, 'CAT'); } yield 4 * HORA; } }

  // ---------- montaje ----------
  eligeSku(m) { const pr = m.prioriza; if (pr) { if (this.t > pr.hasta) m.prioriza = null; else if (this.pintado[pr.sku].length && this.nPT[pr.sku] - this.debe[pr.sku] < this.uso.sku[pr.sku] * 1.5) return pr.sku; }
    let k = null, cm = 1e9; for (const s of m.L.fam) { const total = this.nPT[s] + this.nLinea[s] - this.debe[s], cob = total / this.uso.sku[s]; if (cob >= this.p.stockPT) continue; if (!this.pintado[s].length && !(m.mesa && m.mesa.ref === s && m.mesa.n)) { m.falta = s; continue; } if (cob < cm) { cm = cob; k = s; } } return k;
  }
  *puesto(m, i) {
    const P = m.L.puestos[i], ult = i === m.L.puestos.length - 1, id = `${m.id}.${i}`, r = this.az('mon' + id), std = suma(P.tareas, t => t[1]); let nRack = 0; const me = m.pu[i];
    const peor = Math.max(...m.L.puestos.map(p => suma(p.tareas, t => t[1])));
    for (;;) {
      let q;
      if (i === 0) {
        yield* this.lista0(m); m.falta = null;
        if (!nRack || (!m.mesa || !m.mesa.n)) { const s = this.eligeSku(m); if (!s) { this.pon(m, m.falta ? 'sinMaterial' : 'completo', m.falta || ''); me.hace = m.falta ? 'Espera piezas pintadas' : 'Plan cubierto'; yield 20; continue; } if (!m.mesa || !m.mesa.n || m.mesa.ref !== s) { yield* this.traePintado(m, s); } if (!nRack) nRack = SKUS[s].rack; m.sku = s; }
        q = m.mesa.pzas.shift(); m.mesa.n--; nRack--; this.nPint[q.sku]--; this.nLinea[q.sku]++; q.hu = m.id; if (!m.mesa.n) { this.borraHU(m.mesa); m.mesa = null; }
      } else { me.hace = 'Espera pieza'; q = yield m.entrada[i].saca(); yield* this.lista0(m); }
      while (m.para) { me.hace = 'Línea parada'; yield 12; }
      if (P.usa) for (;;) { const f = Object.keys(P.usa).find(c => (m.lado[c] || 0) < P.usa[c]); if (!f) { for (const c in P.usa) { m.lado[c] -= P.usa[c]; this.coste.componentes += P.usa[c] * COMPRAS[c].eur; this.cuenta.consumo[c] = (this.cuenta.consumo[c] || 0) + P.usa[c]; } break; } me.hace = 'Falta ' + COMPRAS[f].nombre.toLowerCase(); this.pon(m, 'sinMaterial', f); if (this.comp[f].oculto > 0) { this.huecoVacio(f, m.id); const x = this.ment.find(q => q.mat === f && !q.fin); if (x) x.min += .5; } if (!m.avisoComp || this.t - m.avisoComp > HORA) { m.avisoComp = this.t; this.log('MES', `${m.id} parada: falta ${COMPRAS[f].nombre.toLowerCase()}`, m.id, 2); } yield 30; }
      this.pon(m, 'produciendo', m.sku); const ef = this.cob[id] && this.cob[id].ef ? this.cob[id].ef : .62, d = r.ln(std, .1) / ef / m.aj.vel; me.pza = q.sn; me.hace = P.n; me.t0 = this.t; me.t1 = this.t + d; yield d; me.pza = null;
      if (P.usa && P.usa.TOR) { const par = r.n(25, .55); (q.par = q.par || []).push(+par.toFixed(1)); if (this.id.pza % 9 === 0) this.carta('par', par, m.id); }
      if (P.usa && r.si(.0016 * m.aj.malas * this.fq('mon'))) { q.def = q.def || 'Montaje incompleto'; this.hoy.defectos['Montaje incompleto'] = (this.hoy.defectos['Montaje incompleto'] || 0) + 1; }
      if (P.prueba) { let mal = q.def && !r.si(this.p.escape); if (P.prueba === 'Fugas') { const f = Math.max(.2, r.ln(1.9, .42)); q.fuga = +f.toFixed(2); this.carta('fuga', f, m.id); if (f > 5.2) { mal = true; q.def = q.def || 'Fuga'; this.hoy.defectos.Fuga = (this.hoy.defectos.Fuga || 0) + 1; } } q.ok = !mal; if (mal) { m.malas++; this.nLinea[q.sku]--; this.aRetrabajo(q, q.def); continue; } }
      if (!ult) { me.hace = 'Pasa pieza'; yield m.entrada[i + 1].mete(q); continue; }
      q.mon = { l: m.id, t: this.t }; q.etapa = 2; m.buenas++; m.ideal += peor / m.aj.vel; this.embala(m, q);
      this.micL(m); for (const mo of m.modos) { mo.uso += peor; if (mo.uso >= mo.vida || m.fuerza) { const x = m.fuerza || mo; m.fuerza = null; m.para = true; yield* this.averia(m, x); m.para = false; } }
      if (m.micro <= 0) { m.micro = this.az('mi' + m.id).exp(900 / m.microF / m.aj.micro); m.para = true; this.pon(m, 'microparo'); yield this.az('mi' + m.id).exp(38) * Math.max(1, m.aj.micro / 8); m.para = false; }
    }
  }
  micL(m) { m.micro -= 40; }
  *lista0(m) { for (;;) { if (this.t < this.sinLuzHasta) { this.pon(m, 'sinLuz'); yield this.sinLuzHasta - this.t; continue; } if (this.t < this.sinAireHasta) { this.pon(m, 'sinAire'); yield Math.min(120, this.sinAireHasta - this.t); continue; } if (m.prev) { this.pon(m, 'preventivo', m.prev); yield 60; continue; } const c = this.cal(this.t); if (!c.ok) { if (m.planP && (yield* this.aprovecha(m, c))) continue; yield c.hasta - this.t + .1; continue; } return; } }
  *traePintado(m, s) { if (m.mesa && m.mesa.n) { const h = m.mesa; m.mesa = null; this.aZona(h, 'pintado', { [h.ref]: { push: x => this.pintado[h.ref].unshift(x) } }, 3); } const h = this.pintado[s].shift(); if (!m.buenas) this.pon(m, 'sinMaterial', s); yield this.lleva('agv', h, [h.x, h.z], [63.4, m.z - 1.2], 1); m.mesa = h; }
  embala(m, q) {
    const S = SKUS[q.sku]; let h = m.caja[q.sku]; if (!h) h = m.caja[q.sku] = this.nuevaHU('rack', { carton: this.cogeEnvase(q.sku), id: `RCK-${String(++this.id.cont).padStart(6, '0')}`, ref: q.sku, nombre: S.nombre, pzas: [], cap: S.rack, pint: true, x: 36.9, z: m.z + (q.sku === 'LAR-D' ? 1.6 : -.4) });
    h.pzas.push(q); q.hu = h.id; h.n++; this.nLinea[q.sku]--; this.nPT[q.sku]++; this.hoy.buenas[q.sku]++; this.cuenta.hechas[q.sku]++; this.cuenta.buenas++;
    if (h.n >= S.rack) { m.caja[q.sku] = null; this.log('MES', `${h.id} completo: ${h.n} × ${q.sku}. Etiqueta impresa`, h.id); const doc = this.mov(101, q.sku, h.n, 'uds.', h.id, `Entrada de producto terminado, ${h.id}: movimiento 101`); for (const c in S.compra) this.sap[c] -= S.compra[c] * h.n * (this.receta[c] ?? 1); this.cad(h.id, h.id, [['esc', 'mes', 'Última pieza leída', { Pieza: q.sn, Contenedor: h.id }], ['mes', 'wms', 'Contenedor terminado', { Contenedor: h.id, Pieza: S.nombre, Cantidad: h.n }], ['mes', 'erp', 'Producción (101) y consumos (261)', { Documento: doc, Material: q.sku, Cantidad: h.n, Consumos: Object.entries(S.compra).map(([c, n]) => `${n * h.n} ${c}`).join(', ') }]]); h.hilo = h.id; this.aZona(h, 'terminado', this.pt, 4, 'carretilla'); }
  }
  aRetrabajo(q, d) { this.colaRT.push(q); q.h.push([this.t, `A retrabajo: ${d}`]); q.hu = 'cuarentena'; this.hoy.retrabajo++; }
  *retrabajo() { const r = this.az('rt'); for (;;) { yield* (function* (s) { for (;;) { const c = s.cal(s.t); if (c.ok && s.colaRT.length) return; yield c.ok ? 120 : c.hasta - s.t + .1; } })(this); const q = this.colaRT.shift(); yield r.ln(7 * MIN, .3); if (r.si(q.def === 'Punto débil' ? .7 : .86)) { const viene = q.cat && !q.mon && q.ok === undefined; q.h.push([this.t, 'Retrabajada y conforme']); q.def = null; if (viene) { const S = SKUS[q.sku], l = this.pintado[q.sku], h = l.find(x => x.n < S.carro); if (h) { h.pzas.push(q); h.n++; q.hu = h.id; } else { const k = this.nuevaHU('carro', { id: `CAR-${String(++this.id.cont).padStart(6, '0')}`, ref: q.sku, nombre: S.nombre, pzas: [q], n: 1, cap: S.carro, pint: true, x: 8, z: 37 }); q.hu = k.id; this.aZona(k, 'pintado', this.pintado, 4); } this.nPint[q.sku]++; } else { q.ok = true; q.mon = q.mon || { l: SKUS[q.sku].linea, t: this.t }; q.etapa = 2; this.nLinea[q.sku]++; this.embala(this.maq[SKUS[q.sku].linea], q); } } else this.tira(q, 'No recuperable en retrabajo'); } }
  reponLado(m, ini) { let n = 0; m.L.puestos.forEach(P => { for (const c in P.usa || {}) { const S = m.L.fam.reduce((a, s) => a + this.uso.sku[s] * (SKUS[s].compra[c] || 0), 0), max = Math.ceil(S / 16 * 2.4), falta = max - (m.lado[c] || 0), t = Math.min(falta, this.comp[c].n - this.comp[c].oculto); if (t > 0 && (ini || falta > max * .15)) { this.saca(c, t); m.lado[c] = (m.lado[c] || 0) + t; n++; } } }); return n; }
  saca(c, n) { const C = this.comp[c], R = this.receta[c] ?? 1; C.n -= n * R; if (R < 1) C.oculto += n * (1 - R); let i = 0; while (n > 0 && i < C.palets.length) { const h = C.palets[i]; if (h.mal) { i++; continue; } const k = Math.min(n, h.n); h.n -= k; n -= k; if (h.n <= 0) { C.palets.splice(i, 1); this.borraHU(h); } } }
  *trenLogistico() { const v = this.tren; v.m = 0; for (;;) { const c = this.cal(this.t); if (!c.ok) { yield c.hasta - this.t + 60; continue; } v.hace = 'Cargando cajas'; yield 5 * MIN; v.carga = { cajas: 9 }; for (const id of ['M1', 'M2', 'M3']) { const m = this.maq[id]; yield* this.mueve(v, [63.8, m.z + 3.4], 1.6); v.hace = `Repone ${id}`; yield 80; const n = this.reponLado(m); if (n) { this.log('WMS', `Tren logístico repone ${n} referencias en ${id}`, id); this.cad(null, id, [['mes', 'wms', 'Falta material a pie de línea', { Línea: id, Referencias: n }], ['esc', 'wms', 'Cajas entregadas', { Línea: id, Referencias: n }]]); } v.carga.cajas -= 3; } v.carga = null; yield* this.mueve(v, L.carga, 1.6); v.viajes++; yield 14 * MIN; } }

  // ---------- entradas ----------
  // El papel que viaja con la carga: lo que dice el proveedor que ha mandado, línea a línea
  albaran(ped) {
    const r = this.az('alb'), letra = 'BCDFGHJKLMNPRSTVWXYZ', a = ped.alb = { id: `ALB-${r.ent(100000, 999999)}`, tipo: 'entrada', ped: ped.id, prov: D.PROVEEDORES[ped.prov].nombre, t: this.t, chofer: `${r.uno(D.NOMBRES)} ${letra[r.ent(0, 19)]}.`, remolque: `R ${r.ent(1000, 9999)} ${letra[r.ent(0, 19)]}${letra[r.ent(0, 19)]}${letra[r.ent(0, 19)]}`, deca: `DECA-${r.ent(1e6, 9999999)}`, lineas: [], bruto: null, tara: null, firma: null, nota: '', estado: 'Anunciado' };
    if (ped.acero) for (const b of ped.bobs) { const h = this.creaBobina(b); h.hist = [[this.t, 'Anunciada por el proveedor']]; this.hu.delete(h.id); a.lineas.push({ h, ref: b, n: BOBINAS[b].nombre, cant: Math.round(h.kg), um: 'kg', lote: h.colada, real: null, est: 'En camino' }); }
    else for (let i = 0; i < ped.palets; i++) { const C = COMPRAS[ped.ref], h = this.nuevaHU('palet', { id: `PAL-${String(++this.id.cont).padStart(6, '0')}`, ref: ped.ref, nombre: C.nombre, n: C.palet }); this.hu.delete(h.id); if (r.si(.04)) h.falta = Math.ceil(C.palet * r.entre(.02, .08)); a.lineas.push({ h, ref: ped.ref, n: C.nombre, cant: C.palet, um: 'uds.', lote: `L${r.ent(10000, 99999)}`, real: null, est: 'En camino' }); }
    a.kg = Math.round(suma(a.lineas, l => ped.acero ? l.cant : KG_PALE[l.ref])); for (const l of a.lineas) l.h.hilo = ped.id; this.albaranes.push(a); if (this.albaranes.length > 60) this.albaranes.shift();
    const q = { Albarán: a.id, Pedido: ped.id, Bultos: a.lineas.length, Peso: `${a.kg} kg` }; this.log('EDI', `Aviso de expedición de ${a.prov.toLowerCase()}: ${a.lineas.length} bultos del pedido ${ped.id} en camino`, ped.id); this.cad(ped.id, a.id, [['prov', 'edi', 'Aviso de expedición (DESADV)', q], ['edi', 'wms', 'Aviso de expedición (DESADV)', q]]);
  }
  fase(c, f) { c.fase = f; c.pasos.push([this.t, f]); if (c.pasos.length > 40) c.pasos.shift(); }
  // Trayecto a pie del conductor, por fuera de la nave
  *andaChofer(c, pts) { const h = c.chofer, r = recta([[h.x, h.z], ...pts]), d = r.m / 1.3; h.mov = { r, t0: this.t, t1: this.t + d }; yield d; [h.x, h.z] = pts[pts.length - 1]; h.mov = null; }
  // De la carretera al muelle: identificación, pesada, espera si hace falta y maniobra marcha atrás
  *llega(c, muelle, a, hilo) {
    this.muelle = this.muelle || Object.fromEntries(Object.keys(MUELLES).map(k => [k, null])); const r = this.az('cam'); this.fase(c, 'En la carretera'); yield* this.rueda(c, [[-250, 40], [-130, 40]], 9);
    this.fase(c, 'Garita'); yield r.ln(100, .3); this.msg('gar', 'wms', 'Camión en la puerta', c.id, { Matrícula: c.mat, Conductor: a.chofer, 'Documento de control': a.deca }, hilo);
    this.fase(c, 'Báscula de entrada'); yield 50; a.bruto = Math.round((14850 + (a.tipo === 'entrada' ? a.kg : 0) + r.n(0, 25)) / 20) * 20; a.t0 = this.t; this.msg('gar', 'wms', 'Peso de entrada', c.id, { Matrícula: c.mat, Bruto: `${a.bruto} kg` }, hilo);
    let k = muelle.find(m => !this.muelle[m]), desde = [-130, 40]; if (!k) { const n = this.camiones.filter(q => q.fase === 'Espera muelle').length, x = -118 + (n % 5) * 4.4; this.muelle.cola = (this.muelle.cola || 0) + 1; yield* this.rueda(c, [[-130, 40], [x, 40], [x, 64]], 4); this.fase(c, 'Espera muelle'); while (!(k = muelle.find(m => !this.muelle[m]))) yield 20; desde = [x, 64]; }
    this.muelle[k] = c; c.muelle = k; const M = MUELLES[k]; this.msg('wms', 'gar', `Muelle ${k}`, c.id, { Matrícula: c.mat, Muelle: k }, hilo); this.fase(c, 'Maniobra'); yield* this.rueda(c, desde[1] > 41 ? [desde, [desde[0], 86], [-90, 86], [-90, 40], [-78, 40], [-78, M.z], [-92, M.z]] : [desde, [-78, 40], [-78, M.z], [-92, M.z]], 3.2);
    this.fase(c, 'Marcha atrás'); yield* this.rueda(c, [[-92, M.z], [M.x, M.z]], .95, true); this.fase(c, 'Calzos y puerta'); yield 75; c.abierto = true; c.chofer = { id: c.id + 'ch', nombre: a.chofer, rol: 'Conductor', zona: 'Chófer', equipo: 'Transporte', x: M.x - 15.4, z: M.z + (k === 'E1' ? 3.4 : 1.9), mov: null, dentro: true, hace: 'Lleva el albarán', papel: true, rot: -Math.PI / 2 };
    this.fase(c, 'Entrega el albarán'); yield* this.andaChofer(c, k === 'E1' ? [[-46, 20], [-49.6, 33.4]] : [[M.x - 18.5, M.z + 1.9], [M.x - 18.5, k[0] === 'E' ? 35.4 : 45], k[0] === 'E' ? L.ventanillaE : L.ventanillaS]); return k;
  }
  *seVa(c, a, hilo) {
    const M = MUELLES[c.muelle], h = c.chofer; h.hace = 'Vuelve al camión'; yield* this.andaChofer(c, c.muelle === 'E1' ? [[-46, 20], [M.x - 15.4, M.z + 3.4]] : [[M.x - 18.5, h.z], [M.x - 18.5, M.z + 1.9], [M.x - 15.4, M.z + 1.9]]); c.chofer = null; this.fase(c, 'Cierra y quita calzos'); yield 60; c.abierto = false; yield 20; this.fase(c, 'Sale'); const k = c.muelle; this.en(12, () => { this.muelle[k] = null; });
    yield* this.rueda(c, [[M.x, M.z], [-88, M.z], [-88, 44], [-112, 44]], 3.4); this.fase(c, 'Báscula de salida'); yield 50; const r = this.az('cam'); a.tara = Math.round((14850 + (a.tipo === 'entrada' ? 0 : a.kg) + r.n(0, 25)) / 20) * 20; const neto = Math.abs(a.bruto - a.tara); a.neto = neto; this.msg('gar', 'wms', 'Peso de salida', c.id, { Matrícula: c.mat, Peso: `${a.tara} kg`, Neto: `${neto} kg`, 'Según albarán': `${a.kg} kg` }, hilo);
    this.fase(c, 'De vuelta a la carretera'); yield* this.rueda(c, [[-112, 44], [-250, 44]], 8); this.camiones.splice(this.camiones.indexOf(c), 1);
  }
  *camionEntrada(ped) {
    const r = this.az('rec'), a = ped.alb, c = this.nuevoCamion('entrada', ped.prov, ped.acero ? 'Bobinas' : 'Componentes'); c.alb = a; c.ped = ped; a.mat = c.mat; a.estado = 'Llegando'; this.log('WMS', `Camión ${c.mat} en camino al muelle, pedido ${ped.id}`, c.id); const M0 = ped.acero ? MUELLES.E1 : MUELLES.E2;
    a.lineas.forEach((l, i) => { const h = l.h; h.camion = c; h.dx = -1.7 - i * (ped.acero ? 2.7 : 1.35); h.y = 0; h.x = -250; h.z = 40; l.est = 'En el camión'; this.hu.set(h.id, h); }); const k = yield* this.llega(c, ped.acero ? ['E1'] : ['E2', 'E3'], a, ped.id), z = MUELLES[k].z; for (const l of a.lineas) { l.h.x = MUELLES[k].x + l.h.dx; l.h.z = z; }
    this.fase(c, 'Cotejo con el pedido'); a.estado = 'En cotejo'; this.cad(ped.id, a.id, [['esc', 'wms', 'Albarán leído', { Albarán: a.id, Bultos: a.lineas.length }], ['wms', 'erp', '¿Existe este pedido?', { Pedido: ped.id }], ['erp', 'wms', 'Pedido abierto', { Pedido: ped.id, Líneas: a.lineas.length, Prometido: ped.tarde ? 'llega tarde' : 'en fecha' }]]); this.log('WMS', `Albarán ${a.id} cotejado con el pedido ${ped.id}: ${a.lineas.length} bultos`, ped.id); yield r.ln(150, .3); if (this.t < this.ediHasta) { this.log('WMS', `Nadie avisó de ${c.mat}: se teclea el albarán a mano`, c.id, 2); yield 22 * MIN; } c.chofer.hace = 'Espera en recepción';
    this.fase(c, 'Descarga'); a.estado = 'Descargando'; const rec = this.persona('REC'); if (rec && rec.dentro && !rec.ocupado && !ped.acero) { rec.ocupado = true; this.anda(rec, [-43, z], 'Cuenta y escanea los bultos'); } let pend = 0; const s = this;
    for (const [i, l] of a.lineas.entries()) {
      const h = l.h; if (ped.acero) {
        const p = this.zonas.bobinas.mete(h), q = h.hueco; h.hueco = null; h.camion = null; l.est = 'En la grúa'; yield* this.conGrua([h.x, h.z], p, h); h.hueco = q; h.tEntrada = this.t; l.real = Math.round(h.kg * (1 + r.n(0, .0012))); l.ubic = q?.cod || 'suelo'; l.t = this.t; const mala = r.si(.012); h.estado = mala ? 'bloqueada' : 'libre'; l.est = mala ? 'Bloqueada' : 'Ubicada'; h.hist.push([this.t, `Descargada de ${c.mat}, albarán ${a.id}`], [this.t, mala ? 'Bloqueada: certificado fuera de tolerancia' : `En ${l.ubic}, liberada con certificado 3.1`]);
        this.log('QMS', `${h.id}: Rm ${h.rm} MPa, espesor ${h.esp} mm. ${mala ? 'BLOQUEADA' : 'Conforme'}`, h.id, mala ? 2 : 0); this.cad(ped.id, h.id, [['esc', 'wms', 'Bobina pesada y ubicada', { Bobina: h.id, Colada: h.colada, 'Peso en grúa': `${l.real} kg`, 'Peso en albarán': `${l.cant} kg`, Hueco: l.ubic }], ['wms', 'qms', 'Revisa el certificado 3.1', { Bobina: h.id, Colada: h.colada }], ['qms', 'wms', mala ? 'Bobina bloqueada' : 'Bobina liberada', { Bobina: h.id, Resistencia: `${h.rm} MPa`, Espesor: `${h.esp} mm` }]]);
        if (mala) { a.nota = `${h.id} bloqueada por certificado`; this.en(6 * HORA, () => { this.log('QMS', `${h.id} devuelta al proveedor`, h.id, 1); this.mov(122, h.ref, h.kg, 'kg', h.id); this.msg('qms', 'erp', 'Devolución (122)', h.id, { Bobina: h.id }, ped.id); this.borraHU(h); this.porque = 'Bobina devuelta'; }); } else this.bobinas.push(h);
      } else { // primero a la playa, donde se cuenta y se etiqueta; después a su hueco
        const p = [-54.5 + (i % 6) * 1.7, z + (i < 6 ? 1.75 : -1.75)]; h.camion = null; l.est = 'En la carretilla'; yield this.lleva('carretilla', h, [h.x, h.z], p, 2); h.y = 0; l.est = 'Contando'; yield r.ln(80, .3); if (h.falta) { h.n -= h.falta; a.nota = `Faltan ${h.falta} uds. en ${h.id}`; this.log('WMS', `${h.id}: faltan ${h.falta} uds. según albarán ${a.id}`, h.id, 1); this.msg('wms', 'qms', 'Falta material', h.id, { Bulto: h.id, 'En albarán': l.cant, Contado: h.n }, ped.id); } l.real = h.n; l.t = this.t;
        this.msg('esc', 'wms', 'Bulto contado y etiquetado', h.id, { Bulto: h.id, Material: h.nombre, Lote: l.lote, Cantidad: h.n }, ped.id); l.est = 'En playa'; pend++; const g = this.zonas.componentes.mete(h), q = h.hueco; h.hueco = null; l.ubic = h.destino = q?.cod || 'suelo'; this.proc((function* () { yield s.lleva('carretilla', h, [h.x, h.z], g, 6); h.hueco = q; l.est = 'Ubicado'; s.comp[h.ref].palets.push(h); s.comp[h.ref].n += h.n; s.etiquetaMal(h); pend--; })());
      }
    }
    if (rec && rec.ocupado && !ped.acero) { rec.ocupado = false; this.anda(rec, rec.puesto, 'En su puesto'); }
    this.fase(c, 'Firma del albarán'); yield 2.5 * MIN; a.firma = this.cob.REC?.p?.nombre || 'Suplente'; a.tf = this.t; a.estado = a.nota ? 'Firmado con reparo' : 'Firmado conforme'; ped.estado = 'Recibido'; ped.tRec = this.t; const por = {}; for (const l of a.lineas) por[l.ref] = (por[l.ref] || 0) + (l.real ?? l.cant); let doc; for (const m in por) doc = this.mov(101, m, por[m], ped.acero ? 'kg' : 'uds.', ped.id, `Entrada de mercancía del pedido ${ped.id}: movimiento 101`); a.doc = doc;
    this.cad(ped.id, a.id, [['wms', 'erp', 'Entrada de mercancía (101)', { Documento: doc, Pedido: ped.id, Albarán: a.id, Cantidad: Object.entries(por).map(([m, n]) => `${Math.round(n)} ${m}`).join(', ') }], ['erp', 'edi', 'Acuse de recibo (RECADV)', { Albarán: a.id, Resultado: a.nota || 'conforme' }], ['edi', 'prov', 'Acuse de recibo (RECADV)', { Albarán: a.id, Resultado: a.nota || 'conforme' }]]);
    this.en(20 * HORA, () => { const imp = Math.round(suma(Object.entries(por), ([m, n]) => n * (BOBINAS[m] || COMPRAS[m]).eur)), pide = Math.round(suma(a.lineas, l => l.cant * (BOBINAS[l.ref] || COMPRAS[l.ref]).eur)), ok = pide - imp < pide * .005, f = { id: `FAC-${a.id.slice(4)}`, t: this.t, prov: a.prov, ped: ped.id, alb: a.id, pide, imp, ok }; this.facturas.push(f); if (this.facturas.length > 60) this.facturas.shift(); a.fac = f; this.log('ERP', `Factura ${f.id} ${ok ? 'cuadra con pedido y albarán' : 'no cuadra con lo recibido: se bloquea el pago'}`, ped.id, ok ? 0 : 1); this.cad(ped.id, f.id, [['prov', 'edi', 'Factura (INVOIC)', { Factura: f.id, Importe: `${pide} €` }], ['edi', 'erp', 'Factura (INVOIC)', { Factura: f.id, Importe: `${pide} €`, 'Recibido por valor de': `${imp} €`, Pago: ok ? 'aprobado' : 'bloqueado' }]]); });
    yield* this.seVa(c, a, ped.id);
  }
  // El retal cae a un contenedor detrás de la prensa; cuando junta nueve toneladas, un gestor lo cambia
  *chatarra() {
    let fuera = 0; yield 7 * HORA; for (;;) { const kg = this.cuenta.retalKg - fuera; this.retal = kg; if (kg < 9000 || !this.cal(this.t, true).ok) { yield HORA; continue; }
      const c = this.nuevoCamion('retal', 'Gestor de residuos', 'Retal'); this.log('WMS', `Camión ${c.mat} viene a por ${(kg / 1000).toFixed(1).replace('.', ',')} t de retal`, c.id); c.fase = 'Garita y báscula'; yield* this.rueda(c, [[-250, 40], [-130, 40]], 9); yield 4 * MIN; c.fase = 'Va al patio de retal'; yield* this.rueda(c, [[-130, 40], [-100, 40], [-100, -10], [42, -10]], 4); c.fase = 'Cambia el contenedor'; yield 14 * MIN; fuera += kg; this.retal = 0; this.log('ERP', `Retal retirado: ${Math.round(kg)} kg, con su documento de residuos`, c.id); c.fase = 'Sale'; yield* this.rueda(c, [[42, -10], [215, -10]], 5); this.camiones.splice(this.camiones.indexOf(c), 1); }
  }
  // Otra suerte desde este momento: sirve para repetir un experimento varias veces
  desvia(k) { for (const n in this._az) this._az[n].desvia(k * 7919 + n.length); }
  nuevoCamion(tipo, de, lleva) { const r = this.az('mat'), L = 'BCDFGHJKLMNPRSTVWXYZ'; const c = { id: `CAM-${++this.id.camion}`, tipo, de, lleva, chofer: null, pasos: [], mat: `${r.ent(1000, 9999)} ${L[r.ent(0, 19)]}${L[r.ent(0, 19)]}${L[r.ent(0, 19)]}`, x: -250, z: 40, rumbo: Math.PI / 2, mov: null, fase: 'En la carretera', t: this.t, carga: [] }; this.camiones.push(c); return c; }
  *rueda(c, pts, vel, atras) { const r = curva(pts); c.mov = { r, t0: this.t, t1: this.t + r.m / vel, atras: !!atras }; yield r.m / vel; const p = pts[pts.length - 1]; const q = pts[pts.length - 2]; c.x = p[0]; c.z = p[1]; c.rumbo = Math.atan2(p[0] - q[0], p[1] - q[1]) + (atras ? Math.PI : 0); c.mov = null; }

  // ---------- expediciones ----------
  *expediciones() {
    const H = [8, 10.5, 13, 15.5, 18, 20.5]; this.ventanas = H; const redondeo = {}; for (const s of LSKU) redondeo[s] = 0;
    for (;;) {
      const d = this.diaN; if (D.laborable(d)) {
        const pl0 = this.demandaDia(d), sube = this.sinDeljit === d ? 1.2 : 1, pl = pl0 * sube; this.hoy.coches = Math.round(pl); if (sube > 1) this.log('EDI', 'Hoy no ha llegado el DELJIT del cliente: la conexión está caída', 'EDI', 2); else this.log('EDI', `DELJIT recibido: ${Math.round(pl)} coches para hoy en ${H.length} salidas`, 'EDI'); if (sube === 1) { const k = `DÍA-${d + 1}`, D0 = { Coches: Math.round(pl), Salidas: H.length }; this.cad(k, k, [['cli', 'edi', 'Entregas de hoy (DELJIT)', D0], ['edi', 'erp', 'Entregas de hoy (DELJIT)', D0], ['erp', 'mes', 'Plan del día', { Piezas: Math.round(suma(LSKU, s => this.uso.sku[s])) }], ['erp', 'wms', 'Entregas a preparar', D0]]); }
        H.forEach((h, i) => { const lin = {}; for (const s of LSKU) { redondeo[s] += pl * SKUS[s].porCoche / H.length; const n = Math.max(0, Math.round(redondeo[s] / SKUS[s].rack)); lin[s] = n; redondeo[s] -= n * SKUS[s].rack; } const cree = sube > 1 ? Object.fromEntries(LSKU.map(s => [s, Math.round(lin[s] / sube)])) : null; const e = { cree, id: `EXP-${10000 + (++this.id.env)}`, t: d * DIA + h * HORA, lin, serv: {}, estado: 'Pendiente', i }; this.salidas.push(e); if (this.salidas.length > 90) this.salidas.shift(); this.en(e.t - 125 * MIN - this.t, () => this.proc(this.prepara(e))); this.en(e.t - 55 * MIN - this.t, () => this.proc(this.camionSalida(e))); });
      }
      yield (d + 1) * DIA - this.t + 1;
    }
  }
  // Dos horas antes se saca del almacén lo que toca y se deja en la playa, delante de su muelle
  *prepara(e) {
    const s = this, i0 = this.salidas.indexOf(e), ant = this.salidas[i0 - 1]; while (ant && !ant.tSal && this.t < e.t - 40 * MIN) yield 30; const k = e.muelle = ['S1', 'S2', 'S3'][e.i % 3], z = MUELLES[k].z, r = this.az('alb'); e.playa = []; e.estado = 'Preparando'; const quiere = {}; let n = 0, pend = 0;
    const pide = e.cree && this.t < this.ediHasta ? e.cree : e.lin; for (const q of LSKU) { quiere[q] = pide[q] + Math.round(this.debe[q] / SKUS[q].rack); e.serv[q] = 0; } e.pide = { ...quiere }; e.nPide = suma(LSKU, q => quiere[q]); const letra = 'BCDFGHJKLMNPRSTVWXYZ', a = e.alb = { id: `ALB-S${e.id.slice(4)}`, tipo: 'salida', ped: e.id, prov: 'Cliente', t: this.t, chofer: `${r.uno(D.NOMBRES)} ${letra[r.ent(0, 19)]}.`, remolque: `R ${r.ent(1000, 9999)} ${letra[r.ent(0, 19)]}${letra[r.ent(0, 19)]}${letra[r.ent(0, 19)]}`, deca: `DECA-${r.ent(1e6, 9999999)}`, lineas: [], kg: 0, nota: '', estado: 'En preparación' }; for (const q of LSKU) if (quiere[q]) a.lineas.push({ ref: q, n: SKUS[q].nombre, cant: quiere[q] * SKUS[q].rack, um: 'uds.', bultos: quiere[q], real: 0, est: 'Por preparar' }); this.albaranes.push(a); if (this.albaranes.length > 60) this.albaranes.shift();
    this.log('WMS', `${e.id}: a preparar ${e.nPide} contenedores en la playa de ${k}`, e.id); this.cad(e.id, e.id, [['erp', 'wms', 'Entrega a preparar', { Entrega: e.id, Contenedores: e.nPide, Muelle: k }]]);
    for (;;) {
      let falta = false; for (const q of LSKU) while (quiere[q] > 0) { if (!this.pt[q].length) { falta = true; break; } const h = this.pt[q].shift(); quiere[q]--; pend++; const i = n++, p = [-54.6 + (i % 7) * 1.85, z - 2.5 - (Math.floor(i / 7) % 2) * 1.25], y = Math.floor(i / 14) * 1.1; h.hilo = e.id; h.destino = `Playa ${k}`; this.proc((function* () { yield s.lleva('carretilla', h, [h.x, h.z], p, 3); h.hueco = { x: p[0], z: p[1], y, hu: h, cod: `Playa ${k}` }; e.playa.push(h); pend--; })()); }
      if (!pend && (!falta || this.t > e.t + 25 * MIN)) break; yield 20;
    } e.lista = true;
  }
  *camionSalida(e) {
    const c = this.nuevoCamion('salida', 'Cliente', 'Piezas terminadas'), s = this; c.env = e; while (e.tardeCam > 0) { e.tardeCam--; yield MIN; } e.camion = c.mat; const vac = this.traeVacios(c, e); while (!e.alb) yield 10; const a = c.alb = e.alb; a.mat = c.mat; const mu = yield* this.llega(c, [e.muelle], a, e.id), M = MUELLES[mu], z = M.z; c.chofer.hace = 'Espera en expediciones';
    if (c.vacios) { this.fase(c, 'Baja los vacíos'); e.estado = 'Baja vacíos'; yield* this.bajaVacios(c, vac, M); }
    this.fase(c, 'Carga'); e.estado = 'Cargando'; a.estado = 'Cargando'; const ex = this.persona('EXP'); if (ex && ex.dentro && !ex.ocupado) { ex.ocupado = true; this.anda(ex, [-43, z + 1.6], 'Escanea lo que sube al camión'); } let pend = 0, n = 0;
    while (!e.lista || e.playa.length || pend) { while (e.playa.length) { const h = e.playa.shift(), i = n++; pend++; h.destino = `Camión ${c.mat}`; this.proc((function* () { yield s.lleva('carretilla', h, [h.x, h.z], [M.x - 13 + (i >> 2) * 1.7, z + (i & 1 ? .6 : -.6)], 1); s.carga(e, c, h, z); const l = a.lineas.find(q => q.ref === h.ref); if (l) { l.real += h.n; l.est = l.real >= l.cant ? 'Cargado' : 'Cargando'; } pend--; })()); } yield 10; }
    let ped = 0, ser = 0, tarde = 0; for (const k of LSKU) { const R = SKUS[k].rack, nuevo = e.lin[k]; ped += nuevo * R; const antes = Math.round(this.debe[k] / R); const paraHoy = Math.max(0, e.serv[k] - antes); ser += Math.min(nuevo, paraHoy) * R; this.debe[k] = Math.max(0, (antes + nuevo - e.serv[k]) * R); tarde += this.debe[k]; } if (ex && ex.ocupado) { ex.ocupado = false; this.anda(ex, ex.puesto, 'En su puesto'); }
    this.fase(c, 'Precintado y albarán'); if (this.t < e.t - 6 * MIN) yield e.t - 6 * MIN - this.t; const nc = suma(LSKU, k => e.serv[k]); a.kg = nc * 190; a.firma = this.cob.EXP?.p?.nombre || 'Suplente'; a.tf = this.t; this.log('EDI', `DESADV enviado: ${e.id}, ${nc} contenedores`, e.id); yield 6 * MIN;
    e.tSal = this.t; const ok = ser >= ped && this.t <= e.t + (10 + (e.margen || 0)) * MIN; e.estado = ok ? 'Completa a tiempo' : ser >= ped ? 'Completa con retraso' : 'Incompleta'; e.faltan = ped - ser; this.hoy.envios++; if (ok) this.hoy.enviosOk++; this.hoy.pedidas += ped; this.hoy.servidas += ser; a.estado = ok ? 'Firmado conforme' : 'Firmado con reparo'; if (e.faltan) a.nota = `Faltan ${e.faltan} piezas`;
    const q = { Entrega: e.id, Albarán: a.id, Contenedores: nc, Matrícula: c.mat }; this.cad(e.id, a.id, [['wms', 'erp', 'Salida de mercancía (601)', q], ['erp', 'edi', 'Aviso de expedición (DESADV)', q], ['edi', 'cli', 'Aviso de expedición (DESADV)', q]]); this.en(3 * HORA, () => this.cad(e.id, a.id, [['cli', 'edi', 'Acuse de recibo (RECADV)', { Entrega: e.id, Resultado: a.nota || 'conforme' }], ['edi', 'erp', 'Acuse de recibo (RECADV)', { Entrega: e.id }], ['erp', 'edi', 'Factura (INVOIC)', { Entrega: e.id, Importe: `${Math.round(suma(LSKU, k => e.serv[k] * SKUS[k].rack * SKUS[k].precio))} €` }], ['edi', 'cli', 'Factura (INVOIC)', { Entrega: e.id }]]));
    if (!ok) this.log('ERP', `${e.id}: ${e.estado.toLowerCase()}${e.faltan ? `, faltan ${e.faltan} piezas` : ''}`, e.id, 2); if (!ok) e.causa = causaDe(this, e); if (tarde > 0 && e.faltan) { this.coste.urgente += e.avisado ? 420 : 950; this.hoy.urgentes++; this.log('ERP', 'Se contrata un transporte urgente para el pendiente', e.id, 2); }
    yield* this.seVa(c, a, e.id);
  }
  carga(e, c, h, z) {
    const S = SKUS[h.ref]; e.serv[h.ref]++; c.carga.push(h.ref); this.hu.delete(h.id); if (!h.carton) { const l = this.env[S.fam].cli, u = l[l.length - 1]; if (u && u.t === c.t) u.n++; else l.push({ t: c.t, n: 1 }); } this.nPT[h.ref] -= h.n; this.cuenta.expedidas += h.n; this.coste.venta += h.n * S.precio; const r = this.az('cli');
    for (const q of h.pzas) { q.fin = this.t; q.destino = `${e.id} · ${c.mat}`; if (q.usa) { let tb = 1e12; for (const p in q.usa) tb = Math.min(tb, q.usa[p].tb || 0); this.hoy.plazo.push((this.t - q.t0) / HORA); } if (q.def && r.si(.15)) this.en(r.entre(1, 3) * DIA, () => this.reclama(q)); }
    this.mov(601, h.ref, h.n, 'uds.', e.id, `${h.id} cargado en ${c.mat}: movimiento 601`); this.msg('esc', 'wms', 'Bulto cargado', h.id, { Contenedor: h.id, Camión: c.mat, Muelle: c.muelle }, e.id);
  }
  reclama(q) { this.cad(`REC-${q.sn}`, q.sn, [['cli', 'edi', 'Reclamación', { Pieza: q.sn, Defecto: q.def }], ['edi', 'qms', 'Reclamación', { Pieza: q.sn, Defecto: q.def }], ['qms', 'mes', 'Pide la historia de la pieza', { Pieza: q.sn }], ['mes', 'qms', 'Historia de la pieza', { Pieza: q.sn, Montaje: q.mon ? q.mon.l : '–', Soldadura: q.sold ? q.sold.c : '–' }]]); this.reclam.push({ t: this.t, sn: q.sn, def: q.def, sku: q.sku, estado: 'Abierta' }); if (this.reclam.length > 60) this.reclam.shift(); this.log('QMS', `Reclamación de cliente: ${q.def.toLowerCase()} en ${q.sn}`, q.sn, 2); this.coste.chatarra += 180; }
  demandaDia(d) { const w = Math.floor(d / 7), sem = this.plan.dem[w] || this.plan.dem[this.plan.dem.length - 1]; let x = sem / (D.labs(w) || 5) * (1 + .035 * Math.sin(d * 12.9898 + this.semilla % 97)); if (this.pico && d >= this.pico.d0 && d < this.pico.d0 + 5) x *= this.pico.f; return x; }

  // ---------- noche: planificación, cierre del día ----------
  *noche() {
    for (;;) {
      yield (this.diaN + 1) * DIA - this.t - 5; for (const m of this.lmaq) this.acumula(m); this.cierraDia(); yield 10;
      const b = 9 + 85; this.kwh += b * 10; this.luz(b * 10, this.t); yield 2 * HORA; revisaPlan(this); if (this.diaN % 7 === 0) { const w = Math.floor(this.diaN / 7), k = `PREV-${w + 1}`, q = { Semanas: 10, 'Coches esta semana': Math.round(this.plan.dem[w]) }; this.cad(k, k, [['cli', 'edi', 'Previsión (DELFOR)', q], ['edi', 'erp', 'Previsión (DELFOR)', q], ['erp', 'mes', 'Plan maestro nuevo', { Versión: this.plan.v }]]); } mrp(this);
    }
  }
  cierraDia() {
    const d = this.diaN, h = this.hoy, trabajado = this.turnosDia(d).length, R = { d, trabajado, oee: {}, acum: {}, ...h, coste: { ...this.coste }, kwh: this.kwh, gas: this.gas, wip: this.wip(), pt: { ...this.nPT }, debe: suma(LSKU, s => this.debe[s]), acero: suma(this.bobinas, b => b.kg), bobOk: true };
    for (const m of this.lmaq) { const o = this.oee(m); R.oee[m.id] = o; R.acum[m.id] = { ...m.acum }; m.acum = {}; m.buenas = m.malas = m.ideal = 0; }
    const n = h.plazo.length; R.plazoN = n; R.plazo = n ? suma(h.plazo) / n : null;
    if (trabajado) { this.coste.fijos += 13500 + this.p.agv * (this.p.robots === 'amr' ? 68 : 45) + this.p.sinConductor * 110 + 14 * D.NAG.filter(k => this.p[k]).length; if (this.az('seg').si(1 / 420)) { this.sinAcc = 0; R.accidentes = 1; this.log('RRHH', 'Accidente leve con baja: corte en una mano al manipular retal', 'RRHH', 2); } } this.sinAcc = (this.sinAcc ?? 137) + 1; R.coste = { ...this.coste }; this.dias.push(R); if (this.dias.length > 400) this.dias.shift(); this.coste = this.costeCero(); for (let i = 0; i < this.paso.length; i++) this.paso[i] *= .6; for (const n in this.espera) this.espera[n] *= .6; this.kwh = 0; this.gas = 0; this.dia0();
  }
  wip() { return suma(LSKU, s => this.nCrudo[s] + this.nHorno[s] + this.nPint[s] + this.nLinea[s]); }
  oee(m) { // disponibilidad × rendimiento × calidad, con las paradas previstas fuera
    let ab = 0, mar = 0; for (const e in m.acum) { if (PREVISTAS.has(e)) continue; ab += m.acum[e]; if (e === 'produciendo') mar += m.acum[e]; } const n = m.buenas + m.malas; if (ab < 60) return null; const A = mar / ab, P = mar ? Math.min(1, m.ideal / mar) : 0, Q = n ? m.buenas / n : 1; return { A, P, Q, oee: A * P * Q, ab, n, malas: m.malas };
  }

  // ---------- intervenciones ----------
  interviene(tipo, datos = {}) { const i = { t: this.t, tipo, ...datos }; this.interv.push(i); this.aplica(i, true); return i; }
  aplica(i, ya) {
    if (!ya) this.interv.push(i); const r = this.az('inter'); this.incidentes.push(i);
    if (i.tipo === 'param') { this.p[i.k] = i.v; if (i.k === 'coches') { this.plan.rehace(this); } if (i.k === 'carretillas' || i.k === 'agv') { const f = this.flota[i.k === 'agv' ? 'agv' : 'carretilla']; while (f.veh.filter(v => !v.fuera).length < i.v) { const v = f.veh.find(q => q.fuera); if (v) v.fuera = false; else f.veh.push({ ...f.veh[0], id: `${i.k === 'agv' ? 'AGV' : 'CAR'}-${f.veh.length + 1}`, libre: true, mov: null, carga: null, bat: 80 }); } let s = f.veh.filter(v => !v.fuera).length; for (let j = f.veh.length - 1; j >= 0 && s > i.v; j--) if (!f.veh[j].fuera) { f.veh[j].fuera = true; s--; } this.reparte(f); } if (i.k === 'sinConductor') this.flota.carretilla.veh.forEach((v, j) => { v.auto = j < i.v; }); if (i.k === 'tecnicos') { let d = i.v - this.tecnicos.n0; this.tecnicos.n0 = i.v; while (d-- > 0) this.tecnicos.suelta(); } this.uso = usoDiario(this, Math.floor(this.diaN / 7)); }
    if (i.tipo === 'ajuste') { const m = this.maq[i.m], f = i.v.mtbf / m.aj.mtbf; Object.assign(m.aj, i.v); for (const x of m.modos) x.vida *= f; this.log('MES', `${m.id}: datos de la máquina actualizados`, m.id, 1); }
    if (i.tipo === 'averia') { const m = this.maq[i.m]; m.fuerza = m.modos[i.modo ?? r.ent(0, m.modos.length - 1)]; }
    if (i.tipo === 'proveedor') { let n = 0; for (const p of this.pedidos) if (p.estado === 'Pedido' && p.acero) { p.t += (i.dias || 3) * DIA; p.tarde = true; n++; } this.log('EDI', `El proveedor de acero avisa: ${n} pedidos llegan ${i.dias || 3} días tarde`, 'EDI', 2); }
    if (i.tipo === 'pico') { this.pico = { d0: this.diaN + 1, f: i.f || 1.25 }; this.log('EDI', 'El cliente sube el DELJIT un 25 % durante cinco días', 'EDI', 2); }
    if (i.tipo === 'gripe') { this.gripe = { d: this.diaN + 1, p: .28 }; this.log('RRHH', 'Brote de gripe: mañana faltará más de una cuarta parte de la plantilla', 'RRHH', 2); }
    if (i.tipo === 'luz') { this.sinLuzHasta = this.t + (i.min || 45) * MIN; this.log('PLC', `Corte de tensión en toda la nave: ${i.min || 45} minutos`, 'NAVE', 2); }
    if (i.tipo === 'acero') { const b = this.bobinas.filter(x => x.estado === 'libre'); const col = b.length && b[0].ref; let n = 0; for (const x of b) if (x.ref === col) { x.estado = 'bloqueada'; n++; this.en(DIA, () => { if (x.estado === 'bloqueada') x.estado = 'libre'; }); } this.log('QMS', `Alerta de colada: ${n} bobinas ${col || ''} bloqueadas 24 h para ensayo`, 'QMS', 2); }
    if (i.tipo === 'miente') this.miente(i.q); if (i.tipo === 'vacios') { this.vaciosHasta = this.t + 4 * DIA; this.log('EDI', 'El cliente retiene los contenedores vacíos cuatro días', 'ENVASES', 2); } if (i.tipo === 'aire') { this.durAire = (i.min || 40) * MIN; this.sinAireHasta = this.t + this.durAire; this.log('PLC', `Fallan los compresores: sin aire ${i.min || 40} minutos`, 'AIRE', 2); }
    if (i.tipo === 'vertido') { this.sinVertidoHasta = this.t + 3 * HORA; this.agua.ph = 10.6; this.log('PLC', 'La depuradora marca pH 10,6: no se puede verter y la cataforesis deja de cargar', 'AGUA', 2); } if (i.tipo === 'obstaculo') { const o = { x: 77.6, z: 52, que: 'Un palé olvidado', t: this.t, fin: this.t + 25 * MIN }; this.obst.push(o); this.en(25 * MIN, () => { this.obst.splice(this.obst.indexOf(o), 1); }); }
    if (i.tipo === 'decide') { const d = this.decis.find(x => x.id === i.id); if (d) resuelve(this, d, i.si, 'Tú'); } if (i.tipo === 'mando') ORDENES[i.op]?.(this, i); if (i.tipo === 'programa') { this.plan.orden = i.l.map(x => ({ ...x })); this.log('MES', `Planificación fija el orden de la prensa: ${i.l.map(x => x.t).join(', ')}`, 'PR1', 1); }
    if (i.tipo === 'adelanta') { const p = this.pedidos.find(x => x.id === i.id); if (p) i.res = adelanta(this, p, 280); } if (i.tipo === 'urgente') this.urgente(i.m); if (i.tipo === 'cuenta') this.cuentaYa(i.c, 'persona');
    if (i.tipo === 'sabado') { let d = this.diaN; while (d % 7 !== 5) d++; this.sabados.add(d); this.log('RRHH', 'Se programa turno extra para el sábado', 'RRHH', 1); }
  }
}
conPersonas(Planta); conSistemas(Planta); conVerdad(Planta); conServicios(Planta);
class Hueco { // sitio para una pieza entre dos puestos
  constructor(s) { this.s = s; this.v = null; this.em = null; this.es = null; }
  mete(v) { return sigue => { if (this.es) { const e = this.es; this.es = null; this.s.en(0, () => e(v)); this.s.en(0, sigue); } else if (this.v === null) { this.v = v; this.s.en(0, sigue); } else this.em = [v, sigue]; }; }
  saca() { return sigue => { if (this.v !== null) { const v = this.v; this.v = null; if (this.em) { const [w, k] = this.em; this.em = null; this.v = w; this.s.en(0, k); } this.s.en(0, () => sigue(v)); } else this.es = sigue; }; }
}
export { programaPrensa };
