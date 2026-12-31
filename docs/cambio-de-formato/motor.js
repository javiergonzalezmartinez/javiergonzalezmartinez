// Un cambio es una lista de pasos con su instante de inicio y un final. Lo demás sale de ahí.
(function (raiz) {
  const CLASES = { parada: 'Con la máquina parada', marcha: 'Se puede hacer en marcha', sobra: 'Sobra' };
  const CLASES_EN = { parada: 'Machine stopped', marcha: 'Can run while the machine runs', sobra: 'Waste' };
  function mide(pasos, fin) {
    const p = pasos.filter(x => x.t < fin).sort((a, b) => a.t - b.t).map((x, i, l) => ({ ...x, dura: (i + 1 < l.length ? l[i + 1].t : fin) - x.t }));
    const s = { parada: 0, marcha: 0, sobra: 0 };
    p.forEach(x => { s[x.c] += x.dura; });
    const hoy = s.parada + s.marcha + s.sobra;
    return { pasos: p, ...s, hoy, despues: s.parada, ahorro: hoy - s.parada };
  }
  const anual = (seg, porSemana, eurosHora) => ({ horas: seg / 3600 * porSemana * 48, euros: seg / 3600 * porSemana * 48 * eurosHora });
  function reloj(s) { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`; }
  // Un nombre que empieza por = + - @ lo ejecutaría Excel como fórmula: se le antepone un apóstrofo.
  const celda = v => { let s = String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  // idioma: 'es' por defecto, para que lo que ya había siga saliendo igual.
  const csv = (m, idioma) => {
    const en = idioma === 'en', nombres = en ? CLASES_EN : CLASES;
    const cabecera = en ? ['Step', 'Starts', 'Seconds', 'What it is'] : ['Paso', 'Empieza', 'Segundos', 'Qué es'];
    return '\uFEFF' + [cabecera, ...m.pasos.map(p => [p.n, reloj(p.t), Math.round(p.dura), nombres[p.c]])].map(f => f.map(celda).join(';')).join('\r\n');
  };
  // sitio: dónde está la persona en el dibujo del ejemplo.
  const EJEMPLO = {
    fin: 2310, pasos: [
      { t: 0, n: 'Parar y vaciar la máquina', en: 'Stop and empty the machine', c: 'parada', sitio: 'maquina' }, { t: 130, n: 'Buscar la orden y leer el formato', en: 'Find the order and read the format sheet', c: 'marcha', sitio: 'mesa' },
      { t: 330, n: 'Ir al almacén a por el utillaje', en: 'Go to the store for the tooling', c: 'marcha', sitio: 'almacen' }, { t: 640, n: 'Buscar la llave que falta', en: 'Hunt for the missing spanner', c: 'sobra', sitio: 'armario' },
      { t: 835, n: 'Desmontar guías y estrella', en: 'Strip the guides and the star wheel', c: 'parada', sitio: 'maquina' }, { t: 1105, n: 'Limpiar las piezas que salen', en: 'Clean the parts that come off', c: 'marcha', sitio: 'mesa' },
      { t: 1290, n: 'Montar guías y estrella nuevas', en: 'Fit the new guides and star wheel', c: 'parada', sitio: 'maquina' }, { t: 1610, n: 'Volver a por unas etiquetas', en: 'Go back for labels', c: 'marcha', sitio: 'almacen' },
      { t: 1780, n: 'Ajustar a ojo y probar', en: 'Adjust by eye and trial run', c: 'parada', sitio: 'maquina' }, { t: 2085, n: 'Esperar a que calidad dé el visto bueno', en: 'Wait for quality to sign it off', c: 'sobra', sitio: 'mesa' }],
  };
  const api = { CLASES, CLASES_EN, EJEMPLO, mide, anual, reloj, csv };
  if (typeof module !== 'undefined') module.exports = api; else raiz.MOTOR = api;
})(this);
