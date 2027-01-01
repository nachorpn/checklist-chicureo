# Gestiones compactas para AGCH · laboratorio 01/01/2027

Base e893d3388cde099747d696539bf4238747d3d3b6. Rama lab/agch-compact-20270101. Sin cambios de reglas, permisos, funciones, importador, automatizaciones o datos. Recomendación inicial: validar primero la bandeja y los lotes. Para pocas OF, mantener la preparación habitual si no se dispone de un CSV listo.

## Validación por Noah

1. En laboratorio sintético, entrar desde Gestiones en móvil y oficina. AGCH/user debe ver la barra después de cargar los expedientes. Verificar antes de publicación, mediante lectura autorizada del perfil y Auth, que existe un solo AGCH, activo, sin restricciones y vinculado a la cuenta esperada. Si hay homónimos, detener. La personalización usa el actor de la sesión validada por Gestiones. No es un control de servidor por UID ni concede facultades. Comprobar ausencia en CIBC, personal, practicantes y al cambiar sesión.
2. Pulsar Pendientes de Noah o Alt+N fuera de campos. Es el seguimiento existente de reemplazos emitidos, DLS modificado y rutas confirmadas. Los demás filtros siguen vigentes. Repetir para salir. La barra reduce espacio entre filas y elimina la transición del panel.
3. Probar «OF / lote» o Alt+B. Pegar 001234561,001234563,001234564. Hasta 200 OF originales de nueve dígitos. No cambiar ceros. Comprobar no encontradas y casos múltiples. Orden de bandeja. Enter enfoca el primer resultado, otro Enter abre, flechas o botones recorren. Para OF nueva de reemplazo usar búsqueda habitual sin =. Una búsqueda =001234561 permite Preparar OF o Alt+P solo si hay un caso visible apto. Confirmar siempre el número en el formulario.
4. Seleccionar solo matriz autorizada y vigente. Se admite CSV/TSV UTF-8, delimitador coma, punto y coma o tabulador, encabezados exactos y únicos, OF válida en cada fila, hasta 48 MiB y 300.000 registros contando cabecera. Excel requiere exportación previa. Ejemplo sintético:

```csv
OF;Tipo Pago;Tipo Entrega;Valor OF;Kgs Totales
001234561;Pagado;Agencia;9999;8
```

5. En un reemplazo debe proponer solo pago y entrega en este ejemplo. Revisar OF, emisión si existe, registro, valores y fuente vigente. Desmarcar lo no verificado o descartar. Tipo Servicio es opcional. Peso y dimensiones solo con Cantidad de bultos explícita igual a 1 y fila única vacía, verificar unidades. No usar Valor OF como declarado. No se toman identidad, teléfonos, dirección, agencia de destino ni documento desde la matriz. DLS solo propone destinatario explícito del expediente Topdesk y omite teléfono equivalente al remitente. Para redestinación y devolución verificar solicitud vigente. La lista de faltantes orienta, los campos siguen opcionales. Una coincidencia no prueba vigencia ni autenticidad.
6. Aplicar únicamente completa espacios vacíos. Duplicar OF en CSV, modificar datos manualmente, cambiar revisión, probar Descartar y Quitar. Guardar borrador sigue la ruta original con control de revisión. La procedencia es visual, no se añaden datos al historial. No publicar ni confirmar acciones operativas durante la prueba. La matriz queda en memoria de la pestaña con índice de OF y posiciones, no se sube ni se persiste. Se relee la fila al abrir. Quitar o caducidad a los 15 minutos elimina la fuente, no deshace valores ya aplicados. Volver a elegir el archivo ante cualquier cambio de versión. El CSV no es una conexión en vivo.

## Medición reproducible

Desde la raíz en checkout desechable, con Node 24, Playwright 1.62.1 y Chromium instalado. Usar un directorio de referencia limpio. Sin AGCH_BASE el comparador desactiva el recurso en la copia nueva.

```sh
git worktree add --detach ../agch-base e893d3388cde099747d696539bf4238747d3d3b6
node scripts/test-gestark-priority-registered.mjs
node scripts/gestark-preparacion-of.test.cjs
AGCH_BASE=../agch-base CHROMIUM=/ruta/al/chromium node scripts/agch-lab.cjs
```

Chromium automatizado, 120 expedientes inventados, 390×850 y 1200×850. Se cargan las páginas reales, estilos, navegación, modelo y preparación. Se sustituye autenticación, sincronización, flush y persistencia por estado de prueba. Scripts externos excluidos, red bloqueada. No prueba el arranque PWA, Firebase real, Safari, teclado Mac, un teléfono físico ni sincronización extremo a extremo. En móvil se accionaron controles visibles vía clic. Cuatro repeticiones, milisegundos, mediana. Un paso es un comando de interfaz, incluida una selección o llenado completo. No se cuentan aserciones, reinicio de filtros entre pruebas ni tiempo de lectura humana.

| Tarea | Interfaz | Pasos base → nueva | ms base → nueva |
|---|---|---:|---:|
| Filtrar y verificar el único pendiente | Móvil | 3 → 1 | 100 → 46 |
| Igual | Oficina | 1 → 1 | 18,5 → 8,5 |
| Buscar, abrir y verificar tres OF no consecutivas, volver | Móvil | 9 → 5 | 590,5 → 153,5 |
| Igual | Oficina | 9 → 6 | 386,5 → 81 |
| Buscar, abrir, completar pago y entrega, comprobar campos, guardar borrador y volver | Móvil | 7 → 5 | 189,5 → 173,5 |
| Igual | Oficina | 7 → 5 | 175 → 145,5 |

Datos brutos en orden filtro / lote / borrador, cada fila en ms.

```
movil base   102 103 90 98 | 665 598 583 441 | 255 188 190 189
movil nuevo  55 50 42 36   | 170 144 147 160 | 216 168 173 174
oficina base 22 29 15 8    | 525 371 402 210 | 175 175 124 175
oficina nueva 10 7 13 7    | 81 97 72 81     | 166 149 135 142
```

Borradores de cuatro OF distintas. Añadir una selección de archivo por sesión, 28 → 21 pasos en total. Primera carga de cuatro filas incluida. El comparador base busca la fila en memoria y llena dos campos. Se verifican pago, entrega y cuatro ausencias antes de guardar y los dos valores del borrador después. Cuatro borradores sumaron 822 → 731 ms en móvil y 649 → 592 ms en oficina. Indexar 50.000 filas sintéticas aparte tomó 482 y 451 ms, superior a esas diferencias. El resultado incluye esperas de animación y automatización. No incluye exportar, reunir OF, elegir en diálogo nativo, contrastar fuentes humanas, latencia real ni preparar casos completos con todos los campos. No demuestra ahorro operativo general. Cronometrar con Noah desde la fuente hasta la reapertura, alternando orden de las variantes en casos equivalentes, incluyendo errores, correcciones y costo del CSV. No habilitar la parte de matriz si no compensa.

Pasaron 46 comprobaciones de bandeja y las suites de preparación y rutas. El navegador verificó también cambio de sesión, ausencia de controles y carga en CIBC/admin, OP/user y AGCH/admin, duplicados, OF ausente, revisión obsoleta, correcciones, descarte, bulto único frente a múltiples, DLS, ruta y actualización de lista. Cuatro guardados simulados por recorrido. Sin solicitudes fetch/XHR en la prueba. El código no añade consultas, listeners Firebase, escrituras automáticas ni servicios. Un recurso estático adicional de 14.371 bytes sin comprimir para AGCH, más los cambios comunes mínimos. Persisten los costos habituales, sin medición de facturación. Si falla el recurso, sigue la interfaz original.

## Revisión de reglas independiente

V45 del repositorio, objeto Git 370bac1905aac38107e59a74bf618fb35f8179c2. Sin acceso autorizado de lectura a la versión activa en esta sesión. No se concluye que producción esté afectada.

```json
{
  "score": 2,
  "summary": "V45 de Gestiones valida acceso y estructura general pero permite registrar una preparación sintética de autoría falsa en el emulador.",
  "findings": [
    {"check":"Integridad de historial","severity":"major","issue":"validCase limita la lista a 100 eventos y noahChange protege omisiones concretas. La actualización ordinaria no garantiza autoría y prefijo inmutable del historial.","recommendation":"Validar creación, anexado y autor de eventos reservados con identidad de servidor. No confiar en texto, importId ni eventos históricos para dar privilegios."},
    {"check":"Disponibilidad de la candidata","severity":"major","issue":"La validación duplicada alcanza el límite de expresiones en dos omisiones y compromete el cierre dependiente.","recommendation":"Reutilizar noahAudit en la transición específica, probar todos los escritores y descartar la candidata original."}
  ]
}
```

Pruebas separadas sobre Auth y Firestore demo, emulador Firestore 1.19.8. Referencia de laboratorio independiente 7232627b3ea62b289417014788bb4f2562976d53. Ninguna regla de esa referencia se incorpora al frontend.

| Versión | Noah | Operaciones | Evento sintético V1 falso |
|---|---:|---|---|
| V45 | 15/15 | pasa | aceptado |
| Candidata anterior | 12/15 | pasa | rechazado |
| Variante temporal de laboratorio | 15/15 | pasa | rechazado |

Para reproducir en copia desechable de esa referencia, instalar las dependencias locales de demo y functions/import-of, ejecutar bash demo/stage.sh y desde demo ejecutar node verify.cjs con emuladores limpios. Para la variante, en copia temporal de candidate.rules, sustituir solo la llamada appendOnly(a,b) del update ordinario por la disyunción entre transición noahOmitted de ausente/falso a verdadero y esa misma llamada. Mantener obligatoria la condición noahChange posterior que exige noahAudit exacta en esa transición. Repetir verify.cjs apuntando a la variante en emuladores limpios. No usarla en producción. Las pruebas independientes también comprobaron aislamiento, carrera, reintento, revocación y rechazo de importId fabricado en la referencia.

Para cada versión, con dependencias firebase y @firebase/rules-unit-testing disponibles, FIRESTORE_EMULATOR_HOST apuntando exclusivamente a Firestore desechable en loopback, proyectos demo nuevos y vacíos entre versiones, ejecutar node scripts/test-gestark-operations-rules.mjs RUTA_REGLAS y una copia temporal de scripts/test-gestark-noah-rules.mjs en el mismo directorio sustituyendo rules/test-v38-noah.rules por RUTA_REGLAS. Operaciones incluye cierre, cola, Topdesk, anulaciones, ventas, metas, acumulado y conflictos. Ambas omisiones fallaron por 1.000 expresiones y el cierre dependía del primer caso. La variante evita repetir validaciones que ya hace noahAudit. No se probaron todos los escritores, creación con historial, migraciones, restauraciones ni todas las combinaciones de reapertura. Los eventos históricos siguen sin acreditación. La candidata depende además de una política específica del importador. No trasladarla íntegra.

Antes de un parche separado, con lectura legítima de Firebase Rules consultar release cloud.firestore y su ruleset referenciado, conservar versión exacta privada y comparar con V45. Si coincide el riesgo, reproducir primero en demo. Limitar el cambio a Gestiones, preservar historial anterior, impedir nuevas atribuciones reservadas desde perfiles no autorizados y validar la identidad de AGCH con el UID comprobado, sin política ni funciones del importador. Inventariar eventos legítimos y probar creación, múltiples eventos, restauración, reapertura, cierre, límites, perfiles, anulación y concurrencia. Revertir al ruleset previo si se rompe una operación, aislando la función afectada. Sin reescritura de registros.

## Publicación y reversión

Tras la revisión de Noah y comprobación de alcance, verificar diff sobre main vigente y unicidad de perfil, ensayar en Lab con PWA fría y caliente y validar tiempos reales. Publicar únicamente los cuatro archivos de gestark-gestiones por el mecanismo habitual de estáticos, primero scripts y luego HTML. Sin despliegue Firebase de funciones o reglas. Ante errores restaurar HTML y script de preparación de la versión anterior, retirar agch-compact.js y recargar desde red comprobando versiones de caché. Alternativamente revertir el commit completo en una rama limpia. No borrar datos ni tocar el importador.
