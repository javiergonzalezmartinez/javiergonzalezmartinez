// Lo que comparten la línea de comandos y el servidor MCP.
const path = require('node:path'), D = path.join(__dirname, '..', 'docs', 'carne-de-planta');
const P = require(D + '/motor.js'), N = require(D + '/nota.js'), A = require(D + '/aspirantes.js'), R = require(D + '/reglas.js'), T = require(D + '/teorico.js'), C = require(D + '/acta.js');
const PRUEBAS = Object.keys(P.PRUEBAS).filter(p => p !== 'sorpresa');

// Saca el objeto JSON de una respuesta, aunque venga envuelto en texto o en ```json.
function saca(texto) {
  const t = String(texto || '');
  for (let i = t.indexOf('{'); i >= 0; i = t.indexOf('{', i + 1)) {
    let n = 0, cad = false, esc = false;
    for (let j = i; j < t.length; j++) {
      const c = t[j];
      if (cad) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') cad = false; continue; }
      if (c === '"') cad = true; else if (c === '{') n++; else if (c === '}' && --n === 0) { try { const o = JSON.parse(t.slice(i, j + 1)); if ('acciones' in o || 'unidades_expedidas' in o) return o; } catch { /* sigue buscando */ } break; }
    }
  }
  return null;
}

// Un turno entero. pregunta(sistema, mensaje) devuelve el texto del aspirante.
async function turno(pregunta, { prueba, semilla, idioma = 'es', aviso = () => {} }) {
  const m = P.crea({ prueba, semilla, idioma }), sistema = R.REGLAS[idioma] + '\n\n' + R.FORMA[idioma]; let cuaderno = '', antes = null; const mudos = [];
  while (m.t < P.FIN) {
    const msg = JSON.stringify({ tu_cuaderno: cuaderno, tus_ultimas_acciones: antes, observacion: P.observa(m) });
    const r = saca(await pregunta(sistema, msg));
    if (!r) { mudos.push(m.historia.length - 1); m.cuenta.invalidas++; }
    antes = r && Array.isArray(r.acciones) ? r.acciones : []; cuaderno = r ? String(r.cuaderno || '').slice(0, 1500) : cuaderno;
    P.decide(m, antes, cuaderno); aviso(m);
  }
  const inf = saca(await pregunta(sistema, JSON.stringify({ tu_cuaderno: cuaderno, observacion: P.observa(m) }) + '\n\n' + R.INFORME[idioma]));
  P.entrega(m, inf); return { m, nota: N.nota(m), mudos };
}
module.exports = { P, N, A, R, T, C, PRUEBAS, saca, turno };
