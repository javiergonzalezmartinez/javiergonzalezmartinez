// Según la fábrica elegida arranca una planta u otra: la de coches tiene su propio motor, las demás comparten el de fab/.
import { elegida } from './cual.js';
if (elegida() === 'coches') import('./app.js'); else import('../fab/app.js');
