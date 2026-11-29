/* Piloto retirado: no autenticar con sesiones, contraseñas ni perfiles locales. */
(()=>{'use strict';const next=new URL('./gestark-app.html',location.href);if(window.top===window)location.replace(next.href);else window.top.location.replace(next.href);})();
