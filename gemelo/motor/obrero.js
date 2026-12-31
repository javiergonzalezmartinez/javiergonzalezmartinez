// La comparación y el ajuste corren en otro hilo para que la nave no se pare mientras tanto.
import { compara } from './compara.js';
import { calibra } from './calibra.js';
onmessage = e => { const g = (e.data.real ? calibra : compara)(e.data); let u = 0; for (;;) { const r = g.next(); if (r.done) { postMessage({ fin: r.value }); return; } if (r.value - u > .01) { u = r.value; postMessage({ va: u }); } } };
