# ¿Dónde pongo el almacén? Cómo se hacen los datos

La página está en [`docs/donde-pongo-el-almacen/`](../docs/donde-pongo-el-almacen/). Aquí está lo que fabrica `red.bin.gz`, el mapa de carreteras reducido que carga.

Se ejecuta en una carpeta de trabajo vacía, en orden, con `pip install pyarrow numpy scipy shapely`:

1. `1-descarga.py` baja de Overture Maps (OpenStreetMap) las autopistas, nacionales, primarias y secundarias de España y alrededores. Pone la versión del 16 de diciembre de 2026.
2. `2-cruces.py` las parte en tramos entre cruces, con km y minutos de camión.
3. `3-usadas.py` engancha los 8.132 municipios, añade los barcos y se queda con las carreteras que usa algún camino más corto. Necesita `municipios_es.csv` de [datos-referencia](https://github.com/cristianemek/datos-referencia).
4. `4-tramos.py` une los tramos seguidos.
5. `5-empaqueta.py` simplifica, añade los contornos de [es-atlas](https://www.npmjs.com/package/es-atlas) y [world-atlas](https://www.npmjs.com/package/world-atlas) (en `atlas/package` y `atlas/world/package`) y escribe `red.bin.gz`.

`node almacen/exacto.js 3` compara la búsqueda con todas las combinaciones de hasta tres almacenes. Con `4 4` prueba las de cuatro, 2,1 millones por caso, y tarda algo más de un minuto.

Licencias: las carreteras son © colaboradores de OpenStreetMap, con licencia [ODbL](https://opendatacommons.org/licenses/odbl/). Por eso `red.bin.gz`, que sale de ellas, se comparte también con ODbL.
