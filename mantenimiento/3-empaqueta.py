"""Junta lo que enseña la página: docs/mantenimiento/datos.js y los sonidos.
Uso: python3 3-empaqueta.py DATOS ims.npz fresas.json
"""
import sys, glob, os, json, base64, subprocess
import numpy as np, pandas as pd, imageio_ffmpeg
from scipy.signal import butter, sosfiltfilt
from reglas import *

datos, npz, fresas = sys.argv[1:4]
sal = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs', 'mantenimiento'); os.makedirs(sal + '/sonido', exist_ok=True)
z = np.load(npz); LISTON = 2
b64 = lambda a: base64.b64encode(a.tobytes()).decode()

def primera(v, l): return int(np.argmax(v > l)) if (v > l).any() else None
S = {k: series(z, k) for k in (1, 2, 3)}
# ¿aguanta el listón si se elige sin mirar el ensayo que se examina? El más bajo que no da ninguna alarma en la primera mitad de los otros dos
mitad = {k: max(suaviza(np.max([s[n] for n in GOLPES], 0))[:len(h) // 2].max() for s in ss) for k, (h, ss) in S.items()}
ciego = {k: round(float(np.ceil(max(v for j, v in mitad.items() if j != k) * 20 + .01) / 20), 2) for k in mitad}
ensayos = []
for k, (h, ss) in S.items():
    fin = h[-1]; g = [suaviza(np.max([s[n] for n in GOLPES], 0)) for s in ss]; r = [suaviza(s['nivel']) for s in ss]
    a0 = min(i for i in (primera(v, LISTON) for v in g) if i is not None)
    corte = max(0, h[a0] - .05 * fin)
    ts = np.unique(np.r_[np.linspace(0, corte, 21)[:-1], np.linspace(corte, fin, 50)])
    idx = np.unique(np.searchsorted(h, ts).clip(0, len(h) - 1))
    graf = np.unique(np.searchsorted(h, np.unique(np.r_[np.linspace(0, corte, 130), np.linspace(corte, fin, 170)])).clip(0, len(h) - 1))
    vale = np.where(z[f'rms{k}'].min(1) > .01)[0]
    coj = []
    for i, cs in enumerate(CANALES[k]):
        c = cs[0] if k > 1 or i != 3 else cs[0]
        E = z[f'env{k}'][vale][:, c, :800].reshape(len(vale), 400, 2).max(2)
        E = np.stack([np.median(E[max(0, j - 2):j + 3], 0) for j in idx])            # mediana de cinco lecturas: menos ruido
        Q = np.clip(np.sqrt(E / .2) * 255, 0, 255).astype(np.uint8)                    # raíz, para que se vea lo pequeño
        coj.append(dict(n=i + 1, roto=ROTO[k].get(i + 1), golpe=[round(float(v), 2) for v in g[i][graf]], nivel=[round(float(v), 2) for v in r[i][graf]],
            aviso={n: (None if (p := primera(v, l)) is None else round(float(fin - h[p]), 1)) for n, v, l in (('golpe', g[i], LISTON), ('nivel', r[i], LISTON), ('ciego', g[i], ciego[k]))},
            e=b64(Q)))
    ensayos.append(dict(id=k, horas=round(float(fin), 1), lecturas=len(h), liston_ciego=ciego[k], t=[round(float(v), 1) for v in h[graf]], te=[round(float(v), 1) for v in h[idx]], cojinetes=coj))
    print('ensayo', k, round(fin, 1), 'h; listón ciego', ciego[k], [(c['n'], c['roto'], c['aviso']) for c in coj])

    # sonidos: cuatro momentos del rodamiento que acabó roto, con el mismo volumen relativo
    fs = np.array(sorted(f for f in glob.glob(f"{datos}/{['', 't1st', 't2nd', 't3rd'][k]}/**/2*", recursive=True) if os.path.isfile(f)))[vale]
    for n in ROTO[k]:
        i, c = n - 1, CANALES[k][n - 1][0]; p = primera(g[i], LISTON)
        mom = [int(np.searchsorted(h, 24)), p, (p + len(h)) // 2, len(h) - 6]; xs = []
        for j in mom:
            x = pd.read_csv(fs[j], sep='\t', header=None, dtype=np.float32).to_numpy()[:, c]; xs.append(sosfiltfilt(butter(2, 300, 'high', fs=FS_AUDIO, output='sos'), x - x.mean()))
        tope = np.percentile(np.abs(xs[-1]), 99.9)
        for q, x in enumerate(xs):
            # compresión suave para que lo sano se oiga algo y lo roto no reviente el altavoz
            y = np.sign(x) * (np.abs(x) / tope) ** .75; m = 600; u = np.linspace(0, 1, m)
            bucle = y[:-m].copy(); bucle[:m] = y[:m] * u + y[-m:] * (1 - u); y = np.tile(bucle, 3); y[:400] *= np.linspace(0, 1, 400); y[-2000:] *= np.linspace(1, 0, 2000)
            f = f'{sal}/sonido/e{k}-c{n}-{q}.mp3'
            subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(FS_AUDIO), '-ac', '1', '-i', '-', '-ar', '22050', '-b:a', '48k', f], input=(np.clip(y * .9, -1, 1) * 32000).astype('<i2').tobytes(), check=True)
        coj[i]['oye'] = [round(float(h[j]), 1) for j in mom]
d = dict(liston=LISTON, golpes=GOLPES, ensayos=ensayos, fresas=json.load(open(fresas)))
t = json.dumps(d, separators=(',', ':'))
open(sal + '/datos.js', 'w').write('// Lo genera mantenimiento/3-empaqueta.py con datos de la NASA (IMS Bearings y Milling). No se edita a mano.\n(function(D){if(typeof module!=="undefined")module.exports=D;else window.DATOS=D})(' + t + ');\n')
print('datos.js', len(t) // 1024, 'KB')
