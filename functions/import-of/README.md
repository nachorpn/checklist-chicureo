# Etapa 1 · laboratorio aislado, no publicar

Revisión sobre 4628eb76ec6ddd7b6205ba8b6b75d749a12f479b. No se conectó a proyectos reales. Los únicos datos y cuentas de este ensayo son sintéticos. No hay despliegue configurado. No usar las páginas de la rama contra el proyecto de la aplicación.

## Repetición
Desde la raíz de un checkout limpio en máquina desechable, con Node 22/24, Java 21, Chromium y Playwright 1.62.1 instalados. Se probó Node 24.24.0; la función declara Node 22. Utilizar terminales que compartan localhost. Puertos 8189, 9198, 5018 libres. No ejecutar sobre un emulador compartido: la prueba diferencial sustituye temporalmente las reglas del proyecto demo y recrea las cuentas y casos ficticios.

    npm ci --prefix functions/import-of --ignore-scripts
    npm ci --prefix demo --ignore-scripts
    bash demo/stage.sh

stage genera el candidato desde rules/gestark-v45.txt sin editar el original. Prepara copias de modelo y plan, inicia Auth y Firestore demo-gestark y usa HOME desechable. Para el ensayo se precargó cloud-firestore-emulator-v1.19.8.jar en demo/home/.cache/firebase/emulators, comprobando SHA256 con el manifiesto de firebase-tools 14.27.0. La CLI puede descargarlo si falta. Esperar a que estén listos. En segunda terminal:

    export CHROMIUM=/ruta/al/chromium
    node scripts/gestark-preparacion-of.test.cjs
    node scripts/import-lab.cjs
    cd demo
    node off.cjs
    node verify.cjs
    node bench.cjs

Cerrar emuladores al acabar. No versionar logs ni directorios generados. No se necesita login. El cliente Functions usa connectFunctionsEmulator en 127.0.0.1:5018. La CLI Functions no pudo abrir su socket Unix (EPERM). local.cjs monta el controlador real onCall en Express local, SDK Auth y Firestore emulados. Esto prueba el protocolo, validación del token de emulador y transacción, no el plano de control Cloud Run, App Check, IAM, SDK CDN, red ni tokens reales. La prueba de navegador usa el editor real con transporte sustituido y ciclo de sincronización simulado. El benchmark conecta ese transporte con el SDK local. No ejecutar local.cjs fuera del entorno desechable.

## Controles y resultados
- Un único export gestarkImportDraft. GESTARK_IMPORT_LAB en cliente e IMPORT_ENABLED en servicio desactivados por defecto. off.cjs comprueba rechazo sin flag. Sin tareas programadas. Probar el apagado en una sesión nueva; una solicitud ya iniciada podría completar. No es un interruptor instantáneo de infraestructura.
- Verificación de 7 contextos: AGCH/user, CIBC/admin, otro admin, trabajador, practicante, alias AGCH con UID distinto y anónimo. Todos rechazados al leer, listar, crear, editar o borrar auditoría directamente. También se bloqueó escribir la política. Solo los dos UID explícitos, distintos, activos y con permiso de Gestiones accedieron a la función. Se ensayó cuenta inactiva, perfil practicante, rol cambiado, módulo denegado, cuenta Auth deshabilitada y token revocado. El backend consulta el usuario en cada petición autorizable y comprueba auth_time. La revocación no garantiza anular una transacción ya en curso.
- OF y caso cruzados, revisión manipulada, cambio tras revisión y petición de publicación rechazados. La autorización es por perfil y Gestiones, sin asignación de expedientes por persona. No se inventó una ACL de casos.
- Dos solicitudes distintas en paralelo sobre la misma revisión: una aceptada y otra rechazada. Un solo commit atómico con dos escrituras, no una sola escritura facturable. Colisión intencional en creación de auditoría: sin avance del caso. Reintento tras quitar el obstáculo y repetición del mismo requestId y revisión: un único evento, respuesta replayed. La repetición exacta se reconoce mientras sea la última revisión. Una pestaña recargada relee el borrador, no reenvía automáticamente. No se simularon cortes reales de red.
- Relectura desde el servidor con un segundo cliente y normalización cleanCase en navegador. CIBC conserva borrador y ceros. La alteración sintética del comprobante por el instalador del laboratorio bloqueó una importación posterior.
- Matriz móvil 390 y escritorio 1100 por cuatro operaciones y dos operadores sintéticos; trabajador excluido. Limpieza, descarte, conflictos, edición manual y guardado de borrador normales. Sin confirmaciones operativas ni órdenes reales. Compatibilidad completa con todos los clientes históricos, papelera y las demás funciones no certificada.

## Integridad y límites
V45 permitió a un cliente trabajador añadir un evento ficticio PREPARACION_OF_V1 ajeno que el lector consideró listo. Solo se reprodujo en el emulador desechable. El candidato de demo/rules.cjs exige historial inicial vacío y conserva el prefijo completo del historial con como máximo una entrada nueva de autor coincidente. Las entradas V1 se reservan al UID de Noah activo AGCH/user en política protegida. IMPORT_OF_DRAFT_2 se reserva a servidor. CIBC no puede introducir V1 ni marcar listo con el importador. Reapertura y restauración mantienen sus condiciones originales. No reemplazar reglas de producción con el archivo demo.
V1 con actor CIBC o importId no autentica un borrador. El nuevo evento de servidor solo puede contener ready=false para el lector. La función contrasta el evento importado anterior con auditoría privada (caso, actor, OF y contenido exacto). El historial visible no constituye evidencia independiente. No se importa sobre preparaciones manuales anteriores: usar el editor habitual. La función no certifica la verdad de una fuente externa. Barrera pendiente: antes de adoptar hay que reconciliar entradas históricas V1, cualquier marca V2 preexistente y papelera. El lector histórico sigue pudiendo mostrar V1 antiguos suplantados con alias AGCH. Las reglas nuevas no los autentican retroactivamente. Bloquear el paso a producción hasta resolver estos registros y probar escrituras antiguas multievento, cambios de tipo, restauraciones, clientes antiguos y reintentos offline. Verificar que el catálogo y las reglas desplegadas coincidan con esta base.
No habilitar política si el servicio puede operar con roles excesivos. El Admin SDK omite reglas. Se necesita cuenta dedicada y revisión de permisos efectivos: lectura puntual de usuarios Auth (firebaseauth.users.get), lectura de perfiles, caso y prueba, creación de prueba y actualización de caso en transacción. Evitar Owner, Editor, acceso a credenciales, creación de usuarios, cambio de perfil y borrado. Verificar en entorno separado los permisos transaccionales adicionales mínimos. IAM Firestore no garantiza por sí solo separación por colección; si se exige aislamiento estricto de la identidad, usar servicio de escritura revisado o base separada. No se certificó IAM real.
Un sondeo por sesión elegible, sin invocación al revisar. Una llamada al guardar. Perfil, caso y eventualmente auditoría anterior (2–3 lecturas más reintentos); dos escrituras, más oyentes, Auth, cómputo, almacenamiento y logs. Una instancia máxima configurada, concurrencia 4, timeout 30 s. No es cuota absoluta. No se ha medido coste real ni garantizado coste cero tras publicación. Sin actividad remota Firebase por esta validación.

## Tiempos medidos
demo/timing.json conserva la primera variante con revisión remota; demo/local-timing.json la variante actual. 5 rondas alternando orden manual/importado, 4 casos. Oficina, Chromium local, milisegundos, desde datos sintéticos ya clasificados hasta lectura de control del borrador. Incluye construir y serializar bloque, pegarlo, revisar automáticamente campo y valor, guardar y releer. Manual usa una escritura por control, comprobación automática y transacción cliente de borrador. Importación usa callable. No incluye sondeo inicial, búsqueda, razonamiento de Noah, crear datos desde texto libre, validación humana, latencia real ni sincronización de producción. La primera variante ya no está habilitada.

|Caso|Manual mediana|Importación local mediana|
|---|---:|---:|
|Reemplazo|149|122|
|DLS|110|124|
|Redestinación|124|122|
|Devolución|112|122|

Suma inicial 2765 frente a 3258 ms. Suma final 2749 frente a 2543 ms, dominada por calentamiento manual. Excluyendo ronda 0, 1936 frente a 1966 ms. No atribuir ahorro neto. Repetir con Noah desde fuentes sintéticas en bruto, orden aleatorio, casos simples y multibulto, tiempo de revisión y corrección, error por campo y percentil 90. Comparar con atajos de entrada normal para casos breves. Recomendación: mantener desactivado hasta demostrar mejora sin más errores.

## Validación de Noah, UID y rollback
En la prueba interactiva usar solo datos inventados. Abrir navegador visible y pausar scripts/import-lab.cjs antes de fill. Seleccionar Importar datos junto al editor. Ejemplo para la primera ficha:

    {"of":"123456781","tipo":"Reemplazo de orden","revision":1,"DLS":{"of":"123456781","ref":"demo 1","fields":{"nombre":"Ejemplo","cantidad":"1","packages":[{"peso":"2","alto":"3"}],"documento":"00009"}}}

Campos como texto, kg y cm. Los identificadores no son números. No pegar remitentes, conversaciones o secretos. Comprobar procedencia, conflictos, Limpiar y Descartar. No usar Valor OF ni Documento de matriz como valor declarado o comprobante. En DLS usar changes con campo, actual y nuevo. Para las rutas usar origen y destino explícitos. Revisar siempre el sentido de la solicitud.

Para resolución posterior, un custodio ya autorizado de solo lectura verifica proyecto y base en consola. Consultar authorized_users por igualdad de username AGCH y CIBC por separado, con límite 2 por consulta. Exigir exactamente un resultado en cada una, ID de documento distinto, activo, roles user/admin respectivos, no practicante y sin denegación de Gestiones. En Authentication buscar por UID exacto sin exportar, verificar cuenta habilitada y correspondencia con el titular autorizado por Ignacio. Contrastar propietario con la referencia administrativa vigente. Ante ausencia, discrepancia o duplicado parar. Registrar únicamente resultado booleano de las comprobaciones fuera de la consola; no copiar UID a chat, repositorio o logs. Sin modificar datos, permisos ni solicitar credenciales. Una fase posterior y aprobada de configuración privada tendría que enlazar NOAH_UID, OWNER_UID y la política de solo servidor gestark_import_policy_v1/operators.noah. No se ejecutó.

Antes de cualquier autorización: inventario de funciones de solo lectura por proyecto, nombre y región, comparar código y cuenta de servicio; no duplicar si existe, no crear segundo endpoint. La rama no registra una función para despliegue. Validar primero reglas e interfaces compatibles en un entorno separado. Si hay regresión apagar flags cliente y servidor, detener accesos nuevos, conservar pruebas, lectores y reglas protectoras. Reabrir la sesión, verificar denegación y flujo manual. No volver a V45 sin análisis de la exposición ni borrar datos. Solo revertir el lector tras conciliar borradores. El ensayo de apagado verifica el flag del controlador, no un rollback real de infraestructura.
