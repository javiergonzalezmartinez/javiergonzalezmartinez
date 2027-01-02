# El modelo de «¿Cuándo va a fallar este motor?»

Predice cuántos vuelos le quedan a un motor de avión con los datos C-MAPSS de la NASA (motores simulados) y deja los resultados en `docs/cuando-falla-el-motor/datos.js`.

```
pip install -r motores/requisitos.txt
curl -LO https://data.nasa.gov/docs/legacy/CMAPSSData.zip && unzip CMAPSSData.zip -d /tmp/cmapss
python3 motores/entrenar.py /tmp/cmapss docs/cuando-falla-el-motor/datos.js
```

Tarda unos tres minutos. Los datos de la NASA no se guardan en el repositorio.

`simulacro.py` inventa motores con el mismo formato, para probar el programa sin descargar nada. Sus cifras no valen para la página.

Datos: A. Saxena, K. Goebel, D. Simon, N. Eklund, «Damage Propagation Modeling for Aircraft Engine Run-to-Failure Simulation», PHM08, 2008.
