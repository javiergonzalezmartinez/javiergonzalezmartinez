# Javier González Martínez

**Operaciones industriales e Industria 4.0** · OEE · coste hora · datos de planta

**Industrial operations & Industry 4.0** · OEE · hourly cost · plant data

Consultor de operaciones con más de diez años en energía, farmacéutica y aeronáutica. Construyo simuladores y calculadoras pequeñas que contestan preguntas concretas: qué limita la fábrica, cuánto cuesta de verdad una hora, qué mejora tocar primero y cuánto deja un negocio en una calle.

*Industrial operations consultant, 10+ years across energy, pharma and aerospace. I build small simulators and calculators that answer specific questions: what limits the factory, what an hour really costs, which improvement to make first, what a business leaves on a street.*

Todo lo de abajo tiene demo en el navegador, sin instalar nada. *Everything below runs as a live demo in the browser, nothing to install.*

---

## line-sim · gemelo digital de una fábrica
[Demo en vivo](https://javiergonzalezmartinez.github.io/line-sim/)


[![La planta en 3D](assets/line-sim-planta.png)](https://github.com/javiergonzalezmartinez/line-sim)

Cinco fábricas ficticias simuladas de la entrada de mercancía al envío. Vista 3D con la planta en marcha, OEE de cada máquina, cuellos de botella, hoja de ruta de mejoras ordenada por impacto y un informe que dice qué tocar primero. Una planta nueva se puede montar desde la propia página, sin escribir código.

*Five fictitious factories simulated from the goods dock to shipping: 3D plant, OEE per machine, bottlenecks, an improvement roadmap ranked by impact and a report that says what to change first.*

`Python` · `sin dependencias` · `CI en Python 3.9 a 3.13`

```bash
git clone https://github.com/javiergonzalezmartinez/line-sim
cd line-sim
python3 -m plantsim examples/pharma_flow.json --view3d plant3d.html
```

[Repositorio](https://github.com/javiergonzalezmartinez/line-sim) · [En español](https://github.com/javiergonzalezmartinez/line-sim/blob/main/LEEME.md)

[![El informe de mejoras](https://raw.githubusercontent.com/javiergonzalezmartinez/line-sim/main/docs/img/report.png)](https://github.com/javiergonzalezmartinez/line-sim)

*El informe pone las mejoras en orden y dice cuántos días quita cada una.*

---

## casa-sim · gemelo digital de una casa con placas

[![La casa, hora a hora](assets/casa-sim.png)](https://javiergonzalezmartinez.github.io/casa-sim/)

Una casa con placas y aerotermia, hora a hora, con los datos reales del inversor y del contador: 4.848 horas medidas. Autoconsumo, excedentes, batería virtual y tarifa con sus tramos, y un panel para probar cambios (más placas, batería, coche eléctrico, otra tarifa) y ver qué le pasa a la factura del año. El fichero de datos publicado va limpio: ni CUPS ni dirección.

*Hour-by-hour digital twin of a house with solar panels and a heat pump, run on the real inverter and meter data: self-consumption, surplus, virtual battery and tariff periods, with a panel to try changes and see what happens to the yearly bill. The published data file carries no meter ID and no address.*

`Python` · `sin dependencias` · `4.848 horas medidas de contador`

[Demo en vivo](https://javiergonzalezmartinez.github.io/casa-sim/) · [Repositorio](https://github.com/javiergonzalezmartinez/casa-sim)

---

## que-se-fabrica · qué se fabrica en la comarca

[![El mapa industrial de la comarca](assets/que-se-fabrica.png)](https://javiergonzalezmartinez.github.io/que-se-fabrica/)

Mapa de la industria de la comarca de Talavera de la Reina: 43 fichas de fábricas, talleres y centros de datos en 12 municipios, con 1.436 empleos publicados, qué produce cada uno y de dónde sale cada dato. Filtros por sector y municipio, mapa y foto aérea, y la metodología a la vista para lo que no está contrastado.

*Map of what is manufactured around Talavera de la Reina: 43 plants, workshops and data centres in 12 towns, 1,436 declared jobs, what each one makes and a source for every figure. Sector and town filters, map and aerial photo, and the method in the open.*

`Python` · `datos abiertos con fuente` · `43 fichas · 12 municipios · 1.436 empleos`

[Demo en vivo](https://javiergonzalezmartinez.github.io/que-se-fabrica/) · [Repositorio](https://github.com/javiergonzalezmartinez/que-se-fabrica)

---

## talavera-sim · probar un negocio en una calle, con datos abiertos

[![Resumen del simulador](assets/talavera-demo.png)](https://javiergonzalezmartinez.github.io/talavera-sim/)

Prueba cualquier negocio en cualquier calle de Talavera de la Reina: ventas al mes, alquiler, sueldo, años para recuperar la inversión y el año malo, con la cuenta línea a línea y la fuente de cada número. Calles y locales de OpenStreetMap y Overture, afluencia del Ministerio de Transportes, dinero del INE.

*Test any business on any street of a real Spanish town with open data: monthly sales, rent, salary, payback and the bad year, with every number sourced.*

`Python` · `datos abiertos` · `663 calles · 2.178 locales · 22 negocios`

[Demo en vivo](https://javiergonzalezmartinez.github.io/talavera-sim/) · [Repositorio](https://github.com/javiergonzalezmartinez/talavera-sim)

---

## ops-toolkit · 91 calculadoras de planta que puedes comprobar a mano

<a href="https://javiergonzalezmartinez.github.io/ops-toolkit/pack/00_Indice.html"><img src="assets/ops-toolkit-pack.png" width="640" alt="Índice de las 91 calculadoras de fabricación"></a>

Un kit de 91 calculadoras de fabricación, una página por herramienta: OEE y pérdidas, DOE, fiabilidad, colas, inventario, calidad, estadística, energía. Sin dependencias, sin conexión, en español e inglés, con datos de ejemplo, exportación a CSV e impresión, y la fuente pública de cada método citada en la propia página. Debajo, las fórmulas de coste hora y OEE en Python, con tests que las comparan con cuentas hechas a mano.

*91 manufacturing calculators, one page per tool: OEE and losses, DOE, reliability, queueing, inventory, quality, statistics, energy. No dependencies, offline, Spanish and English, example data, CSV export and print, with the public source of each method cited on the page. Underneath, hourly cost and OEE in Python with tests against hand calculations.*

`Python` · `JavaScript` · `sin dependencias` · `EN/ES` · `91 herramientas`

[Índice del kit](https://javiergonzalezmartinez.github.io/ops-toolkit/pack/00_Indice.html) · [Calculadora de coste hora y OEE](https://javiergonzalezmartinez.github.io/ops-toolkit/) · [Repositorio](https://github.com/javiergonzalezmartinez/ops-toolkit)

---

## residencia-sim · Achaque mate

[![Achaque mate](assets/residencia-sim.png)](https://javiergonzalezmartinez.github.io/residencia-sim/)

Un juego de gestión: montar una residencia de mayores, con sus habitaciones, personal, cocina y familias, y aguantar los achaques. Ocho pueblos, diez achaques y una residencia por montar, en el navegador.

*"Achaque mate", a management game about running a care home: rooms, staff, kitchen and families, and surviving the ailments. Eight towns, ten ailments, played in the browser.*

`HTML` · `CSS` · `JavaScript` · `juego`

[Demo en vivo](https://javiergonzalezmartinez.github.io/residencia-sim/) · [Repositorio](https://github.com/javiergonzalezmartinez/residencia-sim)

---

## Cómo están hechos / How they are built

- **Datos ficticios, abiertos o propios.** Las fábricas de line-sim son inventadas; los mapas usan datos públicos y citan la fuente de cada cifra; el gemelo de casa usa el contador de casa, sin CUPS ni dirección. Ningún dato de cliente ni de empresa para la que haya trabajado.
- **Todo se puede comprobar.** Fórmulas de una línea, tests contra cuentas hechas a mano y la fuente de cada dato.
- **Sin dependencias raras.** Python estándar y HTML que funciona sin red y sin servicios de pago.

## Contacto / Contact me

- [LinkedIn](https://www.linkedin.com/in/javiergonzalezmartinez/)
- [X: @JavierGM_Ing](https://x.com/JavierGM_Ing)
- [e2b](https://e2building.com) — plantillas y guías de operaciones para pymes (ES/EN)
