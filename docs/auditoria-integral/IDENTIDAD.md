# Gestark V73 · Monograma GS y modo negro

20 de diciembre de 2026 · [Aplicación](https://nachorpn.github.io/checklist-chicureo/gestark-app.html?actualizar=73a#home) · [Referencia anterior V72d](https://github.com/nachorpn/checklist-chicureo/commit/0ccf31af41047e762f2c8c967549ca655b959e33)

| Gestark | Dentro de la aplicación en oscuro | Oficina |
|---|---|---|
| <img src="../../identidad/v73/gestark.svg" width="136" alt="GS sobre gris mineral"> | <img src="../../identidad/v73/oscuro.svg" width="136" alt="GS sobre grafito"> | <img src="../../identidad/v73/oficina.svg" width="136" alt="GS sobre gris azulado"> |

Se trazó el monograma de la guía «Gestark elegante» con geometría vectorial. Letras y marco en verde profundo, corte diagonal jade y tres estrellas en oro, jade y azul. Los fondos de instalación son gris mineral `#E6EFEB` y gris azulado `#E0E9F2` para distinguir Oficina. Cabeceras, aperturas, accesos y favicon adaptan su variante a Claro, Oscuro o Automático. Las páginas de Mis Viajes y Moda Chic conservan su propia identidad y usan el nuevo tema. Se preservan la firma de NOVA ARKON, informes e impresión.

- Los SVG se encuentran en `identidad/v73/`. Los PNG de instalación de Gestark se mantienen en la raíz. El icono Apple es opaco. La máscara Android preserva la distancia de seguridad. Los avisos usan un icono y una silueta monocroma específicos.
- La actualización del icono en pantalla de inicio depende del sistema y puede requerir añadir de nuevo el acceso. Se mantienen los identificadores, rutas de inicio y ámbitos de ambas aplicaciones.
- El tema Oscuro utiliza negro puro, superficies grafito y controles de acento jade. El azul distingue información, el ámbar advierte y el coral señala errores. Se conserva la preferencia local existente. La revisión de recursos es `73a`.
- Verificaciones reproducibles en `scripts/test-gestark-identidad-v72.mjs`, `scripts/test-gestark-oficina-icon.mjs`, `scripts/test-gestark-apariencia-browser.mjs` y `scripts/test-gestark-service-worker.mjs`. Se conserva el nombre histórico de los scripts para compatibilidad.
- Para revertir, restaurar los cambios de presentación y recursos de V72d, conservando cambios posteriores ajenos y usando un sufijo de caché nuevo. No requiere migración de datos.

## Histórico V72b · Identidad corporativa

[Abrir Gestark](https://nachorpn.github.io/checklist-chicureo/gestark-app.html?actualizar=72b#home) · [Guía histórica](marca-v72/Guia-de-marca.md)

V72b retira el visto bueno inferior del monograma GS y prolonga el marco con el mismo radio de las otras esquinas. Las tres estrellas, las letras y los colores permanecen intactos. La variante de 16 px utiliza una línea inferior continua. Se actualizaron los vectores, firmas, PNG, ICO, avisos y referencias de caché de la identidad. El punto de retorno es [3f6740f1](https://github.com/nachorpn/checklist-chicureo/commit/3f6740f184c5a620d1cb56a3ce2efc5881c99a6a).

## Registro histórico de V72a

20 de diciembre de 2026 · [Abrir Gestark](https://nachorpn.github.io/checklist-chicureo/gestark-app.html?actualizar=72a#home) · [Cambio de identidad](https://github.com/nachorpn/checklist-chicureo/commit/22276aa5a9ce9b5fafc50cd789d72cd4eae8b53d)

| V71b | V72 |
|---|---|
| <img src="https://raw.githubusercontent.com/nachorpn/checklist-chicureo/2bf2dfa67273185f313d15f66bc958bb4b47807f/icon-192.png" width="160" alt="Icono anterior de Gestark"> | <img src="https://raw.githubusercontent.com/nachorpn/checklist-chicureo/3f6740f184c5a620d1cb56a3ce2efc5881c99a6a/identidad/v72/gestark.svg" width="160" alt="Monograma GS con tres estrellas en el marco y visto bueno"> |

## Decisión

La versión instalada de referencia presentaba un GS blanco, un marco verde abierto, una marca de verificación y una franja inferior sobre jade. El bitmap publicado carecía de las tres estrellas indicadas en el encargo. Se conservó el visto bueno y se abrió el tramo superior para situar las tres estrellas en línea, a igual escala. Los tres acentos retoman la familia cromática del ecosistema. La biblioteca identificó estudios de GS con estrellas, pero no se pudieron recuperar sus píxeles. Los colores de esta entrega son una decisión de diseño y no una reconstrucción de valores históricos.

Se compararon configuraciones con la firma en la base, en un marco cerrado y en el tramo superior abierto. La posición superior permitió mantener la silueta inferior y despejar la zona de lectura. Se aumentó la separación óptica entre G y S, se coordinaron los cortes de las letras y se simplificó la superficie del fondo. La alineación de las estrellas sustituye el efecto de destellos dispersos. El dibujo plano y las versiones monocromáticas conservan los elementos esenciales.

## Uso e integración

| Contexto | Recurso activo y alcance |
|---|---|
| Cabecera | `identidad/v72/compacto.svg` en la aplicación, Móvil, Checklist, el acceso rápido y la portada clásica. El compacto refuerza el trazo a escala pequeña |
| Acceso y apertura | Maestro en la tarjeta de acceso general y variante plana `apertura.svg` en Inicio, Analytics y Móvil. Se conservan animación, duración y firma de NOVA ARKON |
| Instalación | En `manifest.webmanifest` se versionan las rutas de los PNG raíz de 192, 512 y adaptable de 512. El icono Apple es opaco de 180 px. Se mantienen ID, alcance, página de inicio, accesos directos y nombre |
| Navegador y avisos | ICO de 16, 32 y 48 px y PNG de 16 y 32 en las 17 páginas actualizadas. El trabajador de servicio usa el PNG general para la notificación y una silueta blanca transparente de 96 px para el distintivo |
| Identidades propias | Oficina conserva el icono del módulo, sus dos temas y su manifiesto. Sin sustituciones en Mis Viajes, Cierre, Moda Chic, Rendición ni NOVA. Los informes de Analytics conservan sus encabezados tipográficos. Las firmas horizontales son recursos para documentos, sin cambios en el generador de informes |
| Continuidad | Sufijo de caché `gs72a`. La instalación comprueba los recursos esenciales y las referencias nuevas de la aplicación e Inicio antes de la activación. No se limpiaron sesiones ni se desplegaron funciones o reglas |

## Comprobaciones

- [Navegadores](https://github.com/nachorpn/checklist-chicureo/actions/runs/50681052593), [permisos](https://github.com/nachorpn/checklist-chicureo/actions/runs/50681052610) y [funcionamiento sin conexión](https://github.com/nachorpn/checklist-chicureo/actions/runs/50681052632) sobre el mismo árbol que llegó a main. Chromium y WebKit comprobaron la decodificación del recurso de cabecera. Las regresiones emplearon datos simulados.
- `node scripts/test-gestark-identidad-v72.mjs` comprueba archivos vectoriales, manifiesto, dimensiones, transparencias, máscara e ICO. El radio máximo ocupado en el PNG adaptable fue 187,38 px frente a los 204,8 px disponibles.
- `node scripts/test-gestark-service-worker.mjs` incluye 34 controles. Entre ellos se comprueba la conservación de la versión anterior cuando falta un recurso crítico de marca.
- Maestro SVG de 1 845 bytes, sin imágenes incrustadas ni fuentes externas. Los cuatro PNG de instalación pasaron de 459 272 a 80 593 bytes en conjunto. Esta medición corresponde al peso de los archivos.

## Publicación y reversión

[GitHub Pages](https://github.com/nachorpn/checklist-chicureo/actions/runs/50681319543) y [regresión en main](https://github.com/nachorpn/checklist-chicureo/actions/runs/50681320899) terminaron correctamente. La comprobación posterior confirmó la marca de 40 px en la cabecera, la apertura de 84 px en Analytics y Móvil, el icono de 30 px en Móvil y el recurso específico V2 en Oficina. Se abrieron los PNG servidos de 192, 512, 512 adaptable, 180 y 16 px. El alcance local comprendió 31 ejecuciones de prueba y una revisión de 35 HTML y 316 referencias locales.

El sistema operativo puede conservar temporalmente un icono instalado con anterioridad. Queda pendiente observar el refresco en instalaciones físicas de iOS y Android, recibir una notificación en dispositivo y comprobar una muestra de impresión. No se enviaron avisos reales ni se escribieron registros operativos.

La rama [respaldo-identidad-gestark-v71b-20261220](https://github.com/nachorpn/checklist-chicureo/tree/respaldo-identidad-gestark-v71b-20261220) conserva la versión íntegra [2bf2dfa6](https://github.com/nachorpn/checklist-chicureo/commit/2bf2dfa67273185f313d15f66bc958bb4b47807f). Para revertir el diseño, aplicar la inversa del cambio `22276aa5` sobre una rama nueva, conservar la documentación histórica y resolver por separado los cambios posteriores. Usar un sufijo de caché nuevo, comprobar manifiesto, arranque, permisos y acceso sin conexión antes de publicar y confirmar los recursos servidos. No se necesita migrar datos.

La [guía de marca](marca-v72/Guia-de-marca.md) incluye la paleta, proporciones y firmas horizontales. La etapa previa de interfaz se conserva en [APARIENCIA.md](APARIENCIA.md).
