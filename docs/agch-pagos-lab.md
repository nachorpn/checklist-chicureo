# Pagos · piloto de revisión individual · 2 de enero de 2027

Rama de laboratorio independiente de Postventa, basada en e893d3388cde099747d696539bf4238747d3d3b6. Solo revisión y portapapeles. No habilitar retiros desde este piloto.

## Validación

Desde Inicio pulsar Pagos y buscar Revisar para Excel. El módulo se carga solo para el perfil AGCH/user activo y autorizado, vinculado a su cuenta y proyecto mediante resumen SHA-256. Se reutilizan el perfil confirmado por el servidor y la lista de Transferencias. No se cambia la autorización en Firebase. La lista y las herramientas generales originales permanecen fuera del panel, sin aplicarles estos filtros.

1. Elegir fecha de negocio según B y estado explícito. Buscar cliente. El filtro de nombre admite coincidencias parciales pero nunca elige el registro automáticamente. Si hay dudas, detenerse.
2. Elegir un movimiento individual. Verificar fecha, hora de registro de Santiago, cliente, componentes, total y estado. Dos importes iguales se mantienen separados. No se suman filas. Los componentes provienen de partsOf y deben cuadrar con la cantidad guardada. Los registros antiguos sin desglose muestran su total como único componente.
3. Pulsar Verificar en servidor. Se realizan dos lecturas puntuales, perfil y movimiento. No se añaden escuchas periódicas. Se comprueba la versión de campos y marcas de tiempo con samePayment. Una selección que desaparece o cambia se invalida. Si hay cola de transferencias, desconexión, cambio de pestaña o vencimiento de 15 segundos, volver a verificar. El control es una comprobación puntual, no un bloqueo transaccional de Excel. Una modificación concurrente aún no entregada al dispositivo puede ocurrir entre la verificación y la copia.
4. Copiar I/J/K entrega una línea con cliente, monto numérico entero y estado guardado si/no, sin cabecera ni códigos. La fecha no viaja en el texto. Verificar B en la fila de destino. No usar el portapapeles compartido para datos reales durante la prueba. Solo se permite una copia por verificación. Nueva selección permite repetir, sin deducir que se pegó o guardó.

## Límite de integridad

EXCEL_ADVANCED sigue en false. No se modificaron libro, campos, fórmulas, operaciones anteriores, permisos, Cobranza ni horarios. El protocolo existente de retiro exige una fórmula con identificadores de componentes. La copia corriente sin códigos no la produce. Una coincidencia de fecha, cliente, monto y estado no demuestra qué movimiento se guardó. El panel no incluye retiro, no usa Vaciar, no marca pagos y no llama a commitReviewed. La eliminación manual preexistente no queda protegida por este piloto. Para completar el flujo falta una lectura legítima del libro persistido y una forma inequívoca de vincular el movimiento y la fila sin alterar la planilla, seguida de una validación de concurrencia y retiro individual. Si hay ambigüedad se debe conservar el registro. No se acreditó ahorro total.

## Evidencia de laboratorio

Proyecto local demo-inbox con reglas V45, Auth y Firestore sobre loopback. Gestark cargó su contenedor, service worker, pestaña Pagos e iframe nativos en Chromium 390×850. SDK web local 11.10.0 en vez del 12.11.0 remoto. Se sustituye la configuración por la del emulador, el vínculo por una cuenta sintética y usuarios.js por una respuesta vacía. No se abre Excel ni se usan credenciales reales.

32 registros sintéticos. Cuatro perfiles excluidos, entre ellos un homónimo y otro administrador. Pruebas de fechas, estados, dos importes idénticos, suma 1000 + 2000, lectura del portapapeles, selección tras edición ajena, invalidación tras editar el seleccionado, desconexión y reconexión, rechazo de nombre que comienza con signo de fórmula y bloqueo tras retirar acceso sintético. Al final permanecen 32 documentos. Carga observada 492 ms desde sesión preparada. Cuatro ciclos desde filtros hasta verificar portapapeles 159, 144, 125 y 140 ms, mediana 142 ms y seis interacciones. Sin comparación equivalente con el exportador general, que opera sobre todos los registros. El recurso adicional pesa 5896 bytes sin comprimir. No hay medición de facturación.

En checkout desechable con Node 24, Playwright 1.62.1, firebase 11.10.0, firebase-admin 13.10.0 y firebase-tools 14.27.0 instalados localmente para pruebas, Chromium, Java y Firestore emulator 1.19.8. Puertos libres 8189 y 9198.

```sh
git worktree add --detach ../pagos-base e893d3388cde099747d696539bf4238747d3d3b6
export AGCH_BASE=../pagos-base CHROMIUM=/ruta/al/chromium FIRESTORE_JAR=/ruta/al/emulador.jar
bash scripts/payments-loopback.sh
```

Sin publicación. Si Noah valida la revisión individual, integrar solo los tres archivos de interfaz en una entrega separada. Para revertir, restaurar notas-transferencias.html y notas-transferencias.js de la base, retirar agch-payments.js y recargar en línea. Verificar el recurso anterior tr45-reserva2 y que el panel desaparezca. La reversión de este piloto no se ensayó en dispositivos físicos.
