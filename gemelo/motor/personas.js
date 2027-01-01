// Personas: plantilla con nombre, relevos, descansos, ausencias, cobertura de puestos y paseos por la nave.
import { PUESTOS, OFICINA, NOMBRES, LUGARES as L, TURNOS, laborable } from './datos.js';
import { ruta, enRuta } from './rutas.js';
import { MIN, HORA, DIA } from './nucleo.js';

const TABLERO = { Prensas: 'tabPrensas', Soldadura: 'tabSoldadura', Cataforesis: 'tabCatafo', Montaje: 'tabMontaje', Logística: 'tabLogistica', Calidad: 'tabPlanta', Mantenimiento: 'tabPlanta', Dirección: 'tabPlanta' };
export function personal(s) {
  const r = s.az('nombres'), usados = new Set(), nom = () => { for (let i = 0; ; i++) { const n = `${r.uno(NOMBRES)} ${'ABCDEFGHIJLMNOPRSTUVZ'[r.ent(0, 20)]}.`; if (!usados.has(n) || i > 50) { usados.add(n); return n; } } };
  s.gente = []; s.cob = {};
  for (const eq of ['A', 'B', 'C']) PUESTOS.forEach(([rol, zona, x, z, rot, id], i) => s.gente.push({ id: `${eq}${i}`, nombre: nom(), equipo: eq, rol, zona, puesto: [x, z], rot, clave: id, x: 77.6, z: 86, dentro: false, mov: null, hace: 'Fuera de turno', ant: +r.entre(.4, 24).toFixed(1), destreza: +r.entre(.93, 1.06).toFixed(3), faltas: 0 }));
  OFICINA.forEach(([rol, id], i) => s.gente.push({ id: 'O' + i, nombre: nom(), equipo: 'Oficina', rol, zona: 'Oficina', puesto: [85.5 + (i % 5) * 2.4, 88.2 + Math.floor(i / 5) * 3], rot: Math.PI, clave: id, x: 77.6, z: 86, dentro: false, mov: null, hace: 'Fuera de horario', ant: +r.entre(2, 22).toFixed(1), destreza: 1, faltas: 0 }));
  s.persona = c => s.gente.find(p => p.clave === c && p.dentro) || s.gente.find(p => p.clave === c);
  s.relevo = s.p.refuerzos; s.proc(turnos(s)); s.proc(oficina(s));
}
const enCorro = (c, i, n) => { const a = i / n * Math.PI * 1.25 - .3, d = 1.7 + (i % 3) * .75; return [c[0] + Math.cos(a) * d, c[1] + 1.1 + Math.sin(a) * d]; };
export function conPersonas(Planta) {
Planta.prototype.anda = function (p, a, hace) { if (p.mov) { const e = enRuta(p.mov.r, (this.t - p.mov.t0) / (p.mov.t1 - p.mov.t0 || 1)); p.x = e.x; p.z = e.z; } const r = ruta([p.x, p.z], a), v = 1.25, d = r.m / v; p.mov = { r, t0: this.t, t1: this.t + d }; p.hace = hace || p.hace; p.nm = (p.nm || 0) + 1; const n = p.nm; this.en(d, () => { if (p.nm === n) { p.mov = null; p.x = a[0]; p.z = a[1]; } }); return d; };
Planta.prototype.tomaTecnico = function () { const l = this.gente.filter(p => p.zona === 'Mantenimiento' && p.dentro && !p.ocupado); if (!l.length) return null; const p = l[0]; p.ocupado = true; return p; };
Planta.prototype.dejaTecnico = function (p) { p.ocupado = false; if (p.dentro) this.anda(p, p.puesto, 'En el taller'); };
}

function* turnos(s) {
  const r = s.az('gente');
  for (;;) {
    const d = s.diaN, lista = []; for (const e of [d, d + 1, d + 2, d + 3]) for (const k of s.turnosDia(e)) { const t = e * DIA + TURNOS[k][0] * HORA; if (t - 12 * MIN > s.t) lista.push([t, k, e]); }
    if (!lista.length) { yield 6 * HORA; continue; } lista.sort((a, b) => a[0] - b[0]); const [t, k, e] = lista[0]; const w = Math.floor(e / 7); // si se añade un sábado mientras espera, se revisa cada 6 horas
    if (t - 12 * MIN - s.t > 6 * HORA) { yield 6 * HORA; continue; } yield t - 12 * MIN - s.t;
    const eq = k === 'N' ? 'C' : (w % 2 === 0) === (k === 'M') ? 'A' : 'B', p0 = s.gripe && s.gripe.d === e ? s.gripe.p : s.p.absentismo; const equipo = s.gente.filter(p => p.equipo === eq), faltan = [], van = [];
    for (const p of equipo) { if (r.si(p0)) { faltan.push(p); p.faltas++; p.hace = 'Ausente hoy'; } else van.push(p); }
    s.hoy.ausentes += faltan.length; s.hoy.plantilla += equipo.length; s.ausentes = faltan; s.turnoEq = eq; s.coste.personas += van.length * 8 * s.p.costeHora + (s.p.refuerzos + Math.max(0, s.p.carretillas - s.p.sinConductor)) * 8 * s.p.costeHora;
    // cobertura: primero refuerzos, después jefaturas de equipo; si no queda nadie, el puesto se queda vacío
    s.en(12 * MIN - 1, () => { s.cob = {}; let ref = s.p.refuerzos + (s.refExtra || 0); s.refExtra = 0; const jefes = van.filter(p => /^J[PSCM]$/.test(p.clave)); const criticos = faltan.filter(p => /^(PR1|S\d|M\d\.\d)$/.test(p.clave)); for (const p of van) s.cob[p.clave] = { p, ef: p.destreza }; s.cubiertos = []; for (const f of criticos) { if (ref-- > 0) { s.cob[f.clave] = { p: { nombre: 'Refuerzo ETT' }, ef: .88 }; s.cubiertos.push([f, 'refuerzo de ETT', .88]); } else if (jefes.length) { const j = jefes.pop(); s.cob[f.clave] = { p: j, ef: .94 }; s.cubiertos.push([f, j.nombre, .94]); s.en(11 * MIN, () => s.anda(j, f.puesto, `Cubre ${f.rol}`)); } else { s.cob[f.clave] = { p: null, ef: 0 }; s.cubiertos.push([f, null, 0]); } } if (faltan.length) s.log('RRHH', `${faltan.length} ausencias en el turno. ${s.cubiertos.filter(c => c[2]).length} puestos cubiertos, ${s.cubiertos.filter(c => !c[2]).length} sin cubrir`, 'RRHH', s.cubiertos.some(c => !c[2]) ? 2 : 1); });
    const zonas = {}; for (const p of van) (zonas[p.zona] = zonas[p.zona] || []).push(p); const fin = (TURNOS[k][1] - TURNOS[k][0]) * HORA;
    for (const p of van) { const l = zonas[p.zona], i = l.indexOf(p); s.en(r.entre(0, 7) * MIN, () => { p.x = L.entrada[0] + r.entre(-.8, .8); p.z = L.entrada[1]; p.dentro = true; p.ocupado = false; s.anda(p, s.p.reuniones ? enCorro(L[TABLERO[p.zona]], i, l.length) : p.puesto, s.p.reuniones ? 'Reunión de turno' : 'En su puesto'); }); if (s.p.reuniones) s.en(22 * MIN, () => p.ocupado || s.anda(p, p.puesto, 'En su puesto')); s.en(12 * MIN + 4 * HORA, () => p.ocupado || s.anda(p, [110 + (i % 6) * 1.7 + (l.length % 3) * .4, 87.4 + (p.id.charCodeAt(1) % 4) * 1.35], 'Descanso')); s.en(12 * MIN + 4 * HORA + 17 * MIN, () => p.ocupado || s.anda(p, p.puesto, 'En su puesto')); s.en(12 * MIN + fin, () => { s.anda(p, L.entrada, 'Se va a casa'); s.en(4 * MIN, () => { p.dentro = false; p.ocupado = false; p.hace = 'Fuera de turno'; }); }); }
    yield 13 * MIN;
  }
}
function* oficina(s) { const r = s.az('ofi'); for (;;) { const d = s.diaN; if (laborable(d)) { yield 7.7 * HORA; const l = s.gente.filter(p => p.equipo === 'Oficina'); s.coste.personas += l.length * 8 * 34; l.forEach(p => { s.en(r.entre(0, 12) * MIN, () => { p.x = 77.6; p.z = 86; p.dentro = true; s.anda(p, p.puesto, 'En la oficina'); }); s.en(9.3 * HORA, () => { s.anda(p, L.entrada, 'Se va a casa'); s.en(2 * MIN, () => { p.dentro = false; p.hace = 'Fuera de horario'; }); }); }); } yield (d + 1) * DIA - s.t + 1; } }
