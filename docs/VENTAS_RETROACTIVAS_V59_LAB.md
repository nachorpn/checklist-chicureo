# Ventas retroactivas — candidato V59 / reglas V40
Base: 7ead220af28a997b227aa84022a780c5b337462c. Aprobación de desarrollo: 08-12-2026.
- Fecha editable dentro del mes vigente, por defecto hoy; válida tanto en alta como en corrección.
- Transacción por fecha, revisión optimista, historial y acumulados intactos; sin cambios en metas, Cobranza, Postventa, Viajes ni notificaciones.
- Reglas V40 candidatas derivadas de V39 del repositorio; conservar V39. El margen de una hora en torno a cambio de día ya existía para localDay. La ampliación retroactiva exige mes y anterioridad coincidentes en ambos offsets.
- No desplegar automáticamente. Validar emulador, regresión general, UX Lab con datos ficticios, confirmar ruleset efectivo y aplicar únicamente delta autorizado. Publicar reglas antes del frontend tras autorización y conservar rollback.
- Estado: rama candidata; no producción. Versión del recurso 2026120859vta1; versión global oficial intacta.

## Publicación oficial — 08-12-2026
- Autorización expresa del usuario; V39 productiva comparada con respaldo (única diferencia: línea vacía final).
- Respaldo Cloud Shell: ~/gestark-reglas-20261208-185718/firestore-respaldo.rules (SHA-256 abf2589c3825d3044032221e2b3f37537e3c8d7c84151e4844388df121087794).
- V40 SHA-256 19e74ee37a10ada438f8a28ce5727ce7d798d60bb81a2ec9ff661dff5229bb92; compilación, instalación Lab y producción, lectura comparada post-despliegue confirmadas por salida de Cloud Shell aportada por usuario.
- Pruebas funcionales Lab 8/8 confirmadas por usuario. GitHub offline 48135222492 y emulador 48135222315 aprobados.
- PR #22 integrado en main: 38a606a3540ac9ed28fd5f28729a4f23487a66dc. Regresión post-merge 48138611041 aprobada.
- Recurso 2026120859vta1, caché cob591a-vta1; versión global 2026.12.07.59 conservada. Publicación HTTP GitHub Pages y verificación en dispositivo aún no confirmadas. No se registraron ventas productivas para probar.
- Rollback si se requiere: restaurar solo delta de ventas y reglas anteriores verificando que no existan cambios posteriores; conservar registros y auditoría.
