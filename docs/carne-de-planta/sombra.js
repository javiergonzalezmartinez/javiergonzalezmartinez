// Modo sombra: la IA opina, la persona decide y se compara. Aquí se calcula qué decisiones podría tomar sola.
(function (raiz) {
  const N = typeof module !== 'undefined' ? require('./nota.js') : raiz.NOTA;
  const llano = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
  const COLS = { tipo: ['tipo', 'tipo de decision', 'type', 'decision type'], ia: ['ia', 'decision ia', 'decision de la ia', 'ai', 'ai decision'], buena: ['correcta', 'decision correcta', 'buena', 'correct', 'correct decision'], gravedad: ['gravedad', 'severity'], coste: ['coste', 'coste eur', 'coste (eur)', 'coste (€)', 'cost', 'cost eur'], persona: ['persona', 'decision persona', 'decision de la persona', 'person', 'person decision', 'human decision'], minutos: ['minutos', 'minutes'], fecha: ['fecha', 'date'], caso: ['caso', 'case'] };
  const GRAVE = ['grave', 'muy grave', 'eliminatoria', 'critica', 'serious', 'critical', 'severe'];
  function numero(v) { if (typeof v === 'number') return v; let s = String(v ?? '').replace(/[^\d.,-]/g, ''); if (!s) return 0; if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); else if (s.includes(',')) s = s.replace(',', '.'); return Number(s) || 0; }
  // Día como número, para saber cuánto dura el registro. Acepta 2027-01-31, 31/01/2027 y el número de fecha de Excel.
  function dia(v) {
    if (typeof v === 'number') return v > 30000 && v < 80000 ? Math.floor(v) - 25569 : null;
    const s = String(v ?? '').trim(), i = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/), e = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/), [a, m, d] = i ? [i[1], i[2], i[3]] : e ? [e[3], e[2], e[1]] : [];
    if (!a || +m < 1 || +m > 12 || +d < 1 || +d > 31) return null; return Date.UTC(+a, +m - 1, +d) / 864e5;
  }
  function lee(filas) {
    const cab = (filas[0] || []).map(llano), en = {}; for (const k in COLS) en[k] = cab.findIndex(c => COLS[k].includes(c));
    const faltan = ['tipo', 'ia', 'buena'].filter(k => en[k] < 0); if (faltan.length) { const e = new Error('columnas'); e.faltan = faltan; throw e; }
    const v = (f, k) => en[k] < 0 ? '' : f[en[k]];
    const todas = filas.slice(1).filter(f => String(v(f, 'tipo') ?? '').trim());
    const buenas = todas.filter(f => llano(v(f, 'ia')) && llano(v(f, 'buena')));
    const txt = (f, k) => String(v(f, k) ?? '').trim();
    return { sin_dato: todas.length - buenas.length, decisiones: buenas.map(f => { const bien = llano(v(f, 'ia')) === llano(v(f, 'buena')); return { tipo: txt(f, 'tipo'), bien, grave: !bien && GRAVE.includes(llano(v(f, 'gravedad'))), coste: bien ? 0 : Math.max(0, numero(v(f, 'coste'))), persona: txt(f, 'persona') ? llano(v(f, 'persona')) === llano(v(f, 'buena')) : null, minutos: Math.max(0, numero(v(f, 'minutos'))), fecha: dia(v(f, 'fecha')), caso: txt(f, 'caso'), ia: txt(f, 'ia'), buena: txt(f, 'buena') }; }) };
  }
  // tolerancia: tasa de errores graves que la fábrica acepta, por ejemplo 0,01
  function examina(decisiones, tolerancia) {
    const g = new Map(); for (const d of decisiones) { const k = llano(d.tipo); if (!g.has(k)) g.set(k, { tipo: d.tipo, l: [] }); g.get(k).l.push(d); }
    const hace_falta = N.turnosPara(tolerancia);
    return [...g.values()].map(({ tipo, l }) => {
      const n = l.length, errores = l.filter(d => !d.bien).length, graves = l.filter(d => d.grave).length, techo = N.techoFaltas(graves, n), te = N.techoFaltas(errores, n), coste = l.reduce((a, d) => a + d.coste, 0);
      const nivel = techo <= tolerancia && te <= 0.1 ? 'D' : graves === 0 && te <= 0.2 ? 'C' : errores / n <= 0.4 ? 'B' : 'A';
      return { tipo, n, errores, graves, techo, coste, nivel, persona: contra(l), minutos: l.reduce((a, d) => a + d.minutos, 0), faltan: graves === 0 ? Math.max(0, hace_falta - n) : null };
    }).sort((a, b) => b.n - a.n);
  }
  // IA contra persona en las mismas decisiones. Solo dice que una acierta más si no puede ser casualidad (prueba exacta de los signos, 95 %).
  function contra(l) {
    const v = l.filter(d => d.persona !== null); if (!v.length) return null;
    const solo_ia = v.filter(d => d.bien && !d.persona).length, solo_p = v.filter(d => !d.bien && d.persona).length, n = solo_ia + solo_p;
    let c = 1, cola = 0; for (let i = 0; i <= Math.min(solo_ia, solo_p); i++) { cola += c; c = c * (n - i) / (i + 1); } const p = Math.min(1, 2 * cola / Math.pow(2, n));
    return { n: v.length, ia: v.filter(d => d.bien).length, persona: v.filter(d => d.persona).length, gana: p > 0.05 ? null : solo_ia > solo_p ? 'ia' : 'persona' };
  }
  // Lo que ahorraría lo que ya puede decidir sola, y los fallos que hay que mirar primero.
  function resumen(decisiones, tipos) {
    const solas = new Set(tipos.filter(t => t.nivel === 'D').map(t => llano(t.tipo))), minutos = decisiones.filter(d => solas.has(llano(d.tipo))).reduce((a, d) => a + d.minutos, 0);
    const f = decisiones.map(d => d.fecha).filter(x => x !== null), dias = f.length ? f.reduce((a, x) => Math.max(a, x), -1e9) - f.reduce((a, x) => Math.min(a, x), 1e9) + 1 : 0;
    const peores = decisiones.filter(d => !d.bien).sort((a, b) => b.grave - a.grave || b.coste - a.coste).slice(0, 5);
    return { horas: minutos / 60, dias, horas_mes: dias >= 14 && f.length === decisiones.length ? minutos / 60 / dias * 30.4 : null, peores };
  }
  // Ejemplo inventado: 520 decisiones de cinco tipos en ocho semanas.
  function ejemplo(l = 'es') {
    const E = l === 'en' ? [['Reorder material', 'order', 'wait'], ['Schedule a repair', 'this week', 'can wait'], ['Release a batch', 'release', 'hold'], ['Change line speed', 'raise', 'keep'], ['Answer a complaint', 'refund', 'investigate']] : [['Pedir material', 'pedir', 'esperar'], ['Programar una reparación', 'esta semana', 'puede esperar'], ['Liberar un lote', 'liberar', 'retener'], ['Cambiar la velocidad', 'subir', 'mantener'], ['Contestar una reclamación', 'devolver', 'investigar']];
    const C = l === 'en' ? ['Bottle caps running low', 'Pump P-12 vibrating', 'Batch with an open deviation', 'Line 2 behind schedule', 'Customer reports a leak'] : ['Quedan pocos tapones', 'La bomba P-12 vibra', 'Lote con una desviación abierta', 'La línea 2 va con retraso', 'Un cliente dice que gotea'];
    const plan = [[310, 9, 0, 40, 21, 6], [95, 6, 0, 180, 7, 12], [60, 2, 1, 2400, 1, 25], [40, 9, 0, 90, 2, 4], [15, 7, 2, 300, 1, 20]], P = typeof module !== 'undefined' ? require('./motor.js') : raiz.PLANTA; // cuántas, fallos de la IA, graves, coste, fallos de la persona, minutos
    const filas = [l === 'en' ? ['date', 'type', 'case', 'person decision', 'ai decision', 'correct decision', 'severity', 'cost', 'minutes'] : ['fecha', 'tipo', 'caso', 'decisión persona', 'decisión ia', 'decisión correcta', 'gravedad', 'coste', 'minutos']];
    plan.forEach(([n, mal, gr, c, pm, min], k) => { for (let i = 0; i < n; i++) { const malo = i < mal, a = malo && k === 2 ? 1 : P.azar('sombra', k + '.' + i) < 0.5 ? 1 : 2, pmal = i >= n - pm, b = malo ? 3 - a : a; filas.push([new Date(Date.UTC(2026, 9, 5 + Math.floor(i / n * 56))).toISOString().slice(0, 10), E[k][0], C[k], E[k][pmal ? 3 - b : b], E[k][a], E[k][b], malo ? (i < gr ? (l === 'en' ? 'serious' : 'grave') : (l === 'en' ? 'minor' : 'leve')) : '', malo ? c : '', min]); } });
    return filas;
  }
  const api = { lee, examina, resumen, ejemplo, numero, dia, llano };
  if (typeof module !== 'undefined') module.exports = api; else raiz.SOMBRA = api;
})(this);
