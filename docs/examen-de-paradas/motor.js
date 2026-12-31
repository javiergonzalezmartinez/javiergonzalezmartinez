// Del registro de paradas a un diagnóstico. Las reglas no saben nada de la pantalla.
(function (raiz) {
  const CAMPOS = {
    fecha: ['fecha', 'dia', 'date'], maquina: ['maquina', 'linea', 'equipo', 'machine', 'line'], motivo: ['motivo', 'causa', 'razon', 'averia', 'descripcion', 'reason', 'parada'],
    minutos: ['minutos', 'duracion', 'min', 'tiempo', 'duration'], inicio: ['inicio', 'desde', 'hora ini', 'start'], fin: ['fin', 'hasta', 'hora fin', 'end'],
  };
  const llano = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  function columnas(cab) {
    const c = cab.map(llano), r = {}, usadas = new Set();
    for (const [k, pal] of Object.entries(CAMPOS)) {
      let i = c.findIndex((x, j) => !usadas.has(j) && pal.includes(x));
      if (i < 0) i = c.findIndex((x, j) => !usadas.has(j) && pal.some(p => p.length > 2 ? x.includes(p) : x.split(/\W+/).includes(p)));
      r[k] = i; if (i >= 0) usadas.add(i);
    }
    return r;
  }
  const numero = v => (typeof v === 'number' ? v : (() => { let s = String(v ?? '').trim().replace(/\s|min\.?$/gi, ''); if (!s) return NaN; if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); return Number(s); })());
  // Día como número de días desde 1970. Excel cuenta desde el 30 de diciembre de 1899.
  function dia(v) {
    if (typeof v === 'number') return v > 20000 && v < 80000 ? Math.floor(v) - 25569 : null;
    const s = String(v ?? '').trim(); let m, a, b, c;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) [a, b, c] = [+m[1], +m[2], +m[3]];
    else if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/))) [a, b, c] = [+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2], +m[1]];
    else return null;
    const d = new Date(Date.UTC(a, b - 1, c));
    return d.getUTCMonth() === b - 1 && d.getUTCDate() === c ? d / 864e5 : null;
  }
  function hora(v) {
    if (typeof v === 'number') return (v % 1) * 1440;
    const m = String(v ?? '').match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*$/);
    return m && +m[1] < 25 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null;
  }
  const vagos = /^(otros?|varios|vario|n\/?a|\?+|-+|x+|sin (motivo|especificar|causa)|averia|parada|desconocid[oa])$/;

  function analiza(filas, col, op) {
    const ok = [], malas = { sinDuracion: 0, sinMotivo: 0, vago: 0, larga: 0, sinFecha: 0, repetidas: 0 }, grafias = {}, claves = new Set();
    filas.forEach(f => {
      const toma = k => (col[k] >= 0 ? f[col[k]] : undefined);
      let min = col.minutos >= 0 ? numero(toma('minutos')) : NaN;
      const ini = hora(toma('inicio')), fin = hora(toma('fin'));
      if (!Number.isFinite(min) && ini !== null && fin !== null) min = (fin - ini + 1440) % 1440;
      if (!Number.isFinite(min) || min <= 0) { malas.sinDuracion++; return; }
      const d = dia(toma('fecha')), bruto = String(toma('motivo') ?? '').trim(), ll = llano(bruto).replace(/\s+/g, ' ');
      const maq = String(toma('maquina') ?? '').trim() || 'Sin máquina';
      const clave = [d, ini, maq, ll, min].join('|');
      if (ini !== null && claves.has(clave)) { malas.repetidas++; return; }
      claves.add(clave);
      if (d === null) malas.sinFecha++;
      if (!ll) malas.sinMotivo++; else if (vagos.test(ll)) malas.vago++;
      if (min > 480) malas.larga++;
      const m = ll && !vagos.test(ll) ? ll : 'Sin motivo claro';
      if (m === ll) (grafias[ll] ??= {})[bruto] = (grafias[ll][bruto] || 0) + 1;
      ok.push({ d, min, m, maq, ini });
    });
    if (!ok.length) return null;
    const nombre = m => (grafias[m] ? Object.entries(grafias[m]).sort((a, b) => b[1] - a[1])[0][0] : m);
    const suma = (k, nom = x => x) => { const o = new Map(); ok.forEach(x => { const e = o.get(x[k]) || { min: 0, veces: 0 }; e.min += x.min; e.veces++; o.set(x[k], e); }); return [...o].map(([n, e]) => ({ nom: nom(n), ...e, media: e.min / e.veces })).sort((a, b) => b.min - a.min); };
    const total = ok.reduce((a, x) => a + x.min, 0), motivos = suma('m', nombre), maquinas = suma('maq');
    const dias = new Set(ok.filter(x => x.d !== null).map(x => x.d)), sem = {};
    ok.forEach(x => { if (x.d !== null) { const l = x.d - ((x.d + 3) % 7); sem[l] = (sem[l] || 0) + x.min; } });
    // OEE solo con lo que hay: sin piezas y ritmo no se inventa.
    const plan = op.horas * 60 * Math.max(1, dias.size) * (op.maquinas || maquinas.length);
    const marcha = plan - total, disp = marcha / plan;
    let rend = null, cal = null, oee = null;
    if (op.piezas > 0 && op.ritmo > 0 && marcha > 0) { rend = op.piezas / (marcha / 60 * op.ritmo); cal = Math.max(0, op.piezas - (op.malas || 0)) / op.piezas; oee = disp * rend * cal; }
    const mudo = motivos.find(m => m.nom === 'Sin motivo claro');
    const n = filas.length, fallos = malas.sinDuracion + malas.sinMotivo + malas.vago + malas.sinFecha + malas.repetidas;
    const nota = Math.max(0, Math.round((1 - Math.min(1, fallos / n)) * 100 - (Math.min(20, malas.larga / n * 100)))) / 10;
    return { total, n: ok.length, filas: n, motivos, maquinas, dias: dias.size, semanas: Object.entries(sem).map(([l, m]) => [+l, m]).sort((a, b) => a[0] - b[0]), malas, mudo: mudo ? mudo.min / total : 0, plan, disp, rend, cal, oee, nota, cortas: ok.filter(x => x.min < 5).length };
  }
  // idioma: 'es' por defecto, para que lo que ya había siga saliendo igual.
  function consejos(a, op, idioma) {
    const en = idioma === 'en', claros = a.motivos.filter(m => m.nom !== 'Sin motivo claro'), c = [];
    const h = m => (m / 60).toFixed(m < 600 ? 1 : 0).replace('.', en ? '.' : ',') + ' h';
    const num = n => n.toLocaleString(en ? 'en-GB' : 'es-ES', { useGrouping: 'always' });
    if (a.mudo > .2) c.push(en
      ? ['First, the record', `${Math.round(a.mudo * 100)}% of the stopped time does not say why. With a closed list of eight or ten reasons, in two weeks you will know more than this file tells you.`]
      : ['Primero, el registro', `El ${Math.round(a.mudo * 100)} % del tiempo parado no dice por qué. Con una lista cerrada de ocho o diez motivos, en dos semanas sabrás más que con este fichero.`]);
    const m1 = claros[0];
    if (m1) {
      const muchas = m1.media < 15 && m1.veces >= 5;
      const cola = /cambio|formato|ajuste|setup|changeover|format|adjust/.test(llano(m1.nom));
      c.push(en
        ? [`Go after “${m1.nom}”`, `It takes ${h(m1.min)}, ${Math.round(m1.min / a.total * 100)}% of the stopped time${op.coste > 0 ? ` and about €${num(Math.round(m1.min / 60 * op.coste))}` : ''}. ${cola ? `On average ${Math.round(m1.media)} minutes each: film the next one and split off what can be prepared before the machine stops.` : muchas ? `That is a lot of short stops, ${Math.round(m1.media)} minutes on average: they get fixed at the workstation, by looking at what triggers them.` : `On average ${Math.round(m1.media)} minutes each: look at how long it takes to call, to arrive and to have the part.`}`]
        : [`Ataca «${m1.nom}»`, `Se lleva ${h(m1.min)}, el ${Math.round(m1.min / a.total * 100)} % de lo parado${op.coste > 0 ? ` y unos ${num(Math.round(m1.min / 60 * op.coste))} €` : ''}. ${cola ? `De media, ${Math.round(m1.media)} minutos cada uno: graba el próximo en vídeo y separa lo que se puede preparar antes de parar.` : muchas ? `Son muchas paradas cortas, de ${Math.round(m1.media)} minutos de media: se arreglan en el puesto, mirando qué las provoca.` : `De media, ${Math.round(m1.media)} minutos cada una: mira qué se tarda en avisar, en llegar y en tener la pieza.`}`]);
    }
    if (a.oee !== null && a.rend < a.disp && a.rend < a.cal) c.push(en
      ? ['What weighs most is not the stoppages', `Performance is ${Math.round(a.rend * 100)}% and availability ${Math.round(a.disp * 100)}%. More is lost to running slow and to micro-stops than to what is written down here.`]
      : ['Lo que más pesa no son las paradas', `El rendimiento es del ${Math.round(a.rend * 100)} % y la disponibilidad, del ${Math.round(a.disp * 100)} %. Hay más perdido en ir despacio y en microparadas que en lo que está apuntado aquí.`]);
    const q = a.maquinas[0];
    if (a.maquinas.length > 1 && q.min / a.total > 1.4 / a.maquinas.length) c.push(en
      ? [`Start with ${q.nom}`, `It accounts for ${Math.round(q.min / a.total * 100)}% of the stopped time across ${a.maquinas.length} machines. Before you dig in, check that it is the one limiting output.`]
      : [`Empieza en ${q.nom}`, `Acumula el ${Math.round(q.min / a.total * 100)} % del tiempo parado entre ${a.maquinas.length} máquinas. Antes de meterte, comprueba que es la que limita la producción.`]);
    if (a.cortas === 0 && a.n > 20) c.push(en
      ? ['The short stops are missing', 'Not one under five minutes. They almost certainly happen and nobody writes them down.']
      : ['Faltan las paradas cortas', 'No hay ni una de menos de cinco minutos. Casi seguro que pasan y nadie las apunta.']);
    return c.slice(0, 4);
  }
  // idioma: 'es' por defecto, para que lo que ya había siga saliendo igual.
  function ejemplo(idioma) {
    let s = 41; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const en = idioma === 'en';
    const mot = en
      ? [['Changeover', 48, 14, .17], ['Labeller jam', 8, 4, .3], ['Material shortage', 26, 14, .12], ['Mechanical breakdown', 75, 40, .07], ['Cleaning', 22, 6, .12], ['Weight adjustment', 11, 5, .1], ['Waiting for quality', 34, 16, .06], ['other', 18, 12, .06]]
      : [['Cambio de formato', 48, 14, .17], ['Atasco en etiquetadora', 8, 4, .3], ['Falta de material', 26, 14, .12], ['Avería mecánica', 75, 40, .07], ['Limpieza', 22, 6, .12], ['Ajuste de peso', 11, 5, .1], ['Espera de calidad', 34, 16, .06], ['otros', 18, 12, .06]];
    const maq = en ? ['Line 1', 'Line 1', 'Line 2', 'Line 2', 'Line 2', 'Line 3'] : ['Línea 1', 'Línea 1', 'Línea 2', 'Línea 2', 'Línea 2', 'Línea 3'];
    const filas = [en ? ['Date', 'Line', 'Start', 'End', 'Minutes', 'Reason'] : ['Fecha', 'Línea', 'Inicio', 'Fin', 'Minutos', 'Motivo']];
    const hh = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    for (let d = 0; d < 26; d++) {
      const f = new Date(Date.UTC(2026, 10, 2 + d)); if (f.getUTCDay() % 6 === 0) continue;
      for (let k = 0, n = 6 + Math.floor(r() * 5); k < n; k++) {
        let x = r(), i = 0; while (x > mot[i][3]) x -= mot[i++][3];
        const min = Math.max(2, Math.round(mot[i][1] + (r() - .5) * 2 * mot[i][2])), ini = 360 + Math.floor(r() * 840);
        const t = r(), nom = t < .05 ? '' : t < .12 ? mot[i][0].toUpperCase() : mot[i][0];
        filas.push([`${String(f.getUTCDate()).padStart(2, '0')}/11/2026`, maq[Math.floor(r() * 6)], hh(ini), hh(ini + min), t > .985 ? '' : String(min), nom]);
      }
    }
    return filas;
  }
  function oeeMostrable(a) { return a.oee !== null && !(a.rend > 1.001); }
  const api = { CAMPOS, columnas, analiza, consejos, ejemplo, dia, hora, numero, oeeMostrable };
  if (typeof module !== 'undefined') module.exports = api; else raiz.MOTOR = api;
})(this);
