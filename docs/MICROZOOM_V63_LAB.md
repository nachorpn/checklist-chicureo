# V63 · Microzoom piloto

Base: ac155fc9e6eedbbf08d517c1e625b2afe658845d. Rama v63-microzoom-lab-20261212. Transición del panel entrante de 96 % a 100 % en 220 ms, opacidad 0,72 a 1; menú y cabecera inmóviles. Indicador fino tras 120 ms si el iframe aún no confirma sesión, se retira al recibir gestark:ready; a los 10 s informa demora. No se agrega espera, no se cambia permisos, no se toca Firebase, se respeta reducción de movimiento. Pruebas aisladas de control de transición aprobadas; pruebas reales de cámara, navegación rápida, formularios y dispositivos pendientes. Sin despliegue Lab ni producción.

## Autorización de producción — 12-12-2026
El usuario solicita explícitamente probar directamente en producción. Pruebas aisladas repetidas y aprobadas; cambios restringidos al shell, caché, pruebas y documentación. Publicación prevista mediante avance rápido de main desde ac155fc9e6eedbbf08d517c1e625b2afe658845d. No se ha desplegado en Lab. Pendiente comprobar GitHub Pages, CI de main y comportamiento visual real; no se modifican Firebase ni permisos. Reversión mediante commit que restaure shell y caché previos, sin tocar datos.
