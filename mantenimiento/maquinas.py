"""Las ocho máquinas. Cada pieza lleva hacia dónde sale al despiezar (sale)."""
import math
from formas import Maquina
pi, cos, sen = math.pi, math.cos, math.sin
def circ(R, n, r0=0, a0=0): return [(R * cos(a0 + 2 * pi * k / n), R * sen(a0 + 2 * pi * k / n)) for k in range(n)]
def perfil_h(w, h, e): return [(-w/2, -h/2), (w/2, -h/2), (w/2, -h/2+e), (e/2, -h/2+e), (e/2, h/2-e), (w/2, h/2-e), (w/2, h/2), (-w/2, h/2), (-w/2, h/2-e), (-e/2, h/2-e), (-e/2, -h/2+e), (-w/2, -h/2+e)]

def bomba():
    m = Maquina('bomba'); z = .62
    m.pieza('bancada', (0, 0, -.35))
    for y in (-.3, .3): m.extr(perfil_h(.12, .14, .025), (-1.25, y, .07), 'x', 2.35, 'gris')
    for x in (-1.1, -.35, .25, .95): m.caja((x, 0, .07), (.1, .56, .11), 'gris')
    m.caja((-.72, 0, .17), (.8, .66, .04), 'gris'); m.caja((.33, 0, .2), (.34, .5, .1), 'gris')
    for x in (-1.15, 1.0):
        for y in (-.3, .3): m.tornillo((x, y, .14), 'z', .03)
    m.pieza('motor', (-.75, 0, 0)).motor((-.33, 0, z), 'x', .37, .86, 'naranja')
    m.pieza('acoplamiento', (-.45, 0, 0))
    m.perfil([(0, .05), (0, .1), (.06, .1), (.07, .17), (.11, .17), (.11, .05)], (-.24, 0, z), 'x', 'acero', cerrado=True)
    m.extr([((.155 if k % 2 else .115) * cos(pi * k / 8), (.155 if k % 2 else .115) * sen(pi * k / 8)) for k in range(16)], (-.13, 0, z), 'x', .05, 'rojo', hueco=.06)
    m.perfil([(0, .05), (0, .17), (.04, .17), (.05, .1), (.11, .1), (.11, .05)], (-.08, 0, z), 'x', 'acero', cerrado=True)
    m.pieza('rodamiento_trasero', (-.2, 0, .55)).rodamiento((.13, 0, z), 'x', .14, .055, .07, 9)
    m.pieza('rodamiento_delantero', (.1, 0, .55)).rodamiento((.43, 0, z), 'x', .14, .055, .07, 9)
    m.pieza('eje', (-.05, 0, .25)).perfil([(0, 1e-5), (0, .042), (.01, .047), (.15, .047), (.15, .055), (.24, .055), (.24, .07), (.47, .07), (.47, .055), (.62, .055), (.62, .046), (.92, .046), (.92, .034), (1.0, .034), (1.01, .028), (1.01, 1e-5)], (-.03, 0, z), 'x', 'rectificado')
    m.caja((.06, 0, z + .047), (.11, .022, .02), 'acero', .004)
    m.pieza('soporte', (0, 0, -.02))
    m.perfil([(0, .075), (0, .13), (.02, .18), (.1, .19), (.12, .17), (.34, .17), (.36, .19), (.44, .19), (.47, .24), (.5, .24), (.5, .143), (.0, .143)], (.08, 0, z), 'x', 'crema', cerrado=True)
    m.caja((.3, 0, .35), (.1, .14, .24), 'crema'); m.caja((.3, 0, .26), (.3, .42, .05), 'crema'); m.cil((.3, 0, z + .16), 'z', .035, .07, 'negro'); m.cil((.3, -.19, z), 'y', .04, .03, 'aceite')
    m.pieza('cierre_mecanico', (.28, 0, 0))
    m.tubo((.6, 0, z), 'x', .105, .05, .035, 'acero').tubo((.635, 0, z), 'x', .088, .05, .025, 'ceramica').tubo((.66, 0, z), 'x', .084, .05, .022, 'negro').muelle((.682, 0, z), 'x', .07, .009, .07, 4).tubo((.752, 0, z), 'x', .086, .05, .02, 'acero')
    m.pieza('junta', (.48, 0, 0)).tubo((.715, 0, z), 'x', .335, .29, .014, 'papel', 0, 64)
    m.pieza('impulsor', (.75, 0, 0))
    m.tubo((.79, 0, z), 'x', .245, .036, .022, 'bronce').tubo((.77, 0, z), 'x', .07, .036, .15, 'bronce')
    for k in range(7):
        pol = []
        for t in range(11): r = .07 + .17 * t / 10; a = 2 * pi * k / 7 - 1.25 * t / 10; pol.append((r * cos(a), r * sen(a)))
        m.extr(pol + [(u * .985 - v * .05, v * .985 + u * .05) for u, v in reversed(pol)], (.81, 0, z), 'x', .075, 'bronce')
    m.tornillo((.92, 0, z), 'x', .05)
    m.pieza('voluta', (1.25, 0, 0))
    m.tubo((.735, 0, z), 'x', .34, .28, .05, 'crema').corona_tornillos((.735, 0, z), '-x', .312, .02, 8)
    pts = [(.86, .285 * (1 + .012 * k) * cos(pi / 2 - .35 + 2 * pi * k / 22), z + .285 * (1 + .012 * k) * sen(pi / 2 - .35 + 2 * pi * k / 22)) for k in range(-1, 21)]
    m.caño(pts + [(.86, .33, z + .3), (.86, .33, z + .46)], lambda t: .07 + .055 * t, 'crema', 20, fino=4)
    m.perfil([(0, .28), (.0, .3), (.13, .3), (.17, .2), (.2, .13), (.36, .13), (.36, .1), (.19, .1), (.14, .18), (.1, .28)], (.78, 0, z), 'x', 'crema', cerrado=True)
    m.brida((1.12, 0, z), 'x', .2, .1, .035, 'crema').brida((.86, .33, z + .44), 'z', .19, .1, .035, 'crema'); m.caja((.86, 0, .24), (.14, .36, .18), 'crema')
    m.pieza('manometro', (1.25, 0, .5)).caño([(1.06, 0, z + .12), (1.06, 0, z + .24)], .014, 'acero').manometro((1.03, 0, z + .33), 'x', .095)
    return m

def cinta():
    m = Maquina('cinta'); z = .82; L = 2.6
    m.pieza('bastidor', (0, 0, -.5))
    for y in (-.4, .4): m.extr([(-.02, -.07), (.03, -.07), (.03, -.05), (0, -.05), (0, .05), (.03, .05), (.03, .07), (-.02, .07)], (-1.3, y, z - .02), 'x', L, 'crema')
    for x in (-1.0, .9):
        for y in (-.4, .4): m.caja((x, y, .38), (.07, .07, .68), 'crema', .01).cil((x, y, 0), 'z', .06, .04, 'negro')
        m.caja((x, 0, .25), (.05, .74, .05), 'crema', .01)
    m.pieza('tambor_motriz', (.35, 0, .3)).cil((1.2, -.33, z), 'y', .125, .66, 'goma', .01).cil((1.2, -.5, z), 'y', .035, 1.08, 'rectificado')
    for k in range(20): a = 2 * pi * k / 20; m.caja((1.2 + .125 * cos(a), 0, z + .125 * sen(a)), (.012, .6, .02), 'negro', .002, ('y', -a))
    m.pieza('tambor_reenvio', (-.55, 0, .3)).cil((-1.2, -.33, z), 'y', .11, .66, 'acero', .01).cil((-1.2, -.5, z), 'y', .03, 1.0, 'rectificado')
    m.pieza('rodillos', (0, 0, .28))
    for k in range(7): m.cil((-.9 + .3 * k, -.34, z + .068), 'y', .04, .68, 'rectificado', .006, 20).cil((-.9 + .3 * k, -.39, z + .068), 'y', .013, .78, 'acero', seg=12)
    m.pieza('banda', (0, 0, .85)).correa((-1.2, -.31, z), (1.2, -.31, z), .117, .132, 'y', .62, 'goma', .014)
    for k in range(3): m.caja((-.7 + .7 * k, -.02, z + .245), (.3, .36, .2), 'papel', .008).caja((-.7 + .7 * k, -.02, z + .346), (.302, .05, .003), 'bronce', 0)
    def soporte(x, y):
        m.caja((x, y, z - .1), (.3, .07, .035), 'azul', .01).tubo((x, y - .04, z), 'y', .088, .055, .08, 'azul').caja((x, y, z - .065), (.16, .06, .05), 'azul', .01).rodamiento((x, y - .03, z), 'y', .057, .033, .06, 9)
        for q in (-.11, .11): m.tornillo((x + q, y, z - .083), 'z', .018)
    m.pieza('soporte_rodamiento', (.45, -.55, 0)); soporte(1.2, -.47); 
    m.pieza('tensor', (-.75, -.35, 0))
    for y in (-.47, .47):
        m.caja((-1.2, y, z), (.16, .05, .15), 'gris', .01).cil((-1.42, y, z), 'x', .014, .36, 'acero', seg=12).tornillo((-1.44, y, z), 'x', .03).caja((-1.36, y, z), (.03, .07, .12), 'gris', .005)
    m.pieza('motorreductor', (.2, .8, 0))
    m.caja((1.2, .6, z), (.26, .2, .28), 'naranja', .03).tubo((1.2, .48, z), 'y', .11, .036, .03, 'acero').motor((1.08, .6, z), 'x', .125, .5, 'naranja', False)
    m.pieza('rascador', (.75, 0, -.25)).cil((1.36, -.42, z - .1), 'y', .018, .84, 'acero', seg=14).caja((1.325, 0, z - .085), (.02, .62, .09), 'rojo', .004, ('y', .55))
    for y in (-.41, .41): m.caja((1.31, y, z - .1), (.14, .012, .05), 'gris', .004)
    m.pieza('fotocelula', (0, -.55, .35)).caja((.35, -.47, z + .2), (.05, .045, .1), 'amarillo', .008).cil((.35, -.455, z + .22), 'y', .014, .012, 'rojo').caja((.35, -.48, z + .06), (.05, .008, .22), 'acero', .002).caño([(.35, -.47, z + .15), (.35, -.5, z + .05), (.3, -.5, z - .15), (.1, -.46, z - .2)], .008, 'negro', 8)
    m.pieza('parada', (-.5, -.55, .3)).caja((-.6, -.48, z + .02), (.1, .07, .12), 'amarillo', .012).cil((-.6, -.515, z + .03), '-y', .022, .03, 'negro').cil((-.6, -.54, z + .03), '-y', .04, .025, 'rojo', .01)
    return m

def compresor():
    m = Maquina('compresor')
    m.pieza('calderin', (0, 0, -.55)).perfil([(0, 1e-5), (.01, .12), (.05, .22), (.12, .28), (.18, .3), (1.92, .3), (1.98, .28), (2.05, .22), (2.09, .12), (2.1, 1e-5)], (-1.05, 0, .42), 'x', 'crema', 48)
    for x in (-.7, .7): m.caja((x, 0, .1), (.1, .5, .1), 'gris').caja((x, 0, .03), (.16, .62, .03), 'gris')
    m.caja((0, 0, .74), (1.9, .5, .04), 'gris'); m.tornillo((-.95, 0, .18), 'z', .03)
    m.pieza('motor', (-.55, 0, .25)).motor((-.5, -.12, 1.04), '-y', .25, .58, 'naranja')
    m.pieza('poleas', (0, -.38, 0)).polea((-.5, -.27, 1.04), 'y', .13, .1, 3, hueco=.04).polea((.12, -.27, 1.12), 'y', .1, .1, 3, hueco=.04)
    m.pieza('correas', (0, -.72, 0))
    for k in range(3): m.correa((-.5, -.262 + .0333 * k, 1.04), (.12, -.262 + .0333 * k, 1.12), .128, .098, 'y', .018, 'goma', .022)
    m.pieza('carcasa', (.12, .1, .55)) 
    m.extr([(-.13, -.13), (.13, -.13), (.16, -.08), (.16, .17), (.1, .2), (-.1, .2), (-.16, .17), (-.16, -.08)], (.12, -.1, 1.08), 'y', .46, 'azul').caja((.12, .1, .92), (.3, .4, .06), 'azul').cil((.12, .12, 1.26), 'z', .07, .06, 'azul')
    m.corona_tornillos((.12, -.1, 1.1), '-y', .12, .014, 8).cil((.12, -.26, 1.12), 'y', .036, .17, 'acero')
    def lob(n, R, h, q): return [((R + h * (cos(n * a) if q else abs(cos(n * a / 2)) * 1.6 - .9)) * cos(a), (R + h * (cos(n * a) if q else abs(cos(n * a / 2)) * 1.6 - .9)) * sen(a)) for a in [2 * pi * k / 72 for k in range(72)]]
    m.pieza('rotores', (.12, .1, 1.0)).extr(lob(4, .062, .022, True), (.06, -.04, 1.1), 'y', .36, 'rectificado', 4.6, 40).extr(lob(6, .058, .016, False), (.2, -.04, 1.1), 'y', .36, 'bronce', -3.1, 40)
    for x in (.06, .2): m.cil((x, -.1, 1.1), 'y', .024, .5, 'rectificado', seg=20)
    m.pieza('filtro_aire', (-.35, .1, .75)).cil((.12, .12, 1.32), 'z', .13, .03, 'negro')
    m.extr([((.135 if k % 2 else .112) * cos(pi * k / 40), (.135 if k % 2 else .112) * sen(pi * k / 40)) for k in range(80)], (.12, .12, 1.35), 'z', .2, 'papel', hueco=.07).cil((.12, .12, 1.55), 'z', .14, .03, 'negro')
    m.pieza('separador', (.35, 0, .45)).cil((.5, .05, .78), 'z', .125, .44, 'claro').cil((.5, .05, 1.22), 'z', .14, .035, 'gris').corona_tornillos((.5, .05, 1.255), 'z', .115, .014, 8).caño([(.3, .05, 1.12), (.36, .05, 1.12), (.4, .05, 1.1)], .03, 'acero')
    m.pieza('filtro_aceite', (.45, -.55, .1)).cil((.5, -.18, .8), 'z', .06, .18, 'blanco', .012).tubo((.5, -.18, .97), 'z', .052, .03, .03, 'negro')
    for k in range(12): a = 2 * pi * k / 12; m.caja((.5 + .06 * cos(a), -.18 + .06 * sen(a), .82), (.006, .012, .04), 'claro', .001, ('z', a))
    m.pieza('radiador', (.85, 0, .1)).caja((.86, 0, 1.06), (.03, .54, .56), 'gris', .006)
    for k in range(15): m.caja((.89, 0, .82 + .034 * k), (.05, .5, .01), 'acero', 0)
    for y in (-.26, .26): m.caja((.89, y, 1.06), (.08, .05, .56), 'claro', .012)
    m.pieza('ventilador', (.6, 0, .1)).cil((.76, 0, 1.06), 'x', .05, .07, 'negro').tubo((.75, 0, 1.06), 'x', .25, .237, .08, 'negro')
    for k in range(6):
        a = 2 * pi * k / 6; m.extr([(u * cos(a) - v * sen(a), u * sen(a) + v * cos(a)) for u, v in ((.045, -.03), (.14, -.075), (.228, -.06), (.232, .05), (.14, .05), (.045, .03))], (.78, 0, 1.06), 'x', .01, 'amarillo')
    m.pieza('valvula_seguridad', (-.55, -.1, .35)).cil((-.95, 0, .7), 'z', .022, .07, 'bronce').extr(circ(.036, 6), (-.95, 0, .77), 'z', .035, 'bronce').cil((-.95, 0, .805), 'z', .028, .09, 'bronce').tubo((-.95, 0, .905), 'z', .022, .01, .006, 'acero').caño([(-.95, 0, .89), (-.95, 0, .93)], .006, 'acero').caño([(-.98, 0, .945), (-.95, 0, .965), (-.92, 0, .945), (-.95, 0, .925)], .005, 'acero', 8, True)
    m.pieza('manometro', (-.35, -.45, .25)).caño([(-.78, -.2, .7), (-.78, -.25, .78), (-.78, -.25, .84)], .012, 'bronce').manometro((-.78, -.25, .9), '-y', .075)
    return m

def cnc():
    m = Maquina('cnc')
    m.pieza('bancada', (0, 0, -.3)).caja((0, 0, .22), (1.7, 1.0, .4), 'crema', .04).caja((0, .42, 1.0), (.62, .34, 1.3), 'crema', .03).caja((0, .03, .46), (.5, .9, .1), 'crema', .02)
    for x in (-.7, .7):
        for y in (-.38, .38): m.cil((x, y, 0), 'z', .07, .05, 'negro')
    m.pieza('mesa', (-.15, -.65, .05)).caja((0, -.12, .63), (1.3, .42, .07), 'acero', .008)
    for y in (-.24, -.12, 0): m.caja((0, y, .667), (1.3, .022, .006), 'negro', 0)
    m.caja((-.0, -.12, .74), (.34, .24, .14), 'rectificado', .006).caja((.0, -.12, .815), (.16, .1, .02), 'rectificado', .004)
    m.pieza('guias', (-.95, -.3, .25))
    for y in (-.28, .04):
        m.extr([(-.025, 0), (.025, 0), (.025, .018), (.016, .028), (.025, .038), (.025, .05), (-.025, .05), (-.025, .038), (-.016, .028), (-.025, .018)], (-.62, y, .51), 'x', 1.24, 'rectificado') 
        for x in (-.35, .35): m.caja((x, y, .565), (.15, .09, .055), 'acero', .008).caja((x - .08, y, .565), (.012, .088, .05), 'verde', .003).caja((x + .08, y, .565), (.012, .088, .05), 'verde', .003)
    m.pieza('husillo_bolas', (-.95, -.6, -.05)); n = 26
    m.extr([((.026 + .004 * cos(a)) * cos(a), (.026 + .004 * cos(a)) * sen(a)) for a in [2 * pi * k / 20 for k in range(20)]], (-.6, -.12, .555), 'x', 1.12, 'rectificado', 2 * pi * n, n * 10)
    m.cil((-.7, -.12, .555), 'x', .018, 1.34, 'rectificado').tubo((-.07, -.12, .555), 'x', .05, .032, .15, 'acero').tubo((.05, -.12, .555), 'x', .075, .032, .025, 'acero')
    for x in (-.66, .6): m.caja((x, -.12, .555), (.05, .15, .08), 'fundido', .006)
    m.pieza('servomotor', (.7, -.3, .0)).cil((.66, -.12, .555), 'x', .04, .05, 'acero').caja((.79, -.12, .555), (.16, .15, .15), 'negro', .012).caja((.71, -.12, .555), (.02, .16, .16), 'acero', .004).caja((.9, -.12, .555), (.07, .13, .13), 'negro', .01).cil((.8, -.15, .625), 'z', .02, .05, 'negro').cil((.9, -.1, .615), 'z', .016, .045, 'negro')
    m.pieza('cabezal', (.05, .05, .42)).caja((0, .05, 1.33), (.36, .5, .52), 'crema', .03).caja((0, -.2, 1.3), (.24, .03, .3), 'naranja', .01).tubo((0, -.05, 1.0), 'z', .115, .075, .1, 'acero').motor((0, .02, 1.58), '-z', .15, .36, 'naranja', False, caja=False)
    m.pieza('husillo', (.55, -.25, .2)).perfil([(0, .035), (0, .062), (.03, .066), (.03, .05), (.16, .05), (.16, .046), (.32, .046), (.32, .04), (.46, .04), (.46, .016), (.1, .016), (.1, .02)], (0, -.05, .96), 'z', 'rectificado', cerrado=True)
    m.pieza('rodamientos_husillo', (.85, -.25, .2))
    for q in (0, .034): m.rodamiento((0, -.05, 1.0 + q), 'z', .075, .05, .032, 16, jaula='papel')
    m.rodamiento((0, -.05, 1.29), 'z', .068, .046, .03, 16, jaula='papel')
    m.pieza('portaherramientas', (-.5, -.35, .15)).perfil([(0, .012), (0, .032), (.05, .034), (.06, .05), (.068, .05), (.074, .043), (.08, .05), (.088, .05), (.09, .034), (.17, .019), (.19, .012), (.21, .014), (.215, 1e-5)], (0, -.05, .885), 'z', 'acero')
    m.pieza('fresa', (-.5, -.35, -.02))
    m.extr([((.0195 if k % 3 == 0 else .013) * cos(2 * pi * k / 12), (.0195 if k % 3 == 0 else .013) * sen(2 * pi * k / 12)) for k in range(12)], (0, -.05, .828), 'z', .055, 'bronce', -2.2, 16).cil((0, -.05, .88), 'z', .0165, .05, 'rectificado')
    m.pieza('refrigerante', (.5, -.55, .15)).caño([(.16, -.1, 1.14), (.2, -.16, 1.05), (.17, -.14, .95), (.08, -.08, .87)], .014, 'azul', 12).perfil([(0, .014), (.05, .006)], (.085, -.085, .875), (-.75, .25, -.5), 'naranja', 14)
    m.pieza('bomba_refrigerante', (.55, -.2, .05)).caja((1.02, .2, .16), (.3, .5, .3), 'claro', .02).cil((1.02, .25, .31), 'z', .075, .05, 'acero').cil((1.02, .25, .36), 'z', .065, .17, 'azul').cil((1.02, .25, .53), 'z', .06, .03, 'negro').caño([(1.02, .15, .34), (1.02, .1, .42), (.96, .2, .8), (.6, .4, 1.25), (.19, .2, 1.25)], .014, 'negro', 10)
    return m

def prensa():
    m = Maquina('prensa')
    m.pieza('bastidor', (0, .1, -.35)).caja((0, 0, .2), (1.2, .72, .4), 'crema', .03).caja((0, 0, 1.75), (1.2, .72, .36), 'crema', .03)
    for x in (-.5, .5):
        for y in (-.26, .26): m.cil((x, y, .38), 'z', .05, 1.22, 'rectificado').extr(circ(.085, 6), (x, y, 1.93), 'z', .06, 'acero')
    m.caja((0, 0, .44), (.7, .6, .08), 'acero', .01)
    m.pieza('cilindro', (0, 0, .75)).tubo((0, 0, 1.5), 'z', .19, .13, .62, 'naranja').cil((0, 0, 2.12), 'z', .21, .06, 'naranja').corona_tornillos((0, 0, 2.18), 'z', .17, .022, 8).tubo((0, 0, 1.47), 'z', .22, .1, .05, 'naranja').cil((.18, 0, 1.97), 'x', .03, .05, 'acero').cil((.18, 0, 1.96), 'x', .038, .03, 'acero')
    m.pieza('vastago', (0, 0, .28)).cil((0, 0, 1.06), 'z', .098, .62, 'rectificado').cil((0, 0, 1.68), 'z', .128, .12, 'acero')
    for z in (1.70, 1.75): m.tubo((0, 0, z), 'z', .1305, .12, .022, 'negro')
    m.pieza('junta_vastago', (.55, -.35, .1)); [m.tubo((0, 0, 1.475 + .03 * k), 'z', .128 - .003 * k, .099, .024, c, .006) for k, c in enumerate(('azul', 'negro', 'azul'))]
    m.pieza('carro', (0, 0, .03)).caja((0, 0, 1.0), (1.2, .68, .14), 'naranja', .02)
    for x in (-.5, .5):
        for y in (-.26, .26): m.tubo((x, y, .88), 'z', .08, .051, .26, 'bronce')
    m.caja((0, 0, .9), (.36, .32, .08), 'acero', .01)
    m.pieza('central', (.65, 0, -.3)).caja((1.05, 0, .28), (.58, .66, .46), 'gris', .03).cil((1.25, -.22, .5), 'z', .04, .05, 'negro').caja((.9, -.335, .3), (.05, .012, .24), 'vidrio', .004).caja((.9, -.338, .24), (.03, .012, .11), 'aceite', .002)
    m.pieza('motor', (.75, .25, .15)).motor((1.1, .14, .7), 'x', .15, .4, 'naranja')
    m.pieza('bomba_hidraulica', (1.05, .1, .1)).cil((1.15, .14, .7), 'x', .09, .03, 'fundido').caja((1.24, .14, .7), (.14, .15, .17), 'fundido', .02).cil((1.3, .14, .7), 'x', .05, .03, 'fundido')
    m.pieza('valvula', (.5, -.55, .45)).caja((1.0, -.17, .58), (.26, .15, .12), 'acero', .008).caja((1.0, -.17, .69), (.15, .11, .1), 'fundido', .01)
    for s, x in ((1, 1.075), (-1, .925)): m.cil((x, -.17, .69), 'x' if s > 0 else '-x', .042, .12, 'negro').caja((x + s * .06, -.17, .745), (.045, .05, .03), 'claro', .005)
    m.pieza('manguera', (.3, -.5, .75)).caño([(.91, -.17, .74), (.88, -.17, .9), (.76, -.16, 1.3), (.62, -.08, 1.85), (.4, 0, 1.98), (.25, 0, 1.97)], .026, 'goma', 14).cil((.24, 0, 1.97), 'x', .034, .07, 'acero').cil((.912, -.17, .73), (-.1, 0, 1), .034, .08, 'acero')
    m.pieza('filtro', (1.0, -.45, .1)).cil((1.24, -.2, .51), 'z', .07, .04, 'fundido').cil((1.24, -.2, .55), 'z', .058, .2, 'blanco', .012).cil((1.24, -.2, .75), 'z', .025, .02, 'rojo')
    m.pieza('acumulador', (.55, .5, .55)).perfil([(0, 1e-5), (0, .025), (.05, .03), (.08, .065), (.12, .085), (.34, .085), (.4, .06), (.43, .025), (.46, .02), (.46, 1e-5)], (.84, .27, .5), 'z', 'azul')
    m.pieza('barrera', (-.25, -.65, .1))
    for x in (-.66, .66): m.caja((x, -.42, .95), (.06, .06, .9), 'amarillo', .008).caja((x - .031 * (1 if x > 0 else -1), -.42, .95), (.004, .03, .82), 'negro', 0)
    return m

def robot():
    m = Maquina('robot')
    def rot(p, a, c=(0, 0)): x, z = p; return (c[0] + x * cos(a) + z * sen(a), c[1] - x * sen(a) + z * cos(a))
    m.pieza('base', (0, 0, -.45)).caja((0, 0, .03), (.62, .62, .06), 'gris', .015).perfil([(0, 1e-5), (0, .25), (.06, .24), (.16, .19), (.24, .19), (.24, 1e-5)], (0, 0, .05), 'z', 'naranja')
    for a in range(4): m.tornillo((.25 * (1 if a % 2 else -1), .25 * (1 if a > 1 else -1), .06), 'z', .03)
    m.caja((-.24, 0, .15), (.12, .16, .12), 'gris', .015)
    def reductora(p, eje, R):
        m.tubo(p, eje, R, R * .8, R * .55, 'acero').perfil([(.0, R * .2), (.0, R * .78), (R * .6, R * .78), (R * .6, R * .2)], p, eje, 'rectificado', cerrado=True); m.corona_tornillos([p[i] + (R * .6 if 'xyz'[i] == eje else 0) for i in range(3)], eje, R * .55, R * .07, 8); m.corona_tornillos([p[i] + (R * .55 if 'xyz'[i] == eje else 0) for i in range(3)], eje, R * .9, R * .05, 16)
        m.engrane([p[i] + (R * .3 if 'xyz'[i] == eje else 0) for i in range(3)], eje, R * .18, R * .5, 12, 'bronce', R * .06)
    m.pieza('reductora_base', (-.7, 0, -.1)); reductora((0, 0, .3), 'z', .17)
    m.pieza('torreta', (0, 0, .1)).cil((0, 0, .4), 'z', .22, .14, 'naranja', .02).caja((.06, .0, .6), (.32, .2, .26), 'naranja', .04).cil((.1, -.13, .68), 'y', .15, .26, 'naranja', .02)
    m.pieza('servomotor', (-.55, .35, .25)).caja((-.13, .05, .66), (.13, .13, .24), 'negro', .012).caja((-.13, .05, .53), (.14, .14, .02), 'acero', .003).caja((-.13, .05, .81), (.11, .11, .05), 'negro', .01).cil((-.19, .05, .72), '-x', .02, .05, 'negro').cil((-.13, .05, .46), 'z', .018, .07, 'acero')
    a1 = .28; A = (.1, .68); B = rot((0, .78), a1, A); m.pieza('reductora_hombro', (.35, -.75, 0)); reductora((A[0], -.24, A[1]), 'y', .14)
    m.pieza('brazo', (.05, 0, .32)); pol = [rot(p, a1, A) for p in ((-.13, -.05), (-.07, -.13), (.07, -.13), (.13, -.05), (.1, .35), (.1, .8), (.05, .88), (-.05, .88), (-.1, .8), (-.1, .35))]
    V = [(x, y, z) for y in (-.27, -.15) for x, z in pol]; n = len(pol); m.malla(V, [tuple(range(n)), tuple(range(n, 2 * n))] + [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)], 'naranja').cil((A[0], -.29, A[1]), 'y', .1, .03, 'gris').cil((B[0], -.29, B[1]), 'y', .07, .03, 'gris')
    a2 = 1.72; C = rot((0, .72), a2, B); u = (sen(a2), 0, cos(a2))
    m.pieza('antebrazo', (.25, 0, .6)).cil((B[0], -.15, B[1]), 'y', .125, .27, 'naranja', .02).perfil([(-.14, 1e-5), (-.14, .09), (-.1, .1), (.08, .1), (.2, .08), (.6, .062), (.6, 1e-5)], (B[0], 0, B[1]), u, 'naranja')
    m.pieza('muneca', (.6, 0, .55)).perfil([(0, 1e-5), (0, .058), (.03, .062), (.1, .055), (.1, 1e-5)], [B[0] + u[0] * .62, 0, B[1] + u[2] * .62], u, 'gris').cil((C[0] + .01, -.06, C[1]), 'y', .06, .12, 'naranja').cil((C[0] + .03, 0, C[1] - .11), 'z', .045, .08, 'gris').cil((C[0] + .03, 0, C[1] - .125), 'z', .05, .016, 'acero')
    x, z = C[0] + .03, C[1] - .125
    m.pieza('pinza', (.75, 0, .25)).caja((x, 0, z - .045), (.2, .09, .08), 'negro', .01).caja((x, 0, z - .09), (.19, .05, .014), 'acero', .002)
    for s in (-1, 1): m.caja((x + s * .06, 0, z - .11), (.035, .06, .03), 'acero', .004).caja((x + s * .052, 0, z - .18), (.018, .045, .13), 'acero', .004).caja((x + s * .041, 0, z - .21), (.008, .04, .05), 'rojo', .002)
    m.pieza('mazo_cables', (-.1, .5, .6)).caño([(-.3, .0, .18), (-.38, .08, .4), (-.28, .2, .8), (-.02, .2, 1.1), (B[0] - .1, .16, B[1] + .1), (B[0] + .12, .12, B[1] + .15), (B[0] + .4, .07, B[1] + .05), (C[0] - .05, .06, C[1] + .06), (x, .06, z - .01)], .028, 'negro', 12)
    for q in ((-.27, .2, .82), (B[0] + .14, .12, B[1] + .15)): m.tubo([q[0] - .02, q[1], q[2]], 'x', .043, .03, .04, 'gris')
    m.pieza('bateria', (-.7, -.35, .0)).cil((-.3, -.05, .19), 'y', .022, .1, 'verde').cil((-.3, .05, .19), 'y', .009, .008, 'acero').caja((-.3, 0, .163), (.06, .14, .012), 'negro', .003).caño([(-.3, .055, .19), (-.3, .09, .2), (-.27, .1, .17)], .004, 'rojo', 6)
    return m

def reductor():
    m = Maquina('reductor'); z = .6; xa, xb = -.38, .3
    sil = lambda g: [(-.72 - g, 0), (.86 + g, 0), (.86 + g, .2), (.74 + g, .39 + g), (.48, .54 + g), (.1, .54 + g), (-.3, .34 + g), (-.56 - g, .26 + g), (-.72 - g, .12)]
    def casco(y0, y1, signo, mat):
        o, i = sil(0), [(u * .93 + .0, max(0, v - .045)) for u, v in sil(0)]; n = len(o)
        V = [(u, y, z + signo * v) for y, l in ((y0, o), (y1, o), (y1 - .035, i), (y0 + .035, i)) for u, v in l]
        j = lambda k: (k + 1) % n      # k = 0 es el lado abierto, el que mira a la otra mitad
        C = [(k, j(k), n + j(k), n + k) for k in range(1, n)] + [(3 * n + k, 3 * n + j(k), 2 * n + j(k), 2 * n + k) for k in range(1, n)] + [tuple(range(q * n, q * n + n)) for q in range(4)]
        m.malla(V, C, mat)
    m.pieza('carcasa', (0, 0, -.5)); casco(-.34, .34, -1, 'azul'); m.caja((.07, 0, .06), (1.6, .74, .06), 'azul', .012)
    for y in (-.37, .37): m.caja((.07, y, z - .02), (1.7, .09, .04), 'azul', .006)
    for x in (-.77, .9): m.caja((x, 0, z - .02), (.1, .796, .036), 'azul', .006)
    m.pieza('tapa', (0, 0, 1.3)); casco(-.34, .34, 1, 'azul')
    for y in (-.37, .37): m.caja((.07, y, z + .02), (1.7, .09, .04), 'azul', .006)
    for x in (-.77, .9): m.caja((x, 0, z + .02), (.1, .796, .036), 'azul', .006)
    for x in (-.7, -.05, .05, .7):
        for y in (-.38, .38): m.tornillo((x, y, z + .04), 'z', .026)
    m.caja((.28, 0, z + .54), (.3, .3, .03), 'gris', .006); m.cil((.28, 0, z + .55), 'z', .035, .05, 'negro')
    for x in (-.45, .6): m.tubo((x, -.02, z + (.34 if x < 0 else .44)), 'y', .06, .03, .04, 'azul')
    m.pieza('pinon', (-.35, 0, .3)).engrane((xa, -.13, z), 'y', .165, .26, 15, 'rectificado', .05, .32)
    m.pieza('corona', (.3, 0, .45)).engrane((xb, -.125, z), 'y', .485, .25, 46, 'acero', .09, -.105, .15)
    for k in range(6): a = pi * k / 3; [m.cil((xb + .3 * cos(a), y, z + .3 * sen(a)), e, .07, .004, 'negro', 0) for y, e in ((-.126, '-y'), (.126, 'y'))]
    m.pieza('eje_entrada', (-.35, -.75, .3)).perfil([(0, 1e-5), (0, .036), (.01, .042), (.28, .042), (.28, .05), (.9, .05), (.9, 1e-5)], (xa, -.72, z), 'y', 'rectificado').caja((xa, -.6, z + .042), (.024, .16, .02), 'acero', .004)
    m.pieza('eje_salida', (.3, .8, .45)).perfil([(0, 1e-5), (0, .075), (.25, .075), (.25, .09), (.5, .09), (.5, .075), (.76, .075), (.76, .065), (1.08, .065), (1.09, .058), (1.09, 1e-5)], (xb, -.37, z), 'y', 'rectificado').caja((xb, .55, z + .065), (.036, .24, .026), 'acero', .005)
    m.pieza('rodamientos_entrada', (-.35, -.42, .3)).rodamiento((xa, -.37, z), 'y', .115, .05, .06, 10)
    m.rodamiento((xa, .29, z), 'y', .115, .05, .06, 10)
    m.pieza('rodamientos_salida', (.3, .45, .45)).rodamiento((xb, .28, z), 'y', .165, .075, .085, 13, True)
    m.rodamiento((xb, -.37, z), 'y', .165, .075, .085, 13, True)
    m.pieza('retenes', (-.35, -.95, .0))
    for x, y, e, R, r in ((xa, -.41, '-y', .1, .045), (xb, .41, 'y', .145, .069)): m.tubo((x, y, z), e, R, r + .018, .035, 'negro', .006).tubo((x, y + (-.005 if e == '-y' else .005), z), e, r + .02, r, .02, 'rojo', .005)
    m.pieza('tapas_cojinete', (-.05, -1.15, 0))
    for x, R, r in ((xa, .17, .1), (xb, .22, .0)):
        m.tubo((x, -.385, z), '-y', R, max(r, .02), .035, 'claro').corona_tornillos((x, -.42, z), '-y', R * .83, .018, 6)
        if not r: m.cil((x, -.385, z), '-y', .1, .045, 'claro')
    m.pieza('visor', (.95, -.35, -.2)).extr(circ(.06, 6), (.74, -.345, .33), '-y', .03, 'bronce').cil((.74, -.37, .33), '-y', .045, .012, 'aceite').tubo((.74, -.375, .33), '-y', .052, .042, .014, 'bronce')
    return m

def ventilador():
    m = Maquina('ventilador'); cx, cz = .55, .98
    m.pieza('bancada', (0, 0, -.4))
    for y in (-.05, .62): m.extr(perfil_h(.1, .12, .02), (-1.1, y, .2), 'x', 1.85, 'gris')
    for x in (-1.0, -.3, .7): m.caja((x, .285, .2), (.08, .58, .1), 'gris', .008)
    m.caja((-.68, .28, .28), (.66, .6, .03), 'gris', .006)
    for y in (.02, .5): m.caja((cx, y, .56), (.2, .09, .6), 'gris', .01)
    m.pieza('antivibratorios', (0, 0, -.75))
    for x in (-.95, .65):
        for y in (-.05, .62): m.cil((x, y, .0), 'z', .07, .02, 'acero').perfil([(0, 1e-5), (0, .05), (.05, .062), (.1, .05), (.1, 1e-5)], (x, y, .02), 'z', 'goma').cil((x, y, .12), 'z', .07, .02, 'acero')
    m.pieza('motor', (-.55, .2, .2)).motor((-.68, .5, .58), 'y', .24, .52, 'naranja')
    m.pieza('polea_motor', (-.45, .75, .1)).polea((-.68, .6, .58), 'y', .11, .11, 3, hueco=.04)
    m.pieza('polea_rodete', (.15, .75, .1)).polea((cx, .6, cz), 'y', .2, .11, 3, hueco=.05)
    for k in range(5): a = 2 * pi * k / 5; m.cil((cx + .12 * cos(a), .711, cz + .12 * sen(a)), 'y', .03, .003, 'negro', 0)
    m.pieza('correas', (-.1, 1.15, .1))
    for k in range(3): m.correa((-.68, .608 + .0367 * k, .58), (cx, .608 + .0367 * k, cz), .109, .199, 'y', .02, 'goma', .022)
    m.pieza('eje', (.1, .3, .62)).perfil([(0, 1e-5), (0, .035), (.01, .04), (.3, .04), (.3, .05), (1.0, .05), (1.0, .042), (1.13, .042), (1.14, .036), (1.14, 1e-5)], (cx, -.42, cz), 'y', 'rectificado')
    m.pieza('soportes_rodamiento', (.75, .3, .1))
    for y in (.02, .5):
        m.tubo((cx, y - .045, cz), 'y', .11, .078, .09, 'azul').caja((cx, y, cz - .1), (.34, .08, .04), 'azul', .01).caja((cx, y, cz - .07), (.2, .07, .05), 'azul', .01).rodamiento((cx, y - .035, cz), 'y', .08, .05, .07, 10).tornillo((cx, y, cz + .108), 'z', .012)
        for q in (-.13, .13): m.tornillo((cx + q, y, cz - .08), 'z', .02)
    m.pieza('rodete', (0, -.55, 0)).tubo((cx, -.1, cz), '-y', .36, .04, .014, 'claro').tubo((cx, -.08, cz), '-y', .09, .04, .12, 'acero').perfil([(0, .36), (.0, .3), (.05, .23), (.06, .23), (.012, .305), (.012, .36)], (cx, -.3, cz), '-y', 'claro', 48, True)
    for k in range(10):
        pol = []
        for t in range(8): r = .17 + .19 * t / 7; a = 2 * pi * k / 10 + .75 * t / 7; pol.append((r * cos(a), r * sen(a)))
        m.extr(pol + [(u * .988 - v * .03, v * .988 + u * .03) for u, v in reversed(pol)], (cx, -.11, cz), '-y', .19, 'claro')
    m.pieza('carcasa', (0, -1.05, 0)); n, a0 = 60, math.radians(112); Y0, Y1, H = -.38, -.055, .68
    # voluta de chapa: canto en espiral, dos costados y la boca hacia arriba
    con = [(cx + H / math.tan(a0), cz + H)] + [(cx + (.39 + .23 * k / n) * cos(a0 - (a0 + pi) * k / n), cz + (.39 + .23 * k / n) * sen(a0 - (a0 + pi) * k / n)) for k in range(n + 1)] + [(cx - .62, cz + H)]; N = len(con)
    m.malla([(cx + (x - cx) * e, y, cz + (q - cz) * e) for e in (1, 1.025) for y in (Y0, Y1) for x, q in con], [(o + k, o + k + 1, o + N + k + 1, o + N + k) for o in (0, 2 * N) for k in range(N - 1)], 'crema')
    for y, R in ((Y0, .235), (Y1 - .014, .1)):
        an = [math.atan2(q - cz, x - cx) for x, q in con]; V = [(x, y + d, q) for d in (0, .014) for x, q in con] + [(cx + R * cos(a), y + d, cz + R * sen(a)) for d in (0, .014) for a in an]
        m.malla(V, [(q * N + k, q * N + (k + 1) % N, (q + 2) * N + (k + 1) % N, (q + 2) * N + k) for q in (0, 1) for k in range(N)], 'crema')
    m.tubo((cx, Y0 + .005, cz), '-y', .27, .235, .05, 'crema').corona_tornillos((cx, Y0 - .045, cz), '-y', .254, .012, 12)
    xi, xd = cx - .62, cx + H / math.tan(a0)
    for y in (Y0 - .02, Y1 + .02): m.caja(((xi + xd) / 2, y, cz + H), (xd - xi + .12, .05, .03), 'crema', .004)
    for x in (xi - .03, xd + .03): m.caja((x, (Y0 + Y1) / 2, cz + H), (.05, Y1 - Y0 + .08, .03), 'crema', .004)
    return m

TODAS = [bomba, cinta, compresor, cnc, prensa, robot, reductor, ventilador]
