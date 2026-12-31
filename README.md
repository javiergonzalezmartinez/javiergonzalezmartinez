<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="assets/banner-movil.png">
    <img src="assets/banner.png" alt="Javier González Martínez — operaciones industriales e Industria 4.0" width="100%">
  </picture>
</p>

<p align="center">
  <a href="#proyectos"><b>Proyectos</b></a> ·
  <a href="#c%C3%B3mo-est%C3%A1n-hechos">Cómo están hechos</a> ·
  <a href="#contacto">Contacto</a>
</p>


Portfolio web: https://javiergonzalezmartinez.github.io/javiergonzalezmartinez/
<p align="center">Simuladores y calculadoras que contestan una pregunta concreta y se comprueban a mano.<br>
Seis proyectos, todos con demo en el navegador y sin instalar nada.</p>

<p align="center"><i>Small simulators and calculators that answer one specific question and can be checked by hand.<br>
Six projects, all live in the browser, nothing to install.</i></p>


## Proyectos

### line-sim · ¿qué limita la fábrica y qué conviene tocar primero?

<a href="https://javiergonzalezmartinez.github.io/line-sim/"><img src="assets/line-sim.png" alt="line-sim: la planta en 3D, con las máquinas en marcha" width="100%"></a>

Cinco fábricas ficticias de la entrada de mercancía al envío: planta en 3D, OEE por máquina, cuellos de botella y las mejoras ordenadas por impacto.

*Five fictional factories from goods dock to shipping: 3D plant, OEE per machine, bottlenecks and improvements ranked by impact.*

**[Demo en vivo](https://javiergonzalezmartinez.github.io/line-sim/)** · [Código](https://github.com/javiergonzalezmartinez/line-sim) · [LEEME](https://github.com/javiergonzalezmartinez/line-sim/blob/main/LEEME.md)

### ops-toolkit · ¿cómo se calcula esto, paso a paso y con fuente?

<a href="https://javiergonzalezmartinez.github.io/ops-toolkit/pack/00_Indice.html"><img src="assets/ops-toolkit.png" alt="ops-toolkit: el índice de las 91 herramientas" width="100%"></a>

91 calculadoras de fabricación, una página cada una: OEE y pérdidas, DOE, fiabilidad, colas, inventario, calidad, estadística, energía. Con datos de ejemplo, CSV y la fuente del método citada.

*91 manufacturing calculators, one page each: OEE and losses, DOE, reliability, queueing, inventory, quality, statistics, energy. Example data, CSV export and the source of each method cited.*

**[Índice de las 91](https://javiergonzalezmartinez.github.io/ops-toolkit/pack/00_Indice.html)** · [Coste hora y OEE](https://javiergonzalezmartinez.github.io/ops-toolkit/) · [Código](https://github.com/javiergonzalezmartinez/ops-toolkit)

### casa-sim · ¿cuánto cuesta la luz al año y qué pasa si cambio algo?

<a href="https://javiergonzalezmartinez.github.io/casa-sim/"><img src="assets/casa-sim.png" alt="casa-sim: la casa, hora a hora" width="100%"></a>

Una casa con placas y aerotermia, hora a hora, con 202 días reales del inversor y del contador, y un panel para probar más placas, batería o coche y ver qué le pasa a la factura del año.

*Hour-by-hour twin of a house with solar panels and a heat pump, on 202 days of real inverter and meter data, plus a panel to try changes and see the yearly bill.*

**[Demo en vivo](https://javiergonzalezmartinez.github.io/casa-sim/)** · [Código](https://github.com/javiergonzalezmartinez/casa-sim)

### talavera-sim · ¿deja dinero este negocio en esta calle?

<a href="https://javiergonzalezmartinez.github.io/talavera-sim/"><img src="assets/talavera-sim.png" alt="talavera-sim: el resumen del simulador" width="100%"></a>

Cualquier negocio en cualquier calle de Talavera de la Reina: ventas al mes, alquiler, sueldo, años para recuperar la inversión y el año malo. 663 calles, 2.178 negocios y 3.080 combinaciones con datos abiertos.

*Any business on any street of a real Spanish town: monthly sales, rent, salary, payback and the bad year. 663 streets, 2,178 businesses, 3,080 combinations, all from open data.*

**[Demo en vivo](https://javiergonzalezmartinez.github.io/talavera-sim/)** · [Código](https://github.com/javiergonzalezmartinez/talavera-sim)

### que-se-fabrica · ¿qué se fabrica cerca de aquí y quién lo hace?

<a href="https://javiergonzalezmartinez.github.io/que-se-fabrica/"><img src="assets/que-se-fabrica.png" alt="que-se-fabrica: el mapa industrial de la comarca" width="100%"></a>

Mapa de la industria de la comarca: 43 fichas de fábricas, talleres y centros de datos en 12 municipios, 1.436 empleos publicados, filtros por sector y municipio y la fuente de cada cifra.

*Map of what is manufactured around Talavera de la Reina: 43 plants, workshops and data centres in 12 towns, 1,436 declared jobs, with a source for every figure.*

**[Demo en vivo](https://javiergonzalezmartinez.github.io/que-se-fabrica/)** · [Código](https://github.com/javiergonzalezmartinez/que-se-fabrica)

### residencia-sim · ¿aguantas una residencia de mayores?

<a href="https://javiergonzalezmartinez.github.io/residencia-sim/"><img src="assets/residencia-sim.png" alt="residencia-sim: Achaque mate" width="100%"></a>

Un juego de gestión: montar una residencia con sus habitaciones, personal, cocina y familias, y aguantar los achaques. Ocho pueblos y diez achaques, en el navegador.

*"Achaque mate", a management game about running a care home: rooms, staff, kitchen and families, and surviving the ailments.*

**[Jugar](https://javiergonzalezmartinez.github.io/residencia-sim/)** · [Código](https://github.com/javiergonzalezmartinez/residencia-sim)


## Cómo están hechos

| | |
|:--|:--|
| **Datos con fuente** | Mapas con datos públicos y la fuente de cada cifra; la casa con el contador real, sin CUPS ni dirección; las fábricas, ficticias a propósito. Nada de clientes ni de empresas para las que haya trabajado. |
| **Cuentas comprobables** | Fórmulas de una línea, tests contra cuentas hechas a mano y la fuente pública de cada método. |
| **Sin dependencias raras** | Python estándar y HTML que funciona sin red y sin servicios de pago. |

*Sourced data, arithmetic you can check by hand, standard-library Python and offline HTML.*


## Contacto

<p align="center">
  <a href="https://www.linkedin.com/in/javiergonzalezmartinez/">LinkedIn</a> ·
  <a href="https://x.com/JavierGM_Ing">X · @JavierGM_Ing</a> ·
  <a href="https://e2building.com">e2b</a>
</p>
