# Gestark — control de implementación de optimización (29-11-2026)

Rama: optimizacion-segura-gestark-20261129. Base main: 4f8b9b7c0efc8977e1b4d715d94d3fdffd145e1e. Candidata 2026.11.29.46.
No se publicaron reglas, no se modificó Firestore ni Auth, no se activó facturación ni se ejecutaron workflows contra producción.

## Regresión local reproducible
- node scripts/test-gestark-roster-sharing.mjs — 17 comprobaciones
- node scripts/test-gestark-service-worker.mjs — 17 comprobaciones
- node scripts/test-gestark-safety.mjs — 46 comprobaciones
- node scripts/test-mis-viajes.mjs — 27 comprobaciones
- node scripts/test-mis-viajes-push.mjs — 16 comprobaciones
- 18 comprobaciones anteriores de sintaxis/referencias de versión; comparación del calendario de los 13 meses con archivo V33, idéntico.
Total: 123 comprobaciones funcionales simuladas. Se ejecutaron con sustitutos en memoria; no equivalen a pruebas en dispositivos ni a emulador de reglas.

## Cambios y límites
- Lectores compartidos y aislamiento UID; fallback conservador cuando no hay confirmación.
- Escaneos: no avanzar marca local si falla cola; respaldos pendientes se conservan.
- Gestiones: espera 250 ms ante confirmación pendiente; consulta completa si falta confirmación. No se recortaron históricos.
- Transferencias: lectura del servidor antes de vaciado, comprobación de sesión por lote.
- Cache: candidato no se activa sin recursos esenciales y versiones coherentes; notificación Gestark no navega otras apps.
- Mis viajes: calendario V33 coincide con core.js; cierre automático al completar todos los días; histórico protegido; importe por tramo 1300 CLP.
- Nuevo workflow separado: 09:00 y 18:30 Santiago. Sólo recordatorios en días habilitados; cierre detectado también en festivos y domingos. Lectura individual de hasta 13 meses, no list de meses; sólo si hay suscripciones. No usa Cloud Functions.
- Por privacidad, el aviso de cierre anuncia informe disponible sin incluir el monto; total accesible en app autenticada. V33 no deja que la cuenta técnica consulte membresías ajenas, por lo que no puede verificar revocación posterior a suscripción. Retirar suscripciones al revocar perfiles.
- Deduplicación por evento y dispositivo mediante hash en caché de Actions, sin endpoint/importe en caché. No garantiza exactamente una vez si se interrumpe el proceso entre envío y persistencia, falla el guardado o se pierde caché. Si falta el registro, se bloquea el envío. No reinicializar sin revisar; recuperar respaldo primero. Las suscripciones nuevas pueden recibir avisos de cierres anteriores.
- No se activó workflow. GitHub Actions puede retrasar los cron y tiene cuotas según plan/repo. Coste no medido. El límite de 5 min por ejecución es técnico, no presupuesto garantizado.

## Puerta de producción (pendiente)
1. En checkout aislado, ejecutar los cinco scripts de arriba con Node 22. Verificar workflow YAML y reglas V33 publicadas; no asumir que el archivo equivale a producción.
2. Validar iPhone PWA, Android PWA y PC: acceso, cambio de usuario, directorio, nómina, offline/reconexión, escaneos, transferencias, Gestiones oficina/móvil, papelera y recuperación, navegación externa y actualizaciones.
3. Validar Mis viajes con datos de prueba separados: marcaje, regularización, cierre, PDF e informe, pago, accesos SCMN/CIBC y denegación para otros perfiles.
4. Tras autorización de publicación, merge a main sólo si las pruebas pasan. Mantener variable GESTARK_TRIPS_PUSH_ENABLED sin activar hasta validar reglas, secretos y dispositivos. Inicializar registro mediante workflow_dispatch modo initialize, luego dry-run. Antes de activar, confirmar cuota Actions y presupuesto. No ejecutar el workflow desde rama candidata.
5. Comparar consumo real de Firebase en periodos equivalentes, revisar lecturas, escrituras, errores y cuota. Sin evidencia de ahorro monetario aún.

## Reversión
Desactivar variable de Mis viajes detiene el nuevo workflow sin modificar datos. Para código, revertir los commits candidatos en una revisión coordinada, cuidando versión de caché; nunca borrar Firestore, colas locales ni históricos. Main original preservado.
