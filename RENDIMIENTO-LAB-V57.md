# Gestark Lab V57 — prueba aislada de rendimiento

Esta rama se basa en la V57 candidata, no en una copia antigua de Gestark. **No fusionar con main**: utiliza exclusivamente la configuración de Firebase y Web Push del Lab que existía en la rama gestark-test-aislado. Firebase está deshabilitado fuera de los dos dominios de Lab. El código no modifica reglas, usuarios ni colecciones.

## Antes de publicar
- Usar exclusivamente el proyecto `gestark-lab` y el procedimiento de despliegue de Hosting que ya utiliza Lab. No ejecutar `firebase deploy` sin especificar proyecto. No publicar reglas ni funciones desde esta rama.
- Verificar que la versión anterior de Lab y sus datos estén respaldados. No reemplazar configuración de producción.
- Probar con usuarios y registros ficticios de Lab. No enviar WhatsApp a clientes, editar la plantilla real de Excel, ni activar notificaciones en equipos de producción durante estas pruebas. Los enlaces externos de la interfaz no se han sustituido.
- V56 oficial se conserva intacta.

## Pruebas
1. Registrar duración de apertura en frío y reapertura, cinco veces por dispositivo y con la misma conexión.
2. Abrir Inicio, Checklist, Entregas, Transferencias, volver a Inicio y repetir; abrir Más > Diagnóstico de rendimiento con el usuario administrador de Lab. Registrar los milisegundos indicados y cantidad de módulos cargados. La métrica «carga y sesión» no equivale a confirmación de todos los datos.
3. Revisar Nómina, escáner, respaldo de retiro, escritura y confirmación desde dos sesiones, cola de transferencia contingente, pérdida de conexión y reconexión. No borrar la caché de datos ni el almacenamiento local.
4. Confirmar que el predictor aparece y funciona al abrir Entregas y Transferencias. Verificar que el ingreso manual sigue disponible si falla.
5. Comprobar que Transferencias refleja montos nuevos, estados de pago, errores, escrituras pendientes y recuperación; WhatsApp y Excel se comprueban sin enviar ni editar documentos reales.
6. Confirmar la actualización manual, notificaciones de prueba en Lab y recuperación tras suspender la PWA.
7. Comparar contra la versión anterior con los mismos datos de prueba, teléfono, red y condiciones de arranque. No atribuir mejora hasta medirla.

## Alcance
No se centraliza autenticación todavía, no se suspenden listeners y no se cambian consultas históricas. Primero confirmar las mejoras de bajo riesgo y luego analizar las mediciones. El reporte local no almacena datos de clientes, correos ni UID. Esta rama no se debe desplegar a producción.
