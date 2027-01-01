// Constructor de mallas: junta cajas y cilindros con su color en una sola geometría, para dibujar mucho con pocas llamadas.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const col = new T.Color(), m4 = new T.Matrix4(), eu = new T.Euler(), q = new T.Quaternion(), v = new T.Vector3(), uno = new T.Vector3(1, 1, 1);
export class Obra {
  constructor() { this.g = []; }
  mete(g, c, x, y, z, rx = 0, ry = 0, rz = 0, sombra = .8) {
    if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); g.computeBoundingBox(); const b = g.boundingBox, h = b.max.y - b.min.y || 1, n = g.attributes.position.count, a = new Float32Array(n * 3); col.set(c);
    for (let i = 0; i < n; i++) { const k = sombra + (1 - sombra) * Math.min(1, (g.attributes.position.getY(i) - b.min.y) / h * 1.4); a[i * 3] = col.r * k; a[i * 3 + 1] = col.g * k; a[i * 3 + 2] = col.b * k; }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(eu.set(rx, ry, rz)), uno)); this.g.push(g); return this;
  }
  caja(c, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) { return this.mete(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, rx, ry, rz); } // y es la base
  cil(c, r, h, x, y, z, eje = 'y', r2 = r, seg = 16) { return this.mete(new T.CylinderGeometry(r2, r, h, seg), c, x, y, z, eje === 'z' ? Math.PI / 2 : 0, 0, eje === 'x' ? Math.PI / 2 : 0, .88); } // y es el centro
  viga(c, a, b, g = .1) { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), G = new T.BoxGeometry(g, g, d); const M = new T.Matrix4().lookAt(new T.Vector3(...a), new T.Vector3(...b), new T.Vector3(0, 1, 0.001)); const e = new T.Euler().setFromRotationMatrix(M); return this.mete(G, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z, 1); }
  geo() { return mergeGeometries(this.g, false); }
  malla(mat, da = true, recibe = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = da; m.receiveShadow = recibe; return m; }
}
export const mate = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .05 });
export const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .55 });
export const luz = c => new T.MeshBasicMaterial({ color: c, toneMapped: false });
export function lienzo(w, h, pinta) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); pinta(x, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.userData = { x, w, h }; return t; }
export class Varios { // malla repetida con matriz y color propios
  constructor(geo, mat, n, sombra = true) { this.m = new T.InstancedMesh(geo, mat, n); this.m.castShadow = sombra; this.m.receiveShadow = true; this.m.frustumCulled = false; this.m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.n = 0; this.max = n; this.ref = []; this.o = new T.Object3D(); this.c = new T.Color(); this.m.setColorAt(0, this.c.set('#fff')); }
  abre() { this.n = 0; }
  pon(x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, color, ref, rx = 0, rz = 0) { if (this.n >= this.max) return; const o = this.o; o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.set(sx, sy, sz); o.updateMatrix(); this.m.setMatrixAt(this.n, o.matrix); if (color !== undefined) this.m.setColorAt(this.n, this.c.set(color)); this.ref[this.n++] = ref; }
  matriz(M, color, ref) { if (this.n >= this.max) return; this.m.setMatrixAt(this.n, M); if (color !== undefined) this.m.setColorAt(this.n, this.c.set(color)); this.ref[this.n++] = ref; }
  cierra() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; this.m.boundingSphere = null; }
}
