# Inspector de calidad con IA

Cómo se entrena y se mide la IA de <https://javiergonzalezmartinez.github.io/javiergonzalezmartinez/inspector-de-calidad/>.

*How the AI behind the quality inspector page is trained and measured.*

## Resultados

Fotos de prueba que no se usaron ni para aprender ni para poner el listón. El listón deja pasar el 95 % de otras 150 fotos buenas.

| Producto | Defectos pillados | Buenas apartadas por error | AUROC |
|:--|--:|--:|--:|
| Cápsulas, bandejas de unas veinte | 70 de 100 | 3 de 60 | 0,891 |
| Sensor de distancia, por delante | 93 de 100 | 7 de 100 | 0,974 |
| Sensor de distancia, por detrás | 88 de 100 | 10 de 100 | 0,967 |
| Detector de obstáculos | 88 de 100 | 3 de 101 | 0,981 |
| Cargador de batería | 100 de 100 | 5 de 101 | 0,997 |

Entre los defectos pillados, el punto que señala la IA cae en el defecto, o a menos de unos 16 píxeles, en más del 95 % de las fotos de cada producto.

## Cómo funciona

1. `red.py` es EfficientNet-Lite0 hasta el bloque 11. Venía entrenada con ImageNet y no se reentrena.
2. `entrena.py` pasa por ella hasta 500 fotos buenas, guarda los 2.000 trozos más distintos y deja pesos y trozos en enteros de 8 bits. Es la idea de [PatchCore](https://arxiv.org/abs/2106.08265).
3. `red.c` es el motor en WebAssembly: la red, y la distancia de cada trozo de la foto al más parecido de los guardados.
4. `mide.mjs` puntúa todas las fotos con ese mismo motor, así que la nota publicada es la de la web.
5. `prepara.py` sortea las fotos de la página y escribe `docs/inspector-de-calidad/datos/`.

## Repetirlo

Hacen falta Python con torch, numpy y pillow, Node 22 con sharp, clang con wasm-ld, [VisA](https://github.com/amazon-science/spot-diff) descomprimido, su `split_csv/1cls.csv` y los pesos del paquete `efficientnet_lite0_pytorch_model`.

```bash
clang --target=wasm32 -O3 -msimd128 -ffast-math -nostdlib -Wl,--no-entry -o docs/inspector-de-calidad/red.wasm inspector/red.c
python inspector/entrena.py VISA 1cls.csv pesos.pth SALIDA capsules 768 512   # pcb1 y pcb2: 672 512; pcb3: 832 512; pcb4: 640 512
node inspector/mide.mjs SALIDA capsules
python inspector/prepara.py SALIDA
```

## Límites

- Son entre 60 y 101 fotos buenas y 100 con defecto por producto: los porcentajes tienen un margen amplio, y la página lo dice.
- Todas comparten cámara, luz y fondo. Con otra cámara hay que volver a enseñarle.
- No está validada para ningún uso real.

## Licencias

Fotos: VisA, de Amazon, CC BY 4.0, reducidas y recomprimidas. Pesos de EfficientNet-Lite0: Apache 2.0.
