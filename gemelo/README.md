# Gemelo de siete fábricas

Siete plantas ficticias que funcionan solas en el navegador, y una para dibujar la tuya. La de piezas de coche es la más detallada y tiene su propio motor. Las otras seis, y la tuya, son datos que mueve un motor común (`fab/`).

La de piezas de coche: prensa con seis troqueles, cuatro celdas de soldadura, cataforesis y tres líneas de montaje. Alrededor, un almacén de materia prima, otro de producto terminado, seis muelles, garita y báscula.

| Carpeta | Qué hay |
|:--|:--|
| `motor/` | La simulación, sin pantalla. `ajustes.js` convierte los datos de una máquina real en los del motor y `compara.js` enfrenta la planta con y sin un cambio, tres veces con distinta suerte. `agentes.js` son los ocho agentes (reglas simuladas, no una IA), `averdad.js` los datos que mienten, `servicios.js` el aire, el agua y los envases, `torre.js` lo que se ve venir, `porque.js` la búsqueda de causas y `mando.js` las órdenes de quien lleva el turno. `hoja.js` lee un Excel sin bibliotecas y `calibra.js` ajusta la planta a su OEE. `sistemas.js` guarda cada aviso entre sistemas y el libro de movimientos del ERP. Por sucesos, con azar repetible: misma semilla y mismos cambios dan el mismo resultado. |
| `escena/` | La nave, los almacenes y el patio en 3D, con three.js. |
| `fab/` | El motor común. `fabricas.js` describe cada planta con datos: puestos, productos, recetas, materiales. `motor.js` la mueve; todo su estado es un objeto sin funciones, así que se puede copiar en marcha. `agentes.js` propone, simula futuros en esas copias, vota y decide; también busca la mejor planta. `ia.js` son las herramientas que se le dan a Claude cuando la página se abre donde hay acceso a él. `plano.js` y `escena.js` levantan la nave en 3D. `pantallas.js` y `app.js` son lo que se ve. |
| `ui/` | Paneles, visita guiada, cámara automática, comparador y sonido. `llegada.js` acompaña a un camión de la carretera a la carretera, `muelles.js` pinta los albaranes y `vistas.js` son las pantallas de cada sistema (ERP, MES, almacén, calidad, mantenimiento y máquinas) y el mapa de cómo viaja el dato entre ellos. `pantallas.js` tiene la torre de control, la planificación, los agentes y el dato falso; `mando.js`, el turno jugable; `servicios.js`, los servicios, las preguntas y tu Excel. `fuentes.js` tiene las cifras reales con su enlace y la lista de supuestos. |

La web sirve un solo fichero, `docs/gemelo-digital/index.html`, que sale de aquí. Después de cambiar algo:

```
npm install --no-save three@0.188.0 esbuild@0.28.2
node gemelo/construye.mjs
node --test tests/gemelo.test.js tests/gemelo-fab.test.js tests/gemelo-traida.test.js
```

## Añadir una fábrica

Se copia una entrada de `fab/fabricas.js` y se cambian los puestos, las recetas y la demanda. Las pruebas comprueban que el cuello no pasa del 100 %, que los puestos no se pisan y que sirve sus pedidos. Desde la web se hace en «Diseñar», o describiéndola para que una IA devuelva el código.

## Traer la planta de un histórico

El simulador [line-sim](https://javiergonzalezmartinez.github.io/line-sim/plant3d.html#historico) saca una planta de un Excel de producción y la manda aquí en el enlace (`#planta=…`). `fab/traida.js` la convierte en una fábrica y la deja en «Diseñar». No sustituye a la que hubiera hasta pulsar «Levantarla». La unidad es el lote, y los precios, la energía y los retrasos del proveedor son supuestos: la página los dice. El plazo no saldrá igual que en el histórico, porque este motor reparte el trabajo a su manera.

## Qué hacen los agentes

Son reglas que proponen y un simulador que comprueba, no un modelo de lenguaje. En las crisis de suministro ayudan mucho. En una planta sana apenas cambian nada, y en un ciberataque caen con los demás sistemas: ahí lo que cuenta son las copias probadas y un plan en papel. Claude es otra cosa: solo aparece si la página se abre donde se le puede llamar, usa la cuenta de quien la abre y lo que propone pasa por las mismas comprobaciones.

## Meter otra planta en la de coches

En «Mi fábrica» se cambian los nombres y, máquina a máquina, el ciclo, las averías, lo que se tarda en reparar y las piezas malas. Al lado sale el OEE medido frente al simulado. También se puede subir un Excel de paros y otro de producción: calcula las averías y va probando hasta que el OEE del gemelo se parece al medido. El recorrido no cambia: prensa, soldadura, pintura y montaje. Todo se queda en el navegador y se lleva a otro aparato copiando un código.

## Lo que no es

No está conectada a ninguna máquina. Los precios, los nombres, los costes fijos y la demanda son inventados. Lo que mejoran las acciones de las reuniones también es un supuesto, así que lo que «valen» las reuniones aquí depende de él.
