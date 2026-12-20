# Gestark V70 · Experiencia de uso y apertura

**20 de diciembre de 2026 · Publicado en [Gestark](https://nachorpn.github.io/checklist-chicureo/gestark-app.html)**

Versión funcional [22b687e7](https://github.com/nachorpn/checklist-chicureo/commit/22b687e77c1aa9bed3146e557b2cf70f7cd9387c). Se conservan los cambios 360c y 360d. V70 identifica esta entrega de producto. Los recursos de apertura llevan 70a y los de interacción 70b. La caché termina en `audit360d-ux70b`. El identificador interno heredado del contenedor sigue en `2026.12.07.59`.

## Evidencia de publicación

- Puntos de trabajo en GitHub. Apertura [15f63a39](https://github.com/nachorpn/checklist-chicureo/commit/15f63a3981a9ddfc06f32a9242dc0d8326719e04), herramientas y flujos [5696b259](https://github.com/nachorpn/checklist-chicureo/commit/5696b259a21f6333bd0a9908df8b8cdd0eb7c429), protección de caché y reapertura [d7c3ef52](https://github.com/nachorpn/checklist-chicureo/commit/d7c3ef5254b400f99951f12797c748166b0ee84d), pruebas del portal [e0d48949](https://github.com/nachorpn/checklist-chicureo/commit/e0d48949f31927aa38342f0c1c21d525ae81d2b9) y de Entregas [22b687e7](https://github.com/nachorpn/checklist-chicureo/commit/22b687e77c1aa9bed3146e557b2cf70f7cd9387c). Se promovió una sola versión funcional después de validar la rama.
- Revisión promovida. Navegadores y Analytics [50674721490](https://github.com/nachorpn/checklist-chicureo/actions/runs/50674721490), permisos y emulador [50674721584](https://github.com/nachorpn/checklist-chicureo/actions/runs/50674721584), pruebas sin conexión [50674721519](https://github.com/nachorpn/checklist-chicureo/actions/runs/50674721519).
- GitHub Pages [50674956352](https://github.com/nachorpn/checklist-chicureo/actions/runs/50674956352) y pruebas en main [50674958026](https://github.com/nachorpn/checklist-chicureo/actions/runs/50674958026). En el sitio publicado se observó la recuperación de sesión de Inicio y su paso al formulario, Gestiones Móvil a 390 × 800, Oficina y Analytics a 1366 × 820. En el portal publicado de Moda Chic se conservó el valor ficticio de diez dígitos con advertencia y se normalizó el de nueve con puntos. Se dejó vacío el campo sin enviar. No se ingresaron credenciales reales.

## Qué cambia en la jornada

| Área | Recorrido anterior | Recorrido V70 | Evidencia y límite |
|---|---|---|---|
| Contenedor Gestark | Para cambiar de herramienta fuera de las pestañas fijas había que recordar en qué menú estaba. | Lupa o Ctrl/⌘ + K fuera de campos de edición. «Feriado» encuentra Calendario, «rut» encuentra Directorio. Flechas recorren resultados, Enter abre el único o enfoca el primero y Escape cierra. | Índice local de destinos del contenedor con los permisos del perfil. Excluye datos de expedientes, personas y entornos de prueba. Se conservan los accesos independientes. |
| Gestiones de Oficina y Móvil | La orden pegada con puntos y los términos repartidos entre campos complicaban la búsqueda. | Búsqueda por varias palabras sin depender de tildes, admite la OF con separadores. / lleva al buscador, Enter abre una sola coincidencia. | Probado con redestinación y OF de ejemplo. Sin resolución ni cambio de estado automático. |
| Checklist | Era preciso revisar la lista diaria completa. | «Solo pendientes» oculta lo completado. Se puede volver a todas para corregir una marca. Conserva contadores, foco y orden. | En la prueba había 14 tareas, 6 abiertas y luego 5. Al quitar el filtro se ven las 14 con las marcas actualizadas. Impresión y reporte siguen completos. |
| Calendario | Navegación consecutiva por meses. | Selector de mes, Hoy y flechas por día o semana. El foco cruza de mes. | De febrero de 2027 a diciembre de 2026, volver al mes actual pasa de dos pulsaciones de anterior a una de Hoy, que también selecciona la fecha. Sigue limitado a 2026–2027. |
| Directorio | Había que adaptar el formato del dato o explorar la lista. | Admite teléfono o RUT sin separadores y palabras combinadas. Muestra el recuento y Enter lleva al único resultado. | Se verificó la coincidencia con contactos ficticios, sin cambiar la ficha. |
| Entregas a clientes | Sin resultados era necesario probar la otra pestaña sin saber si allí estaba la OF. | Si existe en la otra vista, un botón muestra cuántas coinciden y abre Archivo o Por cerrar conservando la consulta. Otro botón limpia búsqueda y fecha. | Probado con una orden cerrada ficticia. La sugerencia no cambia el cierre. |
| Cobranza | Había que revisar las tarjetas para distinguir pendientes, marcadas y casos bloqueados. | Filtros por estado y búsqueda por términos. Se distingue el subconjunto visible del saldo. | Se verificó la separación de los cuatro filtros. Sin conciliar, marcar, enviar mensajes ni recalcular saldos por filtrar. |
| Analytics | Cada sección exigía localizar su control. La recarga podía recibir otra pulsación. | Flechas, Inicio y Fin en la navegación, foco conservado y actualización con indicación de actividad y bloqueo temporal del botón. | Sin cambios de metas, cálculos, históricos o generación de reportes. |
| Mis viajes | Había que identificar el día faltante en el informe y volver al marcaje para buscarlo. | Desde el informe, una pulsación lleva a la primera fecha elegible sin marca. | Probados el primer faltante, el mes completo y el mes cerrado. El usuario conserva la decisión de marcar. |
| Administración | Exploración manual de perfiles y riesgo de descartar cambios con Volver. | Filtrado local por nombre o usuario y confirmación en Volver cuando el formulario cambió. | Prueba de filtrado con nombre acentuado. No se creó ni editó una cuenta real. La confirmación descrita se aplica al botón Volver. |
| Portal Moda Chic | Al pegar un dígito adicional la orden podía quedar recortada a nueve. | Reconoce separadores, conserva el décimo dígito para su corrección, valida y explica la falta de conexión. | Se probó una OF formateada y una inválida. Sin envío real. |
| Pagos, Transferencias, Contingencias y Repositorio | Accesos y operaciones establecidos en 360c y 360d. | Se pueden localizar desde el buscador según los permisos. Se mantienen las funciones internas. | Se preservan las confirmaciones, protección de borradores y límites operativos existentes. Sin acciones sobre planillas ni integraciones externas. |

Las comparaciones cuentan acciones de la interfaz en estos recorridos. No se midió tiempo de trabajadores, latencia real de la sucursal ni ahorro de dinero.

## Apertura y acceso

Una línea de luz se abre sobre un fondo jade profundo detrás del icono oficial. Gestark ocupa el centro. La firma vectorial NOVA ARKON cierra la composición en segundo plano. El emblema se conserva durante el paso al formulario y se compacta en pantallas bajas. Oficina conserva su SVG. Inicio, Gestiones Móvil y Analytics mantienen sus recursos e identidad. No se modificó ningún archivo de icono, logotipo ni manifiesto instalable.

La portada inicial se dibuja desde el HTML. El acceso reutiliza sus elementos y muestra las etapas reales de conexión, recuperación de sesión y permisos. Gestiones distingue además la carga de la bandeja. Los datos de cada módulo mantienen su propia sincronización. No se usa un porcentaje simulado. La entrada no espera el final de un efecto. En Inicio y Analytics se eliminó la espera de 900 ms para montar la presentación de acceso. No representa una reducción demostrada de 900 ms en la autenticación. Se mantienen la sincronización de sesión entre ventanas, los límites de espera y la opción de reintento.

El movimiento usa opacidad y transformaciones CSS. Se simplifica con movimiento reducido, actualización lenta o señales de recursos limitados. Los estilos y scripts críticos del arranque deben estar disponibles antes de activar el nuevo trabajador de servicio. Se conservan las reglas de acceso y la verificación de Firebase. No se añadieron servicios, dependencias de ejecución ni consultas de búsqueda a Firebase.

## Alcance de las pruebas

- Se ejecutaron 30 programas de prueba locales. Entre ellos hay 84 comprobaciones de protección y 25 del trabajador de servicio. El inventario revisó 35 HTML y 169 bloques o archivos de script. Los recuentos parciales no se suman como pruebas independientes.
- Chromium y WebKit con tamaños de 320 a 1440 px según el recorrido. Se probaron accesos de Oficina y Móvil, menús, pagos, cierres de diálogos, navegación de Analytics y 304 comprobaciones de expedientes. Los ensayos de sesión usaron un cliente simulado con contraseña rechazada, perfil demorado, sesión recuperada, desconexión, reconexión y movimiento reducido.
- En las pruebas de jornada, la red estaba interceptada y los datos eran ficticios. Se ejecutaron componentes de producción aislados. El buscador se probó con un perfil restringido y un destino simulado. Para Directorio, Cobranza y Viajes se probaron funciones específicas. El emulador de Firestore ejercitó los permisos sin apuntar a una base real.
- Se corrigió una expectativa del test que confundía la cantidad de pendientes con el total de tareas. Se adaptó el entorno de pruebas a la política CSP de Moda Chic sirviendo el script externo y el HTML en memoria desde un mismo origen ficticio. Se conservó la política de producción.
- En los 25 archivos de aplicación modificados, el tamaño agregado comprimido por archivo con gzip pasó de 231.186 a 241.121 bytes, una diferencia de 9.935 bytes. La hoja de apertura ocupa 1.927 bytes comprimida. Son mediciones locales de archivos, no tráfico de una sesión ni tiempos de carga.

## Límites y siguiente comprobación

Quedan sin medir el rendimiento en teléfonos físicos de gama baja, la actualización desde una PWA instalada de la sucursal, la reapertura después de suspensión del sistema, la caducidad de una sesión real y el tiempo con la red corporativa. Para la siguiente validación, contrastar un inicio en frío y otro con sesión persistente en un equipo de oficina y un móvil, observar pérdida y recuperación de red y verificar el retorno del foco tras usar el teclado virtual. Usar cuentas de prueba autorizadas. No se intervino en Lab ni se ejecutaron cobros, marcajes, altas, envíos o escrituras de prueba en producción.

## Reversión

El último punto previo es [855ee34b](https://github.com/nachorpn/checklist-chicureo/commit/855ee34bfcd7884c121ce1a6e71e9c2bfe143be3). Para retirar V70, restaurar en una rama el contenido de los archivos de aplicación y pruebas que cambió esta serie, retirando los nuevos cuando proceda. Si ya hay cambios posteriores, conservarlos y revertir únicamente la serie. Validar las tres suites, publicar por avance normal sin forzar main y verificar Pages y el recambio del trabajador en una pestaña nueva. No borrar el almacenamiento local ni revertir datos de Firebase. El registro documental se conserva.
