"""Formas básicas para montar máquinas pieza a pieza en Blender (bpy)."""
import bpy, bmesh, math
import numpy as np
from mathutils import Matrix, Vector

MATS = {  # color, metal, rugosidad
    'acero': ((.60, .61, .63), 1, .26), 'rectificado': ((.78, .79, .81), 1, .14), 'fundido': ((.28, .29, .31), .7, .55), 'negro': ((.025, .027, .03), .2, .45),
    'goma': ((.018, .018, .02), 0, .75), 'crema': ((.80, .75, .62), 0, .36), 'naranja': ((.83, .17, .03), 0, .35), 'gris': ((.22, .25, .28), 0, .42), 'claro': ((.62, .65, .67), 0, .4),
    'azul': ((.05, .17, .38), 0, .36), 'bronce': ((.72, .42, .17), 1, .28), 'cobre': ((.78, .32, .16), 1, .3), 'amarillo': ((.90, .58, .03), 0, .38), 'rojo': ((.62, .03, .02), 0, .35),
    'blanco': ((.86, .86, .84), 0, .4), 'papel': ((.86, .74, .50), 0, .8), 'verde': ((.05, .33, .16), 0, .4), 'vidrio': ((.75, .85, .88), 0, .05), 'aceite': ((.75, .36, .03), 0, .08), 'ceramica': ((.90, .88, .82), 0, .22),
}
def material(n):
    m = bpy.data.materials.get(n)
    if not m:
        m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c, me, ru = MATS[n]
        b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Metallic'].default_value = me; b.inputs['Roughness'].default_value = ru
    return m

EJES = {'x': Matrix(((1, 0, 0), (0, 1, 0), (0, 0, 1))), 'y': Matrix(((0, -1, 0), (1, 0, 0), (0, 0, 1))), 'z': Matrix(((0, 0, -1), (0, 1, 0), (1, 0, 0)))}
def marco(eje):
    """Matriz que lleva el eje local X al eje pedido ('x', '-z' o un vector)."""
    if isinstance(eje, str):
        m = EJES[eje[-1]].copy()
        return m @ Matrix(((-1, 0, 0), (0, -1, 0), (0, 0, 1))) if eje[0] == '-' else m
    return Vector(eje).normalized().to_track_quat('X', 'Z').to_matrix()

class Maquina:
    def __init__(s, id): s.id, s.piezas, s.orden = id, {}, []
    def pieza(s, n, sale=(0, 0, 0)): s.piezas[n] = dict(sale=sale, mallas=[]); s.orden.append(n); s.a = s.piezas[n]['mallas']; return s
    def malla(s, v, c, mat, suave=True): s.a.append((v, c, mat, suave)); return s

    def perfil(s, pts, p, eje, mat, seg=44, cerrado=False, arco=2 * math.pi):
        """Torno: pts = [(a lo largo del eje, radio)]."""
        M, p = marco(eje), Vector(p); V, C, n = [], [], len(pts); entero = abs(arco - 2 * math.pi) < 1e-6; vueltas = seg if entero else seg + 1
        for i in range(vueltas):
            a = arco * i / seg
            V += [p + M @ Vector((x, r * math.cos(a), r * math.sin(a))) for x, r in pts]
        for i in range(seg):
            j = (i + 1) % vueltas
            for k in range(n if cerrado else n - 1):
                l = (k + 1) % n; C.append((i * n + k, i * n + l, j * n + l, j * n + k))
        return s.malla(V, C, mat)
    def cil(s, p, eje, r, L, mat, b=None, seg=36):
        b = min(r, L) * .08 if b is None else b
        return s.perfil([(0, 1e-5), (0, r - b), (b, r), (L - b, r), (L, r - b), (L, 1e-5)], p, eje, mat, seg)
    def tubo(s, p, eje, R, r, L, mat, b=None, seg=44):
        b = min(R - r, L) * .1 if b is None else b
        return s.perfil([(0, r + b), (0, R - b), (b, R), (L - b, R), (L, R - b), (L, r + b), (L - b, r), (b, r)], p, eje, mat, seg, True)
    def caja(s, c, t, mat, b=.02, giro=None):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector((v.co.x * t[0], v.co.y * t[1], v.co.z * t[2]))
        b = min(b, min(t) * .45)
        if b > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=2, profile=.6, affect='EDGES')
        R = Matrix.Rotation(giro[1], 3, giro[0].upper()) if giro else Matrix.Identity(3); c = Vector(c)
        bm.verts.index_update(); V = [c + R @ v.co for v in bm.verts]; C = [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free()
        return s.malla(V, C, mat)
    def extr(s, pol, p, eje, L, mat, giro=0, pasos=1, hueco=None):
        """Estira un polígono (u, v) a lo largo del eje; con giro, lo retuerce. hueco = radio de un taladro central."""
        M, p, n = marco(eje), Vector(p), len(pol); V, C = [], []
        for i in range(pasos + 1):
            a, x = giro * i / pasos, L * i / pasos; co, se = math.cos(a), math.sin(a)
            V += [p + M @ Vector((x, u * co - v * se, u * se + v * co)) for u, v in pol]
        for i in range(pasos):
            C += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
        if hueco:
            for i, x in enumerate((0, L)):
                b = len(V); g = giro * i; 
                for u, v in pol:
                    a = math.atan2(v, u) + g; V.append(p + M @ Vector((x, hueco * math.cos(a), hueco * math.sin(a))))
                o = (pasos * n) if i else 0
                C += [(o + k, o + (k + 1) % n, b + (k + 1) % n, b + k) for k in range(n)]
            b = len(V) - 2 * n; C += [(b + k, b + (k + 1) % n, b + n + (k + 1) % n, b + n + k) for k in range(n)]
        else: C += [tuple(range(n)), tuple(range(pasos * n, pasos * n + n))]
        return s.malla(V, C, mat)
    def caño(s, pts, r, mat, seg=14, cerrado=False, fino=8):
        """Tubo que pasa por los puntos, con curvas suaves. r puede ser función de 0 a 1."""
        P = [Vector(q) for q in pts]; n = len(P); Q = []
        for i in range(n if cerrado else n - 1):
            a, b, c, d = (P[(i - 1) % n] if cerrado or i else P[0] * 2 - P[1]), P[i], P[(i + 1) % n], (P[(i + 2) % n] if cerrado or i + 2 < n else P[-1] * 2 - P[-2])
            for k in range(fino):
                t = k / fino; Q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        if not cerrado: Q.append(P[-1])
        m = len(Q); V, C = [], []; u = None
        for i, q in enumerate(Q):
            t = (Q[(i + 1) % m] - Q[i - 1]) if cerrado else Q[min(i + 1, m - 1)] - Q[max(i - 1, 0)]; t.normalize()
            u = (u - t * u.dot(t)).normalized() if u else t.orthogonal().normalized(); w = t.cross(u); R = r(i / (m - 1)) if callable(r) else r
            V += [q + u * R * math.cos(2 * math.pi * k / seg) + w * R * math.sin(2 * math.pi * k / seg) for k in range(seg)]
        for i in range(m if cerrado else m - 1):
            j = (i + 1) % m; C += [(i * seg + k, i * seg + (k + 1) % seg, j * seg + (k + 1) % seg, j * seg + k) for k in range(seg)]
        if not cerrado: C += [tuple(range(seg)), tuple(range((m - 1) * seg, m * seg))]
        return s.malla(V, C, mat)
    def bola(s, c, r, mat, n=12):
        return s.perfil([(-r * math.cos(math.pi * k / n), max(1e-5, r * math.sin(math.pi * k / n))) for k in range(n + 1)], c, 'x', mat, 16)

    # ---- piezas de catálogo
    def tornillo(s, p, eje, r, mat='acero'):
        h = [(r * math.cos(math.pi * k / 3), r * math.sin(math.pi * k / 3)) for k in range(6)]
        return s.extr(h, p, eje, r * .7, mat)
    def corona_tornillos(s, p, eje, R, r, n, mat='acero', a0=0):
        M = marco(eje)
        for k in range(n): a = a0 + 2 * math.pi * k / n; s.tornillo(Vector(p) + M @ Vector((0, R * math.cos(a), R * math.sin(a))), eje, r, mat)
        return s
    def engrane(s, p, eje, R, L, z, mat='acero', hueco=.05, giro=0, cubo=0):
        h = 2.1 * R / z; pol = []
        for k in range(z):
            for f, q in ((0, R - h * .55), (.22, R - h * .55), (.36, R + h * .45), (.64, R + h * .45), (.78, R - h * .55)): a = 2 * math.pi * (k + f) / z; pol.append((q * math.cos(a), q * math.sin(a)))
        s.extr(pol, p, eje, L, mat, giro, 6 if giro else 1, hueco)
        if cubo: s.tubo(Vector(p) + marco(eje) @ Vector((-L * .2, 0, 0)), eje, cubo, hueco, L * 1.4, mat)
        return s
    def rodamiento(s, p, eje, R, r, L, bolas=10, rodillos=False, jaula='bronce'):
        e = (R - r) * .27; m = (R + r) / 2; M = marco(eje); g = (R - r) * .25
        s.perfil([(0, R - e), (0, R - L * .06), (L * .06, R), (L * .94, R), (L, R - L * .06), (L, R - e), (L * .7, R - e), (L / 2, R - e * .7), (L * .3, R - e)], p, eje, 'rectificado', 48, True)
        s.perfil([(0, r + L * .05), (L * .05, r), (L * .95, r), (L, r + L * .05), (L, r + e), (L * .7, r + e), (L / 2, r + e * .7), (L * .3, r + e), (0, r + e)], p, eje, 'rectificado', 48, True)
        for k in range(bolas):
            a = 2 * math.pi * k / bolas; c = Vector(p) + M @ Vector((L / 2, m * math.cos(a), m * math.sin(a)))
            if rodillos: s.cil(c - M @ Vector((L * .36, 0, 0)), eje, g, L * .72, 'rectificado', seg=16)
            else: s.bola(c, g * 1.05, 'rectificado', 10)
        return s.tubo(Vector(p) + M @ Vector((L * .3, 0, 0)), eje, m + g * .45, m - g * .45, L * .4, jaula, 0)
    def motor(s, p, eje, R, L, mat='azul', patas=True, r=None, caja=True):
        """p = punta de la carcasa por el lado del eje; el cuerpo va hacia atrás."""
        M, p = marco(eje), Vector(p); en = lambda x, u=0, v=0: p + M @ Vector((x, u, v)); r = r or R * .17; pol = []
        for k in range(30):
            for f, q in ((0, .86), (.3, .86), (.38, 1), (.72, 1), (.8, .86)): a = 2 * math.pi * (k + f) / 30; pol.append((R * q * math.cos(a), R * q * math.sin(a)))
        s.extr(pol, en(-L * .80), eje, L * .68, mat)
        s.perfil([(-L * .13, 1e-5), (-L * .13, R * .98), (-L * .1, R), (-L * .05, R), (-L * .03, R * .93), (0, R * .5), (0, 1e-5)], p, eje, mat)
        s.perfil([(-L, 1e-5), (-L, R * .8), (-L * .97, R * .93), (-L * .80, R * .97), (-L * .78, R * .97), (-L * .78, 1e-5)], p, eje, 'gris')
        for k in range(4): s.perfil([(-L * 1.003, R * (.2 + k * .15)), (-L * 1.003, R * (.25 + k * .15))], p, eje, 'negro', 40)
        s.cil(en(-L * .02), eje, r, L * .22, 'acero'); s.corona_tornillos(en(-L * .03), eje, R * .78, R * .06, 4, a0=.78)
        if caja:
            c = en(-L * .42); up = Vector((0, 0, 1)) if abs((M @ Vector((1, 0, 0))).z) < .5 else Vector((0, -1, 0)); t = (None)
            d = M @ Vector((1, 0, 0)); tam = [max(abs(d[i]) * L * .3, R * .62) for i in range(3)]; i = max(range(3), key=lambda i: abs(up[i])); tam[i] = R * .34; s.caja(c + up * R * 1.1, tam, mat, .015)
        if patas:
            d = M @ Vector((1, 0, 0)); w = Vector((0, 0, 1)).cross(d)
            for x in (-L * .2, -L * .68):
                t = [abs(d[i]) * L * .12 + abs(w[i]) * R * 2.1 for i in range(3)]; t[2] = R * .12; c = en(x); c.z = p.z - R * 1.1; s.caja(c, t, mat, .01)
                t2 = [abs(d[i]) * L * .09 + abs(w[i]) * R * 1.3 for i in range(3)]; t2[2] = R * .4; c2 = c.copy(); c2.z += R * .2; s.caja(c2, t2, mat, .01)
        return s
    def brida(s, p, eje, R, r, L, mat, n=6):
        s.tubo(p, eje, R, r, L, mat); return s.corona_tornillos(Vector(p) + marco(eje) @ Vector((L, 0, 0)), eje, (R + r) / 2 * 1.04, (R - r) * .17, n)
    def polea(s, p, eje, R, L, n, mat='fundido', hueco=.04):
        pts = [(0, hueco), (0, R)]; a = L / n
        for k in range(n): pts += [(a * (k + .15), R), (a * (k + .32), R * .88), (a * (k + .68), R * .88), (a * (k + .85), R)]
        pts += [(L, R), (L, hueco)]
        return s.perfil(pts, p, eje, mat, 48, True)
    def correa(s, a, b, Ra, Rb, eje, L, mat='goma', g=.02):
        """Correa abierta entre dos poleas paralelas."""
        M = marco(eje); a, b = Vector(a), Vector(b); d = M.transposed() @ (b - a); t = math.atan2(d.z, d.y); D = math.hypot(d.y, d.z); f = math.acos((Ra - Rb) / D)
        def arco(R, c, i, j, n=20): return [(c[0] + R * math.cos(i + (j - i) * k / n), c[1] + R * math.sin(i + (j - i) * k / n)) for k in range(n + 1)]
        fu = lambda e: arco(Ra + e, (0, 0), t + f, t + 2 * math.pi - f) + arco(Rb + e, (d.y, d.z), t - f, t + f)
        o, i = fu(g / 2), fu(-g / 2); n = len(o); V = [a + M @ Vector((x, u, v)) for x, l in ((0, o), (0, i), (L, i), (L, o)) for u, v in l]
        return s.malla(V, [(q * n + k, q * n + (k + 1) % n, ((q + 1) % 4) * n + (k + 1) % n, ((q + 1) % 4) * n + k) for q in range(4) for k in range(n)], mat)
    def muelle(s, p, eje, R, r, L, v, mat='acero'):
        M = marco(eje); N = int(v * 14); return s.caño([Vector(p) + M @ Vector((L * k / N, R * math.cos(2 * math.pi * v * k / N), R * math.sin(2 * math.pi * v * k / N))) for k in range(N + 1)], r, mat, 8, fino=1)
    def manometro(s, p, eje, R):
        s.perfil([(0, 1e-5), (0, R * .95), (R * .1, R), (R * .5, R), (R * .55, R * .9), (R * .45, R * .86)], p, eje, 'negro'); M = marco(eje); en = lambda x, u, v: Vector(p) + M @ Vector((x, u, v))
        s.cil(en(R * .40, 0, 0), eje, R * .87, R * .06, 'blanco', 0)
        for k in range(9):
            a = math.radians(225 - k * 270 / 8); s.bola(en(R * .47, R * .7 * math.cos(a), R * .7 * math.sin(a)), R * .05, 'rojo' if k > 6 else 'negro', 5)
        s.caño([en(R * .49, -R * .15, -R * .1), en(R * .49, R * .5, R * .34)], R * .035, 'rojo', 6, fino=1); return s.cil(en(R * .5, 0, 0), eje, R * .1, R * .04, 'negro')

    def objetos(s):
        """Un objeto de Blender por pieza, con sus materiales."""
        fuera = {}
        for n in s.orden:
            bm = bmesh.new(); mats = []
            for V, C, mat, suave in s.piezas[n]['mallas']:
                if mat not in mats: mats.append(mat)
                vs = [bm.verts.new(v) for v in V]
                for c in C:
                    try: f = bm.faces.new([vs[i] for i in c])
                    except ValueError: continue
                    f.material_index = mats.index(mat); f.smooth = suave
            bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=2e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
            me = bpy.data.meshes.new(n); bm.to_mesh(me); bm.free()
            for m in mats: me.materials.append(material(m))
            me.set_sharp_from_angle(angle=math.radians(32)); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o); o['sale'] = list(s.piezas[n]['sale']); fuera[n] = o
        return fuera
