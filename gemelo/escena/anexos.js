// Lo que hay fuera de las líneas y nadie enseña: compresores, depuradora, envases vacíos, obstáculos, robots con mapa, el dron que cuenta y el sitio de cada agente.
import * as T from 'three';
import { Obra, Varios, mate, metal, lienzo, luz } from './formas.js';
import { C } from './nave.js';
import { ALM } from '../motor/datos.js';
import { FAMS } from '../motor/servicios.js';
import { AGENTES, LAG, nivel } from '../motor/agentes.js';
import { enRuta } from '../motor/rutas.js';

const letrero = (t, w, h, x, y, z, ry, sub) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: lienzo(512, Math.round(512 * h / w), (c, W, H) => { c.fillStyle = '#14202b'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffc400'; c.fillRect(0, H - 8, W, 8); c.fillStyle = '#fff'; c.font = `700 ${Math.round(H * (sub ? .46 : .62))}px "Barlow Condensed",sans-serif`; c.textBaseline = 'middle'; c.fillText(t, 20, H * (sub ? .32 : .5)); if (sub) { c.font = `${Math.round(H * .22)}px Barlow,sans-serif`; c.fillText(sub, 20, H * .74); } }) })); m.position.set(x, y, z); m.rotation.y = ry; return m; };
export function anexos() {
  const g = new T.Group(), o = new Obra(), m = new Obra();
  // sala de compresores: suelo, muros bajos por delante para que se vea dentro
  o.caja('#b9bfbd', 10.4, .12, 15.4, 157, 0, 28).caja(C.muro, .2, 3.4, 15, 162, .12, 28).caja(C.muro, 10, 3.4, .2, 157, .12, 20.5).caja(C.muro, 10, 1, .2, 157, .12, 35.5).caja('#2c6a9b', 10.2, .16, .3, 157, 3.5, 20.5).caja('#2c6a9b', .3, .16, 15.2, 162, 3.5, 28);
  for (const z of [23.4, 27.4]) { o.caja('#3a444d', 3.4, .16, 2.2, 158.6, .12, z).caja('#e9ecec', 3.2, 1.75, 2, 158.6, .28, z).caja('#2c6a9b', 3.24, .4, 2.04, 158.6, 1.2, z).caja('#26313a', .06, .5, .7, 156.97, 1.3, z + .4); for (let i = 0; i < 7; i++) o.caja('#5d6970', .05, .7, .1, 156.97, .45, z - .85 + i * .16); m.cil('#b9c2c5', .34, 1.2, 158.9, 2.6, z).cil('#3f86c4', .08, 3.2, 155.4, 3, z, 'x'); }
  m.cil('#3f86c4', 1, 3.4, 154.4, 2, 32.2).cil('#3f86c4', .7, .3, 154.4, 3.8, 32.2); for (const a of [0, 2.1, 4.2]) o.caja('#4b555c', .14, .5, .14, 154.4 + Math.cos(a) * .8, .12, 32.2 + Math.sin(a) * .8); o.caja('#e9ecec', 1.3, 1.6, 1, 158.4, .12, 32.6).caja('#3f9a63', 1.32, .24, 1.02, 158.4, 1.3, 32.6); m.cil('#3f86c4', .11, 9.6, 153.8, 3, 27.4, 'z').cil('#3f86c4', .11, 3.4, 152.2, 3, 22.6, 'x').cil('#3f86c4', .11, 3.6, 150.5, 4.7, 22.6);
  // depuradora: homogeneización, reactor, decantador, filtro prensa y arqueta de vertido
  o.caja('#b4bab8', 18, .12, 24, 160.4, 0, 62); for (const [x, z, r, h] of [[155.4, 55, 2.3, 3.4], [155.4, 61, 1.5, 3]]) { m.cil('#cfd6d6', r, h, x, h / 2 + .12, z, 'y', r, 28).cil('#8d979c', r + .08, .14, x, h + .1, z, 'y', r + .08, 28); }
  o.caja('#aeb5b3', 7.4, 1.5, .3, 164.2, .12, 52.4).caja('#aeb5b3', 7.4, 1.5, .3, 164.2, .12, 59.6).caja('#aeb5b3', .3, 1.5, 7.4, 160.6, .12, 56).caja('#aeb5b3', .3, 1.5, 7.4, 167.8, .12, 56).caja(C.amarillo, 7.6, .08, .7, 164.2, 2, 56).caja(C.amarillo, 7.6, .5, .06, 164.2, 2.4, 55.7).caja(C.amarillo, 7.6, .5, .06, 164.2, 2.4, 56.3);
  o.caja('#3a444d', 4.6, .3, .2, 164, 1.3, 63.6).caja('#3a444d', 4.6, .3, .2, 164, 1.3, 65.4).caja('#2c6a9b', .5, 1.7, 2, 161.8, .3, 64.5).caja('#2c6a9b', .5, 1.7, 2, 166.2, .3, 64.5); for (let i = 0; i < 13; i++) o.caja(i % 2 ? '#e9ecec' : '#d3dadc', .24, 1.3, 1.5, 162.5 + i * .28, .6, 64.5); o.caja(C.naranja, 3.6, 1.1, 2, 164, .12, 68.6).caja('#7a6250', 3.3, .16, 1.7, 164, 1.12, 68.6); o.caja('#e9ecec', 2, 2.1, 1.1, 155, .12, 68.4).caja('#26313a', .8, .5, .04, 155, 1.4, 67.83);
  m.cil('#3f9a63', .14, 5, 152.9, 1.2, 55, 'x').cil('#3f9a63', .14, 3.4, 155.4, 3.2, 58.6, 'z').cil('#3f9a63', .14, 4.6, 158.4, 2.4, 61, 'x').cil('#3f9a63', .14, 5, 159.6, 1.2, 60, 'z');
  g.add(o.malla(mate), m.malla(metal), letrero('COMPRESORES', 5.6, .95, 157, 2.7, 20.62, 0, 'Sin aire no se cierra ni una pinza'), letrero('DEPURADORA', 5, .95, 160.4, 1.9, 73.9, 0, 'Ni una gota sale sin medirse')); return g;
}
export class Extras {
  constructor(g, s) {
    this.s = s; const add = v => (g.add(v.m), v); let o = new Obra(); o.caja('#fff', 1.6, .1, 1.15, 0, .05, 0); for (const x of [-.76, .76]) o.caja('#9aa3a8', .06, .85, 1.1, x, .1, 0); this.vac = add(new Varios(o.geo(), mate, 300));
    o = new Obra(); for (const z of [-.45, 0, .45]) o.caja('#c39a63', 1.2, .1, .1, 0, 0, z); o.caja('#cda56d', 1.2, .04, 1, 0, .1, 0).caja('#c9a071', .9, .5, .8, .05, .14, 0); this.obs = add(new Varios(o.geo(), mate, 10));
    this.huella = add(new Varios(new T.PlaneGeometry(.34, .5), new T.MeshBasicMaterial({ color: '#27c2ff', transparent: true, opacity: .8, depthWrite: false, toneMapped: false }), 90, false)); this.aro = add(new Varios(new T.RingGeometry(1.1, 1.45, 40), new T.MeshBasicMaterial({ transparent: true, opacity: .95, depthWrite: false, toneMapped: false }), 10, false)); this.aro.m.renderOrder = 2;
    this.esc = add(new Varios(new Obra().caja('#ffc400', .1, .2, .08, 0, 0, 0).caja('#14202b', .13, .09, .2, 0, .2, .04).geo(), mate, 4, false)); this.haz = add(new Varios(new T.PlaneGeometry(.9, .03), luz('#ff3b30'), 4, false));
    o = new Obra(); o.caja('#26313a', .5, .16, .5, 0, 0, 0).caja('#ffc400', .3, .08, .3, 0, .16, 0); for (const x of [-.45, .45]) for (const z of [-.45, .45]) o.caja('#5d6970', .06, .05, .06, x, .1, z).cil('#c9d0d3', .26, .015, x, .2, z).caja('#26313a', .5, .03, .05, x / 2, .1, z / 2, Math.PI / 4 * Math.sign(-x * z)); this.dron = o.malla(mate); this.dron.scale.setScalar(1.5); for (const [x, c] of [[-.45, '#ff3b30'], [.45, '#27c26b'], [0, '#ffffff']]) { const l = new T.Mesh(new T.SphereGeometry(x ? .07 : .11, 8, 6), luz(c)); l.position.set(x, x ? .12 : -.06, x); this.dron.add(l); } this.luzD = new T.Mesh(new T.CircleGeometry(1.5, 24), new T.MeshBasicMaterial({ color: '#7fe3ff', transparent: true, opacity: .4, depthWrite: false })); this.luzD.rotation.x = -Math.PI / 2; g.add(this.dron, this.luzD);
    this.comp = [23.4, 27.4].map(z => { const l = new T.Mesh(new T.BoxGeometry(.08, .16, .5), luz('#27c26b')); l.position.set(156.93, 1.95, z - .3); g.add(l); return l; }); const ag = c => new T.MeshStandardMaterial({ color: c, roughness: .12, metalness: .1 }); this.agua = new T.Mesh(new T.PlaneGeometry(7, 7), ag('#5f9fb0')); this.agua.rotation.x = -Math.PI / 2; this.agua.position.set(164.2, 1.4, 56); g.add(this.agua);
    this.tPh = lienzo(256, 160, () => { }); const p = new T.Mesh(new T.PlaneGeometry(1.7, 1.06), new T.MeshBasicMaterial({ map: this.tPh })); p.position.set(155, 1.4, 69); g.add(p); this.tBar = lienzo(256, 160, () => { }); const q = new T.Mesh(new T.PlaneGeometry(1.5, .94), new T.MeshBasicMaterial({ map: this.tBar })); q.position.set(158.4, 1, 33.14); g.add(q); this.u = 0;
    this.V = [this.vac, this.obs, this.huella, this.aro, this.esc, this.haz];
  }
  actualiza(t, dt, rel, poses) {
    const s = this.s; for (const v of this.V) v.abre();
    // envases vacíos: las pilas son los que hay de verdad (de cinco en cinco, si no caben)
    FAMS.forEach((f, i) => { const n = Math.min(90, s.env[f].aqui); for (let j = 0; j < n; j++) this.vac.pon(20.6 + (j % 6) * 2.1, Math.floor(j / 6) % 5 * .2 + Math.floor(j / 30) * 1.05, 65 + i * 3.4, 0, 1, Math.floor(j / 6) % 5 ? .2 : 1, 1, ['#3f7fa8', '#c98a3a', '#5b9a68'][i]); });
    for (const o of s.obst) this.obs.pon(o.x, 0, o.z, .3);
    if (s.p.robots === 'amr') for (const [v, P] of poses) { if (!v.mov) continue; const r = v.mov.r, d0 = (t - v.mov.t0) / (v.mov.t1 - v.mov.t0 || 1) * r.m; for (let k = 2; k < 13; k++) { const d = d0 + k * .9; if (d > r.m) break; const e = enRuta(r, d / r.m, this._e = {}), w = esquiva(v, d); this.huella.pon(e.x + Math.cos(e.rumbo) * w, .035, e.z - Math.sin(e.rumbo) * w, e.rumbo, 1, 1, 1, undefined, undefined, -Math.PI / 2); } }
    for (const a of LAG) { const n = nivel(s, a); if (n) { const x = AGENTES[a].x, k = 1 + Math.sin(rel * 2 + x[0]) * .06; this.aro.pon(x[0], .05, x[1], 0, k, k, 1, n === 2 ? '#ffc400' : '#f3f7f9', undefined, -Math.PI / 2); } }
    for (const p of s.gente) if (p.escaner && p.dentro && !p.mov) { this.esc.pon(p.x + .25, 1.1, p.z + .45, 0); this.haz.pon(p.x + .25, 1.3 + Math.sin(rel * 3) * .3, p.z + 1.1, 0); }
    const D = s.dron; this.dron.visible = this.luzD.visible = !!D; if (D) { const f = (t - D.t0) / (D.t1 - D.t0) * 14, k = Math.floor(f), h = f - k, zz = [4, 9, 14, 19, 27, 33, 46, 50, 54, 58, 62, 66, 70, 75], z = zz[k % 14], a = ALM.x0 + 8, b = ALM.x1 - 5, x = k % 2 ? b - (b - a) * h : a + (b - a) * h; this.dron.position.set(x, 5.4 + Math.sin(rel * 2) * .15, z); this.luzD.position.set(x, .06, z); }
    if ((this.u -= dt) < 0) { this.u = 1; const A = s.potAire(), W = s.agua, mal = t < s.sinVertidoHasta; this.comp[0].material.color.set(A.uno ? '#27c26b' : '#e23b3b'); this.comp[1].material.color.set(A.dos ? '#27c26b' : A.uno ? '#f2b600' : '#e23b3b'); this.agua.material.color.set(mal ? '#a86a4a' : '#5f9fb0'); const P = (T0, a, b, m) => { const { x, w, h } = T0.userData; x.fillStyle = m ? '#8a1f1f' : '#0f2a22'; x.fillRect(0, 0, w, h); x.fillStyle = m ? '#fff' : '#7dffb8'; x.font = '700 84px "Barlow Condensed",sans-serif'; x.fillText(a, 18, 88); x.font = '28px Barlow,sans-serif'; x.fillText(b, 18, 134); T0.needsUpdate = true; }; P(this.tPh, 'pH ' + W.ph.toFixed(1).replace('.', ','), mal ? 'Vertido cerrado' : 'Vertido abierto', mal); P(this.tBar, A.presion.toFixed(1).replace('.', ',') + ' bar', Math.round(A.kW) + ' kW', A.presion < 6); }
    for (const v of this.V) v.cierra();
  }
}
export const esquiva = (v, d) => v.esq ? 1.5 * Math.exp(-(((d - v.esq) / 2.2) ** 2)) : 0;
