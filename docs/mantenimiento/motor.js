// Las cuentas del mantenimiento: cuánto cuesta al año dejar que una pieza rompa, cambiarla por horas o vigilarla.
(function (M) { if (typeof module !== 'undefined') module.exports = M; else window.MOTOR = M; })((() => {
  // Cuánto antes ve el fallo cada técnica, sobre el aviso máximo de la pieza (pf). Supuesto de partida.
  const VISTA = { vibracion: 1, ultrasonido: 1, aceite: 1, electrica: .7, proceso: .5, termografia: .45, mirar: .2 };
  // Coste al año de un sensor fijo que mide cada hora (€). Supuesto de partida.
  const SENSOR = { vibracion: 190, termografia: 130, electrica: 120, proceso: 140 };
  const LEE = .85, FALSOS = .1;  // acierto de una lectura cuando el fallo ya da señales; cambios de más por avisos falsos
  const CADA = [8, 24, 80, 160, 333, 1000, 2000, 4000];
  const BASE = { horas: 4000, prog: .25, mano: 38, urgente: 1.15 };

  function gamma(z) { // Lanczos
    const g = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < .5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
    z -= 1; let x = .99999999999980993; g.forEach((v, i) => { x += v / (z + i + 1); }); const t = z + 7.5;
    return Math.sqrt(2 * Math.PI) * t ** (z + .5) * Math.exp(-t) * x;
  }
  const vida = p => p.eta * gamma(1 + 1 / p.beta);                     // vida media de Weibull
  const llega = (p, t) => Math.exp(-((t / p.eta) ** p.beta));           // probabilidad de llegar viva a t
  const costes = (p, c) => ({ rota: p.precio * c.urgente + p.ha * (c.hora + c.mano), avisada: p.precio + p.hp * (c.hora * c.prog + c.mano) });

  const correctivo = (p, c) => costes(p, c).rota / vida(p) * c.horas;

  // Cambio por horas: coste medio por hora si se cambia a las T horas o al romper, lo que llegue antes.
  function curva(p, c, n = 160, tope = 2.2) {
    const { rota, avisada } = costes(p, c), paso = p.eta * tope / n, sal = []; let area = 0, antes = 1;
    for (let i = 1; i <= n; i++) { const t = paso * i, r = llega(p, t); area += (antes + r) / 2 * paso; antes = r; sal.push({ t, coste: (avisada * r + rota * (1 - r)) / area * c.horas }); }
    return sal;
  }
  function preventivo(p, c) {
    const cu = curva(p, c, 400, 3), m = cu.reduce((a, b) => b.coste < a.coste ? b : a), libre = correctivo(p, c);
    return m.coste < libre * .995 && m.t < p.eta * 2.9 ? { coste: m.coste, t: m.t } : { coste: libre, t: Infinity };
  }

  // Vigilancia: p.ve es la parte de los fallos que avisan. En el hueco entre que se nota y que rompe caben unas cuantas lecturas, y cada una puede no verlo.
  function pilla(p, tec, cada) {
    const largo = p.pf * VISTA[tec], util = largo - Math.min(24, largo * .15), n = util / cada, ent = Math.floor(n);
    return { util, p: util <= 0 ? 0 : p.ve * (1 - (1 - LEE) ** ent * (1 - (n - ent) * LEE)) };
  }
  function predictivo(p, c, PRUEBAS) {
    if (!p.pf) return null;
    const { rota, avisada } = costes(p, c); let mejor = null;
    for (const tec of Object.keys(p.t.p)) {
      const op = CADA.map(cada => ({ cada, ronda: PRUEBAS[tec].ronda / cada })); if (SENSOR[tec]) op.push({ cada: 1, ronda: SENSOR[tec] / c.horas, sensor: true });
      for (const o of op) {
        const q = pilla(p, tec, o.cada), coste = ((q.p * avisada + FALSOS * avisada + (1 - q.p) * rota) / (vida(p) - q.p * q.util / 2) + o.ronda) * c.horas;
        if (!mejor || coste < mejor.coste) mejor = { coste, tec, cada: o.cada, sensor: !!o.sensor, pilla: q.p, util: q.util };
      }
    }
    return mejor;
  }

  // Lo que conviene con una pieza. Las de seguridad no se deciden por dinero.
  function decide(p, conf, PRUEBAS) {
    const c = { ...BASE, ...conf }, cor = correctivo(p, c), pre = preventivo(p, c), pred = predictivo(p, c, PRUEBAS);
    const r = { p, cor, pre, pred, fallos: c.horas / vida(p) };
    if (p.t.legal) return { ...r, que: 'legal', coste: cor + 2 * c.mano };
    const op = [['correctivo', cor], ['preventivo', pre.t < Infinity ? pre.coste : Infinity], ['predictivo', pred ? pred.coste : Infinity]].sort((a, b) => a[1] - b[1]);
    // Por menos de un 3 % no compensa complicarse: gana lo más sencillo.
    const simple = ['correctivo', 'preventivo', 'predictivo'].find(k => op.find(o => o[0] === k)[1] <= op[0][1] * 1.03);
    r.que = simple; r.coste = op.find(o => o[0] === simple)[1]; r.empate = op[1][1] < op[0][1] * 1.1 ? op.find(o => o[0] !== simple)[0] : null;
    // ¿Repuesto en el almacén? Lo que costaría esperarlo frente a tenerlo guardado (20 % de su precio al año)
    const sorpresas = simple === 'correctivo' ? r.fallos : simple === 'preventivo' ? c.horas / vida(p) * (1 - llega(p, pre.t)) : r.fallos * (1 - pred.pilla);
    r.espera = sorpresas * p.plazo * (c.horas / 365) * c.hora;
    r.repuesto = p.t.f === 'estructura' ? 'repara' : r.espera < p.precio * .2 ? 'pedir' : p.precio < 1000 ? 'guardar' : 'pactar'; return r;
  }
  function plan(m, conf, PRUEBAS) {
    const filas = m.piezas.map(p => decide(p, { hora: m.hora, ...conf }, PRUEBAS)), suma = f => filas.reduce((s, x) => s + (x.que === 'legal' ? x.coste : f(x)), 0);
    return { filas, total: { correctivo: suma(x => x.cor), preventivo: suma(x => x.pre.coste), predictivo: suma(x => x.pred ? x.pred.coste : x.cor), mezcla: suma(x => x.coste) } };
  }

  const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // Los mismos diez años con cuatro maneras de llevarlos: cada pieza vive lo mismo en todas.
  const MANERAS = ['correctivo', 'preventivo', 'predictivo', 'mezcla'];
  function simula(pl, conf, semilla, anos = 10) {
    const c = { ...BASE, ...conf }, fin = anos * c.horas, sal = Object.fromEntries(MANERAS.map(k => [k, { eventos: [], averias: 0, parada: 0, coste: 0 }]));
    pl.filas.forEach((f, i) => {
      if (f.p.eta < 500) return;      // los consumibles de cada día llenarían la línea
      for (const k of MANERAS) {
        const r = azar(semilla * 1009 + i * 7919), s = sal[k], cual = f.que === 'legal' ? 'correctivo' : k === 'mezcla' ? f.que : k, { rota, avisada } = costes(f.p, c); let t = 0;
        for (let v = 0; v < 400; v++) {
          const dura = f.p.eta * (-Math.log(1 - r() * .999999)) ** (1 / f.p.beta), suerte = r(); let sale = dura, tipo = 'averia';
          if (cual === 'preventivo' && dura > f.pre.t) { sale = f.pre.t; tipo = 'cambio'; }
          if (cual === 'predictivo' && f.pred && suerte < f.pred.pilla) { sale = Math.max(dura * .3, dura - f.pred.util / 2); tipo = 'aviso'; }
          t += sale; if (t > fin) break;
          s.eventos.push({ t: t / fin, tipo, p: f.p.id }); s.averias += tipo === 'averia'; s.parada += tipo === 'averia' ? f.p.ha : f.p.hp * c.prog; s.coste += tipo === 'averia' ? rota : avisada;
        }
        if (cual === 'predictivo' && f.pred) s.coste += (f.pred.sensor ? SENSOR[f.pred.tec] / c.horas : conf.PRUEBAS[f.pred.tec].ronda / f.pred.cada) * fin;
      }
    });
    return sal;
  }

  // La avería: una pieza rota escondida. Dos piezas del mismo tipo dan las mismas pistas, así que vale cualquiera de las dos.
  const ABRIR = 45;
  function averia(m, semilla) { const r = azar(semilla), c = m.piezas.filter(p => Object.keys(p.t.p).length); const p = c[Math.floor(r() * c.length)]; return { maquina: m, rota: p, min: 0, hechas: [], dichas: [], acabada: false }; }
  function prueba(a, tec, PRUEBAS) { if (a.acabada || a.hechas.some(h => h.tec === tec)) return null; a.min += PRUEBAS[tec].min; const h = { tec, pista: a.rota.t.p[tec] || null }; a.hechas.push(h); return h; }
  function señala(a, id) {
    if (a.acabada || a.dichas.includes(id)) return null; const p = a.maquina.piezas.find(x => x.id === id); a.dichas.push(id);
    if (p.tipo === a.rota.tipo) { a.acabada = true; return true; } a.min += ABRIR; return false;
  }
  return { BASE, SENSOR, VISTA, MANERAS, ABRIR, gamma, vida, llega, costes, correctivo, curva, preventivo, pilla, predictivo, decide, plan, simula, averia, prueba, señala };
})());
