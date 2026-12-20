# Gestark V71 · Mi jornada

20 de diciembre de 2026 · Starken Chicureo · [Abrir Gestark](https://nachorpn.github.io/checklist-chicureo/gestark-app.html?actualizar=71b)

## Ajuste V71b · Pendientes de Inicio

Se sustituyen los marcos rojo y ocre por dos accesos con cifras e iconos en ámbar para anulación y jade para cierre. Con texto estándar se presentan juntos desde 360 px y se apilan en pantallas más estrechas. La indicación de NOVA para lectores de pantalla también dice «OF por cerrar». Se conservan permisos, recuentos, destinos, el guion para el dato desconocido y el foco de teclado.

Los cambios están en `gestark-inicio.html`, `gestark-jornada.css` y `nova/gestark-motion-v65.js`. Los dos recursos y la caché de la PWA pasan a `71b`. El resto de la entrega conserva su versión previa. El control de apariencia reproduce los marcos dinámicos y revisa disposición y desbordes en seis anchos y dos temas. El punto de restauración del ajuste es [264dcf06](https://github.com/nachorpn/checklist-chicureo/commit/264dcf0630b4e688571557142769bd6749350f61).

## Decisión de diseño

El trabajador que abre Gestark necesita saber si tiene una orden que atender, poder registrar una operación y consultar su avance. Esa secuencia define el nuevo Inicio. Los controles permanecen en posiciones estables. Se aprovechó la información ya disponible, sin clasificar al personal por frecuencia de uso ni almacenar su actividad para personalizar la pantalla.

| Área | Hasta V70 | V71 |
|---|---|---|
| Inicio | Acciones, pendientes y herramientas en tarjetas con protagonismo similar | Fecha, aviso contextual cuando corresponde y dos filas de pendientes. Después vienen los accesos frecuentes y las ventas |
| Órdenes | «Por anular» y «OF por entregar» | «OF por anular» y «OF por cerrar». Esta última remite al cierre de la nómina. El guion indica que falta conocer la cantidad. El cero se reserva para un recuento disponible |
| Acciones | Botones flotantes que podían cubrir información en teléfonos estrechos | Nueva gestión, Registrar venta y Gestiones dentro de la página. Directorio queda primero en la lista de herramientas. Se respetan los permisos del perfil |
| Ventas | Competía con las tarjetas de acciones | Un bloque con monto, meta, avance e historial. Mantiene las reglas de cálculo |
| Herramientas | Accesos secundarios a la vista | Directorio, Cobranza, Contingencias y accesos de perfil. «Más herramientas» permite desplegar otras opciones y se cierra con Escape |
| Mensajes | Referencias al proveedor del servicio y avisos persistentes de conexión | Instrucciones de sesión, permisos, reintento y guardado. El aviso de cierre se omite si el mismo recuento ya está visible. Se mantienen los retiros sin confirmar |

El jade concentra las acciones y el avance. El ámbar destaca el recuento de anulaciones. Desde V71b, NOVA marca la prioridad sin enmarcar todo el acceso. NOVA aporta contexto y conserva su firma. Se mantuvieron el logotipo, los iconos aprobados, la apertura de V70, las pestañas, Entregar y la búsqueda por teclado. Los recursos gráficos y manifiestos no cambiaron.

En teléfonos se lee de arriba abajo. Entre 520 y 749 px las herramientas se organizan en dos columnas. Desde 750 px ocupan el lateral derecho y la jornada queda a la izquierda. En Inicio se comprueban objetivos de interacción de al menos 44 px de alto.

## Apariencia y movimiento

El círculo dividido junto a la lupa y **Más → Apariencia** abren el selector. Automático sigue al dispositivo, incluso si este cambia durante el uso. Claro y Oscuro fijan la elección. El tema oscuro usa superficies verde petróleo, texto claro, jade y estados diferenciados. «Reducir movimiento» complementa la preferencia del sistema. El diálogo devuelve el foco al cerrarse.

La preferencia se carga en la cabecera antes de dibujar la interfaz. Se guarda en `gestark:apariencia:v1` en el almacenamiento local del navegador. Se comparte entre ventanas y marcos del mismo origen que usen ese almacenamiento. En un computador compartido puede heredarse entre usuarios. No viaja con la cuenta. Si el navegador bloquea el guardado, el selector lo indica. Los documentos de impresión y los informes para compartir conservan su tratamiento propio.

## Alcance y puntos de entrada

| Superficie | Intervención | Referencias en el repositorio |
|---|---|---|
| Inicio, navegación y acceso | Jerarquía, recuentos, menú, búsqueda, sesión, avisos y movimiento de NOVA | `gestark-app.html`, `gestark-inicio.html`, `gestark-jornada.{css,js}`, `gestark-auth.js`, `gestark-operational-alerts.js`, `nova/gestark-nova-v64.js` |
| Componentes compartidos | Preferencias, variables de color, controles, foco, formularios, diálogos, estados y carga de recursos | `gestark-apariencia.{css,js}`, `gestark-pwa.js`, `gestark-sw.js`. Integración del script de apariencia en 20 páginas |
| Móvil, Oficina y expedientes | Cabecera, bandeja, filtros, selección, formularios, papelera, avisos y guardado | `gestark-gestiones/{movil.html,oficina.html,sync-v16-noah.js}` |
| Ventas y Analytics | Controles, indicadores, filtros, lectura de informes y textos operativos | `gestark-analytics.{html,js}`, `gestark-operations-v38-noah.js` |
| Checklist, Calendario, Repositorio, Escáner, Traslados y Mis Viajes | Integración de tema y ajustes específicos de estados, fechas y marcajes | Páginas homónimas y `mis-viajes/` |
| Transferencias y Cobranza | Campos, estados de confirmación, restricciones, errores y acción siguiente | `notas-transferencias.{html,js}`, `cobranza.html`, `gestark-cobranza.js` |
| Entregas rápidas, nómina, contingencias y Directorio | Altas, pendientes, listas, datos del cliente y mensajes de recuperación | `entregas-clientes.*`, `entregas-contingentes.*`, `directorio-clientes.*`, `gestark-clientes-*.js` |
| Administración, notificaciones y cliente Moda Chic | Estados y preferencias en las vistas compatibles. El portal aplica su variante de estilos dentro del documento para respetar su política de seguridad y no añade otro selector | `admin.html`, `gestark-admin-v61.js`, `gestark-push.js`, `clientes/modachic/portal.html` |

La revisión de lenguaje priorizó lo que debe hacer el usuario. En el acceso se lee «Usuario o correo». En Gestiones, «Cambios pendientes» indica trabajo sin confirmar. La papelera diferencia una operación ya guardada cuya vista debe recargarse de otra que no se pudo confirmar. Se conservan OF, expediente y redestinación. Los diagnósticos técnicos de consola y las herramientas administrativas pueden conservar términos especializados.

## Peso y límites

Respecto de V70, los 42 archivos de aplicación modificados pasan de 369 072 a 380 310 bytes al comprimir cada archivo con gzip. El aumento agregado es de 11 238 bytes. Los cuatro recursos de apariencia y jornada suman 9 942 bytes comprimidos. La cifra reúne rutas diferentes y no equivale a la descarga de una sesión. No se incorporaron bibliotecas gráficas, nuevos servicios ni consultas de datos para personalizar Inicio. No se midieron tiempos en equipos de sucursal, consumo facturado ni ahorro de lecturas.

Las comprobaciones con datos simulados cubren estados elegidos y no acreditan todos los perfiles y combinaciones. Quedan sin medición la PWA instalada en dispositivos físicos, lectores de pantalla, ampliación extrema y el comportamiento prolongado de equipos de gama baja. Las pruebas de contraste son parciales y no constituyen una certificación WCAG 2.2 AA.

## Evidencia y continuidad de la primera publicación V71a

- **Verificación estática y local.** 35 HTML, 263 referencias locales, 172 scripts y bloques de JavaScript. Sin referencias locales ausentes, identificadores duplicados en un mismo HTML ni errores de sintaxis detectados. Las 30 ejecuciones locales pasaron, incluidas 84 comprobaciones de seguridad sin conexión y 29 del trabajador de servicio.
- **Interfaz aislada.** Chromium y WebKit probaron Inicio en 320, 390, 768 y 1280 px, con datos ficticios y recursos locales. Se comprobaron ancho, tamaño táctil, cinco pares de color con relación mínima 4,5 a 1, movimiento, cambios del sistema, recarga, foco, Escape, marcos, cantidades pendientes de confirmación, cero, permisos denegados y practicante. Los controles de rol de esta pantalla usan las reglas de visibilidad del cliente. La validación de autorización se ejecutó por separado.
- **Regresión.** La batería de expedientes registró 308 comprobaciones entre ambos motores, con búsqueda, navegación, copia, edición, cancelación, espera y error de guardado. Se incluyeron pruebas de acceso, diálogo, sesión demorada, desconexión, pagos y Analytics. Las capturas de revisión con datos ficticios permitieron ajustar la navegación, el calendario y el contraste de la marca en Móvil. Se corrigió la expectativa que exigía colores claros en Analytics en ambos temas. Se mantuvo la restricción de estilos del portal.
- **Trazabilidad.** Cortes de desarrollo `8c8af5e2`, `e6c76bfa`, `f77a3815` y `7395a691`. La versión validada es [2db08dea](https://github.com/nachorpn/checklist-chicureo/commit/2db08dead1301e96491c38f41bd247957e573270). Validación [sin conexión](https://github.com/nachorpn/checklist-chicureo/actions/runs/50678612405), [administración y permisos](https://github.com/nachorpn/checklist-chicureo/actions/runs/50678612362) y [navegadores](https://github.com/nachorpn/checklist-chicureo/actions/runs/50678612373). Los recorridos de apariencia se ejecutan desde `scripts/test-gestark-analytics-responsive.mjs`, que carga `scripts/test-gestark-apariencia-browser.mjs`.
- **Publicación web.** V71 identifica la entrega de interfaz. Los recursos usan `71a` y el nombre de caché termina en `audit360d-ux70b-v71a`. Se mantiene la versión interna `2026.12.07.59`. No se desplegaron reglas, funciones ni configuraciones de Firebase. No se usó Gestark Lab ni se escribieron operaciones de la sucursal.

### Comprobación en producción

[GitHub Pages](https://github.com/nachorpn/checklist-chicureo/actions/runs/50678841898) y [regresión sin conexión sobre main](https://github.com/nachorpn/checklist-chicureo/actions/runs/50678843334) finalizaron correctamente. Después se abrió la versión pública con una sesión ya vigente y se verificó lo siguiente.

- En Inicio se observaron «Mi jornada», el aviso de NOVA, los dos recuentos con sus contornos operativos, las acciones, el avance mensual y las herramientas. Se revisó la distribución a 390 y 1280 px. Los recursos de jornada y apariencia del marco llevan `71a`.
- Se probaron Claro, Oscuro y Automático. El fondo aplicado cambió entre `#f2f6f4` y `#0c1919`. Se restauró Automático, la elección inicial.
- Oficina, Móvil y Analytics cargaron la variante oscura de apariencia con recursos `71a`. En Móvil se verificó la legibilidad de la cabecera a 320 px. El portal Moda Chic mostró su acceso con esquema oscuro.
- No se enviaron formularios ni se hicieron transacciones reales para probar los módulos. No se adjuntan capturas de datos de la sucursal al repositorio.

### Recuperación y próxima comprobación

La referencia anterior es [V70 en f4aaca98](https://github.com/nachorpn/checklist-chicureo/commit/f4aaca98425cbb4c75a6966837457c2258f9f7ea). Se conserva su [informe](EVOLUCION.md). Para retirar V71, aplicar en una rama nueva la inversa de los cambios de interfaz y pruebas del [intervalo V70 a V71](https://github.com/nachorpn/checklist-chicureo/compare/f4aaca98425cbb4c75a6966837457c2258f9f7ea...2db08dead1301e96491c38f41bd247957e573270). Conservar la documentación y cualquier cambio posterior ajeno a esta entrega. Asignar un identificador nuevo de caché de recuperación, repetir las tres baterías y verificar Pages y los recursos servidos tras publicar el cambio de reversión. No se requiere migración de datos.

La siguiente comprobación de campo recomendada es una reapertura de la PWA instalada en el Android de menor capacidad y en un equipo de la sucursal, con texto ampliado y reconexión. Verificar la lectura de pendientes y el retorno del foco sin usar operaciones reales como prueba.

## Ajuste web V72c (20 de diciembre de 2026)

- Intercambio de Directorio y Registrar venta en Inicio; se conservan las acciones y restricciones originales. Registrar venta queda en Herramientas, y Directorio en el acceso rápido central.
- El área segura de la PWA instalada en iOS reserva 26 px adicionales en vertical, con fondo opaco y sin filtros en la cabecera. Es una mitigación del desenfoque de la barra de estado descrito en [WebKit 301994](https://bugs.webkit.org/show_bug.cgi?id=301994); requiere comprobación en iPhone físico. No altera la disposición de Android, el navegador normal ni el escritorio.
- En Más → Aplicación y cuenta → Actualizar icono se ofrece la comprobación manual de recursos y orientación según plataforma. El manifiesto y los enlaces de iconos tienen revisión `72c` sin cambiar la identidad, el ámbito ni la URL de arranque de la PWA. Se conserva el arte V72b. La actualización del icono instalado depende del sistema; [Chrome documenta la actualización del manifiesto](https://developer.chrome.com/blog/improvements-to-web-app-updates). iOS puede requerir añadir de nuevo el acceso desde Safari tras guardar el trabajo.
- Se añade revisión web independiente a la comprobación de actualizaciones y se versiona el caché del service worker. Sin cambios en reglas, permisos, almacenamiento o funciones de Firebase. Validaciones automatizadas de orden, permisos, área segura simulada y diálogo de actualización. Base de recuperación: [V72b](https://github.com/nachorpn/checklist-chicureo/commit/1c25a0672bd1932e2ead8fc11c718fae1c3698e4). No se requiere migración de datos.

## Directorio V72d (20 de diciembre de 2026)

Los contactos con un móvil chileno completo muestran dos botones discretos y etiquetados: WhatsApp y Llamar. El número deja de ser un enlace que pueda iniciar una llamada accidental. Cada botón abre un diálogo de confirmación con nombre y teléfono; Cancelar recibe el foco inicial y la confirmación se protege contra doble toque. Si el contacto cambió, se eliminó o la sesión dejó de ser válida, no se abre el destino. Los teléfonos incompletos o inválidos no muestran estos accesos; no se infieren dígitos. WhatsApp abre el chat sin redactar ni enviar mensajes, y Llamar entrega al dispositivo el destino `tel:`. No se agregan dependencias, escrituras, consultas, permisos ni configuraciones de Firebase. Se mantienen los botones de edición, eliminación, exportación y facturación. Las pruebas usan contactos ficticios e interceptan los destinos externos sin iniciar comunicaciones reales. Base de recuperación: V72c, commit `5a929eeb3bf5f3d93a268303d835087f60b98901`. No se modifican los recursos de marca.
