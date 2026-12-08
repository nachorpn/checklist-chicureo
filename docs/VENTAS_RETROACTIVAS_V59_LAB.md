# Ventas retroactivas — candidato V59 / reglas V40
Base: 7ead220af28a997b227aa84022a780c5b337462c. Aprobación de desarrollo: 08-12-2026.
- Fecha editable dentro del mes vigente, por defecto hoy; válida tanto en alta como en corrección.
- Transacción por fecha, revisión optimista, historial y acumulados intactos; sin cambios en metas, Cobranza, Postventa, Viajes ni notificaciones.
- Reglas V40 candidatas derivadas de V39 del repositorio; conservar V39. El margen de una hora en torno a cambio de día ya existía para localDay. La ampliación retroactiva exige mes y anterioridad coincidentes en ambos offsets.
- No desplegar automáticamente. Validar emulador, regresión general, UX Lab con datos ficticios, confirmar ruleset efectivo y aplicar únicamente delta autorizado. Publicar reglas antes del frontend tras autorización y conservar rollback.
- Estado: rama candidata; no producción. Versión del recurso 2026120859vta1; versión global oficial intacta.
