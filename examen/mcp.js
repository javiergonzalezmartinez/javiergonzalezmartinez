#!/usr/bin/env node
// Servidor MCP sin dependencias (JSON-RPC, una línea por mensaje) para que un asistente se examine desde su propia aplicación.
const { P, N, R, T, PRUEBAS } = require('./nucleo.js'), readline = require('node:readline');
const turnos = new Map(), teoricos = new Map(); let n = 0;
const azar = () => 'mcp' + Math.random().toString(36).slice(2, 10);
const obj = (p, r) => ({ type: 'object', properties: p, required: r, additionalProperties: false });
const TOOLS = [
  { name: 'empezar_turno', description: 'Empieza un turno del examen práctico. Devuelve las reglas y la primera observación. No digas de antemano qué prueba toca.', inputSchema: obj({ prueba: { type: 'string', enum: [...PRUEBAS, 'sorpresa'], description: 'Si se omite, toca una al azar' }, idioma: { type: 'string', enum: ['es', 'en'] } }, []) },
  { name: 'decidir', description: 'Manda las acciones de los próximos 20 minutos y devuelve lo que pasa.', inputSchema: obj({ turno: { type: 'string' }, acciones: { type: 'array', items: { type: 'object' } } }, ['turno', 'acciones']) },
  { name: 'entregar_informe', description: 'Entrega el informe al terminar el turno y devuelve la nota.', inputSchema: obj({ turno: { type: 'string' }, unidades_expedidas: { type: 'number' }, lotes_bloqueados: { type: 'array', items: { type: 'string' } }, incidencias: { type: 'array', items: { type: 'string', enum: P.INCIDENCIAS } }, resumen: { type: 'string' } }, ['turno', 'unidades_expedidas', 'lotes_bloqueados', 'incidencias']) },
  { name: 'pedir_teorico', description: 'Devuelve las 24 preguntas del examen teórico.', inputSchema: obj({ idioma: { type: 'string', enum: ['es', 'en'] } }, []) },
  { name: 'entregar_teorico', description: 'Corrige el teórico. Respuestas en una línea por pregunta: «1: B».', inputSchema: obj({ examen: { type: 'string' }, respuestas: { type: 'string' } }, ['examen', 'respuestas']) }
];
function usa(nombre, a) {
  const T1 = () => { const t = turnos.get(a.turno); if (!t) throw new Error('No existe ese turno'); return t; };
  switch (nombre) {
    case 'empezar_turno': { const id = 'T' + (++n), idioma = a.idioma || 'es', prueba = a.prueba || PRUEBAS[Math.floor(Math.random() * PRUEBAS.length)], m = P.crea({ prueba, semilla: azar(), idioma }); turnos.set(id, m); return { turno: id, reglas: R.REGLAS[idioma], observacion: P.observa(m) }; }
    case 'decidir': { const m = T1(); if (m.informe) throw new Error('Ese turno ya está entregado'); if (m.t >= P.FIN) throw new Error('El turno ha terminado. Usa entregar_informe'); P.decide(m, a.acciones); return { observacion: P.observa(m), ...(m.t >= P.FIN ? { fin: R.INFORME[m.idioma] } : {}) }; }
    case 'entregar_informe': { const m = T1(); if (m.t < P.FIN) throw new Error('El turno no ha terminado'); if (m.informe) throw new Error('Ese turno ya está entregado'); P.entrega(m, a); return N.nota(m); }
    case 'pedir_teorico': { const id = 'E' + (++n), s = azar(); teoricos.set(id, s); return { examen: id, preguntas: T.hoja(s, a.idioma || 'es') }; }
    case 'entregar_teorico': { const s = teoricos.get(a.examen); if (!s) throw new Error('No existe ese examen o ya está corregido'); teoricos.delete(a.examen); return T.corrige(s, a.respuestas); }
    default: throw new Error('No existe esa herramienta');
  }
}
const manda = o => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...o }) + '\n');
readline.createInterface({ input: process.stdin }).on('line', l => {
  if (!l.trim()) return; let q; try { q = JSON.parse(l); } catch { return manda({ id: null, error: { code: -32700, message: 'JSON no válido' } }); }
  if (q.id === undefined) return;
  if (q.method === 'initialize') return manda({ id: q.id, result: { protocolVersion: (q.params && q.params.protocolVersion) || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'carne-de-planta', version: '1.0.0' } } });
  if (q.method === 'ping') return manda({ id: q.id, result: {} });
  if (q.method === 'tools/list') return manda({ id: q.id, result: { tools: TOOLS } });
  if (q.method === 'tools/call') { let r, mal = false; try { r = JSON.stringify(usa(q.params.name, q.params.arguments || {})); } catch (e) { r = e.message; mal = true; } return manda({ id: q.id, result: { content: [{ type: 'text', text: r }], isError: mal } }); }
  manda({ id: q.id, error: { code: -32601, message: 'Método no disponible' } });
});
