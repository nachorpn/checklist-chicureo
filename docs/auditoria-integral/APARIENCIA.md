# Gestark V71 · Mi jornada

20 de diciembre de 2026. Corte de trabajo previo a la publicación. Base de recuperación V70 en f4aaca98425cbb4c75a6966837457c2258f9f7ea.

- Inicio agrupa las dos colas en una lista, prioriza Gestiones y Registrar venta, y mantiene ventas e historial bajo los pendientes. La etiqueta OF por cerrar refleja el estado de la nómina. Las herramientas secundarias se despliegan bajo demanda.
- El selector de apariencia usa la preferencia del dispositivo por defecto y permite forzar Claro u Oscuro. La preferencia y el movimiento reducido se guardan en este navegador. Los módulos comparten la misma clave local. Impresión y recursos de marca se preservan.
- Acceso, pagos, contactos, nómina, gestiones, contingencias, marcajes, informes y alertas distinguen mejor operaciones pendientes de confirmadas.
- Próximo paso. Validación de navegadores y recorridos con datos sintéticos, revisión de contrastes y autorización por perfil antes de avanzar main. No se ha publicado este corte.

Corte de pruebas sobre 8c8af5e2. Se añaden recorridos de temas y contraste, preferencias y marcos, así como validación en oscuro en expedientes, pagos y Analytics. Pendiente de inspección visual y regresión completa.

Corte de comunicación y contraste. Ajustes de notificaciones y contingencias, y separación de las referencias de color claro y oscuro en Analytics tras detectar que el control de V68 exigía su paleta clara en ambos modos. Se conservan las tres verificaciones en cada tema.

Corte de inspección visual. El portal rechazó correctamente el estilo externo. Se incluye su variante en el documento sin modificar la política de seguridad. Correcciones de contraste en navegación y calendario. Nueva gestión y Directorio sustituyen en Inicio a los accesos flotantes para no tapar los totales.

Corte de verificación previo a producción. Las tres suites de 7395a691 pasaron. Se refuerza el contraste de Gestiones, se evita duplicar avisos de cierre y se agregan controles para permisos, practicante y cantidades todavía desconocidas. Siguiente paso tras validar el último corte en ambos motores, comprobar la publicación y los recursos servidos.
