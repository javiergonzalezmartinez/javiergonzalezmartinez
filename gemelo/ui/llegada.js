// Acompañar a un camión: la cámara va con él, el reloj se adapta a cada fase y el albarán se va tachando.
import { MUELLES } from '../motor/datos.js';
import { suma } from '../motor/nucleo.js';
import { b, hora } from './paneles.js';
import { n0, n1 } from './graficos.js';
import { avance } from './muelles.js';

const PASOS = { entrada: ['Carretera', 'Garita', 'Báscula', 'Muelle', 'Albarán', 'Descarga', 'Firma', 'Salida'], salida: ['Carretera', 'Garita', 'Báscula', 'Muelle', 'Albarán', 'Carga', 'Precinto', 'Salida'] };
const que = a => a.lineas[0]?.um === 'kg' ? `${a.lineas.length} bobinas` : a.tipo === 'salida' ? `${n0(suma(a.lineas, l => l.bultos))} contenedores` : `${a.lineas.length} ${a.lineas.length > 1 ? 'palés' : 'palé'}`;
// fase: [paso, segundos de planta por segundo, texto, cámara]
const F = {
  'En la carretera': [0, 5, (s, c, a) => a.tipo === 'entrada' ? `Trae ${que(a)} del pedido ${a.ped}. El almacén ya lo sabe: ${a.prov.toLowerCase()} avisó hace dos horas.` : `Viene a por ${que(a)} para el cliente y trae de vuelta contenedores vacíos. La carga lleva rato preparada en la playa.`, { d: 40, az: -.75, el: .34 }],
  Garita: [1, 18, (s, c, a) => `La garita apunta la matrícula ${c.mat}, quién conduce, ${a.chofer}, y el documento de control ${a.deca}.`, { d: 30, az: -.55, el: .36 }],
  'Báscula de entrada': [2, 14, (s, c, a) => a.bruto ? `Pesa ${n0(a.bruto)} kg al entrar. Al salir se pesa otra vez: la resta tiene que cuadrar con el papel.` : 'Se pesa al entrar y se pesará al salir. La resta tiene que cuadrar con el papel.', { d: 29, az: 2.5, el: .36 }],
  'Espera muelle': [2, 120, () => 'Su muelle está ocupado. Espera aparcado: cada minuto aquí lo paga alguien.', { d: 36, az: -.5, el: .5 }],
  Maniobra: [3, 4, (s, c) => `Le han dado el muelle ${c.muelle}. Lo pasa de largo para entrar marcha atrás.`, { d: 46, az: -.75, el: .5 }],
  'Marcha atrás': [3, 4, (s, c) => c.muelle === 'E1' ? 'Entra marcha atrás en el foso, bajo el puente grúa. Una bobina no cabe en una carretilla.' : `Marcha atrás hasta los topes de goma. El patio está más bajo: la caja queda a la altura del suelo del almacén.`, { d: 34, az: -.95, el: .42 }],
  'Calzos y puerta': [3, 16, () => 'Calzos en las ruedas y puerta arriba. Hasta que el semáforo no está en rojo para el camión, nadie entra en la caja.', { d: 27, az: -.85, el: .4 }],
  'Entrega el albarán': [4, 5, (s, c, a) => `${a.chofer} baja y lleva el albarán ${a.id} a la ventanilla.`, { chofer: 1, d: 15, az: -1, el: .5 }],
  'Cotejo con el pedido': [4, 16, (s, c, a) => `Recepción lee el albarán y el sistema pregunta al ERP si el pedido ${a.ped} existe. Si no existe, el camión no se descarga.`, { oficina: 1, d: 17, az: .75, el: .55 }],
  Descarga: [5, 14, (s, c, a) => a.lineas[0].um === 'kg' ? 'La grúa coge cada bobina, la pesa y la deja en su hueco. Calidad mira el certificado de la colada antes de soltarla.' : 'Cada palé va primero a la playa: se cuenta, se escanea y se etiqueta. Después, a su hueco en la estantería.', { muelle: 1 }],
  'Baja los vacíos': [5, 14, (s, c) => `Antes de cargar, bajan los ${n0(c.vacios || 0)} contenedores vacíos que devuelve el cliente. Van a la zona de envases, listos para llenarse otra vez.`, { muelle: 1 }],
  Carga: [5, 14, (s, c) => `Los contenedores van de la playa a la caja del camión. El escáner comprueba que cada uno es de esta entrega.`, { muelle: 1 }],
  'Firma del albarán': [6, 14, (s, c, a) => a.nota ? `Se firma con reparo: ${a.nota.toLowerCase()}. Sin ese reparo escrito, luego no hay reclamación.` : 'Todo cuadra: se firma sin reparos. En ese momento el ERP lo da por recibido y el material ya es de la fábrica.', { oficina: 1, d: 17, az: .75, el: .55 }],
  'Precintado y albarán': [6, 30, (s, c, a) => `Precinto en la puerta y albarán firmado. Sale a su hora: ${hora(c.env.t)}.`, { d: 28, az: -.85, el: .42 }],
  'Cierra y quita calzos': [7, 12, () => 'Puerta abajo y calzos fuera. El muelle queda libre para el siguiente.', { d: 30, az: -.85, el: .42 }],
  Sale: [7, 4, () => 'Sale hacia la báscula.', { d: 40, az: -.7, el: .45 }],
  'Báscula de salida': [7, 14, (s, c, a) => a.neto ? `La báscula dice ${n0(a.neto)} kg de carga y el papel dice ${n0(a.kg)}. ${Math.abs(a.neto - a.kg) < Math.max(120, a.kg * .02) ? 'Cuadra.' : 'No cuadra: se revisa.'}` : 'Segunda pesada.', { d: 30, az: .5, el: .36 }],
  'De vuelta a la carretera': [7, 5, () => 'Se va. El papel firmado viaja con él.', { d: 46, az: -.6, el: .4 }],
};
export class Llegada {
  constructor(s, mu, vel, pon) { this.s = s; this.mu = mu; this.vel = vel; this.pon = pon; this.c = null; mu.oc.addEventListener('start', () => { this.mano = true; }); }
  arranca(c) { this.c = c; this.a = c.alb; this.f = null; this.fin = false; this.auto = true; this.mu.baja = 1; }
  para() { this.c = null; this.mu.sigue = null; this.pon(''); }
  paso(dt) {
    const c = this.c; if (!c) return; const s = this.s(), a = this.a, mu = this.mu, q = F[c.fase], va = s.camiones.includes(c);
    if (!va && !this.fin) { this.fin = true; mu.sigue = null; if (this.auto) this.vel(1); this.pinta(); return; } if (!va || !q) return;
    if (c.fase !== this.f) { this.f = c.fase; this.mano = false; this.k = 0; if (this.auto) this.vel(q[1]); this.camara(q[3], c); this.t = 9; } else if (q[3].muelle && !this.mano && (this.t -= dt) < 0) { this.t = 11; this.k++; this.camara(q[3], c); }
    if ((this.tp = (this.tp || 0) - dt) < 0) { this.tp = .35; this.pinta(); }
  }
  camara(v, c) {
    const mu = this.mu, M = MUELLES[c.muelle]; mu.sigue = null; if (v.muelle) { // durante la descarga se alterna el muelle con lo que va hacia su hueco
      const g = this.s().grua, m = this.k % 2 && (c.muelle === 'E1' ? g.carga && g : [...this.s().flota.carretilla.veh].find(q => q.carga && q.mov && this.a.lineas.some(l => l.h === q.carga || l.ref === q.carga.ref))); if (m && m !== g) { const w = mu.donde(m); mu.vuela(w, 17, .8, .55, 1, 1.4); mu.sigue = m; return; }
      return c.muelle === 'E1' ? mu.vuela(this.k % 2 ? [-24, 0, 11] : [-37, 0, 10], this.k % 2 ? 34 : 32, this.k % 2 ? .35 : .75, .55, 1, 1.8) : mu.vuela([-53, 0, M.z], 25, .85, .55, 1, 1.8); }
    if (v.oficina) return mu.vuela(c.muelle[0] === 'E' ? [-55, 0, 34] : [-55, 0, 46], v.d, c.muelle[0] === 'E' ? 2.3 : v.az, v.el, 1, 1.6); const o = v.chofer ? c.chofer || c : c, w = mu.donde(o); if (w) { mu.vuela(w, v.d, c.muelle === 'E1' && v.chofer ? .8 : v.az, v.el, 1, 1.6); mu.sigue = o; }
  }
  pinta() {
    const c = this.c, s = this.s(), a = this.a, q = F[c.fase] || F.Garita, L = PASOS[a.tipo], n = this.fin ? 8 : q[0], pct = avance(a), l = a.lineas, en = !this.fin && (n === 5);
    const falta = a.tipo === 'entrada' && l.some(x => !/Ubicad|Bloqueada/.test(x.est));
    this.pon(`<header><h3>${this.fin ? a.tipo === 'entrada' ? 'Entregado y firmado' : 'Va camino del cliente' : c.fase}</h3><p>${c.mat}, ${a.tipo === 'entrada' ? a.prov.toLowerCase() : 'recogida para el cliente'}${c.muelle ? `, muelle ${c.muelle}` : ''}</p></header>
    <ol class="tira" aria-label="Pasos">${L.map((x, i) => `<li class="${i < n ? 'ok' : i === n ? 'va' : ''}"><span>${x}</span></li>`).join('')}</ol>
    <p>${this.fin ? `Ha estado ${n0((c.pasos.at(-1)[0] - c.pasos[0][0]) / 60)} minutos. ${a.nota ? `Reparo: ${a.nota.toLowerCase()}. ` : ''}${a.tipo === 'entrada' ? falta ? 'Quedan bultos en la playa camino de su hueco.' : 'Todo está ya en su hueco.' : 'El cliente ya tiene el aviso con lo que lleva.'}` : q[2](s, c, a)}</p>
    ${en || (n === 6 && !this.fin) ? `<ul class="tacha">${l.slice(0, 10).map(x => `<li class="${/Ubicad|Cargado/.test(x.est) ? 'ok' : /Bloq/.test(x.est) ? 'mal' : /camión|preparar|camino/i.test(x.est) ? '' : 'va'}"><span>${a.tipo === 'salida' ? x.n : `${x.h.id}`}</span><em>${a.tipo === 'salida' ? `${n0(x.real)} de ${n0(x.cant)}` : `${x.est.toLowerCase()}${x.ubic && /Ubicad|Bloq/.test(x.est) ? ` en ${x.ubic}` : ''}`}</em></li>`).join('')}</ul>` : ''}
    <div class="fila">${this.fin ? b('hilo', 'Qué se dijeron los sistemas', `data-id="${a.ped}"`, 'pri') + b('acompana', 'Otro camión', `data-id="${a.tipo}"`) : ''}${b('albaran', 'Ver el albarán', `data-id="${a.id}"`)}${this.fin ? '' : b('salta_fase', 'Siguiente paso')}</div>`);
  }
}
export const PRONTO = new Set(['En la carretera', 'Garita']);
