# Pruebas

La primera ejecución local de 30 suites Node sin servicios externos aprobó 28. Fallaron test-gestark-nova-v64.mjs y test-gestark-oficina-icon.mjs. El árbol se cotejó con el SHA de Git antes de efectuar cambios. Pendientes de la siguiente ronda las pruebas de concurrencia, recuperación de conexión, navegador y emulador.

Candidato 360a. Las 30 suites locales finalizaron correctamente, con 58 comprobaciones de seguridad y 24 del service worker. Se revisaron 35 páginas, 209 referencias locales y 158 scripts internos o externos propios. En la base de auditoría, CI 50647132031, 50647132079 y 50647132096 aprobados. Se amplía la suite del navegador para Oficina, Móvil, navegación y pagos.

360a pasó offline y emulador. La prueba nueva de Pagos omitió representar la sesión de prueba desbloqueada y el control quedó oculto en 50647754449. Se ajustó únicamente la preparación de la sesión sintética, sin relajar las aserciones. Segunda pasada local 30/30, 62 comprobaciones de seguridad, 25 del trabajador, 159 scripts sin errores de sintaxis.

360b aprobado en 50648162825, 50648162832 y 50648162891. 360c local 30/30 con 77 comprobaciones de seguridad y 25 de caché. Se agregan casos de formato CLP, titular y avisos en sesión con permisos restringidos.
