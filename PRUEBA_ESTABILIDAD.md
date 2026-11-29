# Entorno de prueba · estabilidad 2026.11.28.39

**Solo en la rama `refactor-estabilidad`.** No publicar estos archivos como un acceso público de prueba ni cambiar la rama de GitHub Pages. No se modifica `main`, Firebase, ni se solicita una contraseña.

## Abrir desde un Mac
1. Descarga esta rama con Code → Download ZIP y descomprímela.
2. Abre Terminal. Escribe `python3 ` (con espacio), arrastra el archivo `scripts/preview-estabilidad.py` desde Finder a Terminal, añade ` --lan` y presiona Enter.
3. Abre la dirección localhost que muestra Terminal. Para iPhone/Android, ambos equipos deben estar en la misma Wi-Fi de confianza. Abre la dirección IP local que muestra Terminal. Si macOS solicita permiso de red, autorízalo solo en tu red de confianza.
4. Ctrl+C detiene el entorno de prueba. Para volver a probar con una restauración de sesión lenta, añade `--auth-delay 1500`.

## Alcance
- Sirve los archivos reales del nuevo Inicio y contenedor de esta rama, y el código real de los botones flotantes.
- Simula un usuario admin y 4 OF pendientes; no se conecta a Firebase, no hay credenciales ni datos de clientes.
- El resto de módulos son pantallas de navegación simuladas; los servicios externos y el envío real de WhatsApp, Topdesk, Outlook y push no se ejecutan.
- El service worker real puede probarse en localhost (contexto seguro), pero no en HTTP por IP de red local en iOS/Android. Para comprobar el modo PWA instalado, autenticación real y actualizaciones se requerirá un despliegue HTTPS de pruebas y autorización por separado.
- No eliminar caché ni datos de Gestark oficial. Este servidor usa un origen local separado.

## Pruebas manuales
- [ ] Abrir desde cero: aparece Inicio moderno, sin la vista anterior.
- [ ] Alternar Inicio / Checklist / Entregas / Pagos / Más diez veces.
- [ ] Pulsar Actualizar sección en Inicio tres veces.
- [ ] Pulsar el botón flotante Directorio, volver a Inicio y comprobar Nueva gestión.
- [ ] Abrir Nueva gestión y regresar a Inicio (pantalla simulada).
- [ ] Poner Safari en segundo plano y volver.
- [ ] Repetir con `--auth-delay 1500` y en orientación vertical/horizontal.
- [ ] Cerrar el servidor y comprobar que la aplicación oficial no ha cambiado.

No se han ejecutado pruebas físicas. Las pruebas simuladas anteriores del núcleo fueron 18/18. No confundir esta vista con una instalación real de Gestark.
