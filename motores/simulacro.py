"""Motores INVENTADOS con el formato de C-MAPSS, solo para probar que el programa funciona.

    python3 motores/simulacro.py CARPETA

Ninguna cifra que salga de aquí vale para la página.
"""
import sys
from pathlib import Path

import numpy as np

REG1 = [(0.0, 0.0, 100.0)]
REG6 = [(0, 0, 100), (10, .25, 100), (20, .7, 100), (25, .62, 60), (35, .84, 100), (42, .84, 100)]


def escribe(carpeta, n, regs, motores, az):
    base = az.uniform(20, 2000, (len(regs), 21))
    signo = az.choice([-1, 1], 21)
    fijos = {0, 4, 15, 17, 18}

    def vida(i, corta):
        T = int(az.integers(130, 330))
        t = np.arange(1, T + 1)
        d = np.exp((t - T) / 35.0)
        r = az.integers(0, len(regs), T)
        x = base[r] * (1 + np.where([j in fijos for j in range(21)], 0, .004) * (signo * d[:, None] * 3 + az.normal(0, 1, (T, 21))))
        f = np.column_stack([np.full(T, i), t, np.array(regs)[r] + az.normal(0, [.001, .0002, 0], (T, 3)), x])
        c = int(az.integers(31, T)) if corta else T
        return f[:c], T - c

    for que in ("train", "test"):
        v = [vida(i, que == "test") for i in range(1, motores + 1)]
        np.savetxt(carpeta / f"{que}_{n}.txt", np.vstack([a for a, _ in v]), fmt=["%d", "%d"] + ["%.4f"] * 24)
    np.savetxt(carpeta / f"RUL_{n}.txt", [b for _, b in v], fmt="%d")


if __name__ == "__main__":
    c = Path(sys.argv[1])
    c.mkdir(parents=True, exist_ok=True)
    az = np.random.default_rng(1)
    for n, r in (("FD001", REG1), ("FD002", REG6), ("FD003", REG1), ("FD004", REG6)):
        escribe(c, n, r, 30, az)
