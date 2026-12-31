// La regla: si hace falta estar allí, es tuya. Si cabe en un texto o una tabla, depende de si alguien responde por ella.
(function (raiz) {
  const clase = t => (!t.d ? 'tuya' : t.r ? 'medias' : 'ia');
  function reparto(tareas, horas) {
    const s = { ia: 0, medias: 0, tuya: 0 };
    tareas.forEach((t, i) => { s[clase(t)] += horas ? horas[i] : t.h; });
    return { ...s, total: s.ia + s.medias + s.tuya };
  }
  // Categorías de la tabla 5 del documento 140 de la OIT, con la media y la desviación del puesto.
  // idioma: 'es' por defecto, para que lo que ya había siga saliendo igual.
  const GRADOS = {
    maxima: ['Exposición máxima', 'Maximum exposure'],
    alta: ['Exposición alta', 'High exposure'],
    media: ['Exposición media', 'Medium exposure'],
    baja: ['Exposición baja', 'Low exposure'],
    minima: ['Exposición mínima', 'Minimal exposure'],
    ninguna: ['No expuesto', 'Not exposed'],
  };
  function gradiente(m, d, idioma) {
    const e = 1e-9, i = idioma === 'en' ? 1 : 0;
    if (m >= .6 - e && m - d >= .5 - e) return GRADOS.maxima[i];
    if (m >= .5 - e && m + d >= .5 - e) return GRADOS.alta[i];
    if (m >= .4 - e && m + d >= .5 - e) return GRADOS.media[i];
    if (m < .4 && m + d >= .5 - e) return GRADOS.baja[i];
    if (m + d > .4 + e) return GRADOS.minima[i];
    return GRADOS.ninguna[i];
  }
  const api = { clase, reparto, gradiente };
  if (typeof module !== 'undefined') module.exports = api; else raiz.MOTOR = api;
})(this);
