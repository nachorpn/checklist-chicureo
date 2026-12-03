/* Gestark Test: configuración web pública de gestark-lab.
 * Conexión autorizada sólo en los orígenes HTTPS de Hosting del laboratorio.
 * No reutilizar este archivo en producción.
 */
window.GestarkFirebaseConfig = Object.freeze({
 enabled: ["https://gestark-lab.web.app","https://gestark-lab.firebaseapp.com"].includes(window.location.origin),
 apiKey: "AIzaSyCrWk4qRx1E_RxoRTENuc5iFOJSnV24v_c",
 authDomain: "gestark-lab.firebaseapp.com",
 projectId: "gestark-lab",
 storageBucket: "gestark-lab.firebasestorage.app",
 messagingSenderId: "872760926246",
 appId: "1:872760926246:web:9f524ef69712da1d59c6e7"
});
