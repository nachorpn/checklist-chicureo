# Postventa AGCH · fase 1 · 2 de enero de 2027

Corte independiente desde e893d3388cde099747d696539bf4238747d3d3b6. Se conserva b9c22388 en su rama anterior. Esta revisión excluye todo el lector CSV, la vista previa y el importador. No cambia reglas, permisos, funciones, sincronización ni confirmaciones.

## Alcance verificado

En la consola de producción la consulta exacta por AGCH mostró una sola coincidencia activa, rol user, sin restricciones de Gestiones visibles. Su clave coincidió con una cuenta habilitada de Authentication. La interfaz comprueba sesión, perfil previamente validado por el servidor, proyecto y resumen SHA-256 del vínculo al UID. No se guarda la clave en el código. La comprobación selecciona una interfaz, no concede derechos de servidor. Si falta Web Crypto, el vínculo no coincide o falla el recurso, queda la interfaz habitual. Al cambiar de cuenta se retiran atajos, filtros, selección y barra. Ningún perfil recibe capacidades adicionales de escritura.

Inicio → Gestiones → Pendientes de Noah. Repetir restaura el filtro de requerimiento anterior. Para búsqueda exacta usar OF exacta / lote o prefijo =. Se conservan nueve dígitos incluidos ceros. Se admiten grupos de tres separados por puntos, espacios o guiones y hasta 200 entradas separadas por espacios, saltos de línea, comas o punto y coma. No se inventan ceros perdidos. Los duplicados de consulta se cuentan una vez. Los expedientes coincidentes aparecen individualmente con Original o Nueva. Si hay ambigüedad, incluso detrás de un filtro, no hay preparación directa desde el buscador. No se infieren destinatarios. La búsqueda común sigue sin prefijo.

⌥/Alt + B enfoca lote, N alterna pendientes fuera de entradas y P abre la preparación existente. Enter abre un único resultado o enfoca la lista. Flechas recorren fichas. Controles de texto alternativos. Probados eventos físicos por código de tecla en Chromium, sin comprobación en macOS o Safari físicos.

## Ejecución aislada

Usar un checkout desechable con dependencias de prueba disponibles en node_modules, Node 24, Playwright 1.62.1, Firebase web 11.10.0, firebase-admin 13.10.0, firebase-tools 14.27.0 y el JAR local de Firestore 1.19.8. No se añaden dependencias a Gestark. El lanzador inicia exclusivamente Auth y Firestore en loopback, sin CLI remota. Requiere puertos 8189 y 9198 libres. El servidor local sustituye la configuración, las importaciones de SDK y la huella del perfil por equivalentes demo. No usar un checkout con datos privados.

```sh
git worktree add --detach ../agch-base e893d3388cde099747d696539bf4238747d3d3b6
export AGCH_BASE=../agch-base CHROMIUM=/ruta/al/chromium FIRESTORE_JAR=/ruta/al/emulador.jar
node scripts/test-gestark-priority-registered.mjs
node scripts/gestark-preparacion-of.test.cjs
bash scripts/agch-loopback.sh
```

Proyecto demo-inbox, 120 expedientes sintéticos. Inicio real en gestark-app.html, clic en Gestiones móvil, service worker activado. Oficina se abre por su ruta independiente sin controlador. Se prueba entrada fría tras autenticación sintética, recarga, filtro, apertura y verificación de tres títulos de expediente no consecutivos, cierre y limpieza. Cuatro repeticiones, tiempos en ms. El comparador usa los HTML y la preparación de main. Las esperas automáticas y transiciones cuentan. No mide lectura humana, obtención externa de OF, dispositivos físicos ni latencia de producción. El SDK disponible difiere del 12.11.0 de la aplicación. No se conectó a Gestark Lab remoto.

| Vista | Inicio frío base → fase 1 | Recarga base → fase 1 | Mediana filtro | Mediana lote | Pasos lote incluida limpieza |
|---|---:|---:|---:|---:|---:|
| Móvil 390×850 | 983 → 618 | 317 → 377 | 145 → 50,5 | 719 → 200,5 | 10 → 6 |
| Oficina 1200×850 | 260 → 312 | 216 → 270 | 10,5 → 8,5 | 375,5 → 136,5 | 10 → 7 |

Cada llenado, clic, pulsación o selección cuenta como una interacción. La carga y recarga tienen una sola observación, insuficiente para atribuir efectos causales. El filtro móvil pasa de tres a una interacción y el de oficina conserva una. Sin nuevas consultas ni listeners a Firebase. Recurso de 6.586 bytes sin comprimir solicitado una vez en PWA y dos en oficina con caché HTTP desactivada. No se midió facturación.

```text
pares filtro/lote
móvil base   158/743 131/695 154/754 136/633
móvil nueva   51/250  50/209  43/182  56/192
oficina base  11/687  10/300  11/451   8/295
oficina nueva  8/166   9/126  31/141   8/132
```

Resultado correcto en ambas vistas para pegado, colisión original/nueva, ceros, formatos agrupados, inválidos, límite, restauración de filtro, borrador 00017 guardado por transacción nativa y recuperado, cambio remoto, búsqueda sin conexión y nuevo cambio tras reconectar. La desconexión intencionada produjo errores de red esperados. Pasaron cambios de cuenta a administrativo, trabajador, homónimo y rol incorrecto, desactivación y recuperación. Pasaron 46 controles de bandeja y las suites de preparación y rutas.

## Publicación pendiente y reversión

Revisar con Noah en Mac y comprobar versiones de main antes de integrar. Publicar solo los cuatro recursos de gestark-gestiones por el mecanismo estático existente. Los scripts se referencian con v=inbox2. Recargar en línea, comprobar la barra solo en AGCH y repetir búsqueda y cambio de perfil. Para revertir restaurar los dos HTML y preparación de main y retirar agch-compact.js. En el laboratorio se restauró la base y se comprobó búsqueda normal sin barra tras recargar con el service worker aún activo. Una pestaña abierta o desconectada puede conservar la versión anterior hasta recargar con red. Sin migrar ni borrar registros.

## Observación independiente de reglas

La versión publicada leída en la consola de Firestore coincidió con rules/gestark-v45.txt al comparar SHA-256 del texto sin CR ni espacio exterior. Esto hace relevante el hallazgo previo de autoría de PREPARACION_OF_V1 reproducido solo en emulador. No se ejecutó ninguna prueba de escritura en producción. No confiar en el historial como prueba de identidad. La bandeja no modifica ni requiere esas reglas. La corrección de integridad debe revisarse aparte y no se incorpora en esta publicación.
