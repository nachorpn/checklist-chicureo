# Gestark · Continuidad técnica · 20 de diciembre de 2026

La entrega vigente es [V71 · Mi jornada](APARIENCIA.md). Incluye los cambios de apariencia, pruebas, publicación verificada y reversión. El [informe de V70](EVOLUCION.md) conserva la etapa anterior.

## Corte histórico de la auditoría 360

El índice de esta revisión está en [ESTADO.md](ESTADO.md), [HALLAZGOS.md](HALLAZGOS.md) y [PRUEBAS.md](PRUEBAS.md). El anexo privado del responsable conserva las decisiones operativas, fuentes y cronología. Se omiten datos personales, enlaces de trabajo compartidos, secretos y registros internos.

## Arquitectura y alcance

| Área | Fuentes y comportamiento | Cobertura y decisión |
|---|---|---|
| Entrada y PWA | index.html, gestark-app.html, gestark-inicio.html, gestark-auth.js, gestark-sw.js y manifiestos. Contenedor con secciones en marcos, menú inferior y sesión común. | Conservar identidad de instalación. Mejorar recuperación, caché, rutas y tamaños táctiles. |
| Oficina y Móvil | gestark-gestiones/, sincronización, expedientes, formularios, orden, historial y papelera. | Pruebas de registro y transición, revisión de acceso, filtros y teclado. Mantener diferencias de operación entre vistas. Sin crear solicitudes externas. |
| Checklist, ventas, calendario, traslados y directorio | checklist.html, calendario.html, traslados.html, directorio-clientes.html, gestark-operations-v38-noah.js y gestark-read-hub.js. | Regresión de ventas, alertas, fechas y lecturas compartidas. Sin alterar metas, datos ni calendario real. Calendario y traslados con cobertura estática. |
| Pagos y Cobranza | notas-transferencias.*, gestark-cobranza*.js, cobranza.html. Operaciones manuales, cola de cobros, conciliación, marcas y eventos. | Conservar separadas la carga de movimientos y la cobranza. Una coincidencia dudosa no justifica retirar datos. Se conserva la segunda comprobación de saldo al preparar un contacto. |
| Entregas y escáner | entregas-clientes.*, gestark-clientes-cloud.js, entregas-contingentes.*, escaner.html. | Revisar borradores, envío local e integridad de importes. Se mantiene la separación de evidencia local y datos sincronizados. Cámara, firma física e impresión sin prueba de dispositivo. |
| Analytics y rendición | gestark-analytics*.js y rendicion-local/. | Pruebas de gráficos, cortes, proyecciones, informes y cálculo. Días de avance de lunes a viernes sin retirar montos del sábado. Herramienta local separada. |
| Viajes y avisos | mis-viajes/, scripts de planificación y dos flujos de avisos de GitHub. | Planificación y trabajadores simulados. Ambos flujos en estado disabled_manually. No se infiere el estado de Cloud Scheduler a partir de esos archivos. |
| Administración | admin.html, gestark-admin-v61.js, functions/perfiles/, rules/test-v43-perfiles.rules. | Pruebas de política, reglas y perfiles sintéticos. Sin crear usuarios ni modificar cuentas. No se verificaron los permisos efectivos de cada persona. |
| Portal y preingresos | clientes/modachic/, functions/clientes-prod/, gestark-gestiones/preingresos-v678-prod.js. | Formulario público y pruebas aisladas de validación, límites, deduplicación, conversión y reintentos. Configuración efectiva de App Check e IAM pendiente. |
| Identidad | nova/, nova-arkon/, iconos de Oficina, manifiestos y movimiento. | Conservar jade, geometría, iconos y reducción de movimiento. Se actualizan pruebas históricas. |
| Auxiliares | repositorio.html, gestark-rapido.html, transferencias-firebase.html, cierre-piloto/, accesos, menús, pantallas de diagnóstico y pruebas de enlaces. | Revisión estática. Su presencia en Git no prueba su uso. Se conservaron las rutas. No se activaron pilotos ni se accedió al laboratorio. |

## Decisiones, consumo y límites

- Se cotejó el texto activo de reglas con la copia del repositorio y el adjunto. El archivo V43 coincide con el texto recuperado. El adjunto solo difiere en el salto final de línea. La cabecera histórica no identifica la versión desplegada. Sin cambios en Firebase, Auth, App Check ni permisos.
- Cambios en 11 archivos de aplicación. Suma de tamaños sin comprimir de 577.956 a 588.168 bytes. Compresión gzip individual de 169.680 a 172.622 bytes, un aumento de 2.942 bytes. Es una medida de los archivos modificados, no del tráfico de una sesión.
- Una edición o eliminación individual ahora lee el documento en transacción. En el vaciado se leen las filas revisadas en vez de consultar de nuevo toda la colección. Puede haber lecturas adicionales por reintento. No se agregaron escuchas periódicas, servicios ni trabajos de pago. Se omiten repintados con cola idéntica y aperturas automáticas sin permiso.
- El directorio y los saldos se revalidan al preparar una gestión de cobro. Se preserva esta verificación para evitar usar un destinatario o importe desactualizado. Analytics escucha el mes activo y su meta. La captura periódica local de Entregas se omite con el documento oculto. No hay mediciones directas de CPU, RAM, tráfico o facturación.
- El archivo de bloqueo de Clientes registra 249 paquetes con integridad. Una dependencia transitiva está marcada obsoleta. Se mantiene hasta verificar compatibilidad de su dependencia superior y del entorno de ejecución. No equivale a una vulnerabilidad confirmada. No hubo análisis completo de avisos vigentes de proveedores.
- Enlaces externos y documentos compartidos dependen de la autorización de sus destinos. No se consultaron datos de clientes ni se amplió acceso. Verificar compartición efectiva fuera del código y mantener el seguimiento de las restricciones en el documento privado.
