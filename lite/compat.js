// La prueba no inicia sesión ni consulta datos. Las rutas directas también se comprueban.
(function () {
  var ok = typeof window.structuredClone === 'function' &&
    'inert' in document.createElement('div') &&
    typeof document.createElement('dialog').showModal === 'function' &&
    window.isSecureContext && window.indexedDB && window.fetch;
  window.gestarkLiteReady = !!ok;
  if (!ok && /\/(oficina|notas-transferencias)\.html$/.test(location.pathname)) {
    location.replace(location.pathname.replace(/[^/]+$/, '') + '?modo=prueba');
  }
})();
