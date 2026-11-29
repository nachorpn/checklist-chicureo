# Entorno HTTPS de pruebas

Esta rama deriva de refactor-estabilidad, versión 2026.11.28.43. No publicar en el sitio oficial ni conectar con el proyecto gestark-213f7.

- Firebase web desactivado hasta configurar un proyecto de pruebas independiente en Spark.
- Se retira de esta rama el workflow push y se vacía su clave pública. No reutilizar las credenciales ni suscripciones push de producción.
- firebase.json configura únicamente Hosting de archivos estáticos. Desplegar exclusivamente con el ID explícito del proyecto de pruebas, nunca gestark-213f7.
- No importar datos de clientes ni cuentas de producción; crear usuarios y registros ficticios. Las rutas externas a formularios, WhatsApp y otros servicios operativos no deben usarse para pruebas reales.
- Copiar las reglas revisadas al proyecto de pruebas mediante la consola, no publicarlas en este repositorio.
- Pendiente: crear proyecto, registrar app web, activar Authentication correo/contraseña, Firestore, perfiles authorized_users de prueba y configurar el proyecto independiente. El envío automático de notificaciones queda para una prueba separada con claves y credenciales propias.
- No se ha desplegado nada. La publicación HTTPS y las pruebas reales están pendientes.
