"""Entrena el modelo de «¿Cuándo va a fallar este motor?» y escribe los datos de la página.

    python3 motores/entrenar.py CARPETA_DE_DATOS docs/cuando-falla-el-motor/datos.js

CARPETA_DE_DATOS tiene los archivos de C-MAPSS de la NASA: train_FD001.txt, test_FD001.txt,
RUL_FD001.txt y los mismos de FD002, FD003 y FD004.

Dos medidas que no se mezclan:
- El examen: los motores test_*, que el modelo no ve nunca al entrenar ni al ajustar el margen.
- Las vidas completas: los motores train_* con validación cruzada por motor. Cada motor lo
  predice un modelo que no lo ha visto. De aquí salen el juego y la cuenta del dinero.
"""
import base64
import json
import sys
from pathlib import Path

import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge

FLOTAS = ["FD001", "FD002", "FD003", "FD004"]
SENSORES = [f"s{i}" for i in range(1, 22)]
COLUMNAS = ["motor", "vuelo", "a1", "a2", "a3"] + SENSORES
TOPE = 125  # Lo habitual con estos datos: con mucha vida por delante no hay señal de desgaste.
PLIEGUES = 5
CUANTILES = [0.1, 0.5, 0.9]
JUGABLES = 12
CADA = 10  # La explicación se guarda uno de cada diez vuelos, contando desde el último.
EXPLICA = 8


def lee(ruta):
    d = pd.read_csv(ruta, sep=r"\s+", header=None)
    if d.shape[1] != 26:
        raise ValueError(f"{ruta}: esperaba 26 columnas y hay {d.shape[1]}")
    d.columns = COLUMNAS
    return d


def regimen(d):
    """Altitud, velocidad y potencia redondeadas: uno o seis regímenes de vuelo."""
    return d.a1.round(0).astype(int).astype(str) + "/" + d.a2.round(1).abs().astype(str) + "/" + d.a3.round(0).astype(int).astype(str)


class Normaliza:
    """Quita a cada sensor lo que se debe al régimen de vuelo. Solo aprende de lo que se le da."""

    def __init__(self, d):
        g = d[SENSORES].groupby(regimen(d))
        self.media, self.des = g.mean(), g.std()
        # Un sensor que no se mueve en ningún régimen no dice nada.
        self.utiles = [s for s in SENSORES if (self.des[s] > 1e-4 * self.media[s].abs().clip(lower=1e-6)).all()]

    def __call__(self, d):
        r = regimen(d)
        faltan = set(r) - set(self.media.index)
        if faltan:
            raise ValueError(f"Regímenes de vuelo no vistos al entrenar: {faltan}")
        u = self.utiles
        z = (d[u].to_numpy() - self.media.loc[r, u].to_numpy()) / self.des.loc[r, u].to_numpy()
        return pd.DataFrame(z, columns=u, index=d.index)


def rasgos(d, z):
    """Lo que ve el modelo en cada vuelo: solo ese vuelo y los anteriores del mismo motor."""
    g = z.groupby(d.motor)
    junta = lambda q: q.reset_index(level=0, drop=True).sort_index()
    m5 = junta(g.rolling(5, min_periods=1).mean())
    m20 = junta(g.rolling(20, min_periods=1).mean())
    m40 = junta(g.rolling(40, min_periods=1).mean())
    v20 = junta(g.rolling(20, min_periods=2).std()).fillna(0)
    # Cómo era el motor al empezar: media de sus primeros vuelos, hasta 15, sin mirar adelante.
    inicio = junta(z.where(d.vuelo <= 15).groupby(d.motor).expanding().mean())
    x = pd.concat([m5.add_suffix("_m5"), m20.add_suffix("_m20"), (m5 - m20).add_suffix("_d20"),
                   (m20 - m40).add_suffix("_d40"), (m20 - inicio).add_suffix("_ini"), v20.add_suffix("_v20")], axis=1)
    x["vuelo"] = d.vuelo
    return x


def quedan(d):
    return d.groupby("motor").vuelo.transform("max") - d.vuelo


def ajusta(x, y):
    p = dict(objective="quantile", n_estimators=400, learning_rate=0.03, num_leaves=24, min_child_samples=80,
             # Más de la mitad de los vuelos valen justo el tope. Si se empieza en la mediana, todos tiran igual,
             # no hay corte que mejore nada y el modelo se queda en «125 siempre». Por eso se empieza en cero.
             boost_from_average=False, subsample=0.7, subsample_freq=1, colsample_bytree=0.4, reg_lambda=5, verbose=-1, n_jobs=4, random_state=7)
    modelos = [lgb.LGBMRegressor(alpha=q, **p).fit(x, y) for q in CUANTILES]
    for q, m in zip(CUANTILES, modelos):
        if m.booster_.num_trees() < p["n_estimators"] or np.ptp(m.predict(x)) < TOPE / 2:
            raise RuntimeError(f"El modelo del cuantil {q} no ha aprendido nada")
    return modelos


def predice(modelos, x):
    return np.sort(np.column_stack([m.predict(x) for m in modelos]), axis=1).clip(0, TOPE)


def margen(p, y):
    """Cuánto hay que ensanchar la banda para que dentro caiga el 80 % (conformal)."""
    return float(np.quantile(np.maximum(p[:, 0] - y, y - p[:, 2]), 0.8))


def ensancha(p, m):
    q = p.copy()
    q[:, 0] -= m
    q[:, 2] += m
    q[:, 0] = np.minimum(q[:, 0], q[:, 1])
    q[:, 2] = np.maximum(q[:, 2], q[:, 1])
    return q.clip(0, TOPE)


def notas(pred, real):
    e = pred - np.minimum(real, TOPE)
    return dict(rmse=float(np.sqrt(np.mean(e**2))), mae=float(np.mean(np.abs(e))),
                rmse_sin_tope=float(np.sqrt(np.mean((pred - real) ** 2))),
                nasa=float(np.sum(np.where(e < 0, np.exp(-e / 13) - 1, np.exp(e / 10) - 1))))


def b64(a, tipo):
    i = np.iinfo(tipo)
    return base64.b64encode(np.rint(a).clip(i.min, i.max).astype(tipo).tobytes()).decode()


def flota(carpeta, n):
    tr, te = lee(carpeta / f"train_{n}.txt"), lee(carpeta / f"test_{n}.txt")
    real = np.loadtxt(carpeta / f"RUL_{n}.txt").ravel()
    ids = tr.motor.unique()
    assert len(real) == te.motor.nunique(), "El examen y sus soluciones no cuadran"
    y = quedan(tr).clip(upper=TOPE).to_numpy()
    vidas = tr.groupby("motor").vuelo.max()

    # Vidas completas: cada motor lo predice un modelo que no lo ha visto.
    pliegue = pd.Series(np.random.default_rng(7).permutation(len(ids)) % PLIEGUES, index=ids)
    suyo = tr.motor.map(pliegue).to_numpy()
    fuera = np.zeros((len(tr), 3))
    porque, bases = {}, []
    falta = (tr.motor.map(vidas) - tr.vuelo).to_numpy()
    for k in range(PLIEGUES):
        a, b = tr[suyo != k], tr[suyo == k]
        norma = Normaliza(a)
        modelos, xb = ajusta(rasgos(a, norma(a)), y[suyo != k]), rasgos(b, norma(b))
        fuera[suyo == k] = predice(modelos, xb)
        # Por qué lo dice: cuántos vuelos suma o quita cada sensor (SHAP) al caso normal.
        ver = falta[suyo == k] % CADA == 0
        c = modelos[1].booster_.predict(xb[ver], pred_contrib=True)
        bases.append(float(c[0, -1]))
        c = pd.DataFrame(c[:, :-1], columns=xb.columns, index=xb.index[ver]).T.groupby(lambda q: q.split("_")[0]).sum().T
        porque.update({i: t for i, t in c.groupby(b.motor[ver])})
    m = margen(fuera, y)
    banda = ensancha(fuera, m)

    # El examen: se entrena con todas las vidas completas y se predice el último vuelo conocido.
    norma = Normaliza(tr)
    z = norma(tr)
    x = rasgos(tr, z)
    modelos = ajusta(x, y)
    ultimo = te.groupby("motor").vuelo.idxmax().to_numpy()
    zt = norma(te)
    p = ensancha(predice(modelos, rasgos(te, zt).loc[ultimo]), m)
    tope = np.minimum(real, TOPE)

    # Dos rivales sencillos, para saber si la IA aporta algo.
    edad = (vidas.mean() - te.vuelo.loc[ultimo].to_numpy()).clip(0, TOPE)
    recta = Ridge(1.0).fit(z, y).predict(zt.loc[ultimo]).clip(0, TOPE)

    peso = pd.Series(modelos[1].booster_.feature_importance("gain"), index=x.columns)
    peso = (peso.groupby(lambda c: c.split("_")[0]).sum() / peso.sum()).sort_values(ascending=False)
    ver = [s for s in peso.index if s != "vuelo"][:4]
    explica = list(peso.index[:EXPLICA])

    # Para el juego, motores de vida repartida: del que menos dura al que más.
    orden = vidas.sort_values().index.to_numpy()
    jug = set(orden[np.linspace(0, len(orden) - 1, min(JUGABLES, len(orden))).round().astype(int)])
    suave = rasgos(tr, z)[[f"{s}_m5" for s in ver]].to_numpy()
    motores = []
    for i in ids:
        q = (tr.motor == i).to_numpy()
        e = dict(id=int(i), vida=int(vidas[i]), pliegue=int(pliegue[i]), p=b64(banda[q].T.ravel(), np.uint8))
        c = porque[i]
        e["c"] = b64(np.column_stack([c[explica], c.drop(columns=explica).sum(axis=1)]).ravel(), np.int8)
        if i in jug:
            e["s"] = b64(suave[q].T.ravel() * 20, np.int8)
        motores.append(e)
    examen = notas(p[:, 1], real)
    examen.update(cobertura=float(np.mean((tope >= p[:, 0]) & (tope <= p[:, 2]))), ancho=float(np.mean(p[:, 2] - p[:, 0])),
                  edad=notas(edad, real), recta=notas(recta, real))
    return dict(id=n, regimenes=int(regimen(tr).nunique()), vuelos=len(tr), margen=m, rmse_vidas=notas(fuera[:, 1], y)['rmse'], sensores=ver, explica=explica, bases=bases, pesos={k: float(v) for k, v in peso.items()},
                motores=motores, examen=examen,
                casos=[[int(i), *[int(round(v)) for v in f], int(r)] for i, f, r in zip(te.motor.unique(), p, real)])


def main(carpeta, salida):
    fl = []
    for n in FLOTAS:
        f = flota(Path(carpeta), n)
        fl.append(f)
        e = f["examen"]
        print(f"{n}: {len(f['motores'])} vidas, {len(f['casos'])} de examen | RMSE {e['rmse']:.2f}, vidas {f['rmse_vidas']:.2f} (edad {e['edad']['rmse']:.2f}, recta {e['recta']['rmse']:.2f}) "
              f"| NASA {e['nasa']:.0f} | dentro de la banda {e['cobertura']:.0%} | sensores {f['sensores']}", flush=True)
    d = json.dumps(dict(tope=TOPE, flotas=fl), separators=(",", ":"), ensure_ascii=False)
    d = json.dumps(json.loads(d, parse_float=lambda v: round(float(v), 4)), separators=(",", ":"), ensure_ascii=False)
    Path(salida).write_text("// Lo genera motores/entrenar.py. No se edita a mano.\n(function(r){const D=" + d +
                            ";if(typeof module==='object')module.exports=D;else r.DATOS=D})(this);\n")


if __name__ == "__main__":
    main(*sys.argv[1:3])
