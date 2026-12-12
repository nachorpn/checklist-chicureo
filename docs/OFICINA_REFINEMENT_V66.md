# Gestark V66 — Oficina Refinement / Nueva OF (12-12-2026)
Base 2593a3aa124e6fca65f2506e463184d43b2001e4. Usuario autorizó producción para observar el resultado.
- Se conserva la rejilla, columnas, distribución, formularios, procedimientos y filtros. Refinamiento limitado de bordes/sombras, foco y respuesta de expedientes y filtros.
- Nueva OF de reemplazo en bandeja y encabezado de detalle: etiqueta verde, borde cromático de los cuatro colores de Oficina. Usa la condición preexistente waitingReplacement(c) y número válido distinto del original; local y proyección del snapshot confirmado deben coincidir. Confirmada/archivada: contorno estático. Datos sin confirmar: neutro o estilo anterior si no hay snapshot.
- Recorrido de cinco segundos, máximo dos etiquetas visibles simultáneas, prioridad al expediente abierto. Pausa al ocultar, abrir diálogo, bloquear, salir del viewport y movimiento reducido. Sin IntersectionObserver, estático.
- Sin consultas nuevas, escrituras, cambios de reglas, permisos, procedimientos ni iconos. Móvil conserva su referencia y guard MOBILE. NOVA conserva su estado existente.
- 20 aserciones de modelos e integración y sintaxis aprobadas en ejecución aislada. Sin navegador físico ni login real; publicación Pages pendiente. Reversión mediante commit nuevo.
