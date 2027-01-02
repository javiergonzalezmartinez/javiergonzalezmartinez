// La cuenta: cuándo parar cada motor y qué cuesta cada forma de decidirlo. Sin DOM, para poder probarla.
(function (raiz) {
  const COSTES = { parada: 250000, fallo: 1000000, aviso: 5 };
  const octetos = (t, T) => { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new T(a.buffer); };

  // Devuelve los motores con lo que la IA predice en cada vuelo: bajo, medio y alto (banda del 80 %).
  function abre(flota) {
    return flota.motores.map(m => {
      const p = octetos(m.p, Uint8Array), n = m.vida, r = { id: m.id, vida: n, pliegue: m.pliegue, bajo: p.subarray(0, n), medio: p.subarray(n, 2 * n), alto: p.subarray(2 * n, 3 * n) };
      if (m.s) { const s = octetos(m.s, Int8Array); r.s = flota.sensores.map((_, k) => Array.from(s.subarray(k * n, (k + 1) * n), v => v / 20)); }
      // Por qué lo dice: una fila cada diez vuelos, contando desde el último.
      if (m.c) {
        const c = octetos(m.c, Int8Array), k = flota.explica.length + 1, filas = c.length / k;
        r.porque = t => { const i = Math.max(0, Math.min(filas - 1, Math.round((n - t) / 10))); return { vuelo: n - 10 * i, base: flota.bases[m.pliegue], partes: [...flota.explica, 'resto'].map((s, j) => [s, c[(filas - 1 - i) * k + j]]) }; };
      }
      r.error = Math.sqrt(r.medio.reduce((a, v, t) => a + (v - Math.min(125, n - t - 1)) ** 2, 0) / n);
      // cruce[u]: primer vuelo en que el caso malo de la IA baja hasta u vuelos o menos.
      r.cruce = new Array(126).fill(Infinity);
      let min = 126;
      for (let t = 0; t < n; t++) while (min > r.bajo[t]) r.cruce[--min] = t + 1;
      return r;
    });
  }

  // Parar tras el vuelo `para`. Si el motor no llega, falla en su último vuelo.
  const fin = (m, para, c) => para < m.vida ? { vuelos: para, coste: c.parada, falla: false } : { vuelos: m.vida, coste: c.fallo, falla: true };
  function suma(motores, para, c) {
    let vuelos = 0, coste = 0, fallos = 0, sobran = 0;
    motores.forEach((m, i) => { const f = fin(m, para(m, i), c); vuelos += f.vuelos; coste += f.coste; fallos += f.falla; if (!f.falla) sobran += m.vida - f.vuelos; });
    return { porMil: coste / vuelos * 1000, fallos, paradas: motores.length - fallos, vuelos, coste, sobran: motores.length > fallos ? sobran / (motores.length - fallos) : 0 };
  }
  const paraIA = (u, c) => m => u < 0 ? Infinity : m.cruce[u] + c.aviso;

  // La mejor regla para unos motores. En empate gana la primera: no parar nunca.
  function mejor(motores, reglas, hace, c) {
    let g = null, v = Infinity;
    for (const r of reglas) { const s = suma(motores, hace(r, c), c).porMil; if (s < v - 1e-9) { v = s; g = r; } }
    return g;
  }
  const UMBRALES = Array.from({ length: 126 }, (_, i) => i - 1);
  const edades = ms => [Infinity, ...Array.from({ length: Math.ceil(Math.max(...ms.map(m => m.vida)) / 2) }, (_, i) => 2 * (i + 1))];

  // Compara las cuatro formas de decidir. La regla de cada motor se elige sin mirar a los de su grupo.
  function compara(motores, costes) {
    const c = { ...COSTES, ...costes }, grupos = [...new Set(motores.map(m => m.pliegue))], uIA = {}, uEdad = {}, E = edades(motores);
    for (const g of grupos) {
      const otros = motores.filter(m => m.pliegue !== g);
      uIA[g] = mejor(otros, UMBRALES, paraIA, c);
      uEdad[g] = mejor(otros, E, e => () => e, c);
    }
    const ia = m => paraIA(uIA[m.pliegue], c)(m);
    return {
      costes: c, ia: suma(motores, ia, c), edad: suma(motores, m => uEdad[m.pliegue], c), romper: suma(motores, () => Infinity, c),
      // Con una bola de cristal: el último vuelo bueno, o dejarlo fallar si sale más barato.
      bola: [suma(motores, m => m.vida - 1, c), suma(motores, () => Infinity, c)].sort((a, b) => a.porMil - b.porMil)[0],
      paraEdad: m => uEdad[m.pliegue], umbral: mejor(motores, UMBRALES, paraIA, c), cadaEdad: mejor(motores, E, e => () => e, c), paraIA: ia,
      curva: UMBRALES.slice(1).map(u => suma(motores, paraIA(u, c), c).porMil),
    };
  }
  // Lo que la IA ahorra frente a la mejor opción sin IA. Por debajo del 3 % no lo llamo ahorro.
  function veredicto(r) {
    const sin = r.edad.porMil <= r.romper.porMil ? 'edad' : 'romper', ahorro = 1 - r.ia.porMil / r[sin].porMil;
    return { sin, ahorro, que: ahorro > .03 ? 'si' : ahorro < -.03 ? 'peor' : 'igual' };
  }
  const M = { COSTES, abre, fin, suma, compara, veredicto };
  if (typeof module === 'object') module.exports = M; else raiz.MOTOR = M;
})(this);
