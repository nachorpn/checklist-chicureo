# Hallazgos y correcciones · 20 de diciembre de 2026

Se agruparon síntomas con una misma causa. Hay 13 hallazgos corregidos en [0a702a01](https://github.com/nachorpn/checklist-chicureo/commit/0a702a0175d4f3c509a2d1f0e319ad51e9bb807b) a partir de [99909452](https://github.com/nachorpn/checklist-chicureo/commit/99909452209a44d75d0c90563589a0814d3b7836). El estado de publicación común figura en ESTADO.md. Las pruebas y sus límites están en PRUEBAS.md. Una calificación alta indica riesgo directo para un importe o registro. No se confirmó pérdida histórica ni acceso indebido.

| Categoría principal | Crítica | Alta | Media | Baja | Total |
|---|---:|---:|---:|---:|---:|
| Integridad de pagos y entregas | 0 | 4 | 1 | 0 | 5 |
| Sesión y permisos | 0 | 0 | 2 | 0 | 2 |
| Acceso, navegación y formularios | 0 | 0 | 3 | 0 | 3 |
| Resiliencia PWA | 0 | 0 | 2 | 0 | 2 |
| Pruebas y mantenimiento | 0 | 0 | 0 | 1 | 1 |
| **Total** | **0** | **4** | **8** | **1** | **13** |

| ID | Nivel | Evidencia y causa en la base | Cambio y efecto | Referencia y verificación |
|---|---|---|---|---|
| G01 | Alta | Vaciar consultaba de nuevo la colección tras la confirmación. Podía abarcar altas posteriores. | Fijar la lista al abrir, contar, aclarar alcance entre dispositivos y comprobar antes de retirar. Cada lote de hasta 400 es atómico. Si el siguiente falla se informa el avance confirmado. | P · A · T1, T3 |
| G02 | Alta | Edición, cambio de estado y eliminación individual operaban sin contrastar la versión vista. | Comparar campos y marcas de creación y edición con precisión de nanosegundos dentro de la transacción. Rechazar ausentes y cambios concurrentes. | P · A · T1 |
| G03 | Alta | Una O.F. existente bastaba para retirar el pendiente local, aunque el cobro fuera distinto. | Contrastar origen, referencia, O.F., titular y monto. Retirar solo la entrada coincidente. Preservar efectivo y entradas ajenas. Espaciar reintentos tras fallos. | P · A · T1 |
| G04 | Media | Controles de edición y borrado consultaban la identidad de Auth en vez del perfil con restricciones. También se abría la sincronización sin permiso de crear. | Usar membresía y permisos por acción, comprobar antes de escribir y ocultar acciones improcedentes. Firestore conserva la autoridad. | P, S · A y C · T1, T3, T4 |
| G05 | Media | Con arranque lento faltaba salida en algunas etapas y el acceso podía quedar recortado en poca altura. | Avisos manuales entre 15 y 18 s según etapa, desplazamiento en pantallas bajas, menú con espacio reservado, protección de doble envío en Gestiones. Ocultar aviso al recuperarse. | S, G · A y B · T3, T5 |
| G06 | Baja | Dos pruebas fallaban por asumir el final anterior del nombre de caché y el manifiesto V1. | Conservar comprobaciones de recursos históricos y verificar identidad V2 y versión de movimiento sin exigir que sean el último sufijo. | Q · A · T1 |
| G07 | Media | Una red sin respuesta impedía usar la copia instalada en navegación ordinaria. | Para recursos estáticos con copia, recurrir a ella a los 6,5 s o ante 5xx en la ruta normal. Conservar la política de actualización explícita. | W · A · T2 |
| G08 | Media | El repintado por cambios de lista descartaba la suma en curso. Una confirmación tardía podía limpiar otra entrada. | Conservar valor y foco por ID y cliente, limpiar solo si el contenido coincide con lo enviado y omitir repintado de cola idéntica. Sin persistir borradores nuevos. | P · A, C y D · T1 y T3 |
| G09 | Media | pagehide cancelaba el observador de perfil incluso si la página iba a restaurarse desde memoria. | Mantenerlo durante la suspensión, cancelarlo al salir y cerrar la sesión local ante rechazo de autorización del observador. | S · A · simulación del ciclo de vida en T1 y T4 para reglas. Restauración nativa pendiente |
| G10 | Media | El decodificador de rutas podía lanzar una excepción por un fragmento incompleto. | Volver a Inicio con rutas inválidas, aceptar solo claves propias y mantener rutas válidas. | S · B · T1 |
| G11 | Media | Si el navegador denegaba abrir la caché, el trabajador podía abortar con conexión disponible. | Continuar por red directa cuando falla la apertura. | W · B · T2 |
| G12 | Alta | Ambos formularios quitaban todos los puntos y símbolos. Por ejemplo, 12.5 se convertía en 125. | Aceptar pesos positivos hasta 999.999.999 sin separadores o con miles válidos. Rechazar formatos ambiguos y evitar cortar importes ordinarios con símbolo de moneda. | E, P · C · T1 |
| G13 | Media | El titular podía exceder el máximo de 80 admitido por el destino. El aviso de pendiente desaparecía. | Validar largo normalizado antes de confirmar sin recortar la identidad, mostrar el límite y contar pendientes válidos de la cola local fuera de la exportación. | E, P · C · T1, T3 |

### Claves de trazabilidad

- A corresponde a [b49f81b7](https://github.com/nachorpn/checklist-chicureo/commit/b49f81b76867ed47ae14a59e4096ff399ba76028), B a [0396036d](https://github.com/nachorpn/checklist-chicureo/commit/0396036dd3ea6f8568e06713bc229539fe9b4de6) y C a 99909452. C se promovió como bloque. D ([0a702a01](https://github.com/nachorpn/checklist-chicureo/commit/0a702a0175d4f3c509a2d1f0e319ad51e9bb807b)) completa G08 ante una confirmación tardía sin repintado.
- P abarca notas-transferencias.js y notas-transferencias.html. E abarca entregas-contingentes.js y entregas-contingentes.html.
- S incluye gestark-app.html, gestark-inicio.html y gestark-auth.js. G incluye gestark-gestiones/{movil.html,oficina.html,sync-v16-noah.js}. W corresponde a gestark-sw.js.
- Q comprende scripts/test-gestark-{nova-v64,oficina-icon,oficina-motion-v66}.mjs. La cobertura adicional figura en scripts/test-gestark-{safety,service-worker,access-browser,dialog-close-browser}.mjs.
- La protección contra conflictos depende del cliente actualizado. Otras pestañas antiguas pueden seguir usando la lógica previa. El servidor sigue aplicando las reglas existentes. Ninguna prueba implicó vaciar una lista real.
