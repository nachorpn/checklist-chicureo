# Gestark V65.4 — Icono Oficina V2.0 (12-12-2026)

Diseño «Iridiscencia marcada» aprobado: cuerpo esmeralda sólido, contorno ámbar/azul/violeta/verde, sin rostro ni monitor, fondo grafito. Variante oscura del paquete original, no reinterpretada.

- Nueve archivos originales de Gestark-Oficina-Icon-V2.0(1).zip, bytes verificados mediante SHA de blobs y CRC ZIP, en gestark-gestiones/icons/oficina-v2/.
- El manifiesto existente conserva id, start_url, scope, nombre y display; únicamente cambian sus recursos. Icono estándar para instalación (PNG 192/512, SVG, maskable 512). No se declaran variantes dark no estandarizadas en el manifiesto.
- Picture/source con prefers-color-scheme para logo lateral; favicon oscuro mediante media si el navegador lo admite. PNG oscuro 512 disponible para elección manual donde el sistema permita cambiar icono. No se garantiza cambio automático del icono instalado del Dock. No se aplica tema oscuro al resto de Oficina.
- Versionado de recursos en carpeta nueva y manifiesto ?v=20261212icon2 para evitar caché anterior. V1 queda como respaldo. No se cambia Gestark App, Móvil, Firebase, scripts ni service worker.
- Verificación: identidad estable, los nueve hashes comparados, dimensiones del ZIP verificadas, scripts originales idénticos. Prueba reproducible node scripts/test-gestark-oficina-icon-v2.mjs; no ejecutada en Node en esta sesión. Instalación y actualización visual física y publicación efectiva Pages pendientes.
- Reversión: restaurar solo oficina.html y oficina.webmanifest desde 41b736c65eb8ab1ee87616881eba6cfd99036fc3 mediante commit nuevo; V1 disponible.
