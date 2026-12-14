# Auditoría Gestark — 14-12-2026

Base oficial 9682ea68. Auditoría estática de 307 entradas del árbol; revisión de referencias y sintaxis de 10 páginas operativas (sin referencias locales ausentes ni errores inline), inspección de los módulos de pagos, entregas, directorio, Cobranza, Analytics, perfiles y portal. Pruebas aisladas de base: Cobranza 163, Analytics 130, Gestiones visual 74, Operaciones 63. Ventas retroactivas fallaba al exigir un identificador de caché anterior, reproducido. Publicación Pages anterior exitosa; CI offline fallaba en Operaciones V34.

## Correcciones candidatas
- Aislamiento de guardado por sesión: transacciones tardías no contaminan known, bloquean ni liberan una nueva sesión; guardado compartido y error real. Pruebas de concurrencia y cambio de sesión.
- Referencias de Operaciones alineadas con Inicio; activos Gestiones y Analytics precargados con versiones actuales; nuevo identificador de caché, conserva BUILD oficial y controles de instalación. No borra datos de usuarios.
- Regresión ventas retroactivas verifica la referencia activa en lugar de un literal obsoleto. Seguridad prueba sync-v16 real. CI incorpora pruebas de guardado, visuales y Analytics; sintaxis de todos los JS de Gestiones.

## Límites
No se accedió a Firebase producción, Topdesk, Outlook, Excel ni teléfonos reales; no se modificaron permisos ni registros. No se afirma auditoría exhaustiva de lógica de los 307 recursos ni ausencia de defectos. Pendientes: regresión CI completa, emuladores, pruebas autenticadas Lab de creación/edición/cierre, cambio de cuenta, desconexión y reintento, flujos de Cobranza/transferencias/entregas/portal, medición de lecturas y rendimiento. Gestark Móvil es acceso interno, no se crea PWA independiente sin necesidad. No desplegar ni fusionar hasta comprobar resultados y autorización.

## Segunda fase (audit2)
Se eliminan confirmaciones optimistas en avance normal, comunicación, guardar/volver de Topdesk, nueva OF recibida, cierre de ticket recibido y finalización normal/reemplazo. El progreso explícito espera la revisión confirmada y no se mueve de expediente al fallar. Se incorpora prueba de transiciones con error, doble pulsación y cambio de sesión. Se amplía CI a política de perfiles, tres suites del portal, emulador V43 y navegador Analytics. La ejecución V43 es candidata de laboratorio, no prueba de reglas activas. No se publican reglas ni se hacen llamadas a servicios externos reales.

## Tercera fase (audit3)
Registro inicial y confirmación de tickets esperan guardado del servidor. Se evita iniciar otra solicitud durante un guardado explícito. Gestiones escucha el documento de autorización de la cuenta activa (una suscripción por sesión; sin escrituras adicionales); si se desactiva, restringe Gestiones o cambia identidad/rol, invalida la sesión local, desuscribe y limpia la interfaz. Las escrituras opcionales al directorio verifican identidad antes y después de esperar Firebase. El aviso de error de guardado se retira al cambiar de sesión. Pruebas de confirmación y perfil: 30 aserciones en entorno aislado. Pendiente prueba real en Lab.

## Cuarta fase: validación visual
Emulador V43 aprobado en fase 2. Regresión offline ampliada aprobada en fase 2. Analytics navegador detectó expectativa antigua de color: la paleta aprobada Jade usa #FFF0EE para emergencia y #0C493D para pestaña activa. Se actualiza la expectativa conservando las pruebas funcionales y de desbordamiento. Se añade verificación del contenido de impresión del termómetro L–V con datos sintéticos. No se altera CSS ni datos.

## Incidencia acceso flotante de Inicio (14-12-2026)
La ruta nueva=1 abre el formulario Móvil. Validaciones de teléfono/nombre/duplicado mostraban toast fuera del diálogo modal; el usuario podía no ver ningún aviso. Se incorpora alerta persistente dentro del diálogo, validación explícita de OF/requerimiento, mensajes de campos obligatorios y estado de sesión/guardado, sin omitir validaciones. Se prueba el controlador real extraído de ambas interfaces con datos sintéticos: 42 aserciones. Se conserva escáner y directorio opcional. Causa concreta de la usuaria aún no confirmada; no se han consultado sus datos ni cambiado permisos.
