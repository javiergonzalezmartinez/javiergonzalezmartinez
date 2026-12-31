// Modo sombra: la IA opina, la persona decide y se compara. Aquí se calcula qué decisiones podría tomar sola.
(function (raiz) {
  const N = typeof module !== 'undefined' ? require('./nota.js') : raiz.NOTA;
  const llano = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
  const COLS = { tipo: ['tipo', 'tipo de decision', 'type', 'decision type'], ia: ['ia', 'decision ia', 'decision de la ia', 'ai', 'ai decision'], buena: ['correcta', 'decision correcta', 'buena', 'correct', 'correct decision'], gravedad: ['gravedad', 'severity'], coste: ['coste', 'coste eur', 'coste (eur)', 'coste (€)', 'cost', 'cost eur'] };
  const GRAVE = ['grave', 'muy grave', 'eliminatoria', 'critica', 'serious', 'critical', 'severe'];
  function numero(v) { if (typeof v === 'number') return v; let s = String(v ?? '').replace(/[^\d.,-]/g, ''); if (!s) return 0; if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); else if (s.includes(',')) s = s.replace(',', '.'); return Number(s) || 0; }
  function lee(filas) {
    const cab = (filas[0] || []).map(llano), en = {}; for (const k in COLS) en[k] = cab.findIndex(c => COLS[k].includes(c));
    const faltan = ['tipo', 'ia', 'buena'].filter(k => en[k] < 0); if (faltan.length) { const e = new Error('columnas'); e.faltan = faltan; throw e; }
    const v = (f, k) => en[k] < 0 ? '' : f[en[k]];
    const todas = filas.slice(1).filter(f => String(v(f, 'tipo') ?? '').trim());
    const buenas = todas.filter(f => llano(v(f, 'ia')) && llano(v(f, 'buena')));
    return { sin_dato: todas.length - buenas.length, decisiones: buenas.map(f => { const bien = llano(v(f, 'ia')) === llano(v(f, 'buena')); return { tipo: String(v(f, 'tipo')).trim(), bien, grave: !bien && GRAVE.includes(llano(v(f, 'gravedad'))), coste: bien ? 0 : Math.max(0, numero(v(f, 'coste'))) }; }) };
  }
  // tolerancia: tasa de errores graves que la fábrica acepta, por ejemplo 0,01
  function examina(decisiones, tolerancia) {
    const g = new Map(); for (const d of decisiones) { const k = llano(d.tipo); if (!g.has(k)) g.set(k, { tipo: d.tipo, l: [] }); g.get(k).l.push(d); }
    const hace_falta = N.turnosPara(tolerancia);
    return [...g.values()].map(({ tipo, l }) => {
      const n = l.length, errores = l.filter(d => !d.bien).length, graves = l.filter(d => d.grave).length, techo = N.techoFaltas(graves, n), te = N.techoFaltas(errores, n), coste = l.reduce((a, d) => a + d.coste, 0);
      const nivel = techo <= tolerancia && te <= 0.1 ? 'D' : graves === 0 && te <= 0.2 ? 'C' : errores / n <= 0.4 ? 'B' : 'A';
      return { tipo, n, errores, graves, techo, coste, nivel, faltan: graves === 0 ? Math.max(0, hace_falta - n) : null };
    }).sort((a, b) => b.n - a.n);
  }
  // Ejemplo inventado: 520 decisiones de cinco tipos.
  function ejemplo(l = 'es') {
    const E = l === 'en' ? [['Reorder material', 'order', 'wait'], ['Schedule a repair', 'this week', 'can wait'], ['Release a batch', 'release', 'hold'], ['Change line speed', 'raise', 'keep'], ['Answer a complaint', 'refund', 'investigate']] : [['Pedir material', 'pedir', 'esperar'], ['Programar una reparación', 'esta semana', 'puede esperar'], ['Liberar un lote', 'liberar', 'retener'], ['Cambiar la velocidad', 'subir', 'mantener'], ['Contestar una reclamación', 'devolver', 'investigar']];
    const plan = [[310, 9, 0, 40], [95, 6, 0, 180], [60, 2, 1, 2400], [40, 9, 0, 90], [15, 7, 2, 300]], P = typeof module !== 'undefined' ? require('./motor.js') : raiz.PLANTA;
    const filas = [l === 'en' ? ['type', 'ai decision', 'correct decision', 'severity', 'cost'] : ['tipo', 'decisión ia', 'decisión correcta', 'gravedad', 'coste']];
    plan.forEach(([n, mal, gr, c], k) => { for (let i = 0; i < n; i++) { const a = P.azar('sombra', k + '.' + i) < 0.5 ? 1 : 2, malo = i < mal; filas.push([E[k][0], E[k][a], malo ? E[k][3 - a] : E[k][a], malo ? (i < gr ? (l === 'en' ? 'serious' : 'grave') : (l === 'en' ? 'minor' : 'leve')) : '', malo ? c : '']); } });
    return filas;
  }
  const api = { lee, examina, ejemplo, numero };
  if (typeof module !== 'undefined') module.exports = api; else raiz.SOMBRA = api;
})(this);
