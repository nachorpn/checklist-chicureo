# Gestark V69.17 — seis mejoras de Gestiones (candidato)

17-12-2026 · Base `b288770` de la rama de prioridad, que incorpora la auditoría del 14-12.

1. Pendientes/Todas: Registrado primero, orden estable dentro de cada grupo.
2. Filtro por requerimiento con catálogo completo normal y Topdesk; combina estado y búsqueda; se reinicia al abrir la bandeja. Los contadores conservan su significado global. Preingresos clasificados de Oficina respetan el filtro, los no clasificados se muestran solo en Todos. Los preingresos no son expedientes navegables.
3. Descripción de gestiones pendientes: edición modal, hasta 1.000 caracteres, guardado confirmado con la revisión existente; registra autor, fecha, valor anterior/nuevo en `history`, sin cambiar estado ni tipo. Finalizadas, historial lleno y las gestiones con `noahOmitted` conservan su protección: las reglas V43 existentes no permiten añadir esta clase de historial después de la omisión. No se cambia ni despliega ninguna regla. Extender esta excepción requeriría una revisión separada de reglas y emulador.
4. En Por cerrar: resumen de OF original, nueva OF (si corresponde), ticket registrado y borrador de insistencia según requerimiento. El correo no se envía, no cambia estado, no incluye datos personales ni notas libres. El texto está disponible para copiar y el detalle se expande a demanda.
5. Copiar OF original/nueva desde título del expediente y resumen, no desde la bandeja. Los números incompletos o que cambiaron no se copian. Ticket en contingencia no se reutiliza.
6. Anterior/siguiente y teclas ↑/↓ navegan exclusivamente por expedientes visibles en la bandeja actual, respetando filtros y orden, sin saltar pasos de la gestión. Los límites, foco en campos, diálogos, guardado no confirmado y cambio de sesión se respetan. Sin escrituras directas ni consultas adicionales.

Cambios aislados: `expediente-v6917.js` y CSS compartidos; selector y carga extras en ambas páginas; adaptación mínima de preingresos y actualización del identificador de caché estática, sin variar el BUILD. Se conserva `sync-v16-noah.js` y todos los flujos operativos existentes. Pruebas offline y de navegador con datos ficticios; no equivalen a prueba autenticada con Firestore ni dispositivos físicos. No fusionar ni desplegar en producción sin autorización y validación en Lab.
