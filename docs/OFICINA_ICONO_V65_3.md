# Gestark V65.3 — Identidad de Oficina (2026-12-12)

Aprobación del usuario: implementar opción 1, NOVA en un monitor. Se usan ocho recursos originales de Gestark-Oficina-Icon-V1.0(1).zip sin recompresión, redibujo ni cambio de bytes. Los SHA de blobs fueron comparados con los archivos del ZIP.

- `gestark-gestiones/oficina.webmanifest`: id, start_url y scope exclusivos de `./oficina.html`. Nombre Gestark Oficina; standalone; iconos PNG 192 y 512, SVG y variantes maskable. No se cambia el manifiesto raíz de Gestark App ni su identidad.
- `gestark-gestiones/icons/oficina-v1/`: maestro SVG, PNG 192/512, Apple Touch Icon 180, favicon PNG 32 e ICO multirresolución, maskable SVG/512.
- `oficina.html`: metadatos de instalación, enlaces de favicon/Apple Touch Icon y nuevo logo de barra lateral de 37 px. Mantiene título de documento, distribución, scripts y procesos originales. Sin registro de service worker nuevo ni cambio de Firebase. La instalación no garantiza operación offline de Oficina.
- Comprobación: hashes de los ocho recursos exactos, dimensiones PNG verificadas en el ZIP, integridad ZIP y scripts de Oficina sin modificaciones. Prueba reproducible `node scripts/test-gestark-oficina-icon.mjs`. Instalación física y propagación efectiva de Pages pendientes de verificación.
- Aplicaciones instaladas previamente como acceso directo o con icono genérico pueden requerir reinstalación. En Safari macOS puede elegirse manualmente el icono si conserva el anterior. El comportamiento de actualización depende del navegador.
- Reversión: restaurar únicamente el HTML previo y retirar el manifiesto/recursos de Oficina mediante un commit nuevo; no tocar datos ni el manifiesto raíz.
