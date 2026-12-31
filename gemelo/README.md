# Gemelo de una fábrica

Una planta ficticia de piezas de automoción que funciona sola en el navegador: prensa con seis troqueles, cuatro celdas de soldadura, cataforesis, tres líneas de montaje y expedición.

| Carpeta | Qué hay |
|:--|:--|
| `motor/` | La simulación, sin pantalla. Por sucesos, con azar repetible: misma semilla y mismos cambios dan el mismo resultado. |
| `escena/` | La nave en 3D, con three.js. |
| `ui/` | Paneles, visita guiada, comparador y sonido. `fuentes.js` tiene las cifras reales con su enlace y la lista de supuestos. |

La web sirve un solo fichero, `docs/gemelo-digital/index.html`, que sale de aquí. Después de cambiar algo:

```
npm install --no-save three@0.188.0 esbuild@0.28.2
node gemelo/construye.mjs
node --test tests/gemelo.test.js
```

## Lo que no es

No está conectada a ninguna máquina. Los precios, los nombres, los costes fijos y la demanda son inventados. Lo que mejoran las acciones de las reuniones también es un supuesto, así que lo que «valen» las reuniones aquí depende de él.
