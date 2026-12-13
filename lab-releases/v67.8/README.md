# Gestark Clientes V67.8 — Lab

- Backend gestarkclienteslab-00005-juz; Hosting a97b1f41f5af5427. Proyecto gestark-lab, southamerica-west1. Una instancia y concurrencia 1.
- Formulario público sin autenticación, sin adjuntos. App Check de uso limitado. Oficina exige Firebase Auth y perfil operativo. No se identifica al remitente anónimo como persona autorizada.
- 50 solicitudes por día Chile, 1000 mensuales, consultas filtradas por estado y mensajes específicos. El límite no es un tope de facturación.
- Código de backend y portal en sus rutas canónicas. Oficina Lab y configuración pública habilitada sin cambios respecto de lab-releases/v67.7.1; configuración canónica sigue deshabilitada.
- Prueba funcional del formulario y aparición en Oficina confirmada por usuario; no equivale a validación completa de estados, dispositivos, concurrencia o permisos efectivos. Auditoría de identidad de código, regresiones locales, seguridad negativa y contadores ejecutada al consolidar.
- Reversión de Hosting anterior a150a2a69ea50e41; NO revertir automáticamente el backend a V67.7.1: los límites históricos y la lógica de contadores pueden dejar de coincidir. Evaluar migración y datos primero.
- Pendiente producción: configuración específica, control de abuso sin login, permisos efectivos, pruebas reales de concurrencia incluida alta manual, privacidad, retención, facturación y autorización expresa. No compartir enlace Lab como portal comercial.
