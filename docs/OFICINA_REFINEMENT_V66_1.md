# V66.1 — Contorno de nueva OF según estado (12-12-2026)

Base e42f0eaf361ecd3988f7a49da3e8f553b02af608. Ajuste visual solicitado tras la prueba de V66.
- El distintivo conserva dimensiones y geometría; reemplaza el contorno multicolor por el color del estado efectivo que muestra la bandeja: Registrado #b77912, Gestionado #2563bb, Por cerrar / Solucionado #168354. No se crea un estado Comunicación en la bandeja.
- Se reutiliza completedState(c) en ambas proyecciones. Si no coinciden fase, número, ID o etapa entre datos locales y servidor, el distintivo no anima y se muestra neutro. Verificado/finalizado: borde fijo del estado. Pendiente de verificación: recorrido de cinco segundos del mismo color con una zona más clara, máximo dos visibles, como en V66.
- Sin cambios de lógica de negocio, iconos, consultas, datos ni Firebase. Se conservan scripts internos de Oficina y guardas de Móvil. URLs versionadas v66b.
- 35 aserciones de modelos e integración aprobadas en entorno aislado y sintaxis correcta. Pruebas físicas, instalación y publicación efectiva en Pages no verificadas.
