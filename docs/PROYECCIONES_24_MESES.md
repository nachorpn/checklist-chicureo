# Planificación de Gestark Analytics

En Proyecciones, el selector Próximos 24 meses abre la planificación. También se admite el enlace gestark-analytics.html#futuro con la misma sesión y el mismo control de administrador. Cierre mensual mantiene su cálculo propio. La planificación se importa al abrir la vista. No se guardan escenarios, no se escriben datos en Firebase y no se envían montos a servicios externos.

## Horizonte y supuestos

La ventana comienza al mes siguiente de la fecha de Chile y termina 24 meses después del actual. Los años y trimestres muestran solo los meses incluidos y se rotulan los años parciales. Cada subtotal es la suma de las cifras mensuales redondeadas. La comparación cubre los mismos meses del año anterior. Se identifican el cierre estimado en curso, los meses proyectados y, de faltar un único cierre previo, la estimación a partir de los datos disponibles antes de ese mes. Si faltan más meses o no se puede estimar la base, se omite el porcentaje.

Solo se usan históricos cerrados, sin incidencias conocidas y con valores positivos por variable. Los importes mensuales sirven aun sin detalle diario. Cuando hay desglose se cotejan los totales y se excluyen fechas duplicadas. Se requieren al menos 12 meses de observaciones en los últimos 48 y un cierre en los cuatro meses previos. Las series de ventas y OF se evalúan por separado.

Se calcula la mediana de las diferencias interanuales en logaritmos de los últimos 18 meses, con un mínimo de cuatro pares. La pendiente anual está limitada en valor absoluto a log(1,4). Sin evidencia suficiente se usa pendiente cero. Se ajustan los niveles de cada mes a la fecha de corte con esa pendiente y se promedian en escala logarítmica con semivida de 24 meses. Si falta un mes del calendario, se usa la mediana de niveles ajustados. La tendencia futura se amortigua con factor mensual 0,94. La desviación logarítmica del pronóstico del mes en curso se acota a ±0,25, se pondera por la fracción de jornadas registradas y su efecto decae a la mitad cada cuatro meses. Es un ajuste de corto plazo y no genera un cierre contable.

Los escenarios representan hipótesis anuales sobre cantidad de OF y valor nominal por OF frente al central. Pesimista usa −5 % y −2 %, optimista +5 % y +2 %. Personalizado admite valores enteros entre −30 % y +30 %. Cada factor se eleva al número de meses futuros dividido por doce. La proyección de ventas aplica ambos factores. El escenario central no incorpora efectos causales de las variables económicas. El contexto económico procede del panel de cierre cuando hay una lectura disponible.

## Precisión y revisión

Cada ensayo retrospectivo proyecta un mes con cierres disponibles a 1, 3, 6, 12 o 24 meses de distancia, sin el ajuste provisional. La tabla omite cifras con menos de tres cortes por plazo. Se informa WAPE como la suma de errores absolutos dividida por la suma de resultados reales. No es una medición del error a dos años. Si hay ocho o más ensayos se muestra una banda orientativa. La semiamplitud logarítmica se obtiene del percentil 80 de errores logarítmicos absolutos, multiplicado por la raíz cuadrada de 1 + (h − 1) / 12 para el mes futuro h. La ampliación es una hipótesis prudencial, sin cobertura probabilística validada. Se suman los extremos por período.

Ejecutar node scripts/test-gestark-analytics.mjs. El flujo de navegador verifica los selectores, las variaciones, el detalle, las pantallas estrechas y el regreso a Cierre mensual. Para revertir la interfaz, restaurar el HTML, JS y CSS de Analytics desde respaldo-analytics-24m-4c5e8dd con una revisión nueva. Ningún dato de ventas o parámetro de autenticación necesita restauración.
