# Gestark V65.1 · Intelligent Motion / Inicio — 2026-12-12

Aprobación expresa del usuario: implementar en producción el prototipo de Inicio. Base main d2d2e1095164db6d0d7d40a4d057d368615833e2 (V64.1).

## Alcance
- Mantiene las tarjetas, colores, iconos, rutas, firma Nova Arkon, NOVA V64 y Microzoom. No cambia Oficina ni Gestiones Móvil; sus referencias V64 permanecen disponibles.
- Encendido de contornos de las tarjetas visibles y autorizadas durante tres segundos como máximo, dos pulsos suaves de opacidad, color derivado del diseño existente. Una vez por apertura del contenedor autenticado; no se repite por volver a Inicio, por refrescar cifras ni por cambiar de menú. Se cancela al navegar, ocultar documento, abrir formulario o activar movimiento reducido.
- Presión 97,3%, inclinación máxima 1,5° y recuperación 240 ms. Eventos de puntero pasivos; no bloquean clics, scroll, navegación ni procedimientos. Cancela al arrastrar, perder foco o cancelar puntero. Teclado compatible. Equipos de hasta 3 GB/4 núcleos omiten inclinación y reacción de NOVA.
- NOVA inclina la cabeza y orienta la mirada con variables CSS heredadas por su SVG; no altera la emoción/estado operativo ni añade mensajes repetitivos. La reacción al toque termina en 280 ms.
- Atención: un único marcador localizado de prioridad, basado en anulaciones confirmadas o modelo comercial V64 (registros faltantes o ritmo bajo). Dos pulsos lentos y luego estático; no es un aviso crítico ni un plazo oficial. NOVA explica las anulaciones pendientes y mantiene prioridad de desconexión. No se anima por volver a Inicio.
- Cambios confirmados de montos/conteos: énfasis de 320 ms, sin interpolar cifras ficticias; solo si no hay señal prioritaria ni encendido. Venta guardada: señal verde breve al cerrar el diálogo cuando visible, deduplicada por fecha/revisión, derivada de la transacción existente.
- No se añade evaluación de criticidad de Gestiones en Inicio ni recordatorio de venta del día sin información de horario validada. No se modifican registros, reglas, permisos ni Firebase. Se reutilizan los estados existentes, no se añaden dependencias, peticiones de IA, consultas o intervalos de red. Sin persistencia de datos por el motor.
- Estilos y eventos limitados a #gs37-home. Preferencia de movimiento reducido, sesiones, visibilidad y navegación respetadas. Recurso de movimiento opcional en caché, nueva versión del módulo operativo esencial; BUILD compartido permanece intacto.

## Comprobación
44 aserciones del motor V65 (modelos y DOM/temporizadores simulados), 22 aserciones de regresión V64, 16 aserciones de Microzoom, y sintaxis de anfitriones/JS aprobadas en ejecución aislada. Prueba de service worker actualizada con la nueva dependencia esencial y recurso opcional; no ejecutada en Node en esta sesión. No se realizó una prueba de navegador físico, sesión real, ni despliegue Lab. No confundir commit en main con publicación efectiva de Pages. Verificar iOS/Safari, Android de baja gama, escritorio, interacción/scroll/diálogos, permisos, carga offline y tiempo de encendido.

Reversión: restaurar los archivos modificados desde la base mediante un commit nuevo, sin force push ni cambios de datos; cambiar sufijo de caché de forma coherente. No desplegar ningún cambio de reglas.
