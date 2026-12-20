# Estado de Gestark · 20 de diciembre de 2026

La entrega vigente es [V71 · Mi jornada](APARIENCIA.md). Incluye los cambios de apariencia, pruebas, publicación verificada y reversión. El [informe de V70](EVOLUCION.md) conserva la etapa anterior.

## Corte histórico de la auditoría 360

Producción web en [GitHub Pages](https://nachorpn.github.io/checklist-chicureo/gestark-app.html). La última publicación funcional de la auditoría fue [0a702a01](https://github.com/nachorpn/checklist-chicureo/commit/0a702a0175d4f3c509a2d1f0e319ad51e9bb807b). Se completaron dos recorridos del alcance accesible y una corrección residual de G08. Trece hallazgos corregidos, sin regresiones conocidas en los escenarios probados. El siguiente commit de cierre es documental.

| Corte | Evidencia en main | Estado |
|---|---|---|
| Base [5f5e2828](https://github.com/nachorpn/checklist-chicureo/commit/5f5e28282dafd3d759522942bed6302612d00a5e) | Pages [50563590588](https://github.com/nachorpn/checklist-chicureo/actions/runs/50563590588) | Recuperación anterior a toda la auditoría |
| 360c [99909452](https://github.com/nachorpn/checklist-chicureo/commit/99909452209a44d75d0c90563589a0814d3b7836) | Pages [50648634020](https://github.com/nachorpn/checklist-chicureo/actions/runs/50648634020) y offline [50648635472](https://github.com/nachorpn/checklist-chicureo/actions/runs/50648635472) | Primer bloque publicado. Punto previo a D |
| 360d [0a702a01](https://github.com/nachorpn/checklist-chicureo/commit/0a702a0175d4f3c509a2d1f0e319ad51e9bb807b) | Pages [50649160804](https://github.com/nachorpn/checklist-chicureo/actions/runs/50649160804) y offline [50649162489](https://github.com/nachorpn/checklist-chicureo/actions/runs/50649162489) | Ajuste de confirmación tardía publicado |

El identificador global sigue en 2026.12.07.59 por compatibilidad. La revisión de caché termina en audit360d. En C se observaron en el sitio los formularios de acceso, el control de recuperación inactivo, el script 20261220a1 de Móvil y Oficina y la referencia 20261220c1 en Entregas y Pagos. En 320 × 420, Oficina permitió desplazar el botón de ingreso hasta dejarlo visible. En D se verificó la referencia 20261220d1 de Pagos y el acceso. La sesión protegida, la base de datos y la instalación en cada equipo no quedan certificadas por estas comprobaciones.

## Recuperación y siguiente acción

Para una regresión exclusiva de D, el punto anterior es 99909452. Para todo el bloque se dispone de 5f5e2828. Recuperar los archivos funcionales y pruebas correspondientes en un commit nuevo, conservando el historial y los registros de auditoría. Verificar la caché y repetir las validaciones antes de promover. No hay migración de datos ni reversión de reglas asociadas.

Queda por contrastar telemetría y facturación, configuración efectiva de IAM y App Check, ejecución de funciones y trabajos externos, permisos de enlaces de terceros, versiones de dependencias y casos de sesión en equipos físicos. No se verificaron todos los perfiles reales ni se probaron operaciones de escritura en producción. Conservar suspendidas las automatizaciones indicadas. No cambiar controles ni depurar registros a partir de una hipótesis.
