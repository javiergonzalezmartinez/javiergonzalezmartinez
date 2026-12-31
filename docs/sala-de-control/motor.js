// Una línea de pasteurizado inventada. Cada avería empuja las señales hacia otro punto, con su propio retraso y ruido.
(function (raiz) {
  // nominal, ruido, límites de alarma, escala de la gráfica
  const SENALES = {
    LT: { n: 'Nivel del depósito', en: 'Tank level', u: '%', v: 60, r: .5, bajo: 35, alto: 85, min: 0, max: 100 },
    II: { n: 'Intensidad de la bomba', en: 'Pump current', u: 'A', v: 12, r: .12, bajo: 10, alto: 12.8, min: 8, max: 14.5, d: 1 },
    P1: { n: 'Presión antes del filtro', en: 'Pressure before the filter', u: 'bar', v: 3, r: .04, bajo: 2.3, alto: 3.8, min: 1, max: 4.8, d: 1 },
    P2: { n: 'Presión después del filtro', en: 'Pressure after the filter', u: 'bar', v: 2.4, r: .04, bajo: 1.8, alto: 3.2, min: 1, max: 4, d: 1 },
    FT: { n: 'Caudal', en: 'Flow', u: 'm³/h', v: 10, r: .12, bajo: 8, alto: 11.4, min: 5, max: 13, d: 1 },
    T1: { n: 'Temperatura en el intercambiador', en: 'Temperature at the heat exchanger', u: '°C', v: 74, r: .15, bajo: 72, alto: 77, min: 63, max: 81, d: 1 },
    VT: { n: 'Válvula de vapor', en: 'Steam valve', u: '%', v: 45, r: .5, bajo: 20, alto: 80, min: 0, max: 100 },
    T2: { n: 'Temperatura en la llenadora', en: 'Temperature at the filler', u: '°C', v: 72, r: .15, bajo: 70, alto: 75, min: 62, max: 80, d: 1 },
  };
  // va: a dónde tiende cada señal. k: rapidez por segundo de planta. tiembla: cuánto crece el ruido.
  const AVERIAS = {
    filtro: { n: 'Filtro obstruido', en: { n: 'Blocked filter', porque: 'Pressure rises before the filter and drops after it. Only a blockage between the two sensors does that.', accion: 'Switch to a clean filter and check what blinded it.' }, va: { P1: 4.4, P2: 1.3, FT: 6, II: 10.4, VT: 28 }, k: .012, porque: 'La presión sube antes del filtro y cae después. Solo un tapón entre los dos sensores hace eso.', accion: 'Cambiar a filtro limpio y revisar qué lo ha cegado.' },
    bomba: { n: 'Bomba cavitando', en: { n: 'Pump cavitating', porque: 'Both pressures fall at once, flow drops and the current shakes. The pump turns, but it is not pushing.', accion: 'Stop, vent the air and check the suction.' }, va: { P1: 1.7, P2: 1.3, FT: 6.4, II: 9, VT: 30 }, k: .02, tiembla: { P1: 5, II: 5, FT: 4 }, porque: 'Las dos presiones caen a la vez, el caudal baja y la intensidad tiembla. La bomba gira, pero no empuja.', accion: 'Parar, purgar el aire y revisar la aspiración.' },
    vapor: { n: 'Falta vapor', en: { n: 'No steam', porque: 'The valve is fully open and both temperatures still fall. Control is asking for heat and not getting it.', accion: 'Check the steam pressure and divert any product that did not reach temperature.' }, va: { T1: 65, T2: 63, VT: 100 }, k: .012, porque: 'La válvula está abierta del todo y aun así las dos temperaturas bajan. El control pide calor y no le llega.', accion: 'Revisar la presión de vapor y desviar el producto que no ha llegado a temperatura.' },
    sonda: { n: 'Sonda del intercambiador mal', en: { n: 'Heat exchanger probe faulty', porque: 'One temperature falls and the other rises. Control believes the bad probe and heats too much. Heat is not missing: the sensor is lying.', accion: 'Cross-check with a reference thermometer and put the loop in manual.' }, va: { T1: 69.5, T2: 79, VT: 68 }, k: .009, porque: 'Una temperatura baja y la otra sube. El control se cree la sonda mala y calienta de más. No falta calor: miente el sensor.', accion: 'Contrastar con un termómetro patrón y pasar el lazo a manual.' },
    entrada: { n: 'Entrada al depósito cerrada', en: { n: 'Tank inlet closed', porque: 'Level is the first thing to move. Everything else falls once the tank is nearly empty.', accion: 'Open the inlet and slow down until the level recovers.' }, va: { LT: 6 }, k: .006, tarde: { P1: 2.1, P2: 1.6, FT: 7.6, II: 9.8 }, porque: 'El nivel es lo primero que se mueve. Lo demás cae cuando el depósito ya está casi vacío.', accion: 'Abrir la entrada y bajar el ritmo hasta recuperar nivel.' },
    fuga: { n: 'Fuga después del filtro', en: { n: 'Leak after the filter', porque: 'Pressure falls, but flow rises and the pump works harder. Product is going where it should not.', accion: 'Stop, isolate the section and change the gasket.' }, va: { P1: 2.5, P2: 1.4, FT: 12.4, II: 13.3, VT: 55 }, k: .02, porque: 'Baja la presión, pero sube el caudal y la bomba trabaja más. El producto sale por donde no debe.', accion: 'Parar, aislar el tramo y cambiar la junta.' },
  };
  function azar(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function crea(averia, semilla, calma = 60) {
    return { averia, r: azar(semilla), t: 0, calma, x: Object.fromEntries(Object.entries(SENALES).map(([k, s]) => [k, s.v])), ve: {}, alarmas: [], activas: {} };
  }
  function paso(e, dt) {
    e.t += dt;
    const a = AVERIAS[e.averia], dentro = e.t > e.calma;
    for (const k in SENALES) {
      const s = SENALES[k]; let meta = s.v, vel = .02;
      if (dentro) {
        if (k in a.va) { meta = a.va[k]; vel = a.k; }
        else if (a.tarde && k in a.tarde && e.x.LT < 20) { meta = a.tarde[k]; vel = .02; }
      }
      e.x[k] += (meta - e.x[k]) * (1 - Math.exp(-vel * dt));
      const ruido = s.r * (dentro && a.tiembla?.[k] ? a.tiembla[k] * Math.min(1, (e.t - e.calma) / 60) : 1);
      e.ve[k] = Math.max(0, k === 'VT' || k === 'LT' ? Math.min(100, e.x[k] + (e.r() - .5) * 2 * ruido) : e.x[k] + (e.r() - .5) * 2 * ruido);
      // La alarma mira el valor sin ruido, para que no salte por un pico suelto.
      const est = e.x[k] < s.bajo ? 'bajo' : e.x[k] > s.alto ? 'alto' : '';
      if (est && e.activas[k] !== est) e.alarmas.unshift({ t: e.t, k, est });
      e.activas[k] = est;
    }
    return e;
  }
  const turno = semilla => { const r = azar(semilla), l = Object.keys(AVERIAS); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  // idioma: 'es' por defecto, para que lo que ya había siga saliendo igual.
  function resumenParte(partes, idioma) {
    const aciertos = partes.filter(x => x.fallos === 0).length;
    const fallos = partes.reduce((s, x) => s + x.fallos, 0);
    if (idioma === 'en') {
      if (partes.length === 6 && aciertos === 6) return 'Six out of six first time.';
      return `First time: ${aciertos} of ${partes.length} faults; ${fallos} wrong ${fallos === 1 ? 'diagnosis' : 'diagnoses'}.`;
    }
    if (partes.length === 6 && aciertos === 6) return 'Seis de seis a la primera.';
    return `A la primera: ${aciertos} de ${partes.length} averías; ${fallos} ${fallos === 1 ? 'diagnóstico equivocado' : 'diagnósticos equivocados'}.`;
  }
  const api = { SENALES, AVERIAS, crea, paso, turno, resumenParte };
  if (typeof module !== 'undefined') module.exports = api; else raiz.MOTOR = api;
})(this);
