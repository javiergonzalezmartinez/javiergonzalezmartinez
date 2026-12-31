// Puestos y tareas. Cada tarea lleva dos respuestas y de ahí sale su color (ver motor.js):
//   d: todo lo que hace falta para hacerla cabe en un texto, una tabla o una foto
//   r: alguien tiene que responder de ella, negociar o decidir con gente delante
// h son horas de una semana corriente: un punto de partida que cada cual ajusta.
// oit: media y desviación del índice de exposición a la IA generativa (OIT, documento 140, tabla A1).
(function (raiz) {
  const t = (n, h, d, r, x) => ({ n, h, d: !!d, r: !!r, x });
  const PUESTOS = [
    { id: 'jefe-planta', n: 'Jefe de planta', oit: ['1321', 'Directores de industrias manufactureras', .38, .11], tareas: [
      t('Redactar informes y actas', 5, 1, 0, 'Dale las notas de la reunión y pide el acta con responsables y fechas.'),
      t('Mirar indicadores y buscar por qué se mueven', 6, 1, 1, 'Pide tres causas posibles con los datos de la semana. Cuál es la buena lo sabes tú.'),
      t('Ajustar plan, personal y prioridades', 9, 1, 1, 'Úsala para comparar dos planes, no para elegir.'),
      t('Recorrer la planta y hablar con los turnos', 9, 0, 1, 'Lo que no está escrito solo se ve allí.'),
      t('Resolver conflictos y llevar equipos', 7, 0, 1, 'Nadie acepta una bronca, ni una disculpa, de un programa.'),
      t('Preparar presupuestos y ofertas', 4, 1, 1, 'Que haga el borrador y busque lo que falta. La firma es tuya.')] },
    { id: 'ingeniero-procesos', n: 'Ingeniero de procesos', oit: ['2141', 'Ingenieros industriales y de producción', .37, .07], tareas: [
      t('Escribir procedimientos e instrucciones', 7, 1, 0, 'Dicta cómo se hace y pide el procedimiento en tu plantilla.'),
      t('Limpiar datos y hacer gráficos', 6, 1, 0, 'Pídele la fórmula o el código, no el resultado: así lo puedes comprobar.'),
      t('Analizar causas y proponer cambios', 8, 1, 1, 'Buena para no olvidar hipótesis. Mala para descartarlas.'),
      t('Cronometrar y observar en el puesto', 7, 0, 0, 'Hay que estar delante.'),
      t('Hacer pruebas en máquina', 7, 0, 1, 'La máquina no lee el informe.'),
      t('Convencer a producción y a mantenimiento', 5, 0, 1, 'La parte que decide si la mejora dura.')] },
    { id: 'encargado', n: 'Encargado de turno', oit: ['3122', 'Supervisores de industrias manufactureras', .35, .13], tareas: [
      t('Rellenar el parte y el relevo', 6, 1, 0, 'Díctalo por voz y que lo ordene en el formato del relevo.'),
      t('Repartir gente y puestos', 7, 1, 1, 'Puede proponer el reparto si conoce las habilidades. Los piques no los conoce.'),
      t('Resolver paradas y falta de material', 11, 0, 1, 'Pasa a las cuatro de la mañana y hay que ir.'),
      t('Enseñar a los nuevos', 6, 0, 1, 'El material lo puede preparar. Enseñar se hace al lado.'),
      t('Vigilar seguridad y orden', 7, 0, 1, 'Responde una persona.'),
      t('Contestar correos y pedir cosas', 3, 1, 0, 'Borrador en un minuto, repaso en otro.')] },
    { id: 'planificacion', n: 'Planificador de producción', oit: ['4322', 'Empleados de servicios de apoyo a la producción', .44, .06], tareas: [
      t('Pasar pedidos y cruzar listados', 10, 1, 0, 'Es lo primero que se automatiza, con IA o con una macro.'),
      t('Montar el plan de la semana', 10, 1, 1, 'Para secuenciar va mejor un optimizador que un chat. Pídele que te lo programe.'),
      t('Calcular necesidades de material', 6, 1, 0, 'Cuenta exacta: que escriba la fórmula y compruébala.'),
      t('Rehacer el plan cuando algo falla', 8, 1, 1, 'Compara opciones deprisa. El cliente al que llamas lo eliges tú.'),
      t('Pelear prioridades con ventas y planta', 6, 0, 1, 'Aquí se gana el sueldo.')] },
    { id: 'calidad', n: 'Inspector de calidad', oit: ['7543', 'Clasificadores y probadores de productos', .31, .11], tareas: [
      t('Medir y hacer ensayos', 12, 0, 0, 'Hace falta la pieza, el calibre y la mano.'),
      t('Inspeccionar a ojo', 9, 0, 0, 'La visión artificial lo hace en línea, pero es una cámara instalada y ajustada, no un chat.'),
      t('Rellenar registros y certificados', 8, 1, 0, 'Los datos ya están en otro sitio. Que no los copie nadie.'),
      t('Escribir informes de no conformidad', 6, 1, 1, 'El texto, sí. La causa y la firma, no.'),
      t('Decidir si se libera o se bloquea', 5, 1, 1, 'Puede avisar de lo raro. Responde quien firma.')] },
    { id: 'mantenimiento', n: 'Técnico de mantenimiento', oit: ['3115', 'Técnicos en ingeniería mecánica', .26, .08], tareas: [
      t('Reparar averías', 15, 0, 1, 'Manos, herramienta y consignación.'),
      t('Hacer el preventivo', 11, 0, 0, 'Se puede decidir mejor cuándo. Hacerlo hay que hacerlo.'),
      t('Buscar en manuales y esquemas', 5, 1, 0, 'Sube el manual y pregunta por el código de fallo. Pide la página.'),
      t('Diagnosticar por síntomas', 6, 1, 1, 'Buen compañero para no saltarse una causa. Se confirma con el polímetro.'),
      t('Cerrar órdenes y pedir repuestos', 3, 1, 0, 'Dicta lo que has hecho y que rellene la orden.')] },
    { id: 'operario', n: 'Operario de envasado', oit: ['8183', 'Operadores de máquinas de embalaje, embotellado y etiquetado', .22, .01], tareas: [
      t('Atender la máquina y alimentarla', 18, 0, 0, 'Si se automatiza será con un robot, y eso es otra cuenta.'),
      t('Cambiar formatos y ajustar', 8, 0, 1, 'El ajuste fino está en los dedos.'),
      t('Resolver atascos', 7, 0, 0, 'Hay que abrir y quitarlo.'),
      t('Controles en línea', 4, 0, 0, 'Pesar, mirar y tirar de la etiqueta.'),
      t('Apuntar producción y paradas', 3, 1, 0, 'Lo puede apuntar la propia máquina, sin IA.')] },
    { id: 'montador', n: 'Montador', oit: ['8211', 'Ensambladores de maquinaria mecánica', .27, .17], tareas: [
      t('Montar y apretar al par', 22, 0, 0, 'Manos.'),
      t('Interpretar planos', 5, 1, 0, 'Explica un plano o una norma. Las cotas, compruébalas.'),
      t('Ajustar y probar', 8, 0, 1, 'Quien lo prueba responde.'),
      t('Registrar series y pares', 3, 1, 0, 'Una llave conectada lo hace mejor que nadie.'),
      t('Avisar de lo que no encaja', 2, 0, 1, 'Quien lo ve primero eres tú.')] },
    { id: 'compras', n: 'Comprador técnico', oit: ['3323', 'Agentes de compras', .39, .08], tareas: [
      t('Pedir y comparar ofertas', 9, 1, 0, 'Que saque una tabla con precios, plazos y lo que falta en cada oferta.'),
      t('Hacer pedidos y reclamar entregas', 9, 1, 0, 'Correos repetidos con datos distintos: terreno suyo.'),
      t('Negociar', 8, 0, 1, 'Te prepara la reunión. No va a la reunión.'),
      t('Buscar y homologar proveedores', 7, 1, 1, 'Busca candidatos. Los visitas tú.'),
      t('Revisar contratos y condiciones', 4, 1, 1, 'Señala cláusulas raras. No sustituye al abogado.'),
      t('Apagar fuegos cuando no llega algo', 3, 0, 1, 'Un favor se pide por teléfono.')] },
    { id: 'administracion', n: 'Administrativo de contabilidad', oit: ['4311', 'Empleados de contabilidad y cálculo de costos', .64, .07], tareas: [
      t('Meter facturas y albaranes', 12, 1, 0, 'Leer un documento y pasarlo a una tabla ya se hace solo.'),
      t('Conciliar y buscar descuadres', 9, 1, 0, 'Encuentra el candidato. Mira tú el apunte.'),
      t('Contestar a proveedores', 6, 1, 0, 'Borrador con los datos de la cuenta.'),
      t('Cerrar el mes', 6, 1, 1, 'Alguien tiene que responder de esa cifra.'),
      t('Preparar informes', 4, 1, 0, 'Que explique las variaciones en tres frases.'),
      t('Resolver casos raros y hablar con gente', 3, 0, 1, 'Los casos raros son el trabajo que queda.')] },
    { id: 'consultor', n: 'Consultor de operaciones', oit: ['2421', 'Analistas de gestión y organización', .46, .10], tareas: [
      t('Hacer presentaciones', 9, 1, 0, 'Lo primero que hace bien. Quizá sobraban la mitad.'),
      t('Analizar datos del cliente', 7, 1, 1, 'Rápida con las cuentas. No sabe que el turno de noche apunta distinto.'),
      t('Buscar referencias y métodos', 5, 1, 0, 'Pide enlaces y ábrelos: a veces se los inventa.'),
      t('Entrevistar y mirar la planta', 8, 0, 1, 'La gente cuenta lo importante camino del café.'),
      t('Recomendar y defenderlo', 6, 0, 1, 'Te pagan por poner la cara.'),
      t('Acompañar el cambio', 5, 0, 1, 'Nadie cambia por un PDF.')] },
    { id: 'prevencion', n: 'Técnico de prevención', oit: ['2263', 'Profesionales de la salud y la higiene laboral y ambiental', .28, .05], tareas: [
      t('Escribir evaluaciones y fichas', 9, 1, 1, 'El borrador, sí. La evaluación la firma un técnico que ha estado allí.'),
      t('Visitar puestos', 10, 0, 1, 'El riesgo está en el puesto, no en el documento.'),
      t('Dar formación', 6, 0, 1, 'Prepara el material. La clase la das tú.'),
      t('Investigar accidentes', 5, 0, 1, 'Hace falta escuchar.'),
      t('Llevar papeles y caducidades', 7, 1, 0, 'Listas, fechas y avisos.'),
      t('Consultar normativa', 3, 1, 0, 'Pide el artículo y léelo en el BOE.')] },
  ];
  const REFERENCIA = [['Grabador de datos', .70, .03], ['Programador de aplicaciones', .57, .08], ['Carretillero', .20, .10], ['Chapista', .21, .09]];
  const api = { PUESTOS, REFERENCIA };
  if (typeof module !== 'undefined') module.exports = api; else raiz.DATOS = api;
})(this);
