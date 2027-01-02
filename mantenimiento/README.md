# Taller de mantenimiento

Lo que hay detrás de [`docs/mantenimiento/`](../docs/mantenimiento/): ocho máquinas modeladas por código, 93 piezas con foto y dos conjuntos de datos reales de la NASA.

| Archivo | Qué hace |
|---|---|
| `formas.py`, `maquinas.py` | Las máquinas, pieza a pieza, para Blender (`bpy`) |
| `4-imagenes.py`, `5-retoca.py` | Fotos y modelos 3D |
| `visor.js` | El visor 3D de la página, con three.js |
| `1-vibracion.py`, `reglas.py` | Resume las vibraciones de los rodamientos y decide cuándo avisar |
| `2-fresas.py` | Predice el desgaste de una fresa que el modelo no ha visto |
| `3-empaqueta.py` | Junta los datos de la página y saca los sonidos |

Los textos, precios y vidas de cada pieza están en `docs/mantenimiento/fichas.js` y son supuestos de partida. Las cuentas, en `docs/mantenimiento/motor.js`.

## Repetirlo

```
pip install -r mantenimiento/requisitos.txt
# datos: https://data.nasa.gov/docs/legacy/IMS.zip (1 GB, 8 GB descomprimido) y https://data.nasa.gov/docs/legacy/mill.zip
mkdir -p datos/t1st datos/t2nd datos/t3rd     # descomprimir en cada una su archivo .rar
python3 mantenimiento/1-vibracion.py datos ims.npz
python3 mantenimiento/2-fresas.py mill.mat fresas.json
python3 mantenimiento/3-empaqueta.py datos ims.npz fresas.json

python3 mantenimiento/4-imagenes.py fotos sin-retocar          # unos 15 minutos con 4 núcleos, en dos tandas
python3 mantenimiento/5-retoca.py sin-retocar docs/mantenimiento/fotos
python3 mantenimiento/4-imagenes.py modelos glb
for f in glb/*.glb; do npx @gltf-transform/cli optimize $f docs/mantenimiento/modelos/$(basename $f) --compress meshopt --join false --flatten false --palette false --simplify false --instance false; done

npm install --no-save three@0.188.0 esbuild@0.28.2
npx esbuild mantenimiento/visor.js --bundle --minify --format=iife --global-name=VISOR --target=es2022 --outfile=docs/mantenimiento/visor.js
```

Los datos de la NASA no se guardan aquí. En el ensayo 2 las últimas lecturas están vacías y se descartan; el ensayo 3 trae 6.324 registros, más de los 4.448 que dice su documento. En las fresas, la corriente continua se sale de escala y no se usa.

Datos: J. Lee, H. Qiu, G. Yu, J. Lin y Rexnord Technical Services, *IMS Bearings*, 2007. A. Agogino y K. Goebel, *Milling*, 2007. Pruebas: `node --test tests/mantenimiento.test.js`.
