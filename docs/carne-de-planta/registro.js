// El cuaderno del modo sombra: qué decidió la persona, qué propuso la IA y qué había que hacer. Vive en el navegador de quien lo rellena.
(function (raiz) {
  const S = typeof module !== 'undefined' ? require('./sombra.js') : raiz.SOMBRA;
  const TIPOS = {
    es: [['Pedir material', ['Pedir', 'Esperar'], 6], ['Programar una reparación', ['Esta semana', 'Puede esperar'], 12], ['Liberar un lote', ['Liberar', 'Retener'], 25], ['Cambiar la velocidad', ['Subir', 'Mantener', 'Bajar'], 4], ['Cambiar el orden de los pedidos', ['Cambiar', 'Dejarlo igual'], 10]],
    en: [['Reorder material', ['Order', 'Wait'], 6], ['Schedule a repair', ['This week', 'Can wait'], 12], ['Release a batch', ['Release', 'Hold'], 25], ['Change line speed', ['Raise', 'Keep', 'Lower'], 4], ['Change the order sequence', ['Change', 'Leave it'], 10]]
  };
  const tipo = ([n, op, min]) => ({ n, op, min }), vacio = l => ({ v: 1, tipos: TIPOS[l].map(tipo), d: [] });
  const CAB = { es: ['fecha', 'tipo', 'caso', 'decisión persona', 'decisión ia', 'decisión correcta', 'gravedad', 'coste', 'minutos'], en: ['date', 'type', 'case', 'person decision', 'ai decision', 'correct decision', 'severity', 'cost', 'minutes'] };
  const G = { es: { grave: 'grave', leve: 'leve' }, en: { grave: 'serious', leve: 'minor' } };
  const filas = (r, l) => [CAB[l], ...r.d.map(d => [d.f, d.t, d.c, d.p, d.ia, d.b || '', d.g ? G[l][d.g] : '', d.e || '', d.m || ''])];
  // Un texto que empieza por = + - @ lo ejecutaría Excel como fórmula: se guarda con un apóstrofo delante.
  const celda = v => { let s = String(v); if (/^[=+\-@\t]/.test(s) && !/^-?[\d.,]+$/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = (r, l) => '\uFEFF' + filas(r, l).map(f => f.map(celda).join(';')).join('\r\n');
  // Vuelve a leer una copia. Junta sin repetir lo que ya estaba.
  function trae(r, tabla) {
    const cab = (tabla[0] || []).map(S.llano), en = k => cab.findIndex(c => c === S.llano(CAB.es[k]) || c === S.llano(CAB.en[k])), I = CAB.es.map((_, k) => en(k));
    if ([1, 3, 4].some(k => I[k] < 0)) throw new Error('columnas');
    const limpia = v => String(v ?? '').replace(/^'(?=[=+\-@\t])/, '').trim(), firma = d => [d.f, d.t, d.c, d.p, d.ia].join('\u0001'), hay = new Map(r.d.map(d => [firma(d), d])); let n = 0;
    for (const f of tabla.slice(1)) {
      const v = k => I[k] < 0 ? '' : limpia(f[I[k]]), dia = S.dia(I[0] < 0 ? '' : typeof f[I[0]] === 'number' ? f[I[0]] : v(0)); if (!v(1) || !v(3) || !v(4)) continue;
      const g = S.llano(v(6)), d = { f: dia === null ? '' : new Date(dia * 864e5).toISOString().slice(0, 10), t: v(1), c: v(2), p: v(3), ia: v(4), b: v(5), g: ['grave', 'serious'].includes(g) ? 'grave' : g ? 'leve' : '', e: S.numero(f[I[7]]) || 0, m: S.numero(f[I[8]]) || 0 }, ya = hay.get(firma(d));
      if (ya) { if (!ya.b && d.b) Object.assign(ya, { b: d.b, g: d.g, e: d.e }); continue; }
      hay.set(firma(d), d); r.d.push(d); n++;
      let t = r.tipos.find(t => S.llano(t.n) === S.llano(d.t)); if (!t) r.tipos.push(t = { n: d.t, op: [], min: d.m }); for (const o of [d.p, d.ia, d.b]) if (o && !t.op.some(x => S.llano(x) === S.llano(o))) t.op.push(o);
    }
    return n;
  }
  const pregunta = (t, caso, l) => l === 'en'
    ? `You advise the shift in a factory. Nobody will act on your answer: we are comparing it with what our people decide.\n\nDecision: ${t.n}\nSituation: ${caso}\nOptions: ${t.op.join(' / ')}\n\nAnswer on the first line with exactly one of those options. On the second line, say why in one sentence and what information you are missing.`
    : `Aconsejas al turno de una fábrica. Nadie va a ejecutar lo que digas: lo comparamos con lo que decide nuestra gente.\n\nDecisión: ${t.n}\nSituación: ${caso}\nOpciones: ${t.op.join(' / ')}\n\nContesta en la primera línea con una de esas opciones, tal cual. En la segunda, di por qué en una frase y qué dato te falta.`;
  const api = { TIPOS, CAB, vacio, filas, csv, trae, pregunta };
  if (typeof module !== 'undefined') module.exports = api; else raiz.REGISTRO = api;
})(this);
