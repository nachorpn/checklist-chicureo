# Gestark — candidato V69.17: prioridad de Registrado

17-12-2026. Solicitud de ordenar automáticamente las gestiones no gestionadas en Oficina y Móvil, con estado visible Registrado primero.

- En Pendientes / Todas se hace una partición estable de las filas ya filtradas: primero `completedState(c)===0`, después las demás.
- El orden previo dentro de cada grupo se mantiene (por fecha de creación descendente al sincronizar).
- Al volver a renderizar por registro, avance o actualización remota, el orden se recalcula. Sin modificar expedientes, estados, permisos, escrituras ni consultas Firebase.
- Los filtros por estado, búsqueda, selección e historial Finalizadas permanecen intactos. Los preingresos de Clientes mantienen su tratamiento separado.
- Se actualiza el identificador de caché para distribuir las páginas nuevas cuando se publique, sin cambio de BUILD ni borrado de registros.
- Base: auditoría del 14-12-2026, `f9b4d12e`. Candidato separado; no fusionar ni desplegar en producción hasta comprobar en Lab y obtener autorización.
- Prueba automatizada de ambas interfaces en entorno aislado; no sustituye prueba autenticada ni validación física móvil.
