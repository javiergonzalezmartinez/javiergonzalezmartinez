// Lo que hace que la nave parezca usada: tuberías, extintores, carteles y bolardos; y lo que da vida: luces de noche, humo, vapor y destellos.
import * as T from 'three';
import { Obra, Varios, mate, lienzo } from './formas.js';
import { CELDAS, PATIO } from '../motor/datos.js';
import { CRUCES } from '../motor/rutas.js';
import { FOCOS } from './nave.js';
import { MIN } from '../motor/nucleo.js';

const mancha = (a = 'rgba(255,255,255,1)') => lienzo(128, 128, x => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 63); g.addColorStop(0, a); g.addColorStop(.35, a.replace(/,1\)/, ',.5)')); g.addColorStop(1, a.replace(/,1\)/, ',0)')); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });

export function atrezo() {
  const g = new T.Group(), o = new Obra(), car = new T.Group(); car.name = 'carteles'; g.add(car);
  // colectores por la pared norte: aire, agua y gas, con bajantes a cada celda
  [['#3f86c4', 6.4, .16], ['#3f9a63', 5.9, .2], ['#e0b400', 5.45, .1]].forEach(([c, y, r]) => o.cil(c, r, 131, 84, y, .55, 'x', r, 8)); for (let x = 20; x < 150; x += 7.5) o.caja('#7d888e', .08, 1.6, .5, x, 5.2, .3);
  for (const c of Object.values(CELDAS)) { const a = c.robots > 2 ? 7.6 : 6.6, x = c.x - a + 1.8; o.cil('#3f86c4', .07, 9, x, 5.9, 5.2, 'z', .07, 6).cil('#3f9a63', .09, 9, x + .3, 5.5, 5.2, 'z', .09, 6).cil('#3f86c4', .07, 3.8, x, 4, 9.7, 'y', .07, 6).cil('#3f9a63', .09, 3.4, x + .3, 3.8, 9.7, 'y', .09, 6); o.caja('#5d6970', 9, .14, .4, c.x, 3.1, 11.4).caja('#26313a', 8.8, .06, .3, c.x, 3.2, 11.4); for (const s of [-4.4, 4.4]) o.caja('#5d6970', .1, 3.1, .1, c.x + s, 0, 11.4); }
  // pies de pilar protegidos, extintores y bolardos en los pasos
  for (let x = 30; x <= 150; x += 15) for (const z of [36.8]) { for (let k = 0; k < 4; k++) o.caja(k % 2 ? '#1d2226' : '#f5b800', .62, .3, .62, x === 0 ? .4 : x === 150 ? 149.6 : x, k * .3, z); if (x % 30 === 0) { const X = x === 0 ? .8 : x === 150 ? 149.2 : x + .45; o.cil('#c8372d', .1, .5, X, 1.05, z).caja('#c8372d', .42, .42, .04, X, 2.1, z).caja('#ffffff', .2, .26, .05, X, 2.18, z); } }
  for (const [x, z] of [[-42.3, 37.4], [-37.7, 37.4], [-42.3, 42.6], [-37.7, 42.6], [-3.3, 37.4], [1.3, 37.4], [-3.3, 42.6], [1.3, 42.6], [18.6, 37.2], [18.6, 42.8], [62.6, 37.8], [66.8, 37.8], [62.6, 42.3], [66.8, 42.3], [75.4, 37.8], [79.8, 37.8], [79.8, 42.3]]) for (let k = 0; k < 3; k++) o.cil(k === 1 ? '#1d2226' : '#f5b800', .09, .33, x, .165 + k * .33, z, 'y', .09, 8);
  // guardarraíl a lo largo del pasillo central
  for (const [a, b, z] of [[80.6, 95, 37.4], [112, 128, 37.4], [37, 62, 42.6], [84, 126, 44.6]]) { for (let x = a; x <= b; x += 2.4) o.caja('#f5b800', .1, .62, .1, x, 0, z); o.caja('#f5b800', b - a, .16, .07, (a + b) / 2, .42, z); }
  // cubos de residuos separados, transpaletas, palés vacíos y puesto de primeros auxilios
  for (const [x, z] of [[64.2, 32.6], [82, 36.2], [130.8, 44.4], [36.2, 47], [66, 78.9]]) ['#2c6a9b', '#e0b400', '#3f8f5f', '#59656c'].forEach((c, i) => o.caja(c, .55, .95, .55, x + i * .66, 0, z).caja('#26313a', .58, .08, .58, x + i * .66, .95, z));
  for (const [x, z, n] of [[-44.4, 34.6, 9], [-46.4, 34.6, 6], [-48.4, 34.6, 8], [-52, 76, 9], [-54, 76, 7], [-56, 76, 10], [36.8, 33.5, 5]]) for (let i = 0; i < n; i++) { for (const d of [-.42, 0, .42]) o.caja('#b98d56', 1.2, .09, .09, x, i * .15, z + d); o.caja('#cda56d', 1.2, .035, 1, x, i * .15 + .09, z); }
  for (const [x, z] of [[-44, 23.6], [-43.4, 63], [34, 38]]) o.caja('#e8641b', .5, .09, 1.15, x, .06, z).caja('#e8641b', .4, .5, .16, x, .1, z - .65).caja('#26313a', .05, 1.05, .05, x, .5, z - .75, 0, -.25).caja('#26313a', .36, .05, .05, x, 1.48, z - .9);
  o.caja('#ffffff', 1.1, 1.5, .3, 131.2, .9, 60).caja('#2f9a52', .5, .16, .05, 131.2, 1.6, 60.18).caja('#2f9a52', .16, .5, .05, 131.2, 1.43, 60.18); o.caja('#2f9a52', .7, 1, .5, 82.4, 0, 77.6).cil('#d8f0df', .28, .14, 82.4, 1.07, 77.6);
  // camino asfaltado hasta el patio de retal y farolas
  o.caja('#6c7478', 283, .05, 6, 83.5, -.1, -10).caja('#6c7478', 26.05, .05, 6, -71, PATIO / 2 - .05, -10, 0, 0, Math.atan(1.1 / 26)); g.faros = []; for (const [x, z] of [[-128, 34], [-98, 34], [-98, 50], [-66, 15.5], [-66, 40.5], [-66, 74], [-104, 88], [8, 24], [8, 62], [20, -13.6], [75, -13.6], [130, -13.6], [10, 95], [50, 95]]) { const y = x < -58 ? PATIO : 0; o.caja('#7b878d', .16, 7, .16, x, y, z).caja('#7b878d', 1.6, .12, .3, x + .7, 7 + y, z); g.faros.push([x + 1.2, z, y]); }
  g.add(o.malla(mate));
  // carteles colgados con el nombre de cada zona, por las dos caras
  const cart = (n, x, z, w = 6) => { const t = lienzo(512, 84, (c, W, H) => { c.fillStyle = '#14202b'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffc400'; c.fillRect(0, 0, 14, H); c.fillStyle = '#fff'; c.font = '700 56px "Barlow Condensed",sans-serif'; c.textBaseline = 'middle'; c.fillText(n, 36, H / 2 + 3); }); const m = new T.MeshBasicMaterial({ map: t }); for (const r of [0, Math.PI]) { const q = new T.Mesh(new T.PlaneGeometry(w, w * 84 / 512), m); q.position.set(x, 5.4, z + (r ? -.03 : .03)); q.rotation.y = r; car.add(q); } };
  cart('PRENSA', 50, 34.6); cart('SOLDADURA', 103, 36.4); cart('SOLDADURA', 137, 36.4); cart('MONTAJE', 50, 44.6); cart('CATAFORESIS', 104, 45.6); cart('SUPERMERCADO', 71, 37.2, 5); cart('RECEPCIÓN', -46, 23, 5); cart('EXPEDICIÓN', -46, 47, 5); cart('BOBINAS', -16, 23, 5); cart('COMPONENTES', -16, 31, 5); cart('TERMINADO', -20, 44.4, 5); cart('MATRICERÍA', 26, 36.6, 4); cart('CUARENTENA', 26, 52.6, 4); cart('MANTENIMIENTO', 140, 60.2, 5); return g;
}

export class Ambiente {
  constructor(esc, s, movil, faros) {
    this.s = s; this.movil = movil; const g = this.g = new T.Group(); esc.add(g); const ad = (c, op) => new T.MeshBasicMaterial({ map: this.mancha || (this.mancha = mancha()), color: c, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
    const plano = new T.PlaneGeometry(1, 1), charcos = (l, d, c) => { const v = new Varios(plano, ad(c, 0), l.length, false); v.m.receiveShadow = false; v.m.renderOrder = 2; l.forEach(([x, z, y]) => v.pon(x, .05 + (y || 0), z, 0, d, d, 1, undefined, undefined, -Math.PI / 2)); v.cierra(); g.add(v.m); return v.m; };
    const foc = FOCOS; this.dentro = charcos(foc, 17, '#ffe7bd'); this.fuera = charcos(faros, 24, '#ffd48a'); this.lamp = new Varios(plano, ad('#ffe9c2', 0), faros.length + foc.length, false); for (const [x, z, y] of faros) this.lamp.pon(x, 6.8 + y, z, 0, 2.6, 2.6, 1); for (const [x, z] of foc) this.lamp.pon(x, 8.6, z, 0, 1.4, 1.4, 1); g.add(this.lamp.m); this.pl = [...faros.map(f => [f[0], 6.8 + f[2], f[1], 2.6]), ...foc.map(f => [f[0], 8.6, f[1], 1.4])];
    // humo y vapor
    const n = this.n = movil ? 70 : 150, geo = new T.BufferGeometry(); this.p = new Float32Array(n * 3).fill(-50); this.a = new Float32Array(n); this.t = new Float32Array(n); this.v = Array.from({ length: n }, () => ({ e: 0, d: 1, f: null, vx: 0, r: 1 })); geo.setAttribute('position', new T.BufferAttribute(this.p, 3)); geo.setAttribute('alfa', new T.BufferAttribute(this.a, 1)); geo.setAttribute('tam', new T.BufferAttribute(this.t, 1));
    this.mh = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: this.mancha }, k: { value: 600 }, c: { value: new T.Color('#fff') } }, vertexShader: 'attribute float alfa,tam;varying float a;uniform float k;void main(){a=alfa;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(220.,tam*k/-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float a;uniform sampler2D m;uniform vec3 c;void main(){gl_FragColor=vec4(c,texture2D(m,gl_PointCoord).a*a);}' }); this.humo = new T.Points(geo, this.mh); this.humo.frustumCulled = false; this.humo.renderOrder = 4; g.add(this.humo);
    // destello de la soldadura: un resplandor por celda y una sola luz de verdad, en la más cercana
    this.gl = new Varios(plano, new T.MeshBasicMaterial({ map: mancha('rgba(190,225,255,1)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), 12, false); g.add(this.gl.m); this.arco = new T.PointLight('#a9d4ff', 0, 16, 1.6); g.add(this.arco); this.foco = new T.PointLight('#ff8a3c', 0, 18, 1.5); this.foco.position.set(109, 3, 57.6); g.add(this.foco);
  }
  focos() { const M = this.s.maq, e = m => this.s.visto(M[m]), l = []; if (e('CAT') !== 'cerrado') { l.push([101, 8.2, 52.6, 2.4, .42, 3.4], [112, 8.2, 52.6, 2.4, .42, 3.4], [109.5, 12.4, 51.6, 3, .3, 5]); for (const x of [92.5, 96, 99.5]) l.push([x, 2.2, 70, 1.4, .3, 1.6]); } l.push([113, 6.4, -5, 3.4, .5, 4.5]); return l; }
  actualiza(dt, vel, dia, cam, arcos, alto) {
    const noche = 1 - dia; this.dentro.material.opacity = noche * .3; this.fuera.material.opacity = noche * .55; this.lamp.m.material.opacity = noche * .9; this.dentro.visible = this.fuera.visible = this.lamp.m.visible = noche > .04; const q = cam.quaternion, V = this.lamp, M = this._m || (this._m = new T.Matrix4()), P = this._p || (this._p = new T.Vector3()), S = this._s || (this._s = new T.Vector3());
    if (noche > .04) { V.abre(); for (const [x, y, z, d] of this.pl) V.matriz(M.compose(P.set(x, y, z), q, S.set(d, d, 1))); V.cierra(); }
    if (vel) { this.fe = (this.fe || 0) + dt; const F = this.fe > .5 || !this.F ? (this.fe = 0, this.F = this.focos()) : this.F; for (let i = 0; i < this.n; i++) { const v = this.v[i], j = i * 3; v.e += dt / v.d; if (v.e >= 1 || !v.f) { const f = v.f = F[i % F.length]; v.e = v.f && this.arr ? 0 : Math.random(); v.d = 3.5 + Math.random() * 3; v.r = f[5] * (.7 + Math.random() * .6); v.ox = (Math.random() - .5) * f[3] * .5; v.oz = (Math.random() - .5) * f[3] * .5; } const f = v.f, u = v.e; this.p[j] = f[0] + v.ox + u * u * v.r * .7; this.p[j + 1] = f[1] + u * v.r * 1.5; this.p[j + 2] = f[2] + v.oz + u * v.r * .15; this.t[i] = f[3] * (.5 + u * 1.3); this.a[i] = f[4] * Math.min(1, u * 5) * (1 - u); } this.arr = 1; const A = this.humo.geometry.attributes; A.position.needsUpdate = A.alfa.needsUpdate = A.tam.needsUpdate = true; } this.mh.uniforms.k.value = alto; this.mh.uniforms.c.value.setScalar(.35 + dia * .65);
    this.gl.abre(); let c = null, cd = 1e9; for (const [x, y, z] of arcos) { const k = (1.1 + Math.random() * .9) * (1 + noche * .5); this.gl.matriz(M.compose(P.set(x, y, z), q, S.set(k, k, 1))); const d = P.distanceTo(cam.position); if (d < cd) { cd = d; c = [x, y, z]; } } this.gl.cierra(); this.arco.intensity = c && cd < 70 ? (14 + Math.random() * 26) * (1 + noche) : 0; if (c) this.arco.position.set(c[0], c[1] + .7, c[2] + .5); this.foco.intensity = this.s.visto(this.s.maq.CAT) === 'cerrado' ? 0 : 6 + noche * 34;
  }
}

// Capa de tráfico: cada metro de suelo se calienta con lo que pasa por encima; los círculos son los minutos perdidos en cada cruce.
export class Trafico {
  constructor(esc, s) { this.s = s; this.t = lienzo(1680, 752, () => { }); this.m = new T.Mesh(new T.PlaneGeometry(210, 94), new T.MeshBasicMaterial({ map: this.t, transparent: true, depthWrite: false, toneMapped: false })); this.m.rotation.x = -Math.PI / 2; this.m.position.set(45, .08, 47); this.m.renderOrder = 3; this.m.visible = false; esc.add(this.m); this.u = 0; }
  pon(si) { this.m.visible = si; this.u = 0; }
  pinta() {
    if (!this.m.visible || performance.now() - this.u < 1500) return; this.u = performance.now(); const { x, w, h } = this.t.userData, P = this.s.paso; x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(0, 0, w, h); let mx = 1; for (const v of P) if (v > mx) mx = v;
    for (let i = 0; i < P.length; i++) { const v = P[i]; if (v < mx * .01) continue; const k = Math.pow(v / mx, .55), c = [[255, 214, 102], [240, 120, 30], [170, 20, 40]], a = k < .5 ? 0 : 1, f = k * 2 - a; x.fillStyle = `rgba(${c[a].map((q, j) => Math.round(q + (c[a + 1][j] - q) * f)).join()},${.55 + k * .4})`; const X = i % 210, Z = i / 210 | 0; x.beginPath(); x.arc(X * 8 + 4, Z * 8 + 4, 4 + k * 7, 0, 7); x.fill(); }
    const E = Object.entries(this.s.espera).filter(e => e[1] > 20); for (const [n, e] of E) { const X = CRUCES[n][0] + 60, Z = CRUCES[n][1], r = 24 + Math.min(30, Math.sqrt(e) * 1.6); x.fillStyle = '#14202b'; x.beginPath(); x.arc(X * 8, Z * 8, r, 0, 7); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 30px "Barlow Condensed",sans-serif'; x.fillText((e / MIN).toFixed(e < 600 ? 1 : 0).replace('.', ','), X * 8, Z * 8 + 4); x.font = '600 15px Barlow,sans-serif'; x.fillText('min', X * 8, Z * 8 + 19); } this.t.needsUpdate = true;
  }
}
