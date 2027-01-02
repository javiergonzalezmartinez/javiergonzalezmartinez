"""Resume cada registro de un segundo de los rodamientos de la NASA (IMS, Universidad de Cincinnati).
Uso: python3 1-vibracion.py CARPETA_DE_DATOS SALIDA.npz   (carpeta con t1st, t2nd y t3rd descomprimidos)
"""
import sys, glob, os
from datetime import datetime
from multiprocessing import Pool
import numpy as np, pandas as pd
from scipy.fft import rfft, fft, ifft

N = 20480
FS = 20480  # con 20.000 Hz, el pico del defecto cae un 2 % por debajo de donde dice la geometría
# Rexnord ZA-2115 a 2.000 vueltas por minuto: 16 rodillos, paso 2,815", rodillo 0,331", 15,17 grados
n, D, d, ang, fr = 16, 2.815, .331, np.deg2rad(15.17), 2000 / 60
c = d / D * np.cos(ang)
GOLPES = dict(exterior=n / 2 * fr * (1 - c), interior=n / 2 * fr * (1 + c), rodillo=D / d * fr * (1 - c * c), jaula=fr / 2 * (1 - c))

def uno(ruta):
    x = pd.read_csv(ruta, sep='\t', header=None, dtype=np.float32, engine='c').to_numpy().T
    x = x - x.mean(1, keepdims=True)
    rms = np.sqrt((x ** 2).mean(1))
    kur = (x ** 4).mean(1) / (x ** 2).mean(1) ** 2
    X = fft(x, axis=1)
    f = np.fft.fftfreq(N, 1 / FS)
    banda = (f > 2000) & (f < 9500)          # solo frecuencias positivas: sale la señal analítica
    env = np.abs(ifft(2 * X * banda, axis=1))
    alta = np.sqrt((env ** 2).mean(1) / 2)   # energía en alta frecuencia
    E = np.abs(rfft(env - env.mean(1, keepdims=True), axis=1))[:, :1000] * 2 / N
    return rms, kur, alta, np.abs(x).max(1), E.astype(np.float32)

if __name__ == '__main__':
    base, sal = sys.argv[1:3]
    out = {}
    with Pool(4) as p:
        for k, t in enumerate(('t1st', 't2nd', 't3rd'), 1):
            fs = sorted(f for f in glob.glob(f'{base}/{t}/**/2*', recursive=True) if os.path.isfile(f))
            r = p.map(uno, fs, chunksize=16)
            out[f'h{k}'] = np.array([datetime.strptime(os.path.basename(f), '%Y.%m.%d.%H.%M.%S').timestamp() for f in fs])
            for i, nom in enumerate(('rms', 'kur', 'alta', 'pico', 'env')):
                out[f'{nom}{k}'] = np.stack([q[i] for q in r])
            print(t, len(fs), flush=True)
    np.savez(sal, **out)
    print({k: round(v, 1) for k, v in GOLPES.items()})
