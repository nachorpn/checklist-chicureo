# Gestark Analytics — candidato fase 1
Base oficial: 043d54e3fd740faf0a3edb9489e7f2884ea7ead4. Solicitud 08-12-2026.
- Entrada Analytics en Inicio, visible para administrador CIBC; lectura privada por regla Firestore candidata V41 (sin escrituras cliente).
- Resumen, comparador mes/mes y año/año con meses equivalentes, registros por mes/año, histórico mensual; datos diarios oficiales consultados bajo demanda, caché de sesión, recarga explícita.
- Datos del Excel se preparan en fichero privado independiente: no incorporar cifras reales ni archivos de importación al repositorio público. Importar solo con IAM autorizado, tras respaldo y validación.
- Histórico mensual por separado del registro transaccional. Cruces por día; discrepancias visibles, Gestark como vista provisional, sin sobrescribir ni sumar dos veces. Días faltantes no son cero. Venta sin validar mantiene null. Entregas independientes y con cobertura explícita. Promedio ponderado venta/OF. Presupuestos Excel no modifican metas oficiales de Inicio.
- Reglas V41: solo nuevo match de lectura; validar emulador y roles, cotejar reglas activas y probar Lab antes de producción. Revisar cache del shell y versión global al publicar.
- Pendiente: conciliación real con Firestore, pruebas visuales móvil/escritorio, metas oficiales vs Excel, datos adicionales operativos auditados, gráfico histórico y proyección calendario validado, generación automática 4 archivos (PNG+PDF mensual y anual), cierre con calendario/completitud, notificaciones y revisiones de informes.
- No publicar sin validar Lab y autorización de versión/reglas/importación. Ninguna venta, meta o regla activa ha sido modificada por esta rama.

## Ritmo comercial dinámico
- Al inicio de Resumen, jornadas operativas restantes y venta necesaria por jornada para cada meta, redondeada hacia arriba. Hoy cuenta si es operativo y no tiene registro; jornadas anteriores faltantes se alertan por separado, no se consideran jornadas futuras. Meta cumplida se expresa como alcanzada; sin días o meta no disponible se omite el cálculo.
- Calendario de referencia derivado del existente Mis Viajes (diciembre 2026 a diciembre 2027); validar excepciones comerciales en Lab. Fuera de cobertura no extrapolar. La meta configurada de Gestark se identifica por separado si difiere de las dos del Excel.
- Escucha Firestore del mes actual solo mientras se abre Analytics; cancelar al salir o perder sesión; recalcular con registros confirmados y cambio de día America/Santiago. Discrepancias y faltantes indican provisionalidad. No se cambian metas ni ventas.

## V60 — consolidación 08-12-2026
Autorización expresa del propietario para primera versión directa a producción, sin Lab. Mantener validaciones automatizadas, histórico privado, reglas activas respaldadas, no editar ventas/metas. Resumen compacto, comparaciones tres años y períodos equivalentes, registros desplegables, proyección propia con patrón semanal si hay muestra, sin macroeconomía/IA. Informes y termómetro: generación local, no cierre automático ni almacenamiento persistente todavía. No equiparar informe v1 con réplica exacta de muestra aprobada hasta revisión visual. Si la regla histórica aún no está instalada, vista degradada explícita sin datos inventados. Reglas e importación requieren IAM Firebase.

### Publicación inicial
Los PDF v1 se generan en el dispositivo como páginas de imagen de alta resolución con estructura de cuatro páginas inspirada en la muestra; no son una réplica vectorial exacta. PNG es resumen ejecutivo. El termómetro se exporta como PDF carta 612 × 792 pt. Los documentos se descargan bajo demanda; programación de cierre, archivo persistente y notificación quedan pendientes. No hay datos reales en el código. Si no hay permisos de histórico, se muestra aviso y únicamente las ventas oficiales disponibles; no se pronostica con jornadas faltantes. La primera entrega no utiliza Lab por instrucción expresa.

## V60.1 — auditoría responsive y documentos
Módulo independiente de Inicio, navegación superior de retorno y menú lateral escritorio/inferior móvil, sesión Firebase existente y acceso CIBC; sin cargar historial en Inicio. CSS aislado del login (colisión ga-card), contenedores minmax(0,1fr), cifras sin saltos, tarjetas adaptadas, comparación de meses cerrados por defecto, documentos agrupados. Metas configuradas equivalentes al peso no se duplican. Termómetro carta con trazado continuo bezier, escala cada 5%, avance esperado y actual, resolución 288 dpi. No modifica Firestore ni reglas. Pendientes externos: revisión en dispositivo real y cierre/archivo automático de informes previamente diferidos.

QA: navegador automatizado Chromium/WebKit, datos estrictamente sintéticos; comprobación de anchos 320–1440 px, menú, cinco pestañas, cifras completas, ausencia de modal y descarga Carta a 288 dpi. No equivale a una prueba autenticada real en iPhone.

## V60.2 — coherencia visual y resumen semanal
Bloques de lectura ordenados, objetivos unidos a ritmo diario por meta, termómetro en menú propio con vista previa del mismo canvas exportado, gráfico histórico compacto en primera página del informe mensual y PNG, detalle de tendencias conservado. Compartir archivos mediante Web Share nativo y mensaje inspirado en Checklist; alternativa descarga y copia, no envíos automáticos de WhatsApp. Semana anterior lunes-domingo, incluye sábados, cruza mes y excluye feriados conforme calendario; valida cada jornada, bloquea faltantes o conflictos, comparación solo jornadas equivalentes. Noviembre 2026 calendario histórico 25 jornadas. Generación local PNG/PDF. Envío programado necesita integración autorizada; V41 no concede datos comerciales al notificador. Sin cambios de reglas/ventas/histórico.

Validación adicional: compartir con Web Share simulado (sin envío), PDF semanal de una página, menú de seis accesos, datos sintéticos a caballo entre noviembre y diciembre. El gráfico diario de Resumen permite desplegar cifras exactas sin duplicar visualmente Registros.

## V60.3 — avance comercial libre
Reemplaza informe semanal obligatorio por avance del mes, semana actual/anterior o fechas personalizadas (máximo 31 días). Fecha real del último registro incluido destacada en pantalla, PDF, PNG y WhatsApp. Sin bloqueo por días futuros ni por ausencia de cierre; faltantes y calendario desconocido identificados como avance parcial. Conflictos bloquean exportación. La planificación de avisos permanece independiente y no se activa sin horario/canal definido. Sin cambios Firebase.

## V60.4 — alcance limitado a gráficos diarios
Sábados en panel independiente, lunes a viernes en gráfico principal, domingos excepcionales identificados aparte. Aplica a Resumen, Avance y gráficos diarios impresos. Totales, promedios, metas, proyecciones y registros intactos. Mes en curso utiliza solo fechas del mes, filtro defensivo de rango y prueba de exclusión de 30 de noviembre; semana anterior o rango explícito pueden cruzar meses si se seleccionan. No altera Firebase ni planificación.

## V60.4.1 — corrección estrictamente visual
Gráfico diario de líneas de lunes a viernes tanto en pantalla como en los documentos; se elimina panel de sábados y se sustituye por nota al pie del gráfico. Las ventas y OF de sábados permanecen íntegramente en acumulados, promedios, tablas y registros. Sin cambios de cálculos, metas, proyecciones ni Firebase.

## V60.5 — avances ejecutivos Piloto Chicureo
Acciones pastel discretas y accesos rápidos en inicio de Analytics (no en inicio general de Gestark): avance y emergencia rojizo suave. Avance PNG 1080×1350, PDF de una página con misma proporción, corte real, cumplimiento y venta diaria de ambas metas con días operativos restantes; si intervalo distinto, metas del mes actual claramente separadas. No se alteran motores ni acumulados. Emergencia PDF multipágina: histórico comercial disponible 2024 en adelante, consulta bajo demanda, lectura ejecutiva, objetivos, rendimiento, proyección, limitaciones y anexo mensual. Datos faltantes no se consideran cero, comparaciones equivalentes solamente, se bloquea exportación si el mes actual tiene conflictos. Solo administrador autorizado, sin escrituras o exposición de información privada en repositorio. Notificaciones pendientes de planificación autorizada.

Refuerzo V60.5: el informe ejecutivo vuelve a consultar histórico y ventas al abrirse, mantiene cobertura separada de ventas, OF y entregas, y anexa metas y entregas mensuales. Los importes de meses no conciliados se etiquetan y no entran en agregados comparables. Verificación de formato PNG mediante IHDR y navegación de ambos accesos.

## V60.6 — avance Green Box y acciones visibles
Avance comercial en pantalla, PNG y PDF: solo meta Green Box, acumulado, cumplimiento, avance esperado al corte (jornadas operativas transcurridas / total del calendario validado), días restantes, ritmo diario necesario, promedio de venta del período, venta pendiente y OF. Los períodos personalizados separan cifras del período y meta del mes actual. Gráfico de líneas L–V con márgenes internos; sábados incluidos en totales. Verde principal, azul y arena pastel. Botones, selectores, navegación y controles desplegables con mayor contraste moderado, sin alterar su comportamiento. Emergencia, Starken, metas, proyecciones y datos intactos. Pruebas con datos sintéticos.

## V60.7 — calendario del informe de avance
Solo Avance comercial (pantalla, PNG y PDF): calendario validado L–V sin feriados para días operativos restantes, ritmo necesario, avance esperado y cobertura. Los registros de sábados siguen en ventas, OF, promedio por OF y promedio de los días registrados. Sin cambio de diseño, metas, calendario del informe de emergencia, termómetro, proyecciones, Firebase ni notificaciones. Pruebas sintéticas: al 7 de diciembre de 2026, 16 jornadas pendientes de 21 operativas; al 9 sin registro se conserva 16, con registro 15. Cache versionado.
