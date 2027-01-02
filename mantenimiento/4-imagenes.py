"""Saca las fotos de las máquinas y de cada pieza, y los modelos 3D para la web.
Uso: python3 4-imagenes.py fotos|modelos|prueba SALIDA [máquina,...] [hilos]
"""
import sys, os, math, json
import bpy
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import maquinas, formas

def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def estudio(hilos):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.use_adaptive_sampling = True
    s.render.threads_mode = 'FIXED'; s.render.threads = hilos; s.render.film_transparent = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = -.55
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']
    g = nt.nodes.new('ShaderNodeTexGradient'); t = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, math.pi / 2, 0); r = nt.nodes.new('ShaderNodeValToRGB')
    mp.inputs['Location'].default_value = (.5, 0, 0); nt.links.new(t.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], g.inputs[0]); nt.links.new(g.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], bg.inputs[0])
    r.color_ramp.elements[0].color = (.16, .17, .18, 1); r.color_ramp.elements[1].color = (.85, .9, 1, 1); bg.inputs[1].default_value = .55
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam; cam.data.lens = 70
    return cam
def foco(pos, hacia, tam, w, color=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = w; l.size = tam; l.color = color; o = bpy.data.objects.new('l', l); bpy.context.scene.collection.objects.link(o); o.location = pos; o.rotation_euler = (Vector(hacia) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); return o
def caja(obs):
    p = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]; lo = Vector([min(q[i] for q in p) for i in range(3)]); hi = Vector([max(q[i] for q in p) for i in range(3)]); return lo, hi
def encuadra(cam, obs, az, el, aspecto, aire=1.06):
    """Aleja la cámara lo justo para que quepan todos los vértices."""
    bpy.context.view_layer.update(); d = Vector((math.cos(el) * math.sin(az), -math.cos(el) * math.cos(az), math.sin(el))); q = (-d).to_track_quat('-Z', 'Y'); M = q.to_matrix().transposed()
    vs = [M @ (o.matrix_world @ v.co) for o in obs for v in list(o.data.vertices)[::3]]; f = math.tan(cam.data.angle_x / 2) / aire; g = f / aspecto if aspecto > 1 else f / 1 * 1
    if aspecto < 1: f, g = f * aspecto, f
    a = max(v.x + v.z * f for v in vs); b = min(v.x - v.z * f for v in vs); c = max(v.y + v.z * g for v in vs); e = min(v.y - v.z * g for v in vs)
    dist = max((a - b) / 2 / f, (c - e) / 2 / g); cx, cy = (a + b) / 2, (c + e) / 2; cam.location = M.transposed() @ Vector((cx, cy, dist)); cam.rotation_euler = q.to_euler(); cam.data.clip_start = .005; cam.data.clip_end = 100
def luces(lo, hi, az):
    c = (lo + hi) / 2; t = (hi - lo).length; L = []
    for a, e, d, s, w, col in ((az - .9, .9, 1.5, .9, 62, (1, .96, .9)), (az + 1.0, .35, 1.6, .8, 20, (.85, .92, 1)), (az + 2.6, .7, 1.4, .7, 50, (1, 1, 1)), (az, 1.45, 1.5, 1.2, 30, (1, 1, 1))):
        p = c + Vector((math.cos(e) * math.sin(a), -math.cos(e) * math.cos(a), math.sin(e))) * t * d; L.append(foco(p, c, t * s, w * t * t))
    return L
def foto(cam, obs, todos, ruta, az, el, w, h, muestras, suelo=True):
    for o in todos: o.hide_render = o not in obs
    bpy.context.view_layer.update(); lo, hi = caja(obs); L = luces(lo, hi, az); s = bpy.context.scene; P = None
    if suelo:
        me = bpy.data.meshes.new('s'); t = (hi - lo).length * 4; me.from_pydata([(lo.x - t, lo.y - t, lo.z - .001), (hi.x + t, lo.y - t, lo.z - .001), (hi.x + t, hi.y + t, lo.z - .001), (lo.x - t, hi.y + t, lo.z - .001)], [], [(0, 1, 2, 3)]); P = bpy.data.objects.new('s', me); s.collection.objects.link(P); P.is_shadow_catcher = True
    s.render.resolution_x, s.render.resolution_y = w, h; s.cycles.samples = muestras; cam.data.sensor_fit = 'HORIZONTAL' if w >= h else 'VERTICAL'; encuadra(cam, obs, az, el, w / h)
    s.render.image_settings.file_format = 'WEBP'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.quality = 86; s.render.filepath = ruta; bpy.ops.render.render(write_still=True)
    for o in L + ([P] if P else []): bpy.data.objects.remove(o)

VISTA = dict(bomba=(.62, .38), cinta=(.6, .42), compresor=(.5, .32), cnc=(.55, .3), prensa=(.6, .26), robot=(.35, .22), reductor=(-.55, .42), ventilador=(2.55, .34))
if __name__ == '__main__':
    que, sal = sys.argv[1:3]; cuales = sys.argv[3].split(',') if len(sys.argv) > 3 and sys.argv[3] else None; hilos = int(sys.argv[4]) if len(sys.argv) > 4 else 4; os.makedirs(sal, exist_ok=True)
    for f in maquinas.TODAS:
        if cuales and f.__name__ not in cuales: continue
        limpia(); cam = estudio(hilos); m = f(); obs = m.objetos(); az, el = VISTA[m.id]; T = list(obs.values())
        if que == 'modelos':
            bpy.data.objects.remove(cam); bpy.ops.export_scene.gltf(filepath=f'{sal}/{m.id}.glb', export_extras=True, export_apply=True, export_yup=True); print(m.id, sum(len(o.data.polygons) for o in T), 'caras', os.path.getsize(f'{sal}/{m.id}.glb') // 1024, 'KB'); continue
        r, q = (.45, 20) if que == 'prueba' else (1, 44)
        foto(cam, T, T, f'{sal}/{m.id}.webp', az, el, int(1100 * r), int(825 * r), q)
        for o in T: o.location = Vector(o['sale'])
        foto(cam, T, T, f'{sal}/{m.id}-despiece.webp', az, el, int(1400 * r), int(1050 * r), q, suelo=False)
        if que == 'prueba': continue
        for n, o in obs.items(): o.location = (0, 0, 0); foto(cam, [o], T, f'{sal}/{m.id}-{n}.webp', az, el + .08, 480, 400, 36)
