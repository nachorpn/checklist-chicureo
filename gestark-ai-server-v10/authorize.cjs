'use strict';
async function authorizeDiagnostic(request, { projectId, appId, readProfile, fail }) {
  if (projectId !== 'gestark-lab') throw fail('failed-precondition', 'Entorno no autorizado.');
  if (!request.app || request.app.appId !== appId) throw fail('permission-denied', 'Aplicación no autorizada.');
  const uid = request.auth?.uid;
  if (typeof uid !== 'string' || !uid || uid.length > 128 || uid.includes('/')) throw fail('unauthenticated', 'Inicia sesión.');
  if (!request.data || typeof request.data !== 'object' || Array.isArray(request.data) || Object.keys(request.data).length !== 0) throw fail('invalid-argument', 'El diagnóstico no recibe datos.');
  let profile;
  try { profile = await readProfile(uid); } catch { throw fail('unavailable', 'No se pudo comprobar el acceso.'); }
  if (profile?.active !== true || !['admin', 'user'].includes(profile.role)) throw fail('permission-denied', 'Usuario no autorizado.');
  return { ok: true, appCheck: true, authenticated: true, authorized: true, version: 'V10' };
}
module.exports = { authorizeDiagnostic };
