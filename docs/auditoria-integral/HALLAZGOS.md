# Hallazgos en validación

- G01 · Alta · Pagos. La confirmación de vaciado puede abarcar cambios posteriores. Limitarla al conjunto revisado y comprobar la versión en transacción.
- G02 · Alta · Pagos. Verificar en servidor los cambios concurrentes antes de editar o eliminar registros.
- G03 · Alta · Contingencias. Conservar pendientes cuando la confirmación del mismo identificador difiere del cobro local.
- G04 · Media · Pagos. Alinear la interfaz con los permisos del perfil.
- G05 · Media · Inicio y Gestiones. Dar salida a una espera prolongada de conexión.
- G06 · Baja · QA. Actualizar comprobaciones históricas de NOVA e icono.
 
Estado común en este corte inicial, pendientes de corrección y despliegue.

Segundo corte. G01–G06 implementados en el candidato. G07 · Media · PWA. Una respuesta de red sin fin bloqueaba el uso del shell ya instalado. Se limita la espera con copia estática y se conserva la comprobación de identidad por servidor. G08 · Media · Pagos. Los cambios de foco y de datos descartaban el campo Sumar monto. Se conserva el borrador del mismo cliente y se evitan repintados innecesarios. G09 · Media · Sesión. La restauración por BFCache perdía el observador de perfil. Se mantiene en suspensión y se cancela al destruir la página. Todos pendientes de CI y publicación.

G10 · Media · Navegación. Un fragmento mal codificado interrumpía el inicio. Se comprueba el nombre de ruta y se vuelve a Inicio si es inválido. G11 · Media · Caché. Una excepción al abrir CacheStorage interrumpía la navegación con red disponible. Se permite continuar por red. Ambos con regresión aislada.

G12 · Alta · CLP. Se eliminaban separadores sin validar agrupación. Ambas entradas ahora exigen pesos enteros con agrupación válida. G13 · Media · Entregas y Pagos. El máximo de caracteres del titular excedía el permitido por el destino. Validación antes de guardar y aviso de sincronización pendiente. Se protege también el borrador siguiente de G08. En validación.
