# Unificación de versiones — 2026.11.28.44

- Inicio, shell, PWA, SW, actualizador clásico y registro push comparten la versión de publicación.
- Los 14 HTML revisados usan el identificador 2026112844 para los scripts compartidos correspondientes. Los scripts cargados después de autenticación por PWA y el CSS del actualizador usan ese mismo identificador; se alinean sus entradas de precache. Se mantienen algunas entradas sin versión por compatibilidad clásica.
- Los tres puntos de registro (shell, instalador clásico, push) solicitan la URL estable gestark-sw.js con el mismo alcance de la aplicación y updateViaCache: none. No se modifica el mecanismo de suscripciones ni el tratamiento de eventos push.
- No se modifican autenticación, datos, reglas, configuración Firebase, colas locales, claves, scope del manifiesto, workflow de push ni los módulos operativos. No se eliminan caches de forma adicional al comportamiento previo.
- La versión publicada en gestark-version.json coincide con el shell y el Inicio. Las versiones históricas de módulos individuales no cambian.
- Sintaxis de JS cambiado y scripts clásicos inline revisados. El cambio evita nuevas discrepancias de URL entre los puntos de registro actualizados, pero clientes con HTML o scripts antiguos aún pueden registrar una URL anterior; no es una garantía de transición atómica ni de actualización de todos los dispositivos.
- Falta prueba en PWA instalada (iOS/Android), restauración de sesión, migración desde producción, navegación sin conexión y suscripción/recepción de push. No publicar sin autorización.

Solo rama refactor-estabilidad. No se modifican main ni pruebas-https.
