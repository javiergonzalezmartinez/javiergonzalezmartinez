// El visor 3D de las máquinas. Se empaqueta con three.js: ver mantenimiento/README.md
import { Scene, PerspectiveCamera, WebGLRenderer, PMREMGenerator, Group, Box3, Vector3, Raycaster, Vector2, DirectionalLight, NeutralToneMapping, Color, Mesh, PlaneGeometry, MeshBasicMaterial, CanvasTexture, PCFSoftShadowMap, ShadowMaterial } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export function crea(caja, { alTocar, alPasar } = {}) {
  const r = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = NeutralToneMapping; r.toneMappingExposure = .95; r.shadowMap.enabled = true; r.shadowMap.type = PCFSoftShadowMap; caja.append(r.domElement);
  const e = new Scene(), cam = new PerspectiveCamera(30, 1, .05, 60), pm = new PMREMGenerator(r); e.environment = pm.fromScene(new RoomEnvironment(), .03).texture; e.environmentIntensity = .75;
  const sol = new DirectionalLight(0xfff2e0, 2.2); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 6; sol.shadow.normalBias = .01; e.add(sol, sol.target);
  const suelo = new Mesh(new PlaneGeometry(14, 14), new ShadowMaterial({ opacity: .24 })); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; e.add(suelo);
  const c = new OrbitControls(cam, r.domElement); c.enableDamping = true; c.dampingFactor = .09; c.enablePan = false; c.maxPolarAngle = Math.PI * .52; r.domElement.style.touchAction = 'pan-y';
  let piezas = {}, grupo = null, abre = 0, quiere = 0, marca = null, sucio = true, visto = true, vez = 0, destino = null;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)'), cargador = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), cent = new Vector3(), tam = new Vector3();
  const pide = () => { sucio = true; };
  function mide() { const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return; r.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); if (grupo) encuadra(false); pide(); }
  function coloca(k) { for (const p of Object.values(piezas)) p.g.position.copy(p.sale).multiplyScalar(k); }
  function hueco(k) { // la caja que ocupa todo, con este despiece
    const a = new Box3(), t = new Box3(); for (const p of Object.values(piezas)) a.union(t.copy(p.caja).translate(new Vector3().copy(p.sale).multiplyScalar(k))); return a;
  }
  function encuadra(ya, k = quiere) {
    const b = hueco(k); b.getCenter(cent); b.getSize(tam); const d = cam.position.clone().sub(c.target).normalize(), f = Math.tan(cam.fov * Math.PI / 360);
    // se proyectan las esquinas de cada pieza y se centra lo que se ve, no la caja entera
    const z = d, x = new Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), fx = f * cam.aspect, q = new Vector3(), m = [-1e9, -1e9, -1e9, -1e9];
    for (const p of Object.values(piezas)) for (let i = 0; i < 8; i++) {
      q.set(i & 1 ? p.caja.max.x : p.caja.min.x, i & 2 ? p.caja.max.y : p.caja.min.y, i & 4 ? p.caja.max.z : p.caja.min.z).addScaledVector(p.sale, k).sub(cent);
      const X = q.dot(x), Y = q.dot(y), Z = q.dot(z); [X + Z * fx, -X + Z * fx, Y + Z * f, -Y + Z * f].forEach((v, j) => { m[j] = Math.max(m[j], v); });
    }
    cent.addScaledVector(x, (m[0] - m[1]) / 2).addScaledVector(y, (m[2] - m[3]) / 2); const D = Math.max((m[0] + m[1]) / 2 / fx, (m[2] + m[3]) / 2 / f) * 1.09;
    destino = { t: cent.clone(), d: D }; c.minDistance = D * .25; c.maxDistance = D * 2;
    if (ya) { c.target.copy(cent); cam.position.copy(cent).addScaledVector(d, D); destino = null; c.update(); }
  }
  async function carga(datos, vista) {
    const n = ++vez, g = await cargador.parseAsync(datos, ''); if (n !== vez) return false;
    if (grupo) { e.remove(grupo); grupo.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
    grupo = new Group(); piezas = {}; marca = null;
    for (const o of [...g.scene.children]) {
      const s = o.userData.sale || [0, 0, 0], w = new Group(); w.add(o); w.name = o.name; grupo.add(w); const mats = [];
      o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.castShadow = m.receiveShadow = true; m.userData.pieza = o.name; mats.push(m.material); } });
      piezas[o.name] = { g: w, sale: new Vector3(s[0], s[2], -s[1]), mats, caja: new Box3().setFromObject(w) };
    }
    e.add(grupo); const b = hueco(0); suelo.position.y = b.min.y - .002; abre = quiere; coloca(abre);
    const [az, el] = vista; c.target.set(0, 0, 0); cam.position.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)); encuadra(true); luz(); pinta(); pide(); return true;
  }
  function luz() { const b = hueco(1).union(hueco(0)), q = b.getSize(new Vector3()).length() / 2, m = b.getCenter(new Vector3()); sol.target.position.copy(m); sol.position.copy(m).add(new Vector3(-.35, 1.6, .45).normalize().multiplyScalar(q * 2)); Object.assign(sol.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: .1, far: q * 4 }); sol.shadow.camera.updateProjectionMatrix(); }
  function pinta() { // la pieza marcada brilla y, si la máquina está cerrada, el resto se vuelve de cristal
    for (const [n, p] of Object.entries(piezas)) { const si = n === marca, tapa = marca && !si && quiere < .35; for (const m of p.mats) { m.emissive = new Color(si ? 0x1f6fc9 : 0); m.emissiveIntensity = si ? .35 : 0; const t = !!tapa; if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; } m.opacity = t ? .2 : 1; m.depthWrite = !t; } p.g.traverse(o => { if (o.isMesh) o.castShadow = !tapa; }); } pide();
  }
  const ray = new Raycaster(), v = new Vector2(); let baja = null;
  const cual = ev => { if (!grupo) return null; const q = r.domElement.getBoundingClientRect(); v.set((ev.clientX - q.left) / q.width * 2 - 1, 1 - (ev.clientY - q.top) / q.height * 2); ray.setFromCamera(v, cam); return ray.intersectObject(grupo, true)[0]?.object.userData.pieza || null; };
  r.domElement.addEventListener('pointerdown', ev => { baja = [ev.clientX, ev.clientY]; });
  r.domElement.addEventListener('pointerup', ev => { if (baja && Math.hypot(ev.clientX - baja[0], ev.clientY - baja[1]) < 7) { const p = cual(ev); if (p && alTocar) alTocar(p); } baja = null; });
  if (matchMedia('(hover:hover)').matches) r.domElement.addEventListener('pointermove', ev => { if (ev.buttons) return; const p = cual(ev); r.domElement.style.cursor = p ? 'pointer' : 'grab'; if (alPasar) alPasar(p, ev); });
  c.addEventListener('change', pide); c.addEventListener('start', () => { destino = null; });
  new ResizeObserver(mide).observe(caja); new IntersectionObserver(x => { visto = x[0].isIntersecting; }, { rootMargin: '80px' }).observe(caja);
  (function paso() {
    requestAnimationFrame(paso); if (!visto || document.hidden) return;
    if (Math.abs(quiere - abre) > .0005) { abre = quieto.matches ? quiere : abre + (quiere - abre) * .14; coloca(abre); pide(); } else if (abre !== quiere) { abre = quiere; coloca(abre); pide(); }
    if (destino) { const d = cam.position.clone().sub(c.target), l = d.length(), k = quieto.matches ? 1 : .14; c.target.lerp(destino.t, k); const nl = l + (destino.d - l) * k; cam.position.copy(c.target).addScaledVector(d.normalize(), nl); if (Math.abs(nl - destino.d) < .002) destino = null; pide(); }
    c.update(); if (sucio) { sucio = false; r.render(e, cam); }
  })();
  mide();
  return { carga, despieza(k) { const a = quiere; quiere = k; encuadra(false); if ((a < .35) !== (k < .35)) pinta(); }, marca(p) { marca = p; pinta(); }, piezas: () => Object.keys(piezas) };
}
