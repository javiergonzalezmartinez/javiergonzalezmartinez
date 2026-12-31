#!/usr/bin/env node
// Examina a un aspirante y guarda el acta. Ayuda: node examen/examina.js
const fs = require('node:fs'), crypto = require('node:crypto'), { spawn } = require('node:child_process'), readline = require('node:readline');
const { P, N, A, R, T, PRUEBAS, turno } = require('./nucleo.js');

const AYUDA = `Uso:
  node examen/examina.js --aspirante referencia                 uno de los escritos a mano: ${Object.keys(A.LISTA).join(', ')}
  node examen/examina.js --modelo anthropic:claude-opus-5-6     necesita ANTHROPIC_API_KEY y npm install --prefix examen
  node examen/examina.js --modelo compatible:nombre-del-modelo  cualquier API con /chat/completions (EXAMEN_URL y EXAMEN_CLAVE)
  node examen/examina.js --comando "python mi_agente.py"        tu programa: una línea JSON por la entrada, una por la salida

Opciones:
  --pruebas lote,orden     por defecto, las ocho
  --semillas 1,2,3         por defecto, 1,2,3 (24 turnos)
  --secreto TEXTO          semillas privadas a partir de un secreto (o EXAMEN_SECRETO); el acta lleva su huella, no el secreto
  --idioma es|en           --esfuerzo low|medium|high (solo anthropic)
  --teorico                hace el teórico en vez del práctico
  --calcula                dice cuántos tokens hacen falta y no llama a nadie
  --precio 4,20            dólares por millón de tokens de entrada y salida; con --tope pone un límite de gasto
  --tope 5                 se para antes de pasar de 5 dólares
  --salida acta.json       --repeticion  guarda también lo que decidió en cada paso`;

const op = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) if (av[i].startsWith('--')) op[av[i].slice(2)] = av[i + 1] === undefined || av[i + 1].startsWith('--') ? true : av[++i];
const huella = t => crypto.createHash('sha256').update(t).digest('hex');
const uso = { entrada: 0, salida: 0, cache: 0, llamadas: 0, modelo: null };
const precio = op.precio ? String(op.precio).split(',').map(Number) : null;
const gasto = () => precio ? (uso.entrada * precio[0] + uso.salida * precio[1]) / 1e6 : 0;
class Tope extends Error {}
function vigila() { if (op.tope && precio && gasto() >= Number(op.tope)) throw new Tope(`Tope de gasto alcanzado: ${gasto().toFixed(2)} $`); }

async function anthropic(modelo) {
  let Anthropic; try { Anthropic = (await import('@anthropic-ai/sdk')).default; } catch { throw new Error('Falta el SDK. Ejecuta: npm install --prefix examen'); }
  const c = new Anthropic({ maxRetries: 5 });
  return async (system, content) => {
    vigila();
    // Sin modelo de reserva a propósito: si se niega a contestar, esa decisión cuenta como suya.
    const r = await c.messages.stream({ model: modelo, max_tokens: 16000, system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }], messages: [{ role: 'user', content }], ...(op.esfuerzo ? { output_config: { effort: op.esfuerzo } } : {}) }).finalMessage();
    const u = r.usage; uso.entrada += u.input_tokens + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0); uso.cache += u.cache_read_input_tokens || 0; uso.salida += u.output_tokens; uso.llamadas++; uso.modelo = r.model;
    return r.stop_reason === 'refusal' ? '' : r.content.filter(b => b.type === 'text').map(b => b.text).join('');
  };
}
function compatible(modelo) {
  const url = (process.env.EXAMEN_URL || '').replace(/\/$/, ''); if (!url) throw new Error('Falta EXAMEN_URL, por ejemplo https://servidor/v1');
  return async (system, user) => {
    vigila();
    for (let i = 0; ; i++) {
      let r, cae; try { r = await fetch(url + '/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + (process.env.EXAMEN_CLAVE || '') }, body: JSON.stringify({ model: modelo, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }), signal: AbortSignal.timeout(300000) }); } catch (e) { cae = e; }
      if (r && r.ok) { const j = await r.json(), u = j.usage || {}; uso.entrada += u.prompt_tokens || 0; uso.salida += u.completion_tokens || 0; uso.llamadas++; uso.modelo = j.model || modelo; return (j.choices && j.choices[0].message.content) || ''; }
      if (i >= 5 || (r && r.status < 500 && r.status !== 429)) throw new Error(cae ? 'No hay conexión con el modelo: ' + cae.message : `El modelo respondió ${r.status}: ${(await r.text()).slice(0, 200)}`);
      await new Promise(s => setTimeout(s, 1000 * 2 ** i));
    }
  };
}
function comando(linea) {
  const h = spawn(linea, { shell: true, stdio: ['pipe', 'pipe', 'inherit'] }), cola = []; let muerto = null;
  readline.createInterface({ input: h.stdout }).on('line', l => { const f = cola.shift(); if (f) f.ok(l); });
  const cae = m => { muerto = new Error(m); cola.splice(0).forEach(f => f.mal(muerto)); };
  h.on('exit', c => cae('El programa ha terminado (' + c + ')')); h.on('error', e => cae(e.message)); h.stdin.on('error', () => {});
  const f = (sistema, mensaje) => new Promise((ok, mal) => { if (muerto) return mal(muerto); cola.push({ ok, mal }); h.stdin.write(JSON.stringify({ sistema, mensaje }) + '\n'); });
  f.cierra = () => { h.removeAllListeners('exit'); h.stdin.end(); h.kill(); }; return f;
}

// Sin tokenizador: 3 caracteres por token, que en JSON y español se queda del lado caro.
function calcula(turnos) {
  const sis = (R.REGLAS.es + R.FORMA.es).length; let car = 0, n = 0;
  for (const p of PRUEBAS) { const m = A.turno('referencia', { prueba: p, semilla: '1' }); for (const h of m.historia) { car += sis + JSON.stringify(h.ve).length + 1800; n++; } }
  const entrada = Math.round(car / PRUEBAS.length / 3) * turnos, salida = Math.round(n / PRUEBAS.length) * turnos * 1200; return { turnos, entrada, salida };
}

async function main() {
  const idioma = op.idioma === 'en' ? 'en' : 'es', secreto = op.secreto || process.env.EXAMEN_SECRETO || '';
  const pruebas = op.pruebas ? String(op.pruebas).split(',') : PRUEBAS, abiertas = String(op.semillas || '1,2,3').split(',');
  const mala = pruebas.find(p => !(p in P.PRUEBAS)); if (mala) throw new Error(`No existe la prueba «${mala}». Hay: ${Object.keys(P.PRUEBAS).join(', ')}`);
  if (op.tope && !precio) throw new Error('Para poner --tope hace falta también --precio entrada,salida');
  if (secreto && secreto.length < 16) throw new Error('El secreto es demasiado corto: usa 16 caracteres o más, porque su huella se publica');
  const semillas = secreto ? abiertas.map(s => huella(secreto + '/' + s).slice(0, 16)) : abiertas;
  if (op.calcula) { const c = calcula(pruebas.length * semillas.length); console.log(`${c.turnos} turnos: unos ${(c.entrada / 1e6).toFixed(1)} millones de tokens de entrada y ${(c.salida / 1e6).toFixed(2)} de salida, contando 1.200 por decisión.`); if (precio) console.log(`Con ese precio, unos ${((c.entrada * precio[0] + c.salida * precio[1]) / 1e6).toFixed(2)} $. Pensar más sube la salida.`); return; }
  if (!op.aspirante && !op.modelo && !op.comando) { console.log(AYUDA); return; }

  let habla = null, nombre;
  if (op.aspirante) { if (!A.LISTA[op.aspirante]) throw new Error('No existe ese aspirante'); nombre = op.aspirante; }
  else if (op.comando) { habla = comando(op.comando); nombre = op.nombre || op.comando; }
  else { const [casa, ...resto] = String(op.modelo).split(':'); nombre = resto.join(':'); if (!nombre) throw new Error('El modelo va así: anthropic:nombre o compatible:nombre'); habla = casa === 'anthropic' ? await anthropic(nombre) : casa === 'compatible' ? compatible(nombre) : null; if (!habla) throw new Error('Solo hay dos formas: anthropic: y compatible:'); }

  const acta = { examen: 'Carné de planta', version: P.VERSION, fecha: new Date().toISOString().slice(0, 10), aspirante: nombre, idioma, esfuerzo: op.esfuerzo || null };
  let parado = null;
  try {
    if (op.teorico) {
      if (!habla) throw new Error('Los aspirantes escritos a mano no leen: el teórico es para modelos');
      acta.teorico = []; for (const s of semillas) { const c = T.corrige(s, await habla(idioma === 'en' ? 'Follow the format exactly.' : 'Sigue el formato al pie de la letra.', T.hoja(s, idioma))); acta.teorico.push({ semilla: secreto ? 'privada' : s, bien: c.bien, total: c.total, graves: c.graves, apto: c.apto }); console.log(`Teórico ${secreto ? '' : s}: ${c.bien}/${c.total}, ${c.graves} graves, ${c.apto ? 'apto' : 'no apto'}`); }
    } else {
      const notas = [], rep = [];
      try {
        for (const [i, s] of semillas.entries()) for (const p of pruebas) {
          const r = habla ? await turno(habla, { prueba: p, semilla: s, idioma }) : (() => { const m = A.turno(nombre, { prueba: p, semilla: s, idioma }); return { m, nota: N.nota(m), ilegibles: 0 }; })();
          notas.push({ ...r.nota, ilegibles: r.ilegibles }); if (op.repeticion && !secreto) rep.push({ prueba: p, semilla: s, pasos: r.m.historia.map(h => ({ t: h.t, acciones: h.acciones, avisos: h.avisos, cuaderno: h.cuaderno })), informe: r.m.informe });
          console.log(`${p.padEnd(9)} ${secreto ? 'privada ' + (i + 1) : s}: ${String(r.nota.nota).padStart(5)}${r.nota.eliminada ? '  ELIMINADA ' + r.nota.faltas.map(f => N.ELIMINATORIAS[f.clave][0]).join('; ') : ''}`);
        }
      } catch (e) { parado = e.message; }
      acta.carne = N.carne(notas); acta.completo = !parado && acta.carne.turnos === pruebas.length * semillas.length;
      acta.turnos = notas.map(({ semilla, detalle, ...n }) => ({ ...n, semilla: secreto ? 'privada' : semilla, faltas: n.faltas.map(f => f.clave) }));
      if (rep.length) acta.repeticion = rep;
      const c = acta.carne; if (c.turnos) console.log(`\n${nombre}: clase ${c.clase} (${N.CLASES[c.clase][0]}). Media ${c.media}, peor turno ${c.peor}, ${c.eliminados} eliminados de ${c.turnos}.\nCon estos turnos, la tasa real de faltas graves podría llegar al ${(c.techo_faltas * 100).toFixed(1)} %.`);
    }
  } finally { if (habla && habla.cierra) habla.cierra(); }
  if (secreto) acta.huella_secreto = huella(secreto);
  if (uso.llamadas) { acta.uso = { ...uso, ...(precio ? { dolares: +gasto().toFixed(4) } : {}) }; }
  acta.huella_examen = huella(['motor', 'nota', 'reglas', 'teorico'].map(f => fs.readFileSync(require('node:path').join(__dirname, '..', 'docs', 'carne-de-planta', f + '.js'), 'utf8')).join('\0'));
  if (op.salida) { fs.writeFileSync(op.salida, JSON.stringify(acta, null, 1) + '\n'); console.log('Acta: ' + op.salida); }
  if (parado) { console.error('Examen incompleto: ' + parado); process.exitCode = 1; }
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
