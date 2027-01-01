// Las cuentas largas corren en otro hilo para que la nave no se pare mientras tanto.
import { compara } from './compara.js';
import { calibra } from './calibra.js';
import { mide, explora } from '../fab/agentes.js';
onmessage = e => { const d = e.data, g = d.op === 'mide' ? mide(d.D, d.E, d.cambios, d.o) : d.op === 'busca' ? explora(d.D, d.P, d.o) : (d.real ? calibra : compara)(d); let u = 0; for (;;) { const r = g.next(); if (r.done) { postMessage({ fin: r.value }); return; } const v = r.value; if (d.op === 'busca') { if (v.f - u > .03) { u = v.f; postMessage({ va: v }); } } else if (v - u > .01) { u = v; postMessage({ va: u }); } } };
