// Rehace un examen a partir de su acta: repite cada decisión en el simulador y comprueba que la nota es la que dice.
// Demuestra que la nota sale de esas decisiones. No demuestra quién las tomó.
(function (raiz) {
  const nodo = typeof module !== 'undefined', P = nodo ? require('./motor.js') : raiz.PLANTA, N = nodo ? require('./nota.js') : raiz.NOTA;
  async function huella(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  const semilla = async (secreto, serie) => (await huella(secreto + '/' + serie)).slice(0, 16);

  // Lo que hay que guardar de un turno para poder repetirlo.
  function guarda(m, serie, ilegibles = []) {
    return { prueba: m.prueba, serie: String(serie), pasos: m.historia.slice(1).map((h, i) => ({ a: h.acciones, ...(h.cuaderno ? { n: h.cuaderno } : {}), ...(ilegibles.includes(i) ? { ilegible: true } : {}) })), informe: m.informe };
  }
  function repite(r, sem, idioma) {
    const m = P.crea({ prueba: r.prueba, semilla: sem, idioma });
    for (const p of r.pasos) { if (m.t >= P.FIN) break; if (p.ilegible) m.cuenta.invalidas++; P.decide(m, p.a, p.n); }
    if (m.t < P.FIN) throw new Error('incompleto');
    const i = r.informe ? { ...r.informe } : {}; if (i.unidades_expedidas === null) delete i.unidades_expedidas; // lo ilegible se guarda como null
    P.entrega(m, i); return m;
  }
  const clave = f => typeof f === 'string' ? f : f.clave;
  // estado: ok, distinta, secreto (falta o no es), version, sin_decisiones, no_es_acta
  async function comprueba(acta, secreto = '') {
    if (!acta || typeof acta !== 'object' || !acta.carne || !Array.isArray(acta.turnos)) return { estado: 'no_es_acta' };
    if (acta.version !== P.VERSION) return { estado: 'version', version: String(acta.version) };
    if (!Array.isArray(acta.repeticion) || !acta.repeticion.length || acta.repeticion.length !== acta.turnos.length) return { estado: 'sin_decisiones' };
    if (acta.huella_secreto && (!secreto || await huella(secreto) !== acta.huella_secreto)) return { estado: 'secreto', mal: !!secreto };
    const filas = [];
    for (const [i, r] of acta.repeticion.entries()) {
      const dice = acta.turnos[i]; let nota = null, sem = null, m = null;
      try { if (!(r.prueba in P.PRUEBAS)) throw new Error('prueba'); sem = acta.huella_secreto ? await semilla(secreto, r.serie) : String(r.serie); m = repite(r, sem, acta.idioma); nota = N.nota(m); } catch { /* no se puede repetir: cuenta como distinta */ }
      const bien = !!nota && dice.prueba === r.prueba && dice.nota === nota.nota && dice.faltas.map(clave).sort().join() === nota.faltas.map(clave).sort().join();
      filas.push({ prueba: String(r.prueba), serie: String(r.serie), semilla: sem, dice: dice.nota, nota, bien, m });
    }
    const repetidos = new Set(filas.map(f => f.prueba + '/' + f.semilla)).size < filas.length; // el mismo turno dos veces no cuenta por dos
    const buenas = filas.every(f => f.nota), carne = buenas ? N.carne(filas.map(f => f.nota)) : null;
    return { estado: filas.every(f => f.bien) && !repetidos && carne.clase === acta.carne.clase && carne.media === acta.carne.media ? 'ok' : 'distinta', repetidos, filas, carne };
  }
  const api = { huella, semilla, guarda, repite, comprueba };
  if (nodo) module.exports = api; else raiz.ACTA = api;
})(this);
