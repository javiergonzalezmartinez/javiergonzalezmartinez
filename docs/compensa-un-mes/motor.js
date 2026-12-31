// Lo que se pierde, lo que un MES podría recuperar y cuándo se paga. Los supuestos son editables.
(function (raiz) {
  const SUPUESTOS = {
    puntos: { papel: 5, excel: 3.5, scada: 2, sistema: 1 }, // puntos de OEE recuperables, caso normal
    papeleo: 50, merma: 10, trazas: 70,                     // % que se recupera, caso normal
    fijo: 40000, porLinea: 15000, cuota: 18,               // inversión (€) y coste anual (% de la inversión)
    prudente: 50,                                            // el caso prudente recupera este % del normal
  };
  const EJEMPLO = { lineas: 3, horas: 80, margen: 220, vende: 'si', oee: 62, registro: 'papel', papeleo: 25, sueldo: 24, merma: 5000, trazas: 6 };
  const SEMANAS = 48;
  function calcula(d, s = SUPUESTOS) {
    const horasAno = d.lineas * d.horas * SEMANAS;
    // Subir el OEE solo da dinero si lo que se hace de más se vende.
    const oee = Math.min(100, Math.max(0, d.oee || 0)), puntos = Math.min(s.puntos[d.registro], Math.max(0, 90 - oee));
    const partes = [
      { id: 'capacidad', n: 'Producir más con las mismas horas', n_en: 'Making more in the same hours', pierde: horasAno * Math.max(0, 90 - oee) / 100 * d.margen, recupera: d.vende === 'si' ? horasAno * puntos / 100 * d.margen : 0 },
      { id: 'papeleo', n: 'Apuntar y pasar datos a mano', n_en: 'Writing data down and copying it by hand', pierde: d.papeleo * SEMANAS * d.sueldo, recupera: d.papeleo * SEMANAS * d.sueldo * s.papeleo / 100 },
      { id: 'merma', n: 'Rechazos y reprocesos', n_en: 'Scrap and rework', pierde: d.merma * 12, recupera: d.merma * 12 * s.merma / 100 },
      { id: 'trazas', n: 'Reunir papeles para auditorías y reclamaciones', n_en: 'Collecting paperwork for audits and claims', pierde: d.trazas * 12 * 8 * d.sueldo, recupera: d.trazas * 12 * 8 * d.sueldo * s.trazas / 100 },
    ];
    const normal = partes.reduce((a, p) => a + p.recupera, 0), inversion = s.fijo + s.porLinea * d.lineas, cuota = inversion * s.cuota / 100;
    const caso = b => { const neto = b - cuota; return { bruto: b, neto, meses: neto > 0 ? inversion / neto * 12 : Infinity, cinco: neto * 5 - inversion }; };
    const c = { normal: caso(normal), prudente: caso(normal * s.prudente / 100) };
    const v = c.prudente.meses <= 36 ? 'si' : c.normal.meses <= 36 ? 'depende' : 'no';
    return { partes, inversion, cuota, ...c, veredicto: v, puntos };
  }
  const TEXTO = {
    si: ['Sí, te compensa', 'Se paga en menos de tres años incluso si recuperas la mitad de lo previsto.'],
    depende: ['Depende de cómo lo hagas', 'Si todo va bien se paga en menos de tres años. Si solo recuperas la mitad, no. Empieza por una línea y mide antes de seguir.'],
    no: ['Todavía no', 'Con estos números no se paga en tres años. Hay cosas más baratas que hacer antes.'],
  };
  const TEXTO_EN = {
    si: ['Yes, it pays off', 'It pays back in under three years even if you only recover half of what you expect.'],
    depende: ['It depends on how you do it', 'If all goes well it pays back in under three years. If you only recover half, it does not. Start with one line and measure before going further.'],
    no: ['Not yet', 'With these numbers it does not pay back in three years. There are cheaper things to fix first.'],
  };
  // idioma: 'es' por defecto, para que lo que ya había siga saliendo igual.
  function pasos(d, r, idioma) {
    const en = idioma === 'en', p = [];
    if (!d.oee) p.push(en ? 'Measure the OEE of one line for two weeks. Without that number, half of this calculation is a guess.' : 'Mide el OEE de una línea durante dos semanas. Sin ese dato, la mitad de esta cuenta es una suposición.');
    if (d.vende !== 'si') p.push(en ? 'You do not sell everything you could make: producing more brings no money. Look for the saving in paperwork, scrap and energy, or look for the problem in sales.' : 'No vendes todo lo que podrías fabricar: producir más no te da dinero. Busca el ahorro en papeleo, rechazos y energía, o el problema en ventas.');
    if (d.registro === 'papel') p.push(en ? 'Move one line from paper to a shared sheet with closed downtime reasons. It costs almost nothing and shows whether people will use it.' : 'Pasa una sola línea de papel a una hoja compartida con motivos de parada cerrados. Cuesta casi nada y enseña si la gente lo usará.');
    if (d.registro === 'sistema') p.push(en ? 'You already have a system. Look at how much of it is actually used before buying another.' : 'Ya tienes un sistema. Mira qué parte se usa de verdad antes de comprar otro.');
    if (r.veredicto !== 'no') p.push(en ? 'Ask for three quotes on the same case: one line, four screens and a link to your ERP. Make them include the five-year cost.' : 'Pide tres ofertas con el mismo caso: una línea, cuatro pantallas y conexión con tu ERP. Que incluyan el coste de cinco años.');
    else p.push(en ? 'Fix the biggest loss first with what you already have: changeovers, missing material or scrap.' : 'Arregla primero la mayor pérdida con lo que ya tienes: cambios de formato, falta de material o rechazos.');
    const m = [...r.partes].sort((a, b) => b.recupera - a.recupera)[0];
    if (m.recupera > 0) p.push(en ? `Almost all of the payback comes from “${m.n_en.toLowerCase()}”. If that number is not solid, do not sign.` : `Casi todo el retorno viene de «${m.n.toLowerCase()}». Si esa cifra no es sólida, no firmes.`);
    return p.slice(0, 4);
  }
  const api = { SUPUESTOS, EJEMPLO, TEXTO, TEXTO_EN, calcula, pasos };
  if (typeof module !== 'undefined') module.exports = api; else raiz.MOTOR = api;
})(this);
