(function(root){
'use strict';
const states={"idle":{"label":"Reposo","group":"Cotidianos","motion":"still","face":"calm","color":"neutral","location":"Inicio","cycleMs":0,"returnMs":null,"priority":10,"resource":"produccion/nova.js","persistent":true,"emotion":"calm"},"breathing":{"label":"Respiración","group":"Cotidianos","motion":"breath","face":"calm","color":"neutral","location":"Inicio de sesión","cycleMs":5200,"returnMs":null,"priority":10,"resource":"produccion/nova.js","persistent":true,"emotion":"calm"},"floating":{"label":"Flotación","group":"Cotidianos","motion":"float","face":"calm","color":"green","location":"Bienvenida","cycleMs":4000,"returnMs":null,"priority":10,"resource":"produccion/nova.js","persistent":true,"emotion":"calm"},"blink":{"label":"Parpadeo natural","group":"Cotidianos","motion":"blink","face":"calm","color":"neutral","location":"Avatar","cycleMs":8200,"returnMs":null,"priority":10,"resource":"produccion/nova.js","persistent":true,"emotion":"calm"},"curious":{"label":"Curiosidad","group":"Cotidianos","motion":"tilt","face":"curious","color":"green","location":"Ayuda","cycleMs":3800,"returnMs":null,"priority":10,"resource":"produccion/nova.js","persistent":true,"emotion":"curious"},"look":{"label":"Mirada direccional","group":"Cotidianos","motion":"look","face":"calm","color":"neutral","location":"Tutorial","cycleMs":6800,"returnMs":null,"priority":10,"resource":"produccion/nova.js","persistent":true,"emotion":"calm"},"touch":{"label":"Reacción al toque","group":"Cotidianos","motion":"bounce","face":"joy","color":"green","location":"Avatar interactivo","cycleMs":1100,"returnMs":1100,"priority":10,"resource":"produccion/nova.js","persistent":false,"emotion":"happy"},"hello":{"label":"Saludo","group":"Cotidianos","motion":"wave","face":"calm","color":"green","location":"Inicio","cycleMs":2400,"returnMs":2400,"priority":10,"resource":"produccion/nova.js","persistent":false,"emotion":"calm"},"bye":{"label":"Despedida","group":"Cotidianos","motion":"bow","face":"joy","color":"green","location":"Salida","cycleMs":2400,"returnMs":2400,"priority":10,"resource":"produccion/nova.js","persistent":false,"emotion":"happy"},"rest":{"label":"Descanso","group":"Cotidianos","motion":"breath","face":"sleep","color":"neutral","location":"Inactividad","cycleMs":5200,"returnMs":null,"priority":10,"resource":"produccion/nova.js","persistent":true,"emotion":"resting"},"loading":{"label":"Carga de información","group":"Operativos","motion":"orbit","face":"calm","color":"blue","location":"Apertura y listados","cycleMs":2000,"returnMs":null,"priority":40,"resource":"produccion/nova.js","persistent":true,"emotion":"calm"},"waiting":{"label":"Espera prolongada","group":"Operativos","motion":"slow","face":"calm","color":"neutral","location":"Espera de servidor","cycleMs":6000,"returnMs":null,"priority":40,"resource":"produccion/nova.js","persistent":true,"emotion":"patient"},"processing":{"label":"Procesamiento de datos","group":"Operativos","motion":"orbit","face":"focus","color":"blue","location":"Conciliación","cycleMs":2000,"returnMs":null,"priority":40,"resource":"produccion/nova.js","persistent":true,"emotion":"focused"},"sync":{"label":"Sincronización","group":"Operativos","motion":"sync","face":"calm","color":"blue","location":"Cola local","cycleMs":3200,"returnMs":null,"priority":40,"resource":"produccion/nova.js","persistent":true,"emotion":"calm"},"update":{"label":"Actualización de la aplicación","group":"Operativos","motion":"rise","face":"focus","color":"blue","location":"Actualización de PWA","cycleMs":3000,"returnMs":null,"priority":40,"resource":"produccion/nova.js","persistent":true,"emotion":"focused"},"success":{"label":"Operación exitosa","group":"Operativos","motion":"nod","face":"joy","color":"green","location":"Confirmación","cycleMs":1800,"returnMs":1800,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"happy"},"saved":{"label":"Guardado exitoso","group":"Operativos","motion":"nod","face":"joy","color":"green","location":"Formularios","cycleMs":1800,"returnMs":1800,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"satisfied"},"sent":{"label":"Envío exitoso","group":"Operativos","motion":"lift","face":"joy","color":"green","location":"Envíos","cycleMs":2000,"returnMs":2000,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"happy"},"complete":{"label":"Tarea completada","group":"Operativos","motion":"nod","face":"joy","color":"green","location":"Tareas","cycleMs":1800,"returnMs":1800,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"happy"},"goal":{"label":"Objetivo alcanzado","group":"Operativos","motion":"lift","face":"joy","color":"green","location":"Resumen","cycleMs":2000,"returnMs":2000,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"proud"},"progress":{"label":"Progreso de una operación","group":"Operativos","motion":"meter","face":"focus","color":"blue","location":"Importación","cycleMs":4000,"returnMs":null,"priority":40,"resource":"produccion/nova.js","persistent":true,"emotion":"focused"},"warning":{"label":"Advertencia","group":"Atención e incidencias","motion":"pulse","face":"concern","color":"amber","location":"Validaciones","cycleMs":2800,"returnMs":null,"priority":50,"resource":"produccion/nova.js","persistent":true,"emotion":"alert"},"pending":{"label":"Información pendiente","group":"Atención e incidencias","motion":"slow","face":"curious","color":"amber","location":"Datos incompletos","cycleMs":6000,"returnMs":null,"priority":50,"resource":"produccion/nova.js","persistent":true,"emotion":"curious"},"error":{"label":"Error recuperable","group":"Atención e incidencias","motion":"pulse","face":"concern","color":"coral","location":"Panel de reintento","cycleMs":2800,"returnMs":null,"priority":80,"resource":"produccion/nova.js","persistent":true,"emotion":"empathy"},"critical":{"label":"Error crítico","group":"Atención e incidencias","motion":"alert","face":"concern","color":"coral","location":"Bloqueo","cycleMs":3600,"returnMs":null,"priority":95,"resource":"produccion/nova.js","persistent":true,"emotion":"concerned"},"offline":{"label":"Sin conexión","group":"Atención e incidencias","motion":"disconnect","face":"concern","color":"coral","location":"Estado de red","cycleMs":2000,"returnMs":null,"priority":85,"resource":"produccion/nova.js","persistent":true,"emotion":"concerned"},"online":{"label":"Conexión recuperada","group":"Atención e incidencias","motion":"nod","face":"joy","color":"green","location":"Estado de red","cycleMs":1800,"returnMs":1800,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"relieved"},"notFound":{"label":"Información no encontrada","group":"Atención e incidencias","motion":"look","face":"puzzled","color":"amber","location":"Búsqueda vacía","cycleMs":6800,"returnMs":null,"priority":50,"resource":"produccion/nova.js","persistent":true,"emotion":"confused"},"denied":{"label":"Permiso insuficiente","group":"Atención e incidencias","motion":"alert","face":"concern","color":"amber","location":"Acceso restringido","cycleMs":3600,"returnMs":null,"priority":100,"resource":"produccion/nova.js","persistent":true,"emotion":"concerned"},"expired":{"label":"Sesión expirada","group":"Atención e incidencias","motion":"slow","face":"concern","color":"amber","location":"Reingreso","cycleMs":6000,"returnMs":null,"priority":100,"resource":"produccion/nova.js","persistent":true,"emotion":"concerned"},"confirm":{"label":"Solicitud de confirmación","group":"Atención e incidencias","motion":"tilt","face":"curious","color":"amber","location":"Diálogo","cycleMs":3800,"returnMs":null,"priority":50,"resource":"produccion/nova.js","persistent":true,"emotion":"curious"},"retry":{"label":"Reintento de una operación","group":"Atención e incidencias","motion":"orbit","face":"focus","color":"blue","location":"Reintento en curso","cycleMs":2000,"returnMs":null,"priority":40,"resource":"produccion/nova.js","persistent":true,"emotion":"determined"},"listening":{"label":"Escuchando","group":"Inteligencia artificial","motion":"listen","face":"curious","color":"blue","location":"Entrada de consulta","cycleMs":2400,"returnMs":null,"priority":40,"resource":"produccion/nova.js","persistent":true,"emotion":"alert"},"thinking":{"label":"Pensando","group":"Inteligencia artificial","motion":"tilt","face":"puzzled","color":"blue","location":"Asistente","cycleMs":3800,"returnMs":null,"priority":40,"resource":"produccion/nova.js","persistent":true,"emotion":"confused"},"searching":{"label":"Consultando información","group":"Inteligencia artificial","motion":"look","face":"focus","color":"blue","location":"Búsqueda del asistente","cycleMs":6800,"returnMs":null,"priority":40,"resource":"produccion/nova.js","persistent":true,"emotion":"focused"},"analyzing":{"label":"Analizando datos","group":"Inteligencia artificial","motion":"orbit","face":"focus","color":"blue","location":"Análisis","cycleMs":2000,"returnMs":null,"priority":40,"resource":"produccion/nova.js","persistent":true,"emotion":"focused"},"generating":{"label":"Generando una respuesta","group":"Inteligencia artificial","motion":"sync","face":"focus","color":"blue","location":"Conversación","cycleMs":3200,"returnMs":null,"priority":40,"resource":"produccion/nova.js","persistent":true,"emotion":"focused"},"speaking":{"label":"Respondiendo","group":"Inteligencia artificial","motion":"talk","face":"calm","color":"blue","location":"Mensaje del asistente","cycleMs":1800,"returnMs":null,"priority":40,"resource":"produccion/nova.js","persistent":true,"emotion":"calm"},"clarify":{"label":"Solicitud de información adicional","group":"Inteligencia artificial","motion":"tilt","face":"curious","color":"amber","location":"Formulario de aclaración","cycleMs":3800,"returnMs":null,"priority":50,"resource":"produccion/nova.js","persistent":true,"emotion":"curious"},"uncertain":{"label":"Incertidumbre","group":"Inteligencia artificial","motion":"tilt","face":"puzzled","color":"amber","location":"Revisión humana","cycleMs":3800,"returnMs":null,"priority":50,"resource":"produccion/nova.js","persistent":true,"emotion":"confused"},"answered":{"label":"Respuesta completada","group":"Inteligencia artificial","motion":"nod","face":"joy","color":"green","location":"Conversación","cycleMs":1800,"returnMs":1800,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"happy"},"welcome":{"label":"Bienvenida de jornada","group":"Gestark","motion":"wave","face":"calm","color":"green","location":"Inicio","cycleMs":2400,"returnMs":2400,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"tender"},"checklist":{"label":"Checklist completado","group":"Gestark","motion":"nod","face":"joy","color":"green","location":"Checklist","cycleMs":1800,"returnMs":1800,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"happy"},"delivery":{"label":"Entrega exitosa","group":"Gestark","motion":"lift","face":"joy","color":"green","location":"Entregas","cycleMs":2000,"returnMs":2000,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"happy"},"resolved":{"label":"Gestión resuelta","group":"Gestark","motion":"nod","face":"joy","color":"green","location":"Gestiones","cycleMs":1800,"returnMs":1800,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"happy"},"payment":{"label":"Pago registrado","group":"Gestark","motion":"nod","face":"joy","color":"green","location":"Transferencias","cycleMs":1800,"returnMs":1800,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"satisfied"},"collection":{"label":"Cobranza completada","group":"Gestark","motion":"nod","face":"joy","color":"green","location":"Cobranza","cycleMs":1800,"returnMs":1800,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"happy"},"salesGoal":{"label":"Meta comercial alcanzada","group":"Gestark","motion":"lift","face":"joy","color":"green","location":"Analytics","cycleMs":2000,"returnMs":2000,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"proud"},"reminder":{"label":"Recordatorio de tarea pendiente","group":"Gestark","motion":"slow","face":"curious","color":"amber","location":"Agenda","cycleMs":6000,"returnMs":null,"priority":50,"resource":"produccion/nova.js","persistent":true,"emotion":"alert"},"closing":{"label":"Cierre de jornada","group":"Gestark","motion":"bow","face":"joy","color":"green","location":"Cierre","cycleMs":2400,"returnMs":2400,"priority":30,"resource":"produccion/nova.js","persistent":false,"emotion":"happy"},"periodStart":{"label":"Nuevo período","group":"Comercial","motion":"wave","face":"calm","color":"green","location":"Ventas","cycleMs":2400,"returnMs":2400,"persistent":false,"resource":"produccion/nova.js","priority":30,"emotion":"calm"},"sale":{"label":"Venta registrada","group":"Comercial","motion":"nod","face":"joy","color":"green","location":"Ventas","cycleMs":1800,"returnMs":1800,"persistent":false,"resource":"produccion/nova.js","priority":30,"emotion":"happy"},"dailyGoal":{"label":"Meta diaria alcanzada","group":"Comercial","motion":"nod","face":"joy","color":"green","location":"Ventas","cycleMs":1800,"returnMs":1800,"persistent":false,"resource":"produccion/nova.js","priority":30,"emotion":"happy"},"onTrack":{"label":"Meta encaminada","group":"Comercial","motion":"breath","face":"calm","color":"green","location":"Ventas","cycleMs":5200,"returnMs":null,"persistent":true,"resource":"produccion/nova.js","priority":20,"emotion":"calm"},"above":{"label":"Sobre el ritmo esperado","group":"Comercial","motion":"lift","face":"joy","color":"green","location":"Ventas","cycleMs":2000,"returnMs":2000,"persistent":false,"resource":"produccion/nova.js","priority":30,"emotion":"happy"},"below":{"label":"Por debajo del ritmo","group":"Comercial","motion":"tilt","face":"focus","color":"amber","location":"Ventas","cycleMs":3800,"returnMs":null,"persistent":true,"resource":"produccion/nova.js","priority":50,"emotion":"focused"},"atRisk":{"label":"Meta en riesgo","group":"Comercial","motion":"pulse","face":"concern","color":"orange","location":"Ventas","cycleMs":2800,"returnMs":null,"persistent":true,"resource":"produccion/nova.js","priority":80,"emotion":"concerned"},"recovered":{"label":"Ritmo recuperado","group":"Comercial","motion":"nod","face":"calm","color":"green","location":"Ventas","cycleMs":1800,"returnMs":1800,"persistent":false,"resource":"produccion/nova.js","priority":30,"emotion":"relieved"},"almost":{"label":"Meta cercana","group":"Comercial","motion":"breath","face":"curious","color":"green","location":"Ventas","cycleMs":5200,"returnMs":null,"persistent":true,"resource":"produccion/nova.js","priority":20,"emotion":"determined"},"exceeded":{"label":"Meta superada","group":"Comercial","motion":"lift","face":"joy","color":"green","location":"Ventas","cycleMs":2000,"returnMs":2000,"persistent":false,"resource":"produccion/nova.js","priority":30,"emotion":"excited"},"record":{"label":"Récord comercial","group":"Comercial","motion":"lift","face":"joy","color":"green","location":"Ventas","cycleMs":2000,"returnMs":2000,"persistent":false,"resource":"produccion/nova.js","priority":30,"emotion":"excited"},"salePending":{"label":"Venta pendiente de registro","group":"Comercial","motion":"slow","face":"curious","color":"amber","location":"Ventas","cycleMs":6000,"returnMs":null,"persistent":true,"resource":"produccion/nova.js","priority":50,"emotion":"curious"},"dayClose":{"label":"Cierre diario","group":"Comercial","motion":"bow","face":"calm","color":"green","location":"Ventas","cycleMs":2400,"returnMs":2400,"persistent":false,"resource":"produccion/nova.js","priority":30,"emotion":"calm"},"periodClose":{"label":"Cierre comercial","group":"Comercial","motion":"bow","face":"calm","color":"green","location":"Ventas","cycleMs":2400,"returnMs":2400,"persistent":false,"resource":"produccion/nova.js","priority":30,"emotion":"calm"},"saving":{"label":"Guardando","group":"Operaciones en curso","motion":"orbit","face":"focus","color":"blue","location":"Formularios","cycleMs":2000,"returnMs":null,"persistent":true,"resource":"produccion/nova.js","priority":40,"emotion":"focused"},"sending":{"label":"Enviando","group":"Operaciones en curso","motion":"sync","face":"focus","color":"blue","location":"Envíos","cycleMs":3200,"returnMs":null,"persistent":true,"resource":"produccion/nova.js","priority":40,"emotion":"focused"},"reconnecting":{"label":"Reconectando","group":"Operaciones en curso","motion":"orbit","face":"focus","color":"blue","location":"Red","cycleMs":2000,"returnMs":null,"persistent":true,"resource":"produccion/nova.js","priority":40,"emotion":"focused"},"queued":{"label":"Tarea pendiente","group":"Noah","motion":"slow","face":"calm","color":"neutral","location":"Noah","cycleMs":6000,"returnMs":null,"persistent":true,"resource":"produccion/nova.js","priority":40,"emotion":"calm"},"working":{"label":"En curso confirmado","group":"Noah","motion":"orbit","face":"focus","color":"blue","location":"Noah","cycleMs":2000,"returnMs":null,"persistent":true,"resource":"produccion/nova.js","priority":40,"emotion":"focused"},"review":{"label":"Revisión humana","group":"Noah","motion":"tilt","face":"curious","color":"amber","location":"Noah","cycleMs":3800,"returnMs":null,"persistent":true,"resource":"produccion/nova.js","priority":50,"emotion":"curious"},"finished":{"label":"Tarea finalizada","group":"Noah","motion":"nod","face":"joy","color":"green","location":"Noah","cycleMs":1800,"returnMs":1800,"persistent":false,"resource":"produccion/nova.js","priority":30,"emotion":"happy"},"incident":{"label":"Incidencia comunicada","group":"Noah","motion":"alert","face":"concern","color":"coral","location":"Noah","cycleMs":3600,"returnMs":null,"persistent":true,"resource":"produccion/nova.js","priority":80,"emotion":"concerned"},"result":{"label":"Resultado disponible","group":"Noah","motion":"breath","face":"calm","color":"green","location":"Noah","cycleMs":5200,"returnMs":null,"persistent":true,"resource":"produccion/nova.js","priority":20,"emotion":"calm"}},colors={"green":"#08B581","blue":"#287DFF","coral":"#EF542B","amber":"#E6A333","neutral":"#8EA79F","orange":"#F18742"};
Object.values(states).forEach(Object.freeze);Object.freeze(states);
const menus={"inicio":{"label":"Inicio","props":["spark","clock","calendar"],"title":"Bienvenida y resumen","action":"Ver resumen","emotion":"tender"},"checklist":{"label":"Checklist","props":["list","pencil","clock"],"title":"Revisión de tareas","action":"Ver pendientes","emotion":"focused"},"gestiones":{"label":"Gestiones","props":["document","lens","clock"],"title":"Inspección del expediente","action":"Revisar historial","emotion":"curious"},"rapidas":{"label":"Entregas rápidas","props":["box","label","barcode"],"title":"Lectura de etiqueta","action":"Revisar encomienda","emotion":"alert"},"contingentes":{"label":"Entregas contingentes","props":["document","pencil","signature"],"title":"Revisión del formulario","action":"Consultar firma","emotion":"focused"},"transferencias":{"label":"Transferencias","props":["bill","arrows","receipt"],"title":"Contraste de movimientos","action":"Ver comprobante","emotion":"determined"},"cobranza":{"label":"Cobranza","props":["wallet","coins","calculator"],"title":"Revisión del saldo","action":"Ver cargos","emotion":"patient"},"calendario":{"label":"Calendario","props":["calendar","clock","list"],"title":"Consulta de fechas","action":"Ver agenda","emotion":"alert"},"ventas":{"label":"Ventas","props":["chart","progress","target"],"title":"Avance frente a la meta","action":"Ver desglose","emotion":"determined"},"analytics":{"label":"Analytics","props":["chart","lens","calculator"],"title":"Lectura de indicadores","action":"Ver período","emotion":"focused"},"directorio":{"label":"Directorio","props":["contact","lens","contact"],"title":"Búsqueda de contacto","action":"Ver ficha","emotion":"curious"},"repositorio":{"label":"Repositorio","props":["folder","document","lens"],"title":"Consulta documental","action":"Ver documento","emotion":"curious"},"viajes":{"label":"Marcaje de viajes","props":["truck","pin","clock"],"title":"Revisión del recorrido","action":"Ver marcajes","emotion":"alert"},"admin":{"label":"Administración","props":["contact","shield","gear"],"title":"Consulta de permisos","action":"Revisar perfil","emotion":"focused"},"ia":{"label":"Inteligencia artificial","props":["spark","lens","document"],"title":"Consulta en contexto","action":"Aclarar consulta","emotion":"curious"},"noah":{"label":"Gestión Noah","props":["arrows","clock","document"],"title":"Consulta de actividad autorizada","action":"Consultar estado","emotion":"patient"}},feelings={"calm":["Neutralidad","calm",1.0,1.0,0.0,0.0,0.0,1.0],"happy":["Alegría","joy",1.0,1.0,-1.0,-2.0,0.0,1.15],"tender":["Ternura","calm",1.1,0.94,4.0,2.0,0.0,0.8],"curious":["Curiosidad","curious",1.0,1.1,6.0,-3.0,3.0,0.9],"focused":["Concentración","focus",1.0,0.78,0.0,3.0,0.0,0.85],"alert":["Atención","calm",1.0,1.13,0.0,-4.0,0.0,0.65],"satisfied":["Satisfacción","joy",1.0,1.0,0.0,1.0,0.0,0.85],"proud":["Orgullo","calm",0.96,0.85,-4.0,-5.0,0.0,1.4],"excited":["Entusiasmo","joy",1.0,1.0,5.0,-6.0,0.0,1.5],"surprised":["Sorpresa","calm",1.17,1.17,0.0,-2.0,0.0,0.5],"confused":["Confusión","puzzled",0.94,0.93,-7.0,1.0,-3.0,0.75],"concerned":["Preocupación","concern",1.0,0.91,0.0,3.0,0.0,1.0],"empathy":["Empatía","concern",1.08,0.82,6.0,2.0,0.0,0.62],"relieved":["Alivio","sleep",1.0,1.0,-3.0,0.0,0.0,1.4],"determined":["Determinación","focus",0.94,0.86,-3.0,-2.0,0.0,1.3],"patient":["Paciencia","calm",1.0,0.86,2.0,0.0,0.0,0.9],"tired":["Cansancio","calm",1.0,0.53,3.0,5.0,0.0,0.48],"resting":["Descanso","sleep",1.0,1.0,0.0,4.0,0.0,0.75]},symbols={"box":["Encomienda","M3 7L12 2 21 7 12 12Z M3 7V17L12 22 21 17V7M12 12V22M8 5L17 10"],"label":["Etiqueta","M2 3H12L22 13 13 22 2 11Z M7 7h1"],"barcode":["Código de barras","M2 5V19M5 5V19M9 5V19M11 5V19M16 5V19M21 5V19"],"lens":["Lupa","M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15L22 22"],"document":["Documento","M5 2H15L20 7V22H5ZM15 2V8H20M9 12H16M9 16H14"],"folder":["Carpeta","M2 5H10L13 8H22V20H2ZM3 11H22"],"pencil":["Lápiz","M3 21L5 15 17 3 21 7 9 19ZM14 6L18 10"],"signature":["Firma","M2 17Q13-8 9 12T16 12Q15 20 22 11M3 21H21"],"receipt":["Comprobante","M5 22V2H19V22L15 19 12 22 9 19ZM9 7H15M9 11H15M9 15H12"],"wallet":["Billetera","M21 8H3L17 3V8M3 8V21H21V8M21 12H15V17H21"],"coins":["Monedas","M14 8a6 6 0 1 1-12 0 6 6 0 1 1 12 0M8 16a7 7 0 1 0 9-9M8 6V10M16 13V17"],"bill":["Billete","M2 5H22V19H2ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12h.2M19 12h.2"],"calculator":["Calculadora","M5 2H19V22H5ZM8 6H16V9H8ZM9 13h1m4 0h1M9 17h1m4 0h1"],"arrows":["Transferencia","M3 7H21L17 3M21 17H3L7 21"],"list":["Lista","M2 6L4 8 7 4M10 6H22M2 13L4 15 7 11M10 13H22M3 20H6M10 20H22"],"check":["Verificación","M3 12L9 18 21 5"],"calendar":["Calendario","M3 5H21V21H3ZM7 2V8M17 2V8M3 11H21M8 16H12"],"clock":["Reloj","M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6V12L16 15"],"chart":["Gráfico","M3 3V21H22M8 17V11M13 17V6M18 17V9"],"progress":["Progreso","M2 8H22V16H2Z"],"target":["Objetivo","M21 12a9 9 0 1 1-9-9M16 12a4 4 0 1 1-4-4M12 12L21 3M17 3H21V7"],"contact":["Contacto","M2 4H22V20H2ZM11 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 17Q9 11 13 17M15 9H19M15 13H19"],"truck":["Vehículo","M2 17V5H15V17H9M15 9H19L22 13V17H21M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0M20 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0"],"pin":["Ubicación","M12 22Q-3 6 12 2Q27 6 12 22M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0"],"shield":["Escudo","M12 2L21 6Q21 18 12 22Q3 18 3 6ZM8 12L11 15 16 9"],"gear":["Engranaje","M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 2V5M12 19V22M2 12H5M19 12H22M5 5L7 7M17 17L19 19M5 19L7 17M17 7L19 5"],"wifi":["Conexión","M2 8Q12-1 22 8M5 12Q12 6 19 12M9 16Q12 13 15 16M12 20h.1"],"warning":["Advertencia","M12 2L23 21H1ZM12 9V14M12 17h.1"],"spark":["Partículas","M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3M19 2V8M16 5H22"]},levelNames={normal:"Normal",attention:"Atención",priority:"Prioritario",critical:"Crítico"};
const own=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
const ranks={normal:10,attention:50,priority:65,critical:90};
const ink={normal:'green',attention:'amber',priority:'orange',critical:'coral'};
const policy={attention:25,priority:52,near:2,inactive:8,weights:{idle:28,deadline:32,complexity:12,repeats:12,impact:16}};
const procedures={
 replacement:['Reemplazo de orden','Validar la orden de origen y su estado en DLS'],
 redirect:['Redestinación','Contrastar destino y autorización'],
 colina:['Traer de Colina','Revisar respuesta de la sucursal de origen'],
 district:['Corrección de comuna','Contrastar comuna y cobertura'],
 address:['Corrección de dirección','Verificar dirección sin cambiar comuna'],
 dispatch:['Sacar a reparto','Consultar disponibilidad de reparto'],
 backlog:['Rezago','Consultar último movimiento de bodega'],
 cancel:['Anulación','Verificar plazo aplicable y estado de la orden'],
 closing:['Por cerrar','Comprobar evidencia de resolución y canal de cierre']
};
const valid=n=>Number.isFinite(n)&&n>=0;
const money=n=>Number.isSafeInteger(n)&&n>=0;
const clp=x=>x==null?'Sin dato':'$'+Math.round(x).toLocaleString('es-CL');
function stages(type,env){
 return ['Registrado','Gestionado',...(env==='app'&&['colina','backlog'].includes(type)?[]:['Por cerrar'])];
}
function hours(intervals,from,to){
 if(!Array.isArray(intervals)||!valid(from)||!valid(to)||to<from)return null;
 let h=0,end=-1;
 for(const slot of intervals){if(!Array.isArray(slot))return null;const [a,b]=slot;
 if(!valid(a)||!valid(b)||b<=a||a<end)return null;
 end=b;h+=Math.max(0,Math.min(b,to)-Math.max(a,from))/36e5}
 return h
}
function evaluate(c,config={},env='office'){
 c=c&&typeof c==='object'&&!Array.isArray(c)?c:{};
 config=config??{};
 if(typeof config!=='object'||Array.isArray(config)||!['app','office'].includes(env))throw RangeError('Configuración o entorno inválido');
 const p={...policy,...config},w={...policy.weights,...config.weights};
 if(![p.attention,p.priority,p.near,p.inactive,...Object.values(w)].every(valid)||!p.inactive||p.priority<=p.attention)throw RangeError('Parámetros de revisión inválidos');
 const hasCalendar=own(c,'intervals'),hasEffective=own(c,'lastEffective');
 const chronology=valid(c.created)&&valid(c.now)&&c.created<=c.now&&hasEffective&&(c.lastEffective===null||valid(c.lastEffective)&&c.lastEffective>=c.created&&c.lastEffective<=c.now);
 const h=hasCalendar?(chronology?hours(c.intervals,c.lastEffective===null?c.created:c.lastEffective,c.now):null):c.hours;
 const waitingThird=c.third===true&&c.followUpOverdue!==true;
 const age=valid(c.created)&&valid(c.now)?(c.now-c.created)/36e5:c.age;
 const due=c.due,procedure=own(procedures,c.type)?procedures[c.type]:null;
 const risk=c.confirmedRisk===true,closed=c.closed===true,done=c.resolved===true;
 const missing=c.fresh!==true||!procedure||!valid(h)||!valid(age)||age<h||!stages(c.type,env).includes(c.stage)||
 ![c.impact,c.client,c.complexity].every(n=>valid(n)&&n<=1)||!Number.isInteger(c.repeats)||c.repeats<0||
 (due!==null&&!Number.isFinite(due))||typeof c.third!=='boolean'||typeof c.blocked!=='boolean'||typeof c.validation!=='boolean'||
 (own(c,'followUpOverdue')&&typeof c.followUpOverdue!=='boolean');
 const out=(level,reason,next,score=null,parts={})=>({level,reason,next,score,parts,hours:h,age,due,rank:ranks[level],symbol:{critical:'‼',priority:'▲',attention:'!',normal:'•'}[level],emotion:{critical:'concerned',priority:'determined',attention:'alert',normal:'calm'}[level]});
 if(c.fresh===true&&closed&&!risk)return out('normal','Cierre confirmado','Consultar historial');
 if(missing)return out(risk||c.fresh===true&&Number.isFinite(due)&&due<=0&&!done?'critical':'attention','Datos incompletos o desactualizados'+(risk?' · riesgo comunicado':'') ,'Actualizar antecedentes antes de decidir');
 if(done&&!risk)return out('normal','Resolución confirmada','Comprobar si falta el cierre');
 const near=Number.isFinite(due)&&due<=p.near;
 const parts={inactividad:waitingThird?0:w.idle*Math.min(1,h/p.inactive),plazo:near?w.deadline:0,complejidad:w.complexity*c.complexity,reiteraciones:w.repeats*Math.min(1,c.repeats/3),impacto:w.impact*Math.max(c.impact,c.client)};
 const score=Math.round(Object.values(parts).reduce((a,b)=>a+b,0));
 const urgent=risk||(near&&due<=0),blocked=c.blocked||c.validation;
 const level=urgent?'critical':score>=p.priority||c.blocked||near?'priority':score>=p.attention||blocked||(!waitingThird&&h>=p.inactive)||c.followUpOverdue===true||c.repeats>=2?'attention':'normal';
 let why=[risk&&'Riesgo confirmado',near&&(due<=0?'Plazo vencido':'Próxima a vencer'),c.blocked&&'Bloqueada',c.validation&&'Validación pendiente',c.third?(c.followUpOverdue===true?'Espera a terceros · seguimiento vencido':c.followUpOverdue===false?'Espera a terceros · seguimiento vigente':'Espera a terceros · verificar próximo seguimiento'):h>=p.inactive?'Sin gestión efectiva reciente':h<2?'Trabajada recientemente':'En seguimiento',c.repeats>0&&c.repeats+' reiteraciones sin respuesta',c.complexity>=.7&&'Caso complejo',Math.max(c.impact,c.client)>.7&&'Impacto alto'].filter(Boolean);
 const next=urgent?'Solicitar revisión inmediata de supervisión':blocked?'Identificar quién puede desbloquear la validación':c.third?(c.followUpOverdue===true?'Retomar seguimiento con el responsable':'Revisar acuse y próxima fecha de seguimiento'):c.repeats>=2?'Evaluar escalamiento con el responsable':c.stage==='Por cerrar'?procedures.closing[1]:h>=p.inactive?'Retomar el expediente':'Consultar último registro';
 return out(level,why.join(' · '),next+' · '+procedure[1],score,parts);
}
function commercial(input){
 const invalid=why=>({state:'uncertain',message:why,complete:false,projection:null,total:null,daily:null,week:null,clients:null,missing:[],graph:[],saturdays:[]});
 if(!input||typeof input!=='object'||Array.isArray(input))return invalid('Sin datos');
 const {days,goal,validated,closed,previous,record,dailyGoal,weeklyGoal,periodDates}=input;
 if(!Array.isArray(days)||!days.length||!money(goal)||goal===0)return invalid('Validar meta y calendario Greenbox');
 const ids=new Set(),elapsed=[],future=[],missing=[],graph=[],saturdays=[];
 let total=0,today=null,week=0,clients=0,last=null,sold=0,hasWeek=false;
 for(const d of days){
 if(!d||typeof d.date!=='string'||!d.date||ids.has(d.date)||['elapsed','required','pace','include','saturday','holiday'].some(k=>typeof d[k]!=='boolean'))return invalid('Fecha duplicada o calendario incompleto');
 ids.add(d.date);if(d.required&&!d.include||d.pace&&(!d.include||!d.required)||d.amount!=null&&!d.include||d.today&&!d.elapsed)return invalid('Validar inclusión de días');
 if(!d.elapsed){if(d.amount!=null||d.today===true)return invalid('Importe o fecha actual en el futuro');if(d.pace)future.push(d);continue}
 if(d.pace)elapsed.push(d);
 if(d.today){if(today)return invalid('Más de una fecha actual');today=d}
 if(!d.include)continue;
 if(d.amount==null||d.confirmed!==true){if(d.required||d.amount!=null)missing.push(d.date);continue}
 if(!money(d.amount)||!money(total+d.amount))return invalid('Importe inconsistente');
 total+=d.amount;sold++;last=d.amount;
 if(d.week){week+=d.amount;hasWeek=true}
 if(clients!==null)clients=money(d.clients)&&money(clients+d.clients)?clients+d.clients:null;
 if(d.saturday)saturdays.push(d);else if(d.pace)graph.push(d);
 }
 // Opcional: contrastar el calendario entregado con la lista independiente del anfitrión.
 if(periodDates!==undefined&&(!Array.isArray(periodDates)||periodDates.length!==ids.size||new Set(periodDates).size!==ids.size||periodDates.some(date=>!ids.has(date))))return invalid('Calendario del período incompleto o inconsistente');
 const daily=today&&today.confirmed===true&&today.include&&money(today.amount)?today.amount:null;
 const n=elapsed.length,left=future.length,base={total:sold?total:null,daily,week:hasWeek?week:null,clients:sold?clients:null,graph,saturdays,missing,left,complete:false,projection:null};
 if(!n&&!sold&&!missing.length&&left&&validated===true&&input.fresh===true&&!closed)return {...base,state:'periodStart',message:'Comienza el período. Revisa los días comerciales.'};
 if(missing.length||validated!==true||input.fresh!==true||!sold||!n||closed&&left)return {...base,state:missing.length?'salePending':'uncertain',message:missing.length?'Faltan registros validados. Revisar '+missing.join(', '):'Revisar vigencia, días hábiles y registros antes de evaluar'};
 const expected=goal*n/(n+left),rate=total/n,projection=total+rate*left,gap=Math.max(0,goal-total),ratio=total/goal,delta=total-expected;
 const trend=money(previous)?total-previous:null,pace=total/expected;
 const state=total>goal?'exceeded':total===goal?'salesGoal':closed?'periodClose':pace<.8?'atRisk':ratio>=.95?'almost':pace<.97?'below':pace>1.1?'above':'onTrack';
 return {...base,complete:true,rate,ratio,expected,delta,trend,projection:left?projection:null,gap,required:left?Math.ceil(gap/left):null,record:money(record)&&total>record,dailyHit:daily!==null&&money(dailyGoal)&&dailyGoal>0?daily>=dailyGoal:null,weeklyHit:hasWeek&&money(weeklyGoal)&&weeklyGoal>0?week>=weeklyGoal:null,recovered:valid(input.previousPace)&&input.previousPace<.97&&pace>=.97,state,
 message:gap===0?'Objetivo respaldado por registros validados':left?'Revisar el plan de los '+left+' días restantes. Referencia diaria '+clp(Math.ceil(gap/left)):'Revisar el cierre y la brecha '+clp(gap)};
}
function finance(rows,opening=0){
 if(!Array.isArray(rows)||!money(opening))return {valid:false,message:'Validar saldo inicial y movimientos'};
 const ids=new Set(),by=new Map(),pending=[],review=[],paid=[],excluded=[];
 let balance=opening;
 for(const r of rows){
 if(!r||typeof r.id!=='string'||!r.id.trim()||ids.has(r.id))return {valid:false,message:'Movimiento sin identificador local o repetido. Revisar'};
 ids.add(r.id);
 if(r.internal===true&&r.validated===true){excluded.push(r.id);continue}
 if(!money(r.amount)||!r.client||r.validated!==true||r.difference||r.internal||!['yes','no'].includes(r.status)){review.push(r.id);continue}
 if(r.status==='yes'){paid.push(r.id);continue}
 if(!money(balance+r.amount))return {valid:false,message:'Revisar importes'};
 balance+=r.amount;pending.push(r.id);
 const b=by.get(r.client)||{client:r.client,count:0,total:0};b.count++;b.total+=r.amount;by.set(r.client,b);
 if(r.receipt)review.push(r.id);
 }
 return {valid:true,balance,pending,review,paid,excluded,groups:Array.from(by.values()),message:review.length?'Revisar diferencias o comprobantes. Saldo parcial':pending.length||opening?'Contrastar saldos por cliente y fecha':'Sin cargos identificados en la muestra. Validar el cierre'};
}

const instances=new Set();
function create(host,options={}){
 if(typeof host==='string') host=document.querySelector(host);
 if(!host)throw Error('Falta el contenedor de NOVA');
 const box=document.createElement('span'),shadow=box.attachShadow({mode:'open'});
 shadow.innerHTML=`<style>:host{display:inline-block;vertical-align:middle;line-height:0}
svg{display:block;width:100%;overflow:visible;--loop:infinite;--pace:4s}
.body,.gaze,.open,.closed,.mouth,.shadow{transform-origin:0px 0px}
.open,.closed{transform-origin:0 -12px;transition:opacity .16s}
.mouth{transform-origin:0 8px;transition:transform .18s}
.ring{stroke:var(--ink);opacity:0;transition:opacity .22s}
.track{opacity:.32;stroke-width:1.2}
.halo{opacity:.16;stroke-width:8}
.run{stroke-width:2.4}
.tip{stroke:#bafcff;stroke-width:1.8;display:none}
[data-f=joy] .open,[data-f=sleep] .open{opacity:0}
[data-f=joy] .closed,[data-f=sleep] .closed{opacity:1}
[data-f=joy] .closed{transform:scaleY(-1)}
[data-f=joy] .mouth{transform:scale(1.32,1.5)}
[data-f=concern] .mouth{transform:scale(.88,-1)}
[data-f=curious] .mouth{transform:scale(.75,.92)}
[data-f=puzzled] .mouth{transform:translate(3px,0) rotate(-9deg) scale(.7,.22)}
[data-f=focus] .mouth{transform:scale(.76,.46)}
[data-f=sleep] .mouth{transform:scale(.65,.58)}
[data-f=concern] .open>g:first-child ellipse{transform:rotate(12deg)}
[data-f=concern] .open>g:last-child ellipse{transform:rotate(-12deg)}
[data-f=curious] .gaze{transform:translateY(-2px)}
[data-m=tilt] .gaze{transform:translate(4px,-3px)}
[data-m=look] .gaze{animation:scan var(--pace) ease-in-out infinite}
[data-m=talk] .mouth{animation:say var(--pace) ease-in-out infinite}
svg:not([data-m=still]) .open{animation:wink 8.2s ease-in-out infinite}
[data-m=blink] .open{animation-delay:-2s!important}
.body{animation:var(--action,none) var(--bodytime,var(--pace)) ease-in-out var(--loop)}
.shadow{animation:var(--shade,none) var(--bodytime,var(--pace)) ease-in-out var(--loop)}
[data-m=breath]{--action:breathe}
[data-m=float],[data-m=orbit],[data-m=sync],[data-m=meter],[data-m=slow],[data-m=disconnect]{--action:float;--shade:depth}
[data-m=orbit]{--bodytime:4s}
[data-m=disconnect],[data-m=slow]{--bodytime:6s;--dy:-5px;--tilt:1.4deg}
[data-m=tilt]{--action:lean}
[data-m=wave]{--action:wave}
[data-m=bow]{--action:bow}
[data-m=bounce]{--action:jump;--dy:-10px}
[data-m=lift],[data-m=rise]{--action:jump;--dy:-13px;--shade:depth}
[data-m=nod]{--action:bow}
[data-m=listen],[data-m=talk],[data-m=pulse]{--action:breathe}
[data-m=alert]{--action:lean;--angle:-2deg}
[data-r=signal] .ring{animation:signal var(--pace) ease-in-out var(--loop);opacity:.85}
[data-r=signal] .halo{stroke-width:7}
[data-m=disconnect] .ring{stroke-dasharray:19 6;stroke-dashoffset:9.5;stroke:#ef542b}
[data-m=disconnect] .tip{display:block;stroke:#ffb18a;stroke-width:1}
[data-r=orbit] .ring,[data-m=meter] .ring{opacity:1}
[data-r=orbit] .run,[data-r=orbit] .tip,[data-r=orbit] .halo{animation:spin var(--pace) linear infinite;stroke-dasharray:24 76}
[data-r=orbit] .halo{stroke:#0ed2ba;stroke-dasharray:40 60;stroke-width:8}
[data-r=orbit] .track{stroke:#0dbf9f;opacity:.58}
[data-r=orbit] .tip{display:block;stroke-dasharray:5 95;stroke-width:2.8}
[data-r=orbit] .run{stroke-dasharray:24 76}
[data-m=sync] .run,[data-m=sync] .halo{stroke-dasharray:17 33}
[data-m=sync] .tip{stroke-dasharray:4 46;animation-delay:-.416s}
[data-m=meter] .halo{display:none}
[data-m=meter] .run{stroke-dasharray:100 100;stroke-linecap:butt;transition:stroke-dashoffset .22s}
@keyframes spin{to{stroke-dashoffset:-100}}
@keyframes signal{0%,100%{opacity:.18}50%{opacity:.98}}
@keyframes wink{0%,31%,34%,83%,86%,100%{transform:scaleY(1)}32.5%,84.5%{transform:scaleY(.06)}}
@keyframes float{0%,100%{transform:rotate(var(--tilt,2deg))}50%{transform:translateY(var(--dy,-10px)) rotate(calc(-1 * var(--tilt,2deg))) scale(.991,1.015)}}
@keyframes depth{50%{transform:scaleX(.79);opacity:.58}}
@keyframes breathe{50%{transform:scale(1.012,1.024) translateY(-2px)}}
@keyframes lean{45%,62%{transform:rotate(var(--angle,6deg)) translateY(-3px)}}
@keyframes scan{0%,100%{transform:none}18%{transform:translate(-6px,-1px)}45%{transform:translate(1px,-5px)}66%{transform:translate(6px,0)}85%{transform:translateY(4px)}}
@keyframes wave{26%{transform:translateY(-7px) rotate(6deg)}56%{transform:translateY(-5px) rotate(-5deg)}78%{transform:rotate(2deg)}}
@keyframes bow{34%{transform:translateY(5px) scale(1.02,.96)}65%{transform:translateY(-3px) scale(.99,1.02)}}
@keyframes jump{15%{transform:scale(1.025,.96)}48%{transform:translateY(var(--dy)) scale(.99,1.02)}80%{transform:scale(1.01,.99)}}
@keyframes say{18%,62%{transform:scale(.68,1.7)}36%,77%{transform:scale(.9,.6)}}
[data-pause] *{animation-play-state:paused!important;transition:none!important}
[data-static] *{animation:none!important;transition:none!important}
@media(prefers-reduced-motion:reduce){svg *{animation:none!important;transition:none!important}}
[data-m=rise] .tip{animation-delay:-.57s}
.pose{transform:rotate(var(--angleE,0deg));transition:transform .32s}
.feeling{transform:translate(calc(var(--ex,0px) + var(--gm65-look-x,0px)),calc(var(--ey,0px) + var(--gm65-look-y,0px)));transition:transform .27s}
.eyeScale{transform-origin:0 -12px;transform:scale(var(--ew,1),var(--eh,1));transition:transform .25s}
.lips{transform-origin:0 8px;transform:scale(var(--sm,1));transition:transform .28s}
[data-em=surprised] .mouth{opacity:0}
[data-em=surprised] .oh{opacity:1}
[data-em=confused] .open>g:last-child ellipse{transform:scaleY(.73)}
[data-em=determined] .open>g:first-child ellipse{transform:rotate(-10deg)}
[data-em=determined] .open>g:last-child ellipse{transform:rotate(10deg)}
[data-em=tired] .mouth{transform:scale(1,-.5)}
.token{opacity:0;transform:translate(47px,46px) scale(.66);transition:opacity .26s,transform .4s ease}
[data-object] .token{opacity:1;transform:translate(63px,43px)}
[data-object] .follow{transform:translate(5px,4px)}
.follow{transition:transform .38s}
[data-story] .token{animation:bring 3.6s ease both}
[data-story] .follow{animation:watch 3.6s ease both}
[data-story] .detail{animation:inspect 3.6s ease both}
[data-story] .third{animation:appear 3.6s ease both}
.detail,.third{opacity:0}
[data-held] .detail{opacity:0}
[data-held] .third{opacity:1;transform:translate(-4px,6px)}
[data-outcome] .token{animation:leave 1.1s ease forwards}
[data-outcome] .follow{transform:none}
[data-level] .ring{opacity:.88}
@keyframes bring{0%{opacity:0;transform:translate(40px,38px) scale(.45)}23%{opacity:1;transform:translate(80px,26px)}56%{transform:translate(51px,40px) rotate(-6deg)}100%{transform:translate(63px,43px)}}
@keyframes watch{0%{transform:none}20%{transform:translate(7px,2px)}54%{transform:translate(3px,6px)}100%{transform:translate(5px,4px)}}
@keyframes inspect{0%,20%{opacity:0;transform:translate(34px,-10px) scale(.6)}35%{opacity:1;transform:translate(5px,3px)}60%{opacity:1;transform:translate(30px,19px)}75%,100%{opacity:0;transform:translate(40px,23px) scale(.8)}}
@keyframes appear{0%,61%{opacity:0;transform:translate(0,24px)}80%,100%{opacity:1;transform:translate(-4px,6px)}}
@keyframes leave{to{opacity:0;transform:translate(56px,30px) scale(.65)}}
[data-static] [data-story] .third,svg[data-static][data-story] .third{opacity:1}
svg[data-static][data-outcome] .token{opacity:0}
@media(prefers-reduced-motion:reduce){[data-story] .third{opacity:1}[data-outcome] .token{opacity:0}}
</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="-130 -130 260 270" aria-hidden="true"><defs>
<radialGradient id="jade" cx=".27" cy=".19" r=".88"><stop stop-color="#93f7db"/><stop offset=".35" stop-color="#28d3a2"/><stop offset=".72" stop-color="#07b382"/><stop offset=".93" stop-color="#00896f"/><stop offset="1" stop-color="#239adb"/></radialGradient>
<radialGradient id="shade"><stop stop-color="#063931" stop-opacity=".26"/><stop offset="1" stop-color="#063931" stop-opacity="0"/></radialGradient>
</defs>
<ellipse class="shadow" cy="118" rx="52" ry="7" fill="url(#shade)"/>
<g class="pose"><g class="body"><g class="ring" fill="none" transform="scale(1.082)" stroke-linecap="round"><path class="track" d="M0 -98 C19 -98 18 -44 50 -27 C68 -17 87 -14 87 0 C87 14 68 17 50 27 C18 44 19 98 0 98 C-19 98 -18 44 -50 27 C-68 17 -87 14 -87 0 C-87 -14 -68 -17 -50 -27 C-18 -44 -19 -98 0 -98Z" pathLength="100"/><path class="halo" d="M0 -98 C19 -98 18 -44 50 -27 C68 -17 87 -14 87 0 C87 14 68 17 50 27 C18 44 19 98 0 98 C-19 98 -18 44 -50 27 C-68 17 -87 14 -87 0 C-87 -14 -68 -17 -50 -27 C-18 -44 -19 -98 0 -98Z" pathLength="100"/><path class="run" d="M0 -98 C19 -98 18 -44 50 -27 C68 -17 87 -14 87 0 C87 14 68 17 50 27 C18 44 19 98 0 98 C-19 98 -18 44 -50 27 C-68 17 -87 14 -87 0 C-87 -14 -68 -17 -50 -27 C-18 -44 -19 -98 0 -98Z" pathLength="100"/><path class="tip" d="M0 -98 C19 -98 18 -44 50 -27 C68 -17 87 -14 87 0 C87 14 68 17 50 27 C18 44 19 98 0 98 C-19 98 -18 44 -50 27 C-68 17 -87 14 -87 0 C-87 -14 -68 -17 -50 -27 C-18 -44 -19 -98 0 -98Z" pathLength="100"/></g>
<path fill="url(#jade)" d="M0 -98 C19 -98 18 -44 50 -27 C68 -17 87 -14 87 0 C87 14 68 17 50 27 C18 44 19 98 0 98 C-19 98 -18 44 -50 27 C-68 17 -87 14 -87 0 C-87 -14 -68 -17 -50 -27 C-18 -44 -19 -98 0 -98Z"/>
<g class="follow"><g class="feeling"><g class="gaze"><g class="eyeScale"><g class="open"><g transform="translate(-19 -12)"><ellipse rx="6.6" ry="11.8" fill="#06392e"/><circle cx="-1.9" cy="-6.4" r="2.15" fill="#eafff8"/></g><g transform="translate(19 -12)"><ellipse rx="6.6" ry="11.8" fill="#06392e"/><circle cx="-1.9" cy="-6.4" r="2.15" fill="#eafff8"/></g></g><g stroke="#06392e" fill="none" stroke-linecap="round" stroke-width="2">
<path class="closed" opacity="0" d="M-26 -12q7 8 14 0 M12 -12q7 8 14 0"/>
</g></g><g class="lips" stroke="#06392e" stroke-linecap="round" fill="none"><ellipse class="oh" opacity="0" cy="8" rx="5" ry="6" stroke-width="2"/><path class="mouth" stroke-width="1.5" d="M-8.5 6Q0 12.5 8.5 6"/>
</g></g></g></g></g></g><g class="token" stroke="#09584f" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="1.8"><g class="base"><g transform="translate(-9 -9) scale(1.52)"><rect x="-5" y="-5" width="34" height="34" rx="10" stroke="#92d5c9" stroke-width=".8" fill="#effcf8"/><path class="first"/></g></g><g class="detail"><g transform="translate(-9 -9) scale(1.52)"><rect x="-5" y="-5" width="34" height="34" rx="10" stroke="#92d5c9" stroke-width=".8" fill="#effcf8"/><path class="second"/><rect class="bar" x="3" y="9" height="6" width="0" fill="#21bd92" stroke="none"/></g></g><g class="third"><g transform="translate(-9 -9) scale(1.52)"><rect x="-5" y="-5" width="34" height="34" rx="10" stroke="#92d5c9" stroke-width=".8" fill="#effcf8"/><path class="last"/></g></g></g></svg>`;
 host.appendChild(box);
 const svg=shadow.querySelector('svg'),run=svg.querySelector('.run');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let current,paused=false,visible=true,staticMode=false,timer=0,remaining=0,start=0,dead=false;
 let env='app',context='',allowed=new Set(),protectedUI=false,low=false,mutedUntil=0;
 const queue=new Map(),seen=new Map(),pick=q=>shadow.querySelector(q);
 let active='',story=false,announced='',inEvent=false;
 function setEnvironment(v){if(!['app','office'].includes(v))throw RangeError('Entorno');env=v;claim()}
 function setContext(v){
  if(dead||!allowed.has(v)||!own(menus,v))return false;
  if(v!==context){clearScene();if(active&&queue.has(active)&&!states[queue.get(active).state].persistent){queue.delete(active);active=''}context=v;announced='';showMessage('');active='';setState('idle');reconcile()}
  return true
 }
 function setAccess(list){
  if(!Array.isArray(list))throw TypeError('Módulos autorizados');
  allowed=new Set(list.filter(k=>own(menus,k)));
  if(context&&!allowed.has(context)){const granted=new Set(allowed);reset();allowed=granted;return true}
  for(const [key,e] of queue)if(e.module&&!allowed.has(e.module))queue.delete(key);
  reconcile();return true
 }
 function setEmotion(key){
  if(!own(feelings,key))throw RangeError('Emoción');
  const [,f,x,y,a,b,c,d]=feelings[key];svg.dataset.em=key;svg.dataset.f=f;
  for(const [k,v] of Object.entries({ew:x,eh:y,angleE:a+'deg',ey:b+'px',ex:c+'px',sm:d}))svg.style.setProperty('--'+k,v)
 }
 function icon(sel,key){
  const icon=pick(sel);icon.setAttribute('d',key?symbols[key][1]:'')
 }
 function clearScene(){
  story=false;for(const a of ['object','held','story','outcome'])delete svg.dataset[a];
  pick('.bar').setAttribute('width','0')
 }
 function setProp(key){
  if(key&&!own(symbols,key))throw RangeError('Objeto');
  clearScene();if(key){icon('.first',key);svg.dataset.object=key}
 }
 function setPriority(key){
  if(!own(ranks,key))throw RangeError('Nivel');
  svg.dataset.level=key;svg.style.setProperty('--ink',colors[ink[key]]);
  box.setAttribute('aria-label',states[current].label+' · '+levelNames[key])
 }
 function showMessage(message,action=''){
  const text=String(message||'').trim().slice(0,env==='app'?135:420);
  if(dead||protectedUI||!options.onMessage||announced===text+'|'+action)return;
  announced=text+'|'+action;
  options.onMessage({text,action:allowed.has(context)&&menus[context].action===action?action:'',context,env});
 }
 function play(name='inspect',fraction){
  if(name!=='inspect'||!context||!allowed.has(context)||protectedUI||active)return false;
  const m=menus[context];
  setState('waiting');setEmotion(m.emotion);setProp(m.props[0]);icon('.second',m.props[1]);icon('.last',m.props[2]);
  if(valid(fraction)&&fraction<=1&&m.props[1]==='progress')pick('.bar').setAttribute('width',18*fraction);
  story=true;void svg.getBoundingClientRect();svg.dataset.story='1';
  if(low||staticMode||reduce.matches)svg.dataset.held='1';
  showMessage(m.title+' · A la espera de información',m.action);return true
 }
 function onEnd(e){
  if(e.animationName==='bring'&&story){svg.dataset.held='1';delete svg.dataset.story}
  if(e.animationName==='leave'&&svg.dataset.outcome)clearScene()
 }
 svg.addEventListener('animationend',onEnd);
 function suitable(e){return ranks[e.level]>=states[e.state].priority||e.level==='priority'&&states[e.state].priority===50}
 function reconcile(){
  if(dead||protectedUI)return;
  const next=Array.from(queue.values()).filter(e=>(!e.module||e.module===context||e.rank>=80)&&(Date.now()>=mutedUntil||e.rank>=40)).sort((a,b)=>b.rank-a.rank)[0];
  if(!next){if(active){active='';setState('idle');showMessage('')}return}
  if(active===next.id)return;
  if(active&&queue.has(active)&&!states[queue.get(active).state].persistent)queue.delete(active);
  active=next.id;inEvent=true;
  try{
   if(story&&next.module===context&&next.state!=='waiting'){delete svg.dataset.story;delete svg.dataset.held;svg.dataset.outcome='1';story=false;if(['success','finished','complete','delivery','resolved','saved','payment','collection','checklist','sent'].includes(next.state))icon('.first','check')}
   else clearScene();
   setState(next.state,{value:next.value});
   if(next.level&&suitable(next))setPriority(next.level);
   if(next.emotion)setEmotion(next.emotion);
   if(next.object)setProp(next.object);
   showMessage(next.text||states[next.state].label,next.module===context&&context?menus[context].action:'')
  }finally{inEvent=false}
 }
 function handleEvent(e){
  if(!e||dead)return false;
  if(e.type==='logout'||e.type==='userChanged'){reset();return true}
  if(e.type&&e.type!=='state'&&e.type!=='resolve')return false;
  if(e.authorized!==true||e.fresh!==true||e.simulated!==!!options.lab||!e.id||typeof e.id!=='string'||e.id.length>100)return false;
  if(e.module!==undefined&&!allowed.has(e.module))return false;
  if(e.type==='resolve'){
   const old=queue.get(e.target);
   if(!old||old.module!==e.module||e.confirmed!==true||seen.has(e.id))return false;
   seen.set(e.id,true);if(seen.size>256)seen.delete(seen.keys().next().value);queue.delete(e.target);reconcile();return true
  }
  if(!own(states,e.state)||e.confirmed!==true||seen.has(e.id)||queue.has(e.id))return false;
  const s=states[e.state];
  if(!e.module&&!['expired','denied','critical','offline','online','reconnecting','loading','waiting','error'].includes(e.state))return false;
  if((s.group==='Noah'&&e.module!=='noah')||(e.module==='noah'&&s.group!=='Noah'))return false;
  if(e.level&&e.level!=='normal'&&!s.persistent)return false;
  if(e.level&&!own(ranks,e.level)||e.object&&!own(symbols,e.object)||e.emotion&&!own(feelings,e.emotion))return false;
  if(e.state==='progress'&&(!valid(e.value)||e.value>1))return false;
  if(e.replace){const prev=queue.get(e.replace);if(!prev||prev.module!==e.module||prev.rank>=50)return false}
  const rank=Math.max(s.priority,e.level?ranks[e.level]:0);
  if(e.module&&e.module!==context&&rank<80&&!s.persistent)return false;
  if((protectedUI||Date.now()<mutedUntil)&&rank<40)return false;
  if(!e.replace&&queue.size>=64){const last=Array.from(queue.values()).sort((a,b)=>a.rank-b.rank)[0];if(last.rank>=rank||last.rank>=40)return false;queue.delete(last.id)}
  if(!s.persistent&&Array.from(queue.values()).some(x=>x.id!==e.replace&&x.rank>=rank&&(!x.module||x.module===context||x.rank>=80)))return false;
  const duplicate=Array.from(queue.values()).some(x=>x.state===e.state&&x.module===e.module&&x.text===e.text&&!s.persistent);
  if(duplicate)return false;
  if(e.replace)queue.delete(e.replace);
  seen.set(e.id,true);if(seen.size>256)seen.delete(seen.keys().next().value);
  queue.set(e.id,{id:e.id,state:e.state,module:e.module,rank,text:typeof e.text==='string'?e.text.slice(0,420):'',level:e.level,object:e.object,emotion:e.emotion,value:e.value});
  reconcile();return true
 }
 function reset(){
  if(dead)return;
  queue.clear();seen.clear();context='';allowed.clear();active='';announced='';mutedUntil=0;protectedUI=false;box.hidden=false;box.style.removeProperty('display');clearScene();setState('idle');showMessage('')
 }
 function setProtected(on){
  if(dead)return;
  if(on&&options.onMessage)options.onMessage({text:'',action:'',context,env});
  protectedUI=!!on;box.style.display=on?'none':'inline-block';refresh();
  if(!on){const e=queue.get(active);reconcile();if(e&&active===e.id){announced='';showMessage(e.text||states[e.state].label,e.module===context&&context?menus[context].action:'')}}claim()
 }
 function setLowPower(on){low=!!on;refresh()}
 function mute(ms){if(valid(ms)){mutedUntil=Date.now()+ms;if(ms>0){for(const [id,e] of queue)if(e.rank<40)queue.delete(id)}reconcile()}}
 function summary(){return Array.from(queue.values()).reduce((map,e)=>{map[e.state]=(map[e.state]||0)+1;return map},{})}
 const owner={permitted:()=>visible&&!protectedUI&&!paused&&!dead,env:()=>env,refresh};
 instances.add(owner);
 function claim(){
  for(const name of ['office','app']){
   let leader=null;
   for(const entry of instances)if(entry.env()===name&&entry.permitted())leader=entry;
   for(const entry of instances)if(entry.env()===name)entry.refresh(entry!==leader);
  }
 }

 function pauseClock(){
  if(timer){clearTimeout(timer);timer=0;remaining=Math.max(1,remaining-(performance.now()-start))}
 }
 let inactive=false;
 function refresh(suspended){if(typeof suspended==='boolean')inactive=suspended;
  pauseClock();
  const stop=inactive||paused||protectedUI||document.hidden||!visible;
  svg.toggleAttribute('data-pause',stop);
  svg.toggleAttribute('data-static',low||staticMode||reduce.matches);
  if(!stop && remaining && !dead){
   start=performance.now();timer=setTimeout(()=>{timer=0;remaining=0;if(active){queue.delete(active);active='';showMessage('');if(queue.size){reconcile();if(active)return}}setState('idle')},remaining);
  }
 }
 function setSize(px){
  if(!Number.isFinite(px)||px<16)throw RangeError('Tamaño mínimo de 16 px');
  box.style.width=px+'px';
 }
 function setProgress(value){
  if(current!=='progress'||!Number.isFinite(value)||value<0||value>1)throw RangeError('Usa progress y un valor entre 0 y 1');
  run.style.strokeDashoffset=String(100-value*100);
  box.setAttribute('aria-label','Progreso '+Math.round(100*value)+' %');
 }
 function setState(id,opt={}){
  if(active&&!inEvent)return false;
  if(dead)throw Error('Instancia destruida');
  if(!Object.prototype.hasOwnProperty.call(states,id))throw RangeError('Estado desconocido');
  const s=states[id],m=s.motion,ms=opt.durationMs===undefined?s.returnMs:opt.durationMs;
  if(ms!==null&&(!Number.isFinite(ms)||ms<0))throw RangeError('Duración inválida');
  if(id==='progress'&&opt.value!==undefined&&(!Number.isFinite(opt.value)||opt.value<0||opt.value>1))throw RangeError('Progreso inválido');
  if(!inEvent)clearScene();delete svg.dataset.level;setEmotion(s.emotion);pauseClock();remaining=s.persistent?0:(ms??s.returnMs??0);
  if(!s.persistent&&current&&states[current].motion===m&&!reduce.matches&&!staticMode){
   svg.removeAttribute('data-m');void svg.getBoundingClientRect();
  }
  current=id;box.setAttribute('role','img');box.setAttribute('aria-label',s.label);
  svg.dataset.m=m;
  svg.dataset.r=['orbit','sync','rise'].includes(m)?'orbit':(s.color==='neutral'||s.priority===10||m==='meter'||m==='wave'||m==='bow'||m==='bounce')?'none':'signal';
  svg.style.setProperty('--ink',colors[s.color]);svg.style.setProperty('--pace',(s.cycleMs||4000)+'ms');
  svg.style.setProperty('--loop',s.persistent?'infinite':'1');
  run.style.removeProperty('stroke-dashoffset');
  if(id==='progress')setProgress(opt.value===undefined?0:opt.value);
  refresh();
  if(options.onChange)options.onChange(id);
 }
 function touch(){if(!protectedUI&&!active&&states[current].priority===10)setState('touch')}
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{visible=entries[entries.length-1].isIntersecting;claim()}):null;
  let viewportFrame=0,leftViewport=false;
 function checkViewport(event){
  if(dead||document.hidden)return;
  const measure=()=>{
   viewportFrame=0;if(dead)return;
   const r=box.getBoundingClientRect();
   const inside=r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.left<innerWidth&&r.right>0;
   if(!inside&&visible){leftViewport=true;visible=false;claim()}
   else if(inside&&!visible&&(!io||leftViewport)){leftViewport=false;visible=true;claim()}
  };
  if(event.type==="resize")measure();else if(!viewportFrame)viewportFrame=requestAnimationFrame(measure);
 }
 window.addEventListener('resize',checkViewport,{passive:true});
 if(!io)document.addEventListener('scroll',checkViewport,{capture:true,passive:true});
if(io)io.observe(box);
 document.addEventListener('visibilitychange',refresh);reduce.addListener(refresh);
 if(options.interactive)box.addEventListener('click',touch);
 claim();setSize(options.size||160);setState(options.state||'idle');
 return {setEnvironment,setContext,setAccess,setEmotion,setProp,setPriority,handleEvent,showMessage,play,reset,setProtected,setLowPower,mute,summary,setState,setProgress,setSize,getState:()=>current,pause(){paused=true;claim()},resume(){paused=false;claim()},
 setMotion(on){staticMode=!on;refresh()},destroy(){if(dead)return;dead=true;instances.delete(owner);claim();queue.clear();seen.clear();allowed.clear();svg.removeEventListener('animationend',onEnd);pauseClock();if(io)io.disconnect();window.removeEventListener('resize',checkViewport);document.removeEventListener('scroll',checkViewport,true);cancelAnimationFrame(viewportFrame);document.removeEventListener('visibilitychange',refresh);reduce.removeListener(refresh);box.removeEventListener('click',touch);box.remove()}};
}
let main;
const api={menus,feelings,symbols,levelNames,procedures,stages,evaluate,commercial,finance,hours,clp,policy,prepareAI(topic,approved){return approved===true&&['comparison','explanation'].includes(topic)?{topic,requiresHostReview:true}:null},create,states,colors:Object.freeze(colors),mount(h,o){if(main)main.destroy();return main=create(h,o)}};
for(const k of ['setEnvironment','setContext','setAccess','setEmotion','setProp','setPriority','handleEvent','showMessage','play','reset','setProtected','setLowPower','mute','summary','setState','getState','setProgress','setSize','pause','resume','setMotion','destroy'])api[k]=(...args)=>main[k](...args);
root.NOVA=api;
})(window);
