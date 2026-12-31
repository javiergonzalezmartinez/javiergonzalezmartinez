// La regla: si hace falta estar allí, es tuya. Si cabe en un texto o una tabla, depende de si alguien responde por ella.
(function (raiz) {
  const clase = t => (!t.d ? 'tuya' : t.r ? 'medias' : 'ia');
  function reparto(tareas, horas) {
    const s = { ia: 0, medias: 0, tuya: 0 };
    tareas.forEach((t, i) => { s[clase(t)] += horas ? horas[i] : t.h; });
    return { ...s, total: s.ia + s.medias + s.tuya };
  }
  // Categorías de la tabla 5 del documento 140 de la OIT, con la media y la desviación del puesto.
  function gradiente(m, d) {
    const e = 1e-9;
    if (m >= .6 - e && m - d >= .5 - e) return 'Exposición máxima';
    if (m >= .5 - e && m + d >= .5 - e) return 'Exposición alta';
    if (m >= .4 - e && m + d >= .5 - e) return 'Exposición media';
    if (m < .4 && m + d >= .5 - e) return 'Exposición baja';
    if (m + d > .4 + e) return 'Exposición mínima';
    return 'No expuesto';
  }
  const api = { clase, reparto, gradiente };
  if (typeof module !== 'undefined') module.exports = api; else raiz.MOTOR = api;
})(this);
