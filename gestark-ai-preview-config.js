/* Gestark AI: configuración pública para diagnóstico temporal.
 * Conexión autorizada sólo en el origen exacto del canal temporal.
 * No reutilizar este archivo en producción.
 */
window.GestarkFirebaseConfig = Object.freeze({
 enabled: window.location.origin === "https://gestark-lab--ai-appcheck-v09-8z7a3dms.web.app",
 apiKey: "AIzaSyCrWk4qRx1E_RxoRTENuc5iFOJSnV24v_c",
 authDomain: "gestark-lab.firebaseapp.com",
 projectId: "gestark-lab",
 storageBucket: "gestark-lab.firebasestorage.app",
 messagingSenderId: "872760926246",
 appId: "1:872760926246:web:9f524ef69712da1d59c6e7"
});
