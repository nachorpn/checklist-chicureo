# V66.2 — Recorrido cromático afín (12-12-2026)

Base bba85722fe0dc8fb3671930e2e6b36fe5062993e. Tras prueba visual, el usuario solicita un recorrido más perceptible con un color afín. Cambio exclusivamente CSS de Oficina.

- Registrado: ámbar #b77912 y dorado #efb64b. Gestionado: azul #2563bb y celeste #38b5d0. Por cerrar / Solucionado: verde #168354 y turquesa #20b8c2.
- Contorno de 2 px uniforme para distintivos, recorrido de 3,6 segundos con tramo de contraste definido. El color principal se conserva y el acento solo aparece cuando existe verificación pendiente confirmada y la animación está habilitada. Verificada/finalizada mantiene borde fijo del estado.
- Sin cambios de scripts de negocio, modelo de confirmación, observadores, límite de dos animaciones, preferencias de movimiento reducido, consultas, Firebase, Móvil o iconos. Si no se soporta conic-gradient, se conserva borde sólido.
- 42 aserciones ejecutadas en entorno aislado; comparación confirma que el HTML fuera de estilos es idéntico. No se verificó visualmente en navegador físico ni publicación efectiva en Pages.
