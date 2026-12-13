# Gestark Clientes V67.7.1 — Lab, 13-12-2026

Snapshot de los archivos publicados específicos de Oficina, no un sitio completo ni una configuración de despliegue. No copiar directamente a producción. Los scripts requieren el origen de laboratorio y una sesión operativa autorizada. El config público habilitado se conserva solo como referencia de Lab; el config canónico del repositorio sigue deshabilitado por defecto.

- Proyecto: gestark-lab; región southamerica-west1.
- Hosting: a150a2a69ea50e41 (previos b125b5d546c87839 y e7d58bfe43290ee9).
- Backend: gestarkclienteslab-00004-muc, Node.js 24, 1 instancia / concurrencia 1.
- Backend canónico: functions/clientes-lab. Portal y bandeja canónicos: clientes/lab/modachic.
- Flujo: recepción App Check de uso limitado; lista y decisiones Firebase Auth y perfil operativo; conversión atómica de pendiente a gestión normal, comprobante persistente, idempotencia y rechazo de OF activa; preingresos dentro de Oficina con ventana de clasificación; prioridad informativa; presentación sin modificar datos.
- Reversión de Hosting: versiones anteriores indicadas arriba; no ejecutada. Reversión del backend exige verificar el código de la revisión anterior y la compatibilidad con los datos. No revertir registros operativos automáticamente.
- Auditoría: archivos publicados contrastados, ZIP del backend contrastado, regresiones locales y pruebas HTTP negativas aprobadas antes de consolidar. No equivale a un emulador de reglas ni a auditoría de concurrencia real.
- Pendientes obligatorios: identidad y autorización de Moda Chic (App Check no identifica al cliente), pruebas reales de rechazo y reintentos, concurrencia con alta manual de OF, funcionamiento móvil y cierre de gestiones, reglas efectivas y permisos IAM de mínimo privilegio, métricas reales de costo, limpieza controlada de pruebas, plan de producción y autorización expresa. No desplegar a producción.
