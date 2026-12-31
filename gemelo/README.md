# Gemelo de una fábrica

Una planta ficticia de piezas de automoción que funciona sola en el navegador: prensa con seis troqueles, cuatro celdas de soldadura, cataforesis y tres líneas de montaje. Alrededor, un almacén de materia prima, otro de producto terminado, seis muelles, garita y báscula.

| Carpeta | Qué hay |
|:--|:--|
| `motor/` | La simulación, sin pantalla. `ajustes.js` convierte los datos de una máquina real en los del motor y `compara.js` enfrenta la planta con y sin un cambio, tres veces con distinta suerte. `sistemas.js` guarda cada aviso entre sistemas y el libro de movimientos del ERP. Por sucesos, con azar repetible: misma semilla y mismos cambios dan el mismo resultado. |
| `escena/` | La nave, los almacenes y el patio en 3D, con three.js. |
| `ui/` | Paneles, visita guiada, cámara automática, comparador y sonido. `llegada.js` acompaña a un camión de la carretera a la carretera, `muelles.js` pinta los albaranes y `vistas.js` son las pantallas de cada sistema (ERP, MES, almacén, calidad, mantenimiento y máquinas) y el mapa de cómo viaja el dato entre ellos. `fuentes.js` tiene las cifras reales con su enlace y la lista de supuestos. |

La web sirve un solo fichero, `docs/gemelo-digital/index.html`, que sale de aquí. Después de cambiar algo:

```
npm install --no-save three@0.188.0 esbuild@0.28.2
node gemelo/construye.mjs
node --test tests/gemelo.test.js
```

## Meter otra planta

En «Mi fábrica» se cambian los nombres y, máquina a máquina, el ciclo, las averías, lo que se tarda en reparar y las piezas malas. Al lado sale el OEE medido frente al simulado. El recorrido no cambia: prensa, soldadura, pintura y montaje. Todo se queda en el navegador y se lleva a otro aparato copiando un código.

## Lo que no es

No está conectada a ninguna máquina. Los precios, los nombres, los costes fijos y la demanda son inventados. Lo que mejoran las acciones de las reuniones también es un supuesto, así que lo que «valen» las reuniones aquí depende de él.
