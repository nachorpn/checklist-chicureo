# Gestark Analytics · Proyecciones

## Flujo y privacidad

El trabajo de GitHub Actions gestark-economia consulta una vez al día a las 11:37 UTC. La tarea de consulta tiene permisos de lectura y usa los secretos BCCH_API_TOKEN, FRED_API_KEY y COMTRADE_API_KEY solo en el paso de consulta. No imprime excepciones, URL, tokens ni respuestas de API. Un trabajo separado publica únicamente variaciones económicas agregadas en la rama indicadores-publicos. No recibe credenciales de los proveedores. No se conecta a Firebase.

El acceso a Analytics sigue limitado por la sesión y las reglas existentes. La app consulta el JSON público sin cookies ni referente. Usa las ventas ya leídas por Analytics y entrena un modelo pequeño en un Worker local al consultar la proyección o preparar el informe de emergencia. La sesión no transmite cifras, metas ni información de usuarios al repositorio ni a los proveedores. No hay una cuenta administrativa de datos en GitHub ni una base de entrenamiento pública. Si el Worker falla o no termina en cuatro segundos, queda el método de referencia. Los activos de Analytics tienen URL versionada. Inicio y Lite no descargan el motor nuevo para hacer cálculos.

## Variables

Se usa variación interanual de meses terminados. El IPC empalmado, Imacec original, dólar observado y Brent se expresan en porcentaje. La desocupación nacional y la TPM se expresan como diferencia en puntos porcentuales. TPM y dólar se promedian sobre observaciones diarias válidas. Comtrade mide importaciones chilenas desde China en USD y un subconjunto de vestuario (HS 61 y 62), no paquetes entregados en la sucursal. La variación del IPC se calcula sobre el índice disponible y puede diferir del dato oficial redondeado.

- [Banco Central de Chile, BDE](https://si3.bcentral.cl/estadisticas/Principal1/Web_Services/documentacion.html), series especificadas en scripts/gestark_economia.py.
- [U.S. Energy Information Administration vía FRED, MCOILBRENTEU](https://fred.stlouisfed.org/series/MCOILBRENTEU).
- [Naciones Unidas, UN Comtrade](https://comtrade.un.org/es/api-docs), importador 152 y socio 156.

Se conserva la fecha de cada consulta en hora de Santiago. Se excluyen capturas con más de siete días, períodos de referencia de más de tres meses (seis en comercio), datos futuros y valores inválidos. No se reconstruye el pasado con estadísticas revisadas de hoy. La función económica requiere doce cierres previos con las ocho variables para aprender los errores del método de referencia por regresión ridge. El ajuste se acota a ±15 %. Se necesitan otros doce cortes comparables para selección y evaluación. Hasta entonces los indicadores se muestran como contexto.

## Prueba de cierre

Se comprueba el desglose diario de cada cierre histórico desde 2024 contra el calendario de lunes a sábado, sin domingos ni festivos nacionales. Se descartan los meses sin cierre o con diferencias, duplicados, faltantes o totales discrepantes. Para períodos desde noviembre de 2026 se usa el calendario revisado de Analytics, sin extrapolar fuera de cobertura. Los cierres históricos no reconstruyen las correcciones comerciales que pudieran haberse realizado después del día de registro.

Se simula un corte por mes con la proporción de jornadas transcurridas de hoy. Se entrenan los candidatos a partir de 60 jornadas previas. El referente reproduce la ventana original de 90 jornadas. La regresión regularizada da más peso a jornadas recientes (semivida de 75 registros) y estima calendario, día de semana, estacionalidad anual, quincena y período prenavideño. Se compara la estimación directa con OF por valor medio ponderado de las últimas 50 jornadas y con suavizado exponencial por día de semana.

Los seis meses anteriores al bloque de prueba eligen el candidato de menor suma de WAPE de ventas y OF. Se reserva el bloque de seis cierres más recientes para comprobar si mejora. Para activarlo debe ganar al referente en selección y en al menos cuatro meses de prueba por error absoluto de venta, reducir al menos 5 % relativo su WAPE de ventas sin aumentar el de OF ni la raíz del error cuadrático medio de ventas. El criterio es una regla operativa conservadora, no una prueba de significancia. Se recalcula al consultar. Una pérdida de evidencia devuelve el cálculo al método habitual.

Los escenarios P10, P50 y P90 remuestrean con reemplazo 10.000 pares de errores relativos del método seleccionado a igual avance, con semilla reproducible y piso en lo ya vendido y registrado. Se requieren al menos doce pares. Son percentiles marginales ilustrativos, sin probabilidad calibrada de cumplir la meta. Más simulaciones no sustituyen más cierres. Green Box sigue como meta comercial, Starken como referencia.

## Operación

Ejecutar python3 scripts/test_gestark_economia.py y node scripts/test-gestark-analytics.mjs. La suite de navegador prueba Chromium y WebKit con información sintética. Si falta una fuente, revisar el último trabajo Indicadores económicos. Para detener la recolección se puede deshabilitar ese flujo de Actions. Para restaurar la interfaz, recuperar gestark-analytics.html, gestark-analytics.css y gestark-analytics.js de respaldo-analytics-20261226-930dffc, asignando una revisión de caché nueva. No se precisan cambios en Firestore.
