// Nombres que se ven en pantalla. Quien traiga su fábrica puede cambiarlos.
import { SKUS } from '../motor/datos.js';
export const NOMQ = { PR1: 'Prensa', CAT: 'Cataforesis', M1: 'Montaje de largueros', M2: 'Montaje de travesaños', M3: 'Montaje de bandejas', S1: 'Celda S1', S2: 'Celda S2', S3: 'Celda S3', S4: 'Celda S4' };
export const PLANTA = { nombre: '' }, DE_SERIE = { ...NOMQ }, PIEZA_SERIE = Object.fromEntries(Object.entries(SKUS).map(([k, s]) => [k, s.nombre]));
export const limpia = x => String(x ?? '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 34);
export function ponNombres(n = {}) { PLANTA.nombre = limpia(n.planta); for (const k in NOMQ) NOMQ[k] = limpia(n.maq?.[k]) || DE_SERIE[k]; for (const k in SKUS) SKUS[k].nombre = limpia(n.pieza?.[k]) || PIEZA_SERIE[k]; }
