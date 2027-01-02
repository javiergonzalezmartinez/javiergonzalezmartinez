"""Cuánto está gastada una fresa sin sacarla de la máquina. Datos: NASA / UC Berkeley, mill.mat.
Cada juego de plaquitas se predice con un modelo que no ha visto ese juego.
Uso: python3 2-fresas.py mill.mat SALIDA.json
"""
import sys, json
import numpy as np, scipy.io
from sklearn.ensemble import ExtraTreesRegressor
from sklearn.linear_model import RidgeCV
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline

SEN = ['smcAC', 'vib_table', 'vib_spindle', 'AE_table', 'AE_spindle']   # smcDC no: se sale de escala a partir de media vida
m = scipy.io.loadmat(sys.argv[1], struct_as_record=False, squeeze_me=True)['mill']
filas = []
for r in m:
    f = []
    for s in SEN:
        v = np.asarray(getattr(r, s), float)
        v = v[int(len(v) * .35):int(len(v) * .7)]      # solo el tramo en que la fresa corta de lleno
        f += [np.sqrt((v ** 2).mean()), v.std()]
    filas.append(dict(caso=int(r.case), pasada=int(r.run), min=float(r.time), vb=float(r.VB), prof=float(r.DOC), av=float(r.feed), mat=int(r.material), x=f))
# lecturas vacías: el juego 12 empieza con una pasada con todos los sensores a cero
mal = np.array([f['x'][0] < .1 for f in filas]); print('lecturas rotas', [(filas[i]['caso'], filas[i]['pasada']) for i in np.where(mal)[0]])
filas = [f for f, b in zip(filas, mal) if not b]
# lo que se puede saber en el taller: los minutos de corte, las condiciones y cuánto ha subido la corriente del husillo desde la primera pasada del mismo juego
casos = sorted({f['caso'] for f in filas})
for c in casos:
    g = [f for f in filas if f['caso'] == c]; b = np.array(g[0]['x'])
    for f in g:
        x = np.array(f['x']); f['sube'] = ri = x[0] / b[0] - 1
        ac, t = f['mat'] - 1, f['min']
        f['minutos'] = [t]
        f['reloj'] = [t, f['prof'], f['av'], ac, t * ac, t * f['prof'], t * f['av']]
        f['corriente'] = [ri, ri * ac, t, t * ac, ac, f['prof'], f['av']]
        f['todos'] = np.r_[x, x / b, f['reloj']]
ok = [f for f in filas if np.isfinite(f['vb'])]
usa = [c for c in casos if sum(f['caso'] == c for f in ok) > 2]
lineal = lambda: make_pipeline(StandardScaler(), RidgeCV(np.logspace(-1, 3, 15)))
arboles = lambda: ExtraTreesRegressor(400, min_samples_leaf=2, max_features=.5, random_state=0, n_jobs=4)
FORMAS = dict(minutos=lineal, reloj=lineal, corriente=lineal, todos=arboles)
error = {}
for nom, crea in FORMAS.items():
    for c in usa:
        tr = [f for f in ok if f['caso'] != c]; te = [f for f in filas if f['caso'] == c]
        for f, p in zip(te, crea().fit([f[nom] for f in tr], [f['vb'] for f in tr]).predict([f[nom] for f in te])): f['p_' + nom] = max(0., float(p))
    error[nom] = round(float(np.mean([abs(f['p_' + nom] - f['vb']) for f in ok if f['caso'] in usa])), 3)
print(sum(f['caso'] in usa for f in ok), 'medidas,', len(usa), 'juegos; error medio en mm:', error)
json.dump(dict(error=error, medidas=sum(f['caso'] in usa for f in ok), juegos=[dict(caso=c, prof=g[0]['prof'], av=g[0]['av'], acero=g[0]['mat'] == 2,
    min=[f['min'] for f in g], vb=[f['vb'] if np.isfinite(f['vb']) else None for f in g], sube=[round(f['sube'], 3) for f in g],
    **{n: [round(f['p_' + n], 3) for f in g] for n in FORMAS}) for c in usa for g in [[f for f in filas if f['caso'] == c]]]), open(sys.argv[2], 'w'))
