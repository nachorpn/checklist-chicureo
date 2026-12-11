# Gestark Premium — laboratorio
Base oficial: 2f0d942ae039dddb18ae27c127db61e79c239b6e. Rama: optimizacion-segura-gestark-diseno-lab-20261210.
La rama conserva todos los módulos y su lógica; la preparación del Hosting inserta una hoja CSS únicamente visual en las pantallas y actualiza su caché. Configuración Firebase y Web Push de producción sustituidas por marcadores inactivos; al empaquetar se verifica la configuración pública exclusiva de Lab. Sin cambios en main, datos, reglas, Functions o Noah.

## Publicación
Desde Cloud Shell, clonar la rama y ejecutar bash scripts/desplegar-diseno-lab.sh. Publica exclusivamente en un canal temporal de gestark-lab; conserva Hosting Lab estable y otros experimentos. Los enlaces externos a Excel, Topdesk y WhatsApp siguen siendo los operativos: probar únicamente con datos ficticios y sin escribir ni enviar a servicios reales. El script falla si no se confirma la configuración propia de Lab.

## Validación pendiente
Reglas y permisos activos de Lab, cuentas Lab, Functions y Web Push de Lab, pruebas reales iOS/Android/escritorio y todas las funciones. No promover a producción sin aprobación. No se copian registros de producción ni se garantiza paridad de backend sin verificarlo.
