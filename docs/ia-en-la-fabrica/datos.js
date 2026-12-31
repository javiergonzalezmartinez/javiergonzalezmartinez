// Puestos y tareas. Cada tarea lleva dos respuestas y de ahí sale su color (ver motor.js):
//   d: todo lo que hace falta para hacerla cabe en un texto, una tabla o una foto
//   r: alguien tiene que responder de ella, negociar o decidir con gente delante
// h son horas de una semana corriente: un punto de partida que cada cual ajusta.
// oit: media y desviación del índice de exposición a la IA generativa (OIT, documento 140, tabla A1);
//      el quinto valor es el nombre de la ocupación en inglés.
// El último argumento de t() es la versión inglesa de la tarea: { n: nombre, x: consejo }.
(function (raiz) {
  const t = (n, h, d, r, x, en) => ({ n, h, d: !!d, r: !!r, x, en });
  const PUESTOS = [
    { id: 'jefe-planta', n: 'Jefe de planta', en: 'Plant manager', oit: ['1321', 'Directores de industrias manufactureras', .38, .11, 'Manufacturing managers'], tareas: [
      t('Redactar informes y actas', 5, 1, 0, 'Dale las notas de la reunión y pide el acta con responsables y fechas.', { n: 'Writing reports and minutes', x: 'Give it the meeting notes and ask for the minutes with owners and dates.' }),
      t('Mirar indicadores y buscar por qué se mueven', 6, 1, 1, 'Pide tres causas posibles con los datos de la semana. Cuál es la buena lo sabes tú.', { n: 'Reading the numbers and working out why they move', x: 'Ask for three possible causes from the week’s data. Which one is right is your call.' }),
      t('Ajustar plan, personal y prioridades', 9, 1, 1, 'Úsala para comparar dos planes, no para elegir.', { n: 'Adjusting the plan, the people and the priorities', x: 'Use it to compare two plans, not to choose one.' }),
      t('Recorrer la planta y hablar con los turnos', 9, 0, 1, 'Lo que no está escrito solo se ve allí.', { n: 'Walking the floor and talking to the shifts', x: 'What is not written down only shows up out there.' }),
      t('Resolver conflictos y llevar equipos', 7, 0, 1, 'Nadie acepta una bronca, ni una disculpa, de un programa.', { n: 'Sorting out conflicts and leading teams', x: 'Nobody takes a telling-off, or an apology, from a program.' }),
      t('Preparar presupuestos y ofertas', 4, 1, 1, 'Que haga el borrador y busque lo que falta. La firma es tuya.', { n: 'Preparing budgets and quotes', x: 'Let it draft and chase what is missing. The signature is yours.' })] },
    { id: 'ingeniero-procesos', n: 'Ingeniero de procesos', en: 'Process engineer', oit: ['2141', 'Ingenieros industriales y de producción', .37, .07, 'Industrial and production engineers'], tareas: [
      t('Escribir procedimientos e instrucciones', 7, 1, 0, 'Dicta cómo se hace y pide el procedimiento en tu plantilla.', { n: 'Writing procedures and work instructions', x: 'Dictate how it is done and ask for the procedure in your own template.' }),
      t('Limpiar datos y hacer gráficos', 6, 1, 0, 'Pídele la fórmula o el código, no el resultado: así lo puedes comprobar.', { n: 'Cleaning data and building charts', x: 'Ask for the formula or the code, not the answer: that way you can check it.' }),
      t('Analizar causas y proponer cambios', 8, 1, 1, 'Buena para no olvidar hipótesis. Mala para descartarlas.', { n: 'Analysing causes and proposing changes', x: 'Good at not forgetting hypotheses. Bad at ruling them out.' }),
      t('Cronometrar y observar en el puesto', 7, 0, 0, 'Hay que estar delante.', { n: 'Timing and observing at the workstation', x: 'You have to be there.' }),
      t('Hacer pruebas en máquina', 7, 0, 1, 'La máquina no lee el informe.', { n: 'Running trials on the machine', x: 'The machine does not read the report.' }),
      t('Convencer a producción y a mantenimiento', 5, 0, 1, 'La parte que decide si la mejora dura.', { n: 'Getting production and maintenance on board', x: 'The part that decides whether the improvement lasts.' })] },
    { id: 'encargado', n: 'Encargado de turno', en: 'Shift supervisor', oit: ['3122', 'Supervisores de industrias manufactureras', .35, .13, 'Manufacturing supervisors'], tareas: [
      t('Rellenar el parte y el relevo', 6, 1, 0, 'Díctalo por voz y que lo ordene en el formato del relevo.', { n: 'Filling in the shift report and the handover', x: 'Dictate it and have it laid out in the handover format.' }),
      t('Repartir gente y puestos', 7, 1, 1, 'Puede proponer el reparto si conoce las habilidades. Los piques no los conoce.', { n: 'Allocating people and stations', x: 'It can suggest a rota if it knows the skills. It does not know who is feuding with whom.' }),
      t('Resolver paradas y falta de material', 11, 0, 1, 'Pasa a las cuatro de la mañana y hay que ir.', { n: 'Sorting out stoppages and missing material', x: 'It happens at four in the morning and someone has to go.' }),
      t('Enseñar a los nuevos', 6, 0, 1, 'El material lo puede preparar. Enseñar se hace al lado.', { n: 'Training the new starters', x: 'It can prepare the material. Training happens side by side.' }),
      t('Vigilar seguridad y orden', 7, 0, 1, 'Responde una persona.', { n: 'Watching safety and housekeeping', x: 'A person is accountable.' }),
      t('Contestar correos y pedir cosas', 3, 1, 0, 'Borrador en un minuto, repaso en otro.', { n: 'Answering emails and chasing things', x: 'A draft in a minute, a review in another.' })] },
    { id: 'planificacion', n: 'Planificador de producción', en: 'Production planner', oit: ['4322', 'Empleados de servicios de apoyo a la producción', .44, .06, 'Production clerks'], tareas: [
      t('Pasar pedidos y cruzar listados', 10, 1, 0, 'Es lo primero que se automatiza, con IA o con una macro.', { n: 'Entering orders and cross-checking lists', x: 'The first thing to get automated, with AI or with a macro.' }),
      t('Montar el plan de la semana', 10, 1, 1, 'Para secuenciar va mejor un optimizador que un chat. Pídele que te lo programe.', { n: 'Building the weekly plan', x: 'For sequencing, a scheduler beats a chat. Ask it to write you one.' }),
      t('Calcular necesidades de material', 6, 1, 0, 'Cuenta exacta: que escriba la fórmula y compruébala.', { n: 'Working out material requirements', x: 'Exact arithmetic: have it write the formula and check it.' }),
      t('Rehacer el plan cuando algo falla', 8, 1, 1, 'Compara opciones deprisa. El cliente al que llamas lo eliges tú.', { n: 'Rebuilding the plan when something fails', x: 'It compares options fast. You pick which customer to call.' }),
      t('Pelear prioridades con ventas y planta', 6, 0, 1, 'Aquí se gana el sueldo.', { n: 'Fighting for priorities with sales and the floor', x: 'This is where the salary gets earned.' })] },
    { id: 'calidad', n: 'Inspector de calidad', en: 'Quality inspector', oit: ['7543', 'Clasificadores y probadores de productos', .31, .11, 'Product graders and testers'], tareas: [
      t('Medir y hacer ensayos', 12, 0, 0, 'Hace falta la pieza, el calibre y la mano.', { n: 'Measuring and running tests', x: 'You need the part, the gauge and a hand.' }),
      t('Inspeccionar a ojo', 9, 0, 0, 'La visión artificial lo hace en línea, pero es una cámara instalada y ajustada, no un chat.', { n: 'Inspecting by eye', x: 'Machine vision does it in line, but that is a camera installed and set up, not a chat.' }),
      t('Rellenar registros y certificados', 8, 1, 0, 'Los datos ya están en otro sitio. Que no los copie nadie.', { n: 'Filling in records and certificates', x: 'The data is already somewhere else. Nobody should be copying it by hand.' }),
      t('Escribir informes de no conformidad', 6, 1, 1, 'El texto, sí. La causa y la firma, no.', { n: 'Writing non-conformance reports', x: 'The wording, yes. The cause and the signature, no.' }),
      t('Decidir si se libera o se bloquea', 5, 1, 1, 'Puede avisar de lo raro. Responde quien firma.', { n: 'Deciding whether to release or hold', x: 'It can flag what looks odd. Whoever signs is accountable.' })] },
    { id: 'mantenimiento', n: 'Técnico de mantenimiento', en: 'Maintenance technician', oit: ['3115', 'Técnicos en ingeniería mecánica', .26, .08, 'Mechanical engineering technicians'], tareas: [
      t('Reparar averías', 15, 0, 1, 'Manos, herramienta y consignación.', { n: 'Fixing breakdowns', x: 'Hands, tools and lock-out.' }),
      t('Hacer el preventivo', 11, 0, 0, 'Se puede decidir mejor cuándo. Hacerlo hay que hacerlo.', { n: 'Carrying out preventive work', x: 'When to do it can be decided better. Doing it still has to be done.' }),
      t('Buscar en manuales y esquemas', 5, 1, 0, 'Sube el manual y pregunta por el código de fallo. Pide la página.', { n: 'Digging through manuals and drawings', x: 'Upload the manual and ask about the fault code. Ask for the page.' }),
      t('Diagnosticar por síntomas', 6, 1, 1, 'Buen compañero para no saltarse una causa. Se confirma con el polímetro.', { n: 'Diagnosing from symptoms', x: 'A good partner for not skipping a cause. The multimeter confirms it.' }),
      t('Cerrar órdenes y pedir repuestos', 3, 1, 0, 'Dicta lo que has hecho y que rellene la orden.', { n: 'Closing work orders and ordering spares', x: 'Dictate what you did and have it fill in the order.' })] },
    { id: 'operario', n: 'Operario de envasado', en: 'Packaging operator', oit: ['8183', 'Operadores de máquinas de embalaje, embotellado y etiquetado', .22, .01, 'Packaging, bottling and labelling machine operators'], tareas: [
      t('Atender la máquina y alimentarla', 18, 0, 0, 'Si se automatiza será con un robot, y eso es otra cuenta.', { n: 'Running the machine and feeding it', x: 'If it gets automated it will be with a robot, and that is a different budget.' }),
      t('Cambiar formatos y ajustar', 8, 0, 1, 'El ajuste fino está en los dedos.', { n: 'Changing formats and adjusting', x: 'The fine adjustment is in the fingertips.' }),
      t('Resolver atascos', 7, 0, 0, 'Hay que abrir y quitarlo.', { n: 'Clearing jams', x: 'You have to open it up and pull it out.' }),
      t('Controles en línea', 4, 0, 0, 'Pesar, mirar y tirar de la etiqueta.', { n: 'In-line checks', x: 'Weigh it, look at it, pull the label.' }),
      t('Apuntar producción y paradas', 3, 1, 0, 'Lo puede apuntar la propia máquina, sin IA.', { n: 'Recording output and downtime', x: 'The machine itself can record it, no AI needed.' })] },
    { id: 'montador', n: 'Montador', en: 'Assembler', oit: ['8211', 'Ensambladores de maquinaria mecánica', .27, .17, 'Mechanical machinery assemblers'], tareas: [
      t('Montar y apretar al par', 22, 0, 0, 'Manos.', { n: 'Assembling and torquing', x: 'Hands.' }),
      t('Interpretar planos', 5, 1, 0, 'Explica un plano o una norma. Las cotas, compruébalas.', { n: 'Reading drawings', x: 'It explains a drawing or a standard. Check the dimensions yourself.' }),
      t('Ajustar y probar', 8, 0, 1, 'Quien lo prueba responde.', { n: 'Adjusting and testing', x: 'Whoever tests it is accountable.' }),
      t('Registrar series y pares', 3, 1, 0, 'Una llave conectada lo hace mejor que nadie.', { n: 'Logging serial numbers and torque values', x: 'A connected torque wrench does it better than anyone.' }),
      t('Avisar de lo que no encaja', 2, 0, 1, 'Quien lo ve primero eres tú.', { n: 'Flagging what does not fit', x: 'You are the one who sees it first.' })] },
    { id: 'compras', n: 'Comprador técnico', en: 'Technical buyer', oit: ['3323', 'Agentes de compras', .39, .08, 'Buyers'], tareas: [
      t('Pedir y comparar ofertas', 9, 1, 0, 'Que saque una tabla con precios, plazos y lo que falta en cada oferta.', { n: 'Requesting and comparing quotes', x: 'Have it build a table with prices, lead times and what each quote is missing.' }),
      t('Hacer pedidos y reclamar entregas', 9, 1, 0, 'Correos repetidos con datos distintos: terreno suyo.', { n: 'Placing orders and chasing deliveries', x: 'Repetitive emails with different data: its territory.' }),
      t('Negociar', 8, 0, 1, 'Te prepara la reunión. No va a la reunión.', { n: 'Negotiating', x: 'It prepares the meeting. It does not go to the meeting.' }),
      t('Buscar y homologar proveedores', 7, 1, 1, 'Busca candidatos. Los visitas tú.', { n: 'Finding and approving suppliers', x: 'It finds candidates. You visit them.' }),
      t('Revisar contratos y condiciones', 4, 1, 1, 'Señala cláusulas raras. No sustituye al abogado.', { n: 'Reviewing contracts and terms', x: 'It flags odd clauses. It does not replace the lawyer.' }),
      t('Apagar fuegos cuando no llega algo', 3, 0, 1, 'Un favor se pide por teléfono.', { n: 'Firefighting when something is late', x: 'A favour gets asked for on the phone.' })] },
    { id: 'administracion', n: 'Administrativo de contabilidad', en: 'Accounting administrator', oit: ['4311', 'Empleados de contabilidad y cálculo de costos', .64, .07, 'Accounting and bookkeeping clerks'], tareas: [
      t('Meter facturas y albaranes', 12, 1, 0, 'Leer un documento y pasarlo a una tabla ya se hace solo.', { n: 'Entering invoices and delivery notes', x: 'Reading a document into a table already happens on its own.' }),
      t('Conciliar y buscar descuadres', 9, 1, 0, 'Encuentra el candidato. Mira tú el apunte.', { n: 'Reconciling and hunting for mismatches', x: 'It finds the candidate. You look at the entry.' }),
      t('Contestar a proveedores', 6, 1, 0, 'Borrador con los datos de la cuenta.', { n: 'Answering suppliers', x: 'A draft with the account details.' }),
      t('Cerrar el mes', 6, 1, 1, 'Alguien tiene que responder de esa cifra.', { n: 'Closing the month', x: 'Someone has to answer for that figure.' }),
      t('Preparar informes', 4, 1, 0, 'Que explique las variaciones en tres frases.', { n: 'Preparing reports', x: 'Have it explain the variances in three sentences.' }),
      t('Resolver casos raros y hablar con gente', 3, 0, 1, 'Los casos raros son el trabajo que queda.', { n: 'Sorting out odd cases and talking to people', x: 'The odd cases are the work that is left.' })] },
    { id: 'consultor', n: 'Consultor de operaciones', en: 'Operations consultant', oit: ['2421', 'Analistas de gestión y organización', .46, .10, 'Management and organisation analysts'], tareas: [
      t('Hacer presentaciones', 9, 1, 0, 'Lo primero que hace bien. Quizá sobraban la mitad.', { n: 'Building presentations', x: 'The first thing it does well. Half of them were probably surplus anyway.' }),
      t('Analizar datos del cliente', 7, 1, 1, 'Rápida con las cuentas. No sabe que el turno de noche apunta distinto.', { n: 'Analysing client data', x: 'Fast with the numbers. It does not know the night shift logs things differently.' }),
      t('Buscar referencias y métodos', 5, 1, 0, 'Pide enlaces y ábrelos: a veces se los inventa.', { n: 'Looking up references and methods', x: 'Ask for links and open them: sometimes it makes them up.' }),
      t('Entrevistar y mirar la planta', 8, 0, 1, 'La gente cuenta lo importante camino del café.', { n: 'Interviewing people and walking the plant', x: 'People tell you what matters on the way to the coffee machine.' }),
      t('Recomendar y defenderlo', 6, 0, 1, 'Te pagan por poner la cara.', { n: 'Recommending and defending it', x: 'You get paid to put your face to it.' }),
      t('Acompañar el cambio', 5, 0, 1, 'Nadie cambia por un PDF.', { n: 'Seeing the change through', x: 'Nobody changes because of a PDF.' })] },
    { id: 'prevencion', n: 'Técnico de prevención', en: 'Health and safety technician', oit: ['2263', 'Profesionales de la salud y la higiene laboral y ambiental', .28, .05, 'Environmental and occupational health and hygiene professionals'], tareas: [
      t('Escribir evaluaciones y fichas', 9, 1, 1, 'El borrador, sí. La evaluación la firma un técnico que ha estado allí.', { n: 'Writing assessments and data sheets', x: 'The draft, yes. The assessment is signed by a technician who has been there.' }),
      t('Visitar puestos', 10, 0, 1, 'El riesgo está en el puesto, no en el documento.', { n: 'Visiting workstations', x: 'The risk is at the workstation, not in the document.' }),
      t('Dar formación', 6, 0, 1, 'Prepara el material. La clase la das tú.', { n: 'Delivering training', x: 'It prepares the material. You deliver the session.' }),
      t('Investigar accidentes', 5, 0, 1, 'Hace falta escuchar.', { n: 'Investigating accidents', x: 'It takes listening.' }),
      t('Llevar papeles y caducidades', 7, 1, 0, 'Listas, fechas y avisos.', { n: 'Keeping on top of paperwork and expiry dates', x: 'Lists, dates and reminders.' }),
      t('Consultar normativa', 3, 1, 0, 'Pide el artículo y léelo en el BOE.', { n: 'Checking the regulations', x: 'Ask for the clause and read it in the official gazette.' })] },
  ];
  const REFERENCIA = [['Grabador de datos', .70, .03, 'Data entry clerk'], ['Programador de aplicaciones', .57, .08, 'Applications programmer'], ['Carretillero', .20, .10, 'Forklift driver'], ['Chapista', .21, .09, 'Panel beater']];
  const api = { PUESTOS, REFERENCIA };
  if (typeof module !== 'undefined') module.exports = api; else raiz.DATOS = api;
})(this);
