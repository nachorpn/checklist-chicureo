# Gestark Test — entorno aislado
Base candidata: 37d2bf88433e7bf4400fe858ed3e1681eac47b35.
Estado: NO desplegado. Firebase desactivado deliberadamente.
- Crear proyecto Firebase separado (plan Spark, sin facturación).
- Activar Authentication email/password y Cloud Firestore; configurar reglas V33 y usuarios ficticios únicamente, incluyendo authorized_users según roles. Nunca copiar registros reales.
- Usar dominio HTTPS propio del ambiente de prueba (por ejemplo el Firebase Hosting del proyecto de prueba). No alojar en subruta del mismo origen de producción: comparten localStorage y Auth.
- Antes de publicar, revisar URLs externas, credenciales de prueba, configuración y projectId de cada módulo; bloquear cualquier referencia de producción. Configuración central debe habilitarse únicamente en el origen de prueba aprobado y con projectId distinto de gestark-213f7.
- Web Push real y sus workflows desactivados. Las pruebas offline siguen disponibles. No enviar WhatsApp, correos, Topdesk ni otros efectos externos a destinatarios reales.
- No fusionar esta rama de entorno con main: contiene bloqueos intencionales.
