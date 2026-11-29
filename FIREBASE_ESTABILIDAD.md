# Optimización Firebase · 2026.11.28.41

## Cambios y alcance
- El predictor de Entregas y Transferencias inicia una suscripción al Directorio tras autenticar y escribir en el campo de cliente; se reutiliza hasta salir de la sesión. Se descartan callbacks de identidad anterior y se permite reintentar en caso de fallo. El ingreso manual no depende del predictor.
- Las alertas de Inicio procesan docChanges() en lugar de reconstruir todos los objetos por cada instantánea. Se conservan los cambios de confirmación del servidor. Esta mejora reduce trabajo del navegador, no lecturas facturadas.
- Pagos se inicia en segundo plano si hay una transferencia válida pendiente en la cola local. No se borra ni modifica la cola desde el shell.
- Gestiones conserva su implementación y transacciones; ya reutiliza la petición de Directorio dentro de su sesión.
- Se conservan las verificaciones de authorized_users, reglas, colas, listeners operativos, escritura, push y almacenamiento. No se fusionan todavía listeners entre contextos iframe: se requiere validar identidad y reconexión en dispositivos reales. No se imponen límites que oculten órdenes o transferencias.

## Validación
Sintaxis de archivos, siete casos simulados de cola, altas/modificaciones/bajas de nómina, ciclo de vida del predictor, consistencia de versiones y conservación de push. No se ejecutó Firebase real ni se midieron lecturas, costes o latencia. Validación en HTTPS, recuperación de sesión y funcionamiento de pagos contingentes en dispositivos físicos pendientes. No se modifica main. Punto de restauración: 1fb01835b52894cca73ea9602f4a871b977e16db.
