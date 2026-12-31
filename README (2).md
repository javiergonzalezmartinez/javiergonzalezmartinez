<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="assets/banner-movil.png">
    <img src="assets/banner.png" alt="Javier González Martínez — operaciones industriales e Industria 4.0" width="100%">
  </picture>
</p>

<p align="center">
  <a href="#proyectos"><b>Proyectos</b></a> ·
  <a href="#como-estan-hechos">Cómo están hechos</a> ·
  <a href="#contacto">Contacto</a>
</p>

Consultor de operaciones industriales: diez años en energía, farmacéutica y aeronáutica. Hago simuladores y calculadoras pequeños que contestan una pregunta concreta y se pueden comprobar a mano. Seis proyectos, todos con demo en el navegador y sin instalar nada.

*Industrial operations consultant, 10+ years across energy, pharma and aerospace. I build small simulators and calculators that answer one specific question and can be checked by hand. Six projects, all with a live demo in the browser and nothing to install.*


## Proyectos

### line-sim · gemelo digital de una fábrica

**¿Qué limita la fábrica y qué conviene tocar primero?**

[![line-sim: la planta en 3D, con las máquinas en marcha](assets/line-sim.png)](https://javiergonzalezmartinez.github.io/line-sim/)

Cinco fábricas ficticias simuladas de la entrada de mercancía al envío: la planta en 3D con las máquinas en marcha, OEE por máquina, cuellos de botella y una hoja de ruta de mejoras ordenada por impacto. Una planta nueva se monta desde la propia página, sin escribir código.

*Five fictitious factories simulated from the goods dock to shipping: 3D plant, OEE per machine, bottlenecks and an improvement roadmap ranked by impact.*

`Python` · `sin dependencias` · `CI en Python 3.9 a 3.13`

**[Demo en vivo](https://javiergonzalezmartinez.github.io/line-sim/)** · [Código](https://github.com/javiergonzalezmartinez/line-sim) · [LEEME](https://github.com/javiergonzalezmartinez/line-sim/blob/main/LEEME.md)

### ops-toolkit · 91 calculadoras de planta

**¿Cómo se calcula esto, paso a paso y con fuente?**

[![ops-toolkit: el índice de las 91 herramientas](assets/ops-toolkit.png)](https://javiergonzalezmartinez.github.io/ops-toolkit/pack/00_Indice.html)

91 herramientas de fabricación, una página por calculadora: OEE y pérdidas, DOE, fiabilidad, colas, inventario, calidad, estadística, energía. Cada una con datos de ejemplo, exportación a CSV, impresión y la fuente pública del método citada en la propia página. En español e inglés y sin conexión. Debajo, las fórmulas de coste hora y OEE en Python, con tests contra cuentas hechas a mano.

*91 manufacturing calculators, one page each: OEE and losses, DOE, reliability, queueing, inventory, quality, statistics, energy. Example data, CSV export, print, and the public source of each method cited on the page.*

`Python` · `JavaScript` · `sin dependencias` · `EN/ES` · `MIT`

**[Índice de las 91](https://javiergonzalezmartinez.github.io/ops-toolkit/pack/00_Indice.html)** · [Coste hora y OEE](https://javiergonzalezmartinez.github.io/ops-toolkit/) · [Código](https://github.com/javiergonzalezmartinez/ops-toolkit)

### casa-sim · gemelo digital de una casa con placas

**¿Cuánto cuesta la luz al año y qué pasa si cambio algo?**

[![casa-sim: la casa, hora a hora](assets/casa-sim.png)](https://javiergonzalezmartinez.github.io/casa-sim/)

Una casa con placas y aerotermia, hora a hora, con los datos reales del inversor y del contador: 202 días medidos, 4.848 horas. Autoconsumo, excedentes, batería virtual y tarifa con sus tramos, y un panel para probar cambios (más placas, batería, coche eléctrico, otra tarifa) y ver qué le pasa a la factura del año. Los datos publicados van limpios: ni CUPS ni dirección.

*Hour-by-hour digital twin of a house with solar panels and a heat pump, run on the real inverter and meter data: self-consumption, surplus, virtual battery and tariff periods, plus a panel to try changes and see what happens to the yearly bill.*

`Python` · `sin dependencias` · `202 días de contador`

**[Demo en vivo](https://javiergonzalezmartinez.github.io/casa-sim/)** · [Código](https://github.com/javiergonzalezmartinez/casa-sim)

### talavera-sim · probar un negocio en una calle

**¿Deja dinero este negocio en esta calle?**

[![talavera-sim: el resumen del simulador](assets/talavera-sim.png)](https://javiergonzalezmartinez.github.io/talavera-sim/)

Prueba cualquier negocio en cualquier calle de Talavera de la Reina: ventas al mes, alquiler, sueldo, años para recuperar la inversión y el año malo, con la cuenta línea a línea y la fuente de cada número. Calles y locales de OpenStreetMap y Overture, afluencia del Ministerio de Transportes, dinero del INE. 663 calles, 2.178 negocios y 3.080 combinaciones.

*Test any business on any street of a real Spanish town with open data: monthly sales, rent, salary, payback and the bad year, with every number sourced.*

`Python` · `datos abiertos` · `663 calles · 3.080 combinaciones`

**[Demo en vivo](https://javiergonzalezmartinez.github.io/talavera-sim/)** · [Código](https://github.com/javiergonzalezmartinez/talavera-sim)

### que-se-fabrica · qué se fabrica en la comarca

**¿Qué se fabrica cerca de aquí y quién lo hace?**

[![que-se-fabrica: el mapa industrial de la comarca](assets/que-se-fabrica.png)](https://javiergonzalezmartinez.github.io/que-se-fabrica/)

Mapa de la industria de la comarca de Talavera de la Reina: 43 fichas de fábricas, talleres y centros de datos en 12 municipios, con 1.436 empleos publicados, qué produce cada uno y de dónde sale cada dato. Filtros por sector y municipio, mapa y foto aérea, y la metodología a la vista para lo que no está contrastado.

*Map of what is manufactured around Talavera de la Reina: 43 plants, workshops and data centres in 12 towns, 1,436 declared jobs, what each one makes and a source for every figure.*

`Python` · `datos abiertos` · `43 fichas · 12 municipios`

**[Demo en vivo](https://javiergonzalezmartinez.github.io/que-se-fabrica/)** · [Código](https://github.com/javiergonzalezmartinez/que-se-fabrica)

### residencia-sim · Achaque mate

**¿Aguantas una residencia de mayores?**

[![residencia-sim: Achaque mate](assets/residencia-sim.png)](https://javiergonzalezmartinez.github.io/residencia-sim/)

Un juego de gestión: montar una residencia, con sus habitaciones, personal, cocina y familias, y aguantar los achaques. Ocho pueblos, diez achaques y una residencia por montar, en el navegador.

*"Achaque mate", a management game about running a care home: rooms, staff, kitchen and families, and surviving the ailments.*

`HTML` · `CSS` · `JavaScript`

**[Jugar](https://javiergonzalezmartinez.github.io/residencia-sim/)** · [Código](https://github.com/javiergonzalezmartinez/residencia-sim)


## Cómo están hechos

- **Datos con fuente, o inventados a propósito.** Las fábricas de line-sim son ficticias; los mapas usan datos públicos y citan la fuente de cada cifra; el gemelo de casa usa el contador de casa, sin CUPS ni dirección. Ningún dato de cliente ni de empresa para la que haya trabajado.
- **Cuentas que se pueden comprobar.** Fórmulas de una línea, tests contra cuentas hechas a mano y la fuente pública de cada método.
- **Sin dependencias raras.** Python estándar y HTML que funciona sin red y sin servicios de pago.

*Traceable data, arithmetic you can check by hand, standard-library Python and offline HTML.*


## Contacto

<p align="center">
  <a href="https://www.linkedin.com/in/javiergonzalezmartinez/">LinkedIn</a> ·
  <a href="https://x.com/JavierGM_Ing">X · @JavierGM_Ing</a> ·
  <a href="https://e2building.com">e2b</a>
</p>
