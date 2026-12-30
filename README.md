# Javier González Martínez

**Operaciones industriales e Industria 4.0** · OEE · coste hora · datos de planta

**Industrial operations & Industry 4.0** · OEE · hourly cost · plant data

Consultor de operaciones con más de diez años en energía, farmacéutica y aeronáutica. Construyo simuladores y calculadoras pequeñas que contestan preguntas concretas: qué limita la fábrica, cuánto cuesta de verdad una hora, qué mejora tocar primero y cuánto deja un negocio en una calle.

*Industrial operations consultant, 10+ years across energy, pharma and aerospace. I build small simulators and calculators that answer specific questions: what limits the factory, what an hour really costs, which improvement to make first, what a business leaves on a street.*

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

## talavera-sim · probar un negocio en una calle, con datos abiertos

[![Resumen del simulador](assets/talavera-sim.png)](https://javiergonzalezmartinez.github.io/talavera-sim/)

Prueba cualquier negocio en cualquier calle de Talavera de la Reina: ventas al mes, alquiler, sueldo, años para recuperar la inversión y el año malo, con la cuenta línea a línea y la fuente de cada número. Calles y locales de OpenStreetMap y Overture, afluencia del Ministerio de Transportes, dinero del INE.

*Test any business on any street of a real Spanish town with open data: monthly sales, rent, salary, payback and the bad year, with every number sourced.*

`Python` · `datos abiertos` · `663 calles · 2.178 locales · 22 negocios`

[Demo en vivo](https://javiergonzalezmartinez.github.io/talavera-sim/) · [Repositorio](https://github.com/javiergonzalezmartinez/talavera-sim)

---

## ops-toolkit · fórmulas de planta que puedes comprobar a mano

<a href="https://javiergonzalezmartinez.github.io/ops-toolkit/"><img src="assets/ops-toolkit.png" width="640" alt="Calculadora de coste hora y OEE"></a>

Coste hora real y OEE en fórmulas de una línea, con tests que las comparan con cuentas hechas a mano y una calculadora bilingüe que funciona en el navegador sin instalar nada.

*Hourly cost and OEE as one-line formulas, with tests against hand calculations and a bilingual calculator that runs in the browser.*

`Python` · `sin dependencias` · `EN/ES`

[Calculadora](https://javiergonzalezmartinez.github.io/ops-toolkit/) · [Repositorio](https://github.com/javiergonzalezmartinez/ops-toolkit)

---

## Cómo están hechos / How they are built

- **Datos sintéticos o abiertos.** Ninguna empresa real y ningún dato de cliente. Los números de los ejemplos son ilustrativos y cada página lo dice.
- **Todo se puede comprobar.** Fórmulas de una línea, tests contra cuentas hechas a mano y la fuente de cada dato.
- **Sin dependencias raras.** Python estándar y HTML que funciona sin red y sin servicios de pago.

## Contacto / Contact me

- [LinkedIn](https://www.linkedin.com/in/javiergonzalezmartinez/)
- [X: @JavierGM_Ing](https://x.com/JavierGM_Ing)
- [e2b](https://e2building.com) — plantillas y guías de operaciones para pymes (ES/EN)
