"""Las dos formas de vigilar un rodamiento que se comparan en la página."""
import numpy as np
GOLPES = dict(exterior=236.4, interior=296.9, rodillo=279.8)
CANALES = {1: [(0, 1), (2, 3), (4, 5), (6, 7)], 2: [(0,), (1,), (2,), (3,)], 3: [(0,), (1,), (2,), (3,)]}
ROTO = {1: {3: 'interior', 4: 'rodillo'}, 2: {1: 'exterior'}, 3: {3: 'exterior'}}
FS_AUDIO = 20480
SEGUIDOS = 6          # lecturas seguidas por encima del listón para dar la alarma: una hora
SANO = (12, 48)       # horas de marcha con las que se aprende cómo suena cada rodamiento sano

def suaviza(v, n=SEGUIDOS):
    """Mínimo de las últimas n lecturas: solo sube si todas suben."""
    m = np.stack([np.r_[np.full(i, v[0]), v[:len(v) - i]] for i in range(n)])
    return m.min(0)

def golpe(E, f0):
    """Altura media de los tres primeros armónicos del defecto en el espectro de la envolvente."""
    return sum(E[:, int(round(f0 * h * .985)):int(round(f0 * h * 1.015)) + 1].max(1) for h in (1, 2, 3)) / 3

def series(z, k):
    h = z[f'h{k}']; vale = z[f'rms{k}'].min(1) > .01   # las últimas lecturas del ensayo 2 están vacías
    horas = np.r_[0, np.cumsum(np.minimum(np.diff(h), 1200))] / 3600   # sin contar las paradas
    b = (horas >= SANO[0]) & (horas < SANO[1])
    sal = []
    for cs in CANALES[k]:
        nivel = np.max([z[f'rms{k}'][:, c] / np.median(z[f'rms{k}'][b, c]) for c in cs], 0)
        g = {n: np.max([golpe(z[f'env{k}'][:, c], f) / np.median(golpe(z[f'env{k}'][b, c], f)) for c in cs], 0) for n, f in GOLPES.items()}
        sal.append(dict(nivel=nivel[vale], **{n: v[vale] for n, v in g.items()}))
    return horas[vale], sal
