# Gestión Noah — piloto AGCH

Rama aislada de main. No desplegar sin pruebas y reglas V38 entregadas por separado. 
En Oficina, solo AGCH tiene una casilla en Comunicación para Sacar a reparto y Modificación de datos (flujo normal, gestión previamente validada). Se registra una omisión real con auditoría, manteniendo notified=false y mail sin cambios. El expediente queda Por cerrar. Oficina y Móvil reconocen el nuevo estado y permiten verificación posterior; no se automatiza ni se afirma ningún estado de seguimiento. Se conserva la obligación de comprobar el resultado antes de finalizar.
La acción Se anuló se oculta a AGCH en este módulo; las reglas V38 también deben impedir la actualización de la cola desde esa cuenta. Otras cuentas conservan las acciones. Una cuenta compartida no permite demostrar si la usó Noah o un humano.
Publicar reglas primero solo en Lab; probar con expedientes ficticios, después desplegar ambos clientes juntos. No sustituir las reglas V37 de Mis viajes por una versión antigua.
Pruebas pendientes: AGCH con estado 1, otros usuarios, estado no elegible, recarga, lectura móvil, cierre con resultado, reversión de etapa, reapertura, rechazo de anulación, pruebas de regresión de viajes y gestiones.
