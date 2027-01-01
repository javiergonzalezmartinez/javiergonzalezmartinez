// Lo que se cuentan los sistemas: cada aviso que viaja de uno a otro, con su contenido, y el libro de movimientos del ERP.
import { LSKU, SKUS, BOBINAS, COMPRAS } from './datos.js';
import { suma } from './nucleo.js';

// nivel: el de la norma ISA-95 (4 negocio, 3 gestión de planta, 2 control, 1 sensores y manos). lat: segundos que tarda en llegar un aviso suyo
export const SIS = {
  cli: { n: 'Cliente', nivel: 5, que: 'La fábrica de coches. Pide por semanas y confirma por horas.' },
  prov: { n: 'Proveedores', nivel: 5, que: 'Acero, fijaciones, juntas y etiquetas.' },
  edi: { n: 'EDI', nivel: 5, que: 'El cartero: traduce los avisos entre empresas a un formato que todos entienden.' },
  erp: { n: 'ERP', nivel: 4, que: 'Pedidos, existencias en euros, facturas y necesidades de material.' },
  mes: { n: 'MES', nivel: 3, que: 'Qué hace cada máquina ahora, con qué orden y qué pieza.' },
  wms: { n: 'WMS', nivel: 3, que: 'Dónde está cada bulto del almacén y quién lo mueve.' },
  qms: { n: 'Calidad', nivel: 3, que: 'Medidas, certificados, bloqueos y reclamaciones.' },
  gmao: { n: 'Mantenimiento', nivel: 3, que: 'Órdenes de trabajo, repuestos y preventivo.' },
  gar: { n: 'Garita y báscula', nivel: 1, que: 'Matrículas, documentos y pesos de cada camión.' },
  esc: { n: 'Escáneres', nivel: 1, que: 'La pistola que lee cada etiqueta en muelles, almacén y líneas.' },
  flota: { n: 'Carretillas y AGV', nivel: 1, que: 'Reciben órdenes de transporte y confirman cada entrega.' },
  age: { n: 'Agentes de IA', nivel: 3, que: 'Leen lo que saben los demás y proponen o deciden, según el permiso que tengan. En esta planta son reglas simuladas.' },
  plc: { n: 'PLC de máquina', nivel: 2, que: 'El control de cada máquina: ciclos, alarmas y sensores.' },
};
const LAT = { edi: 40, cli: 40, prov: 40, erp: 4, wms: 2, mes: 2, qms: 3, gmao: 3, gar: 2, esc: 1, flota: 1, plc: .3 };
export const MOVS = { 101: 'Entrada de mercancía', 122: 'Devolución al proveedor', 261: 'Consumo en fabricación', 262: 'Anula un consumo', 321: 'De inspección a libre', 551: 'Desguace', 702: 'Diferencia de inventario', 601: 'Salida a cliente' };
const SIGNO = { 101: 1, 122: -1, 261: -1, 262: 1, 321: 0, 551: -1, 601: -1, 702: -1 };
export const NMAT = m => BOBINAS[m]?.nombre || COMPRAS[m]?.nombre || SKUS[m]?.nombre || m;

export function conSistemas(Planta) {
  const P = Planta.prototype;
  P.sistemas0 = function () { this.msgs = []; this.nMsg = 0; this.tra = {}; this.hilos = new Map(); this.movs = []; this.sap = {}; this.facturas = []; this.albaranes = []; };
  P.libro0 = function () { for (const b in BOBINAS) this.sap[b] = suma(this.bobinas, h => h.ref === b ? h.kg : 0); for (const c in COMPRAS) this.sap[c] = this.comp[c].n + suma(this.lmaq, m => m.lado?.[c] || 0); for (const k of LSKU) this.sap[k] = this.nPT[k]; };
  // Un aviso suelto. dt: segundos desde ahora, para encadenar varios
  P.msg = function (de, a, tipo, obj, datos, hilo, dt = 0) {
    if (this.mudo) return { lat: 0 };
    const L = de + '>' + a, m = { n: ++this.nMsg, t: this.t + dt, lat: LAT[de] || 1, de, a, tipo, obj, datos: datos || {}, hilo: hilo || null }; this.tra[L] = (this.tra[L] || 0) + 1; this.msgs.push(m); if (this.msgs.length > 1400) this.msgs.splice(0, 400);
    if (hilo) { let h = this.hilos.get(hilo); if (!h) { h = { id: hilo, t: m.t, l: [], c: {} }; this.hilos.set(hilo, h); if (this.hilos.size > 260) this.hilos.delete(this.hilos.keys().next().value); } const q = L + tipo, c = h.c[q] = (h.c[q] || 0) + 1; if (c > 3) { m.rep = 1; h.u = h.u || {}; h.u[q].mas = c - 3; h.u[q].tf = m.t; } else { h.l.push(m); (h.u = h.u || {})[q] = m; } } // de cada aviso repetido se guardan tres y la cuenta
    return m;
  };
  P.cad = function (hilo, obj, l, dt = 0) { for (const [de, a, tipo, datos] of l) dt += this.msg(de, a, tipo, obj, datos, hilo, dt).lat; return dt; };
  // Movimiento de mercancía: cambia lo que el ERP cree que hay y deja un documento
  P.mov = function (cod, mat, cant, um, ref, extra) { const doc = this.doc(); this.sap[mat] = (this.sap[mat] || 0) + SIGNO[cod] * cant; this.movs.push({ doc, t: this.t, cod, mat, cant, um, ref }); if (this.movs.length > 500) this.movs.splice(0, 150); this.log('ERP', extra || `${MOVS[cod]} de ${NMAT(mat).toLowerCase()}, movimiento ${cod}, doc. ${doc}`, ref); return doc; };
}
// El mismo material contado por cada sistema en este instante
export function versiones(s) {
  const ac = [...s.hu.values()].filter(h => h.tipo === 'bobina'), M = s.maq.PR1, enC = m => suma(Object.values(m.caja || {}), h => h ? h.n : 0), enlinea = suma(s.lmaq, enC), real = suma(LSKU, k => s.nPT[k]);
  return [
    { n: 'Acero', um: 'kg', real: suma(ac, h => h.kg), l: [['erp', suma(Object.keys(BOBINAS), b => s.sap[b])], ['wms', suma(ac, h => h !== M.bob ? h.kg : 0)], ['mes', M.bob ? M.bob.kg : 0]], por: 'El ERP descuenta la bobina entera cuando se monta en la prensa. El WMS ya no la ve. Solo la prensa sabe lo que queda.' },
    { n: 'Producto terminado', um: 'uds.', real, l: [['erp', suma(LSKU, k => s.sap[k])], ['wms', real - enlinea], ['mes', real]], por: 'El MES cuenta cada pieza al salir de la línea. El ERP y el WMS no saben nada hasta que se completa el contenedor.' },
    ...['TOR', 'JUN'].map(c => { const lado = suma(s.lmaq, m => m.lado?.[c] || 0); return { n: COMPRAS[c].nombre, um: 'uds.', real: s.comp[c].n - s.comp[c].oculto + lado, l: [['erp', s.sap[c]], ['wms', s.comp[c].n], ['mes', lado]], por: 'El WMS lo da por salido al ponerlo a pie de línea. El ERP lo descuenta después, por receta, cuando se completa cada contenedor.' }; }),
  ];
}
