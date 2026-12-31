// Datos maestros de la planta. Todo es ficticio; las cifras marcadas en fuentes.js salen de fuentes públicas.
export const SKUS = {
  'LAR-I': { nombre: 'Larguero izquierdo', fam: 'LAR', porCoche: 1, celda: 'S1', linea: 'M1', precio: 18.5, percha: 8, carro: 16, rack: 20, puntos: 24, color: '#3d7ea6', bom: { P10I: 1, P11: 1 }, compra: { TUE: 4, CAS: 2, ETQ: 1 } },
  'LAR-D': { nombre: 'Larguero derecho', fam: 'LAR', porCoche: 1, celda: 'S2', linea: 'M1', precio: 18.5, percha: 8, carro: 16, rack: 20, puntos: 24, color: '#3d7ea6', bom: { P10D: 1, P11: 1 }, compra: { TUE: 4, CAS: 2, ETQ: 1 } },
  'TRA': { nombre: 'Travesaño', fam: 'TRA', porCoche: 2, celda: 'S3', linea: 'M2', precio: 11.9, percha: 10, carro: 20, rack: 30, puntos: 14, color: '#d98a2b', bom: { P20: 1, P21: 2 }, compra: { TUE: 2, TOR: 4, ETQ: 1 } },
  'BAN': { nombre: 'Bandeja de batería', fam: 'BAN', porCoche: 1, celda: 'S4', linea: 'M3', precio: 62, percha: 4, carro: 8, rack: 8, puntos: 40, color: '#5b9a68', bom: { P30: 1, P31: 2 }, compra: { TUE: 8, JUN: 1, TAP: 2, TOR: 12, ETQ: 1 } },
};
export const LSKU = Object.keys(SKUS);

// Pieza estampada: contenedor y troquel del que sale
export const PIEZAS = {
  P10I: { nombre: 'Perfil izquierdo', troquel: 'T10', cont: 60 }, P10D: { nombre: 'Perfil derecho', troquel: 'T10', cont: 60 },
  P11: { nombre: 'Refuerzo de larguero', troquel: 'T11', cont: 200 },
  P20: { nombre: 'Cuerpo de travesaño', troquel: 'T20', cont: 80 }, P21: { nombre: 'Soporte de travesaño', troquel: 'T21', cont: 300 },
  P30: { nombre: 'Fondo de bandeja', troquel: 'T30', cont: 30 }, P31: { nombre: 'Lateral de bandeja', troquel: 'T31', cont: 120 },
};
// kg por golpe = espesor (mm) × ancho (m) × avance (m) × 7,85
export const TROQUELES = {
  T10: { nombre: 'Perfiles izq. + dcho.', bob: 'B180', avance: 0.80, gpm: 13, tn: 720, sale: { P10I: 1, P10D: 1 }, peso: 14.5 },
  T11: { nombre: 'Refuerzo ×2', bob: 'B150', avance: 0.45, gpm: 18, tn: 260, sale: { P11: 2 }, peso: 6.2 },
  T20: { nombre: 'Cuerpo de travesaño', bob: 'B200', avance: 0.50, gpm: 16, tn: 480, sale: { P20: 1 }, peso: 9.1 },
  T21: { nombre: 'Soporte ×4', bob: 'B150', avance: 0.40, gpm: 18, tn: 240, sale: { P21: 4 }, peso: 5.4 },
  T30: { nombre: 'Fondo de bandeja', bob: 'B120A', avance: 1.10, gpm: 11, tn: 760, sale: { P30: 1 }, peso: 18.8 },
  T31: { nombre: 'Lateral ×2', bob: 'B120', avance: 0.90, gpm: 14, tn: 390, sale: { P31: 2 }, peso: 8.7 },
};
export const BOBINAS = {
  B180: { nombre: 'DP780 galvanizado 1,8 × 640', esp: 1.8, ancho: 0.64, kg: 8000, eur: 0.93, calidad: 'DP780' },
  B150: { nombre: 'HC420LA galvanizado 1,5 × 300', esp: 1.5, ancho: 0.30, kg: 4500, eur: 0.84, calidad: 'HC420LA' },
  B200: { nombre: 'HC420LA galvanizado 2,0 × 420', esp: 2.0, ancho: 0.42, kg: 6000, eur: 0.84, calidad: 'HC420LA' },
  B120A: { nombre: 'DX54D galvanizado 1,2 × 1350', esp: 1.2, ancho: 1.35, kg: 10000, eur: 0.78, calidad: 'DX54D' },
  B120: { nombre: 'DX54D galvanizado 1,2 × 500', esp: 1.2, ancho: 0.50, kg: 6000, eur: 0.78, calidad: 'DX54D' },
};
export const kgGolpe = t => { const T = TROQUELES[t], B = BOBINAS[T.bob]; return B.esp * B.ancho * T.avance * 7.85; };
export const COMPRAS = {
  TUE: { nombre: 'Tuerca remachable M8', palet: 12000, lote: 3, eur: 0.09, plazo: 8, prov: 'Fijaciones' },
  CAS: { nombre: 'Casquillo 12 mm', palet: 4000, lote: 2, eur: 0.31, plazo: 10, prov: 'Mecanizados' },
  TOR: { nombre: 'Tornillo M8×25', palet: 15000, lote: 3, eur: 0.07, plazo: 8, prov: 'Fijaciones' },
  JUN: { nombre: 'Junta de bandeja', palet: 600, lote: 3, eur: 4.6, plazo: 6, prov: 'Juntas' },
  TAP: { nombre: 'Tapón de drenaje', palet: 5000, lote: 1, eur: 0.22, plazo: 12, prov: 'Juntas' },
  ETQ: { nombre: 'Etiqueta de trazabilidad', palet: 20000, lote: 1, eur: 0.03, plazo: 7, prov: 'Etiquetas' },
};
// Peso de un palé lleno, con su madera (supuesto)
export const KG_PALE = { TUE: 120, CAS: 165, TOR: 250, JUN: 235, TAP: 55, ETQ: 85 };
export const PROVEEDORES = {
  Acero: { nombre: 'Centro de servicio de acero', plazo: 9, tarde: 0.10, retraso: 1.4 },
  Fijaciones: { nombre: 'Fijaciones', tarde: 0.08, retraso: 1.5 }, Mecanizados: { nombre: 'Mecanizados', tarde: 0.12, retraso: 2 },
  Juntas: { nombre: 'Juntas y tapones', tarde: 0.15, retraso: 1.6 }, Etiquetas: { nombre: 'Etiquetas', tarde: 0.04, retraso: 1 },
};

// Modo de fallo: [nombre, horas de marcha entre fallos, beta de Weibull, minutos de reparación, señal que avisa, repuesto]
// En soldadura, el reparto entre modos es el de un estudio real con 460 averías (ver fuentes.js).
const SOLD = [
  ['Fallo de agua de refrigeración', 95, 1.6, 14, 'Caudal de agua', 'Caudalímetro'], ['Fresado de electrodos', 80, 1.8, 11, 'Desgaste de fresa', 'Cuchilla de fresado'],
  ['Brida de utillaje', 60, 1.7, 18, 'Tiempo de cierre', 'Cilindro de brida'], ['Barrera de seguridad', 60, 1.0, 8, null, null],
  ['Robot bloqueado', 50, 1.0, 16, null, null], ['Detector de pieza', 35, 1.3, 12, 'Señal del detector', 'Detector inductivo'],
  ['Soldadura floja', 30, 1.4, 20, 'Resistencia dinámica', 'Caña portaelectrodos'], ['Pieza atascada', 20, 1.0, 9, null, null],
  ['Punto incompleto', 15, 1.2, 15, 'Corriente', 'Cable secundario'], ['Punto fuera de sitio', 15, 1.0, 22, null, null],
].map(([n, peso, b, m, s, r]) => [n, 10 * 460 / peso, b, m, s, r]);
export const MODOS = {
  prensa: [
    ['Embrague-freno', 420, 2.4, 95, 'Ángulo de parada', 'Kit de fricción'], ['Alimentador de rodillos', 130, 1.8, 32, 'Error de avance', 'Servomotor'],
    ['Sensor de protección de troquel', 42, 1.2, 12, 'Falsos disparos', 'Detector inductivo'], ['Engrase centralizado', 170, 1.9, 26, 'Presión de aceite', 'Bomba de engrase'],
    ['Evacuación de retal', 36, 1.1, 14, 'Amperios de la cinta', null], ['Amarre hidráulico', 260, 1.8, 40, 'Presión de amarre', 'Junta hidráulica'],
  ],
  soldadura: SOLD,
  catafo: [
    ['Cadena del transportador', 330, 2.2, 55, 'Elongación de cadena', 'Eslabón y rodillo'], ['Bomba de circulación', 260, 1.9, 38, 'Vibración', 'Cierre mecánico'],
    ['Rectificador', 460, 1.5, 48, 'Rizado de corriente', 'Módulo de tiristores'], ['Quemador del horno', 240, 1.6, 34, 'Llama', 'Electrodo de ionización'],
    ['Percha enganchada', 85, 1.0, 13, null, null],
  ],
  montaje: [
    ['Atornillador', 95, 1.6, 15, 'Par residual', 'Cabezal de atornillado'], ['Remachadora de tuercas', 70, 1.7, 17, 'Fuerza de remachado', 'Mandril'],
    ['Lector de códigos', 85, 1.0, 7, null, null], ['Banco de prueba', 120, 1.5, 21, 'Deriva de la referencia', 'Junta de estanqueidad'],
  ],
};
// kW según lo que hace la máquina
export const KW = { prensa: { marcha: 165, espera: 38 }, soldadura: { marcha: 42, espera: 9 }, catafo: { marcha: 235, espera: 120 }, montaje: { marcha: 11, espera: 4 }, fijo: { marcha: 95, espera: 40 } };

// Montaje: puestos con sus tareas elementales (segundos)
export const LINEAS = {
  M1: { nombre: 'Montaje de largueros', z: 50, fam: ['LAR-I', 'LAR-D'], puestos: [
    { n: 'Tuercas remachables', usa: { TUE: 4 }, tareas: [['Coger pieza y colocar', 6], ['Leer código', 2], ['Remachar 4 tuercas', 22], ['Pasar pieza', 4]] },
    { n: 'Casquillos', usa: { CAS: 2 }, tareas: [['Colocar casquillos', 9], ['Prensar 2 casquillos', 18], ['Control visual', 5], ['Pasar pieza', 4]] },
    { n: 'Etiqueta y grabado', usa: { ETQ: 1 }, tareas: [['Pegar etiqueta', 7], ['Grabar láser', 14], ['Verificar código', 4], ['Pasar pieza', 4]] },
    { n: 'Visión y embalaje', prueba: 'Visión', tareas: [['Prueba de visión', 15], ['Colocar en contenedor', 12], ['Confirmar en MES', 5]] }] },
  M2: { nombre: 'Montaje de travesaños', z: 60, fam: ['TRA'], puestos: [
    { n: 'Tuercas remachables', usa: { TUE: 2 }, tareas: [['Coger pieza y colocar', 6], ['Leer código', 2], ['Remachar 2 tuercas', 14], ['Pasar pieza', 4]] },
    { n: 'Atornillado', usa: { TOR: 4, ETQ: 1 }, tareas: [['Presentar tornillos', 9], ['Atornillar a 25 N·m', 16], ['Pegar etiqueta', 5], ['Pasar pieza', 4]] },
    { n: 'Visión y embalaje', prueba: 'Visión', tareas: [['Prueba de visión', 14], ['Colocar en contenedor', 11], ['Confirmar en MES', 5]] }] },
  M3: { nombre: 'Montaje de bandejas', z: 70, fam: ['BAN'], puestos: [
    { n: 'Tuercas remachables', usa: { TUE: 8 }, tareas: [['Cargar con manipulador', 14], ['Leer código', 2], ['Remachar 8 tuercas', 42], ['Pasar pieza', 6]] },
    { n: 'Junta', usa: { JUN: 1 }, tareas: [['Limpiar asiento', 16], ['Colocar junta', 38], ['Control visual', 8], ['Pasar pieza', 6]] },
    { n: 'Tapones y tornillos', usa: { TAP: 2, TOR: 12 }, tareas: [['Colocar tapones', 10], ['Atornillar 12 a 25 N·m', 46], ['Pasar pieza', 6]] },
    { n: 'Prueba de fugas', prueba: 'Fugas', tareas: [['Conectar y llenar', 14], ['Estabilizar', 18], ['Medir', 24], ['Vaciar', 8]] },
    { n: 'Etiqueta y embalaje', usa: { ETQ: 1 }, tareas: [['Pegar etiqueta', 8], ['Foto final', 10], ['Colocar en contenedor', 32], ['Confirmar en MES', 6]] }] },
};
// Celdas de soldadura
export const CELDAS = {
  S1: { sku: 'LAR-I', robots: 2, carga: 14, descarga: 8, mig: 0, x: 87.5 }, S2: { sku: 'LAR-D', robots: 2, carga: 14, descarga: 8, mig: 0, x: 103 },
  S3: { sku: 'TRA', robots: 2, carga: 9, descarga: 6, mig: 0, x: 118.5 }, S4: { sku: 'BAN', robots: 4, carga: 16, descarga: 9, mig: 18, x: 136 },
};
export const SEG_PUNTO = 2.5; // 209 puntos en 532 s
// Cataforesis: tramos en metros de cadena desde el colgado. A 2,4 m por paso de 126 s: 1,14 m/min
export const PASO_M = 2.4;
export const BANOS = [
  ['Colgado', 0, 8, '#8a9099'], ['Desengrase', 8, 11.5, '#6f8f9f'], ['Lavado', 11.5, 13, '#7fb3c8'], ['Activado', 13, 14.5, '#9aa7b0'], ['Fosfatado', 14.5, 18, '#a39a6b'],
  ['Lavado con agua desionizada', 18, 20, '#7fb3c8'], ['Cataforesis', 20, 24, '#23262b'], ['Lavado con ultrafiltrado', 24, 27, '#55606b'], ['Escurrido', 27, 57, '#8a9099'],
  ['Horno a 175 °C', 57, 82, '#c2542e'], ['Enfriado', 82, 91, '#8a9099'], ['Descolgado', 91, 96, '#8a9099'],
];
// Pasos del cambio de troquel. interno: con la prensa parada. Suman 32 min internos.
export const PASOS_CAMBIO = [
  ['Traer el troquel siguiente', 9, false], ['Preparar calibres y hoja de proceso', 6, false],
  ['Vaciar la línea y cortar el fleje', 2.5, true], ['Soltar amarres', 2, true], ['Sacar la mesa con el troquel', 3, true], ['Meter el troquel nuevo', 4, true], ['Amarrar y conectar sensores', 3, true],
  ['Cargar receta: altura, fuerza y avance', 1.5, true], ['Enhebrar el fleje', 6, true], ['Golpes de ajuste', 4, true], ['Verificar la primera pieza', 6, true],
  ['Devolver el troquel anterior', 8, false],
];

// Plano de la nave en metros: x hacia el este, z hacia el sur
// La nave de producción va de x = 18 a 150. Al oeste, cruzando la calle, dos almacenes: materia prima al norte y terminado al sur, con los muelles en x = -58.
export const NAVE = { x0: 18, x1: 150, z0: 0, z1: 80 }, ALM = { x0: -58, x1: 2, mp: [0, 37], pt: [43, 80] }, PATIO = -1.15; // el patio está más bajo: la caja del camión queda a ras de almacén
// x: dónde queda la trasera del camión. El de bobinas entra marcha atrás en un foso, debajo del puente grúa
export const MUELLES = { E1: { x: -29.5, z: 9, n: 'Bobinas' }, E2: { x: -58.4, z: 25.5, n: 'Componentes' }, E3: { x: -58.4, z: 31, n: 'Componentes' }, S1: { x: -58.4, z: 50, n: 'Expedición' }, S2: { x: -58.4, z: 58, n: 'Expedición' }, S3: { x: -58.4, z: 66, n: 'Expedición' } };
export const PASILLOS = [ // [x1,z1,x2,z2]
  [-40, 40, 147, 40], [-40, 22, -40, 77.4], [-1, 22, -1, 77.4], [-40, 30.5, -1, 30.5], [-40, 50.7, -1, 50.7], [-40, 56.7, -1, 56.7], [-40, 62.7, -1, 62.7], [-40, 68.7, -1, 68.7], [-40, 74.7, -1, 74.7], [35.3, 4, 35.3, 77.6], [64.8, 4, 64.8, 77.6], [77.6, 4, 77.6, 86], [129.8, 40, 129.8, 77.6], [35.3, 77.6, 129.8, 77.6], [77.6, 86, 120, 86],
];
export const LUGARES = {
  recepcion: [-50, 28], bobinas: [-22, 12], componentes: [-12, 30.5], ventanillaE: [-59.6, 35.4], ventanillaS: [-59.6, 45], carroBob: [-1.5, 11.5], cunaBob: [40, 8.4], decoiler: [40, 15], prensa: [50, 15], salidaPrensa: [62, 15],
  super: [71, 20], catafoCarga: [82, 72], catafoDescarga: [82, 54], pintado: [71.5, 61],
  S1: [87.5, 33], S2: [103, 33], S3: [118.5, 33], S4: [136, 33], M1: [63.5, 50], M2: [63.5, 60], M3: [63.5, 70],
  finM1: [36.6, 50], finM2: [36.6, 60], finM3: [36.6, 70], terminado: [-20, 60], playa: [-50, 58], cuarentena: [24, 57],
  laboratorio: [138, 52], taller: [138, 68], entrada: [77.6, 86], comedor: [118, 87.5], obeya: [100, 87.5], oficina: [89, 87.5],
  tabPrensas: [62, 32], tabSoldadura: [111, 33.6], tabCatafo: [80, 63], tabMontaje: [66.4, 47], tabLogistica: [26, 48], tabPlanta: [73.5, 44.6], carga: [-3, 30.5],
};
export const TURNOS = { M: [6, 14], T: [14, 22], N: [22, 30] };

// Puestos de cada turno: [función, zona, x, z, orientación]. Los de mano de obra directa paran la máquina si faltan.
export const PUESTOS = [
  ['Prensista', 'Prensas', 47, 20.3, 0, 'PR1'], ['Ayudante de prensa', 'Prensas', 60, 18.4, 0, 'PR1b'],
  ['Soldadura S1', 'Soldadura', 87.5, 27.2, 0, 'S1'], ['Soldadura S2', 'Soldadura', 103, 27.2, 0, 'S2'], ['Soldadura S3', 'Soldadura', 118.5, 27.2, 0, 'S3'], ['Soldadura S4', 'Soldadura', 136, 27.2, 0, 'S4'],
  ['Colgado 1', 'Cataforesis', 84, 72, Math.PI, 'CG1'], ['Colgado 2', 'Cataforesis', 87, 72, Math.PI, 'CG2'], ['Descolgado 1', 'Cataforesis', 84.5, 56.6, 0, 'CD1'], ['Descolgado 2', 'Cataforesis', 87.5, 56.6, 0, 'CD2'],
  ...Object.entries(LINEAS).flatMap(([l, L]) => L.puestos.map((p, i) => [`${l} · ${p.n}`, 'Montaje', 60.5 - i * (l === 'M3' ? 5 : l === 'M2' ? 8 : 6), L.z + 2.1, 0, `${l}.${i}`])),
  ['Expediciones', 'Logística', -56, 45, 0, 'EXP'], ['Recepción', 'Logística', -56, 35.4, 0, 'REC'], ['Tren logístico', 'Logística', 1, 33, 0, 'TREN'],
  ['Retrabajo', 'Calidad', 28.5, 57.5, 0, 'RT'], ['Inspección de calidad', 'Calidad', 136, 51, 0, 'QA'], ['Metrología', 'Calidad', 142, 51, 0, 'QA2'],
  ['Jefatura de equipo de prensas', 'Prensas', 60, 30, 0, 'JP'], ['Jefatura de equipo de soldadura', 'Soldadura', 109, 31, 0, 'JS'], ['Jefatura de equipo de cataforesis', 'Cataforesis', 80.5, 65, 0, 'JC'], ['Jefatura de equipo de montaje', 'Montaje', 62, 46, 0, 'JM'],
  ['Jefatura de turno', 'Dirección', 73, 46, 0, 'JT'], ['Mantenimiento 1', 'Mantenimiento', 136, 66, 0, 'MT1'], ['Mantenimiento 2', 'Mantenimiento', 140, 66, 0, 'MT2'], ['Mantenimiento 3', 'Mantenimiento', 143, 66, 0, 'MT3'],
];
export const OFICINA = [['Dirección de planta', 'DIR'], ['Producción', 'PRO'], ['Planificación', 'PLA'], ['Compras', 'COM'], ['Calidad', 'CAL'], ['Mantenimiento', 'MAN'], ['Logística', 'LOG'], ['Ingeniería de procesos', 'ING'], ['Prevención y personas', 'PRL']];
export const NOMBRES = 'Alba,Adrián,Amparo,Andrés,Aurora,Beatriz,Blas,Carmen,César,Clara,Damián,Dolores,Elena,Emilio,Esther,Fátima,Félix,Gema,Germán,Gloria,Hugo,Inés,Iván,Jaime,Julia,Lara,Leo,Lidia,Lorenzo,Lucía,Luis,Manuel,Marcos,Marina,Mario,Martín,Mercedes,Miriam,Mohamed,Nadia,Natalia,Nerea,Nicolás,Noelia,Óscar,Pablo,Patricia,Pilar,Rafael,Raquel,Raúl,Rebeca,Ricardo,Rocío,Rosa,Rubén,Salma,Samuel,Sara,Sergio,Silvia,Simón,Sofía,Sonia,Tomás,Úrsula,Valeria,Vera,Vicente,Víctor,Yolanda,Zaira,Bruno,Celia,Diego,Eva,Fermín,Gonzalo,Irene,Joel,Karim,Laura,Mateo,Nuria,Olga,Paula,Quique,Rita,Saúl,Teo,Unai,Violeta,Ximena,Yago'.split(',');

export const PARAMS = {
  coches: 540, rampa: 0.012, loteDias: 1.6, cambio: 1, gpm: 1, pasoCatafo: 126, mantenimiento: 'preventivo', tecnicos: 2, carretillas: 5, agv: 3,
  absentismo: 0.099, refuerzos: 2, fiabProv: 1, ssAcero: 2.5, ssComp: 3, stockPT: 1.2, reuniones: true, sabado: true, noche: false, escape: 0.03, tarifaLuz: 0.13, tarifaGas: 0.06, costeHora: 24.88,
  robots: 'agv', sinConductor: 0, inventario: 'persona', agMan: 0, agPla: 0, agCom: 0, agCal: 0, agTra: 0, agExp: 0, agEne: 0, agDat: 0,
};

// Calendario: el día 0 es el lunes 11 de enero de 2027. Festivos nacionales de 2027 y Jueves Santo.
export const ORIGEN = Date.UTC(2027, 0, 11);
export const FESTIVOS = new Map([['03-25', 'Jueves Santo'], ['03-26', 'Viernes Santo'], ['10-12', 'Fiesta Nacional'], ['11-01', 'Todos los Santos'], ['12-06', 'Constitución'], ['12-08', 'Inmaculada']].map(([f, n]) => [Math.round((Date.UTC(2027, ...(([m, d]) => [m - 1, d])(f.split('-').map(Number))) - ORIGEN) / 864e5), n]));
export const laborable = d => d % 7 < 5 && !FESTIVOS.has(d);
export const labs = w => { let n = 0; for (let d = w * 7; d < w * 7 + 5; d++) if (laborable(d)) n++; return n; };
// Periodo eléctrico de la península (Circular CNMC 3/2020) y lo que sube o baja el precio en cada uno (supuesto)
export const FACTOR_LUZ = [0, 1.34, 1.14, 1, .9, .82, .7];
export function periodo(t) {
  const d = Math.floor(t / 86400), h = t % 86400 / 3600; if (!laborable(d) || h < 8) return 6; const m = new Date(ORIGEN + d * 864e5).getUTCMonth(), base = [1, 1, 2, 4, 4, 3, 1, 3, 3, 4, 2, 1][m];
  return base + ((h >= 9 && h < 14) || (h >= 18 && h < 22) ? 0 : 1);
}

export const NAG = ['agMan', 'agPla', 'agCom', 'agCal', 'agTra', 'agExp', 'agEne', 'agDat'];
