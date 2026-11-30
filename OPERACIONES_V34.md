# Gestark · V34
Rama de revisión; NO publicar main antes de validar reglas activas con emulador y respaldo.
- Reemplazos normales y Topdesk: estado 3 y alta de OF original atómicos; si ya consta cancelada históricamente no se crea deuda. Un documento por OF, nunca se borra. Un reemplazo distinto para la misma OF se bloquea para revisión.
- Tres accesos al repositorio. Anuladas consultadas solo al abrir historial. La confirmación en Gestark no ejecuta DLS.
- Ventas: día Chile, enteros CLP y OF, un doc por fecha, correcciones con revisión y valores previos; usuarios activos pueden registrar y editar el mes actual, meta solo admin. Sin arrastre de ventas antiguas ni integración automática con checklist. El servidor valida forma de fecha, no día Chile exacto; cliente solo habilita día actual o registro existente del mes.
- Parche de reglas toma copia real de reglas activas y modifica solo las tres anclas V33 y agrega colecciones. No sobrescribir reglas activas por archivo histórico. Aplicar primero a laboratorio aislado con emulador. No probar con OF o ventas reales en producción.
- No modifica notificaciones ni Mis viajes. La navegación fija sigue intacta.
