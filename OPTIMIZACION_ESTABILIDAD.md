# Optimización de arranque y navegación · 2026.11.28.40

## Cambios
- Se retira la precarga automática de Transferencias y Checklist después de iniciar sesión. En un arranque normal ya no se crean esos dos iframes ni se inicia su lógica de módulo hasta que se soliciten. El primer acceso a cada módulo puede tardar más que antes; las visitas siguientes reutilizan el mismo documento para conservar formularios.
- Se agrupan eventos frecuentes de posición del botón flotante en un solo requestAnimationFrame y se evitan escrituras DOM repetidas. Se reutilizan formateadores de fecha de Inicio.
- El botón Nueva gestión deja de observar mutaciones de todo el DOM del Inicio, cuyo enlace a Gestiones ya es directo. Se conserva la lógica del menú Gestiones Móvil/Oficina y sus botones.
- Cuatro scripts del shell/Inicio usan URLs versionadas coherentes con el precache del service worker. Se conserva el comportamiento de actualización explícita de HTML y push.
- No se cierran listeners Firestore de módulos ya abiertos ni se alteran colas, respaldo de borradores, reglas, autenticación o datos. No se cambia el almacenamiento de usuario.

## Comprobaciones
- Sintaxis JS de archivos modificados: OK
- Inicio no abre módulos secundarios: OK
- Acceso directo a Pagos solo abre Pagos: OK
- Acceso directo a Checklist solo abre Checklist: OK
- Los módulos abiertos se conservan sin recrear: OK
- 30 eventos visuales se agrupan en un frame: OK
- No se precargan iframes de trabajo: OK
- Inicio y shell comparten build: OK
- Recursos versionados coinciden con precarga: OK
- Push idéntico: OK
- Navegación directa Gestiones permanece: OK
- No se cambian reglas ni scripts de datos: OK

Son pruebas estáticas y simuladas del código, no mediciones en dispositivos físicos. No se afirma un porcentaje de RAM, tiempo ni ahorro Firebase. El ahorro esperado se concentra en el arranque y usuarios que no abren todos los módulos. El entorno local simula módulos, por lo que no mide el uso real de Firebase. Falta probar PWA HTTPS, restauración de sesión real, red lenta y Android. No se publica main.
