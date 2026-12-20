# Pruebas y evidencia

## Línea base y regresión

- Se contrastó el árbol Git de 298 archivos con la base 5f5e2828 y se compararon los objetos del candidato con las versiones probadas antes de promover. El candidato suma una prueba y cuatro archivos documentales.
- En local se ejecutaron 30 suites sin servicios externos. Pasaron 28 en la base y 30 tras los cambios. La segunda revisión volvió a dar 30 de 30 antes de la corrección residual y después de ella. Los dos fallos originales están registrados en G06.
- Inventario estático de 35 HTML con 209 referencias locales, 291 botones y 26 formularios declarados. Ninguna referencia analizada ausente ni ID repetido por página. Se comprobó sintaxis de 158 scripts en la base y 159 al cierre, además de JSON y manifiestos. El recuento de botones no indica que se hayan accionado todos.
- La base documental pasó 50647132031, 50647132079 y 50647132096. La primera ejecución ampliada [50647754449](https://github.com/nachorpn/checklist-chicureo/actions/runs/50647754449) detectó que la sesión sintética de Pagos carecía del estado visual de acceso. Se corrigió su preparación. B pasó 50648162825, 50648162832 y 50648162891.

## Evidencia del primer despliegue 99909452

| Grupo | Resultado y límites |
|---|---|
| T1 · [Regresión offline](https://github.com/nachorpn/checklist-chicureo/actions/runs/50648410424) y Node local | 77 comprobaciones locales en safety para C y 84 para D. Simulaciones de 805 registros en 400 + 400 + 5, alta tardía, cambio de versión, pérdida de sesión, lectura fallida, cola mixta, permisos, formatos CLP, límite de titular, rutas. Pruebas de formulario, sincronización, directorio, ventas, historial, viajes, Cobranza, perfiles, portal y rendición. La concurrencia de Pagos se simula con dobles de transacción. |
| T2 · Trabajador de servicio | 25 comprobaciones aisladas. Caché parcial, incompatibilidad de shell, caída 503, espera de red, almacenamiento denegado, exclusión de Firestore y de peticiones autenticadas, notificaciones simuladas. El caso de espera recuperó la copia antes de 10 s. Las 73 rutas estáticas distintas de precarga existen en el árbol. Se revisaron cinco manifiestos y las referencias nuevas. |
| T3 · [Chromium y WebKit](https://github.com/nachorpn/checklist-chicureo/actions/runs/50648410411) | Acceso, cinco botones, borrador, cancelar vaciado y permisos simulados a 320, 390, 768 y 1366 px en ambos motores. Altura mínima 420 px en esos casos. Analytics en siete combinaciones entre 320 y 1440 px y cierres de diálogo en tres. Expedientes sumó 288 comprobaciones de interacción y geometría en ocho combinaciones. Formularios y datos simulados. |
| T4 · [Emulador Firestore](https://github.com/nachorpn/checklist-chicureo/actions/runs/50648410378) | Perfil y permisos, practicante, Analytics, ventas retroactivas, operaciones y Cobranza sobre la copia V43. Casos permitidos y denegados. Sin ejecutar registros reales, notificaciones ni servicios del laboratorio. |
| T5 · Sitio oficial | Ver ESTADO.md para la versión y observaciones directas. La navegación pública no certifica acciones con cuenta ni el estado de instalaciones previas. |

## Criterio de seguimiento

Antes de un cambio posterior, comparar el commit activo con ESTADO.md. Si solo cambió documentación, conservar el último árbol funcional probado. Ante una discrepancia de versión, comprobar primero publicación, referencia del script y caché. No limpiar almacenamiento local con cobros pendientes. Si se confirma una regresión, evaluar la reversión del conjunto funcional en un nuevo commit y repetir T1 a T5. No restaurar datos ni cambiar permisos como parte de una reversión web.

## Segunda revisión

360c pasó Pages y la prueba pública. Se reprodujo G08 con una confirmación demorada y una segunda cifra antes de que la lista se reconstruyera. D conserva el valor posterior y comprueba que la suma confirmada solo se procesa una vez. Añade pruebas de suspensión, cierre y rechazo de sesión. 84 verificaciones en safety y 30/30 suites locales. CI aprobada en [50648941886](https://github.com/nachorpn/checklist-chicureo/actions/runs/50648941886) (offline), [50648941921](https://github.com/nachorpn/checklist-chicureo/actions/runs/50648941921) (reglas) y [50648941873](https://github.com/nachorpn/checklist-chicureo/actions/runs/50648941873) (navegador). Se conservan los límites de T1 a T5.

Prueba local adicional con las dos implementaciones de updateQueueView. Se llamaron 100 veces con el mismo estado y una vez con un cobro nuevo. La base invocó render 101 veces y D una sola vez, al cambiar los datos. No se midieron tiempos reales de dispositivo. También se comprobó por separado que el formulario de alta manual conserva cliente e importe siguientes cuando la escritura previa demora.
