# Limpieza conservadora del repositorio — 28 de noviembre de 2026

Rama: `refactor-estabilidad`. Punto de restauración: [56152840](https://github.com/nachorpn/checklist-chicureo/tree/5615284066451ac7facfdb799042a16fef870567).

## Alcance
- Se revisaron referencias estáticas en 62 archivos de código, configuración y pilotos (51 en la revisión inicial y 11 adicionales).
- Se retiran 47 archivos de documentación histórica, empaquetado/pruebas v28, capturas y suma de comprobación antigua. Ninguna referencia a ellos fue detectada en el código y configuraciones inspeccionados. Los archivos y su historia permanecen en el commit de restauración.
- Se retira `gestark-home-v37.js` de la precarga del service worker. Se conserva el archivo físico y las versiones `gestark-gestiones/sync.js` y `sync-v12.js` temporalmente, para no romper clientes que aún conservan HTML antiguo.
- Se conservan la vista clásica explícita, todos los módulos activos, pilotos, laboratorio, imágenes de calendario, workflows, pruebas push, Firebase y entorno de prueba local.
- No se cambian los datos, reglas, credenciales, scope PWA ni rama main. No se publica.

## Archivos retirados
- `INSTRUCCIONES.txt`
- `LEEME.txt`
- `LEEME_2026.11.21.33.txt`
- `LEEME_ACTIVACION_LAB_FIREBASE_2026.11.21.43.txt`
- `LEEME_ACTUALIZACION.txt`
- `LEEME_ACTUALIZACION_30.txt`
- `LEEME_BEEP.txt`
- `LEEME_BEEP_FUERTE.txt`
- `LEEME_COMBINAR_COPIAR_EXCEL_ONLINE_2026.11.21.35.txt`
- `LEEME_DIAGNOSTICO_LENTES.txt`
- `LEEME_DISTANCIA.txt`
- `LEEME_ENTREGAS_CLIENTES.txt`
- `LEEME_ENTREGAS_CLIENTES_2026.11.21.24.txt`
- `LEEME_ENTREGAS_CLIENTES_2026.11.21.26.txt`
- `LEEME_ENTREGAS_CONTINGENTES.txt`
- `LEEME_ESCANER.txt`
- `LEEME_ESCANER_HD.txt`
- `LEEME_EXCEL_ONLINE_2026.11.21.34.txt`
- `LEEME_GESTARK_2026.11.21.36.txt`
- `LEEME_GESTARK_EXCEL_DIRECTO_2026.11.21.32.txt`
- `LEEME_GESTARK_EXCEL_NAVEGADOR_2026.11.21.37.txt`
- `LEEME_GESTARK_GESTIONES_2026.11.21.31.txt`
- `LEEME_GESTARK_TRANSFERENCIAS_DISENO_2026.11.21.38.txt`
- `LEEME_GESTARK_VACIAR_TRANSFERENCIAS_2026.11.21.40.txt`
- `LEEME_GESTARK_v20.txt`
- `LEEME_GESTARK_v21.txt`
- `LEEME_GESTARK_v23.txt`
- `LEEME_HD_CORREGIDO.txt`
- `LEEME_HD_ESTABILIDAD.txt`
- `LEEME_ICONOS_INICIO_GESTARK_2026.11.21.29.txt`
- `LEEME_INSTALACION.txt`
- `LEEME_LABORATORIO.txt`
- `LEEME_LABORATORIO_HD_11.txt`
- `LEEME_OPTIMIZACION.txt`
- `LEEME_PRUEBA_TRASERA_1X.txt`
- `LEEME_REDISENO_GESTARK_2026.11.21.28.txt`
- `LEEME_SONIDO_ESCANER.txt`
- `LEEME_TRANSFERENCIAS_PLANILLA_2026.11.21.39.txt`
- `LEER_PRIMERO.txt`
- `SHA256_ARCHIVOS.txt`
- `build_package_v28.py`
- `patch_v28.py`
- `test_v28.py`
- `vista_previa_escaneo_v28.png`
- `vista_previa_inicio_v28.png`
- `vista_previa_menu_320_v28.png`
- `vista_previa_nomina_v28.png`

## Pendiente
Validar autenticación real, caché/actualización en HTTPS y PWA instalada antes de publicar. La prueba local reportada por el usuario no reprodujo el Inicio antiguo; no demuestra la migración del service worker en producción. Revisar los pilotos y scripts de compatibilidad después de la transición; no retirar enlaces guardados sin verificar su uso. La limpieza reduce el tamaño del repositorio descargado, no implica por sí sola una mejora medible de velocidad o de consumo Firebase.
