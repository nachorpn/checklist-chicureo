'use strict';
const P = require('./policy');

const TYPES = Object.freeze({
  'Reemplazo de orden': 'Reemplazo de orden',
  'Redestinación': 'Redestinación',
  'Traer de Colina': 'Traer de Colina',
  'Corregir comuna (RM)': 'Corregir comuna dentro de Santiago',
  'Corrección solo dirección': 'Modificación de datos',
  'Sacar a reparto': 'Sacar a reparto',
  'Rezago': 'Recuperación de rezago'
});

function makeConvert({db, hash, timestamp, now}) {
  const rows = db.collection('gestark_lab_preingresos_v67');
  const cases = db.collection('gestark_gestiones_v1');
  const trash = db.collection('gestark_gestiones_papelera_v1');
  const profiles = db.collection('authorized_users');

  return async function convert(uid, body) {
    P.obj(body, ['id','type','priority']);
    const selecting = body.type !== undefined || body.priority !== undefined;
    const decision = selecting ? P.decide({id:body.id,action:'classify',type:body.type,priority:body.priority}) : null;
    const classification = decision ? {status:decision.status,type:decision.type,priority:decision.priority} : null;

    if (typeof body.id !== 'string' ||
        !/^[0-9a-f]{32}$/.test(body.id))
      P.fail(400, 'Identificador inválido');

    const ref = rows.doc(body.id);
    const id = parseInt(hash(body.id).slice(0,12),16)+1;
    const target = cases.doc(String(id));

    return db.runTransaction(async tx => {
      const profile = (await tx.get(profiles.doc(uid))).data();

      if (!P.allowed(profile) ||
          !/^[A-Z0-9_-]{2,30}$/.test(profile.username || ''))
        P.fail(403, 'Sin permiso');

      const snap = await tx.get(ref);

      if (!snap.exists)
        P.fail(404, 'Solicitud no disponible');

      const original = snap.data();
      const pending = original.status === 'pending';
      if (!['pending','classified'].includes(original.status) || (pending && !classification))
        P.fail(409, 'Solicitud no disponible para convertir');
      if (!pending && classification && (classification.type!==original.type || classification.priority!==original.priority))
        P.fail(409, 'La clasificación ya cambió; actualiza la lista');
      const r = pending ? {...original,...classification} : original;

      if (r.gestionId)
        return {id:body.id, gestionId:r.gestionId, retry:true};

      const type = TYPES[r.type];

      if (!type || !/^[0-9]{9}$/.test(r.of) ||
          !['normal','urgent'].includes(r.priority))
        P.fail(400, 'Clasificación inválida');

      const existing = await tx.get(
        cases.where('data.of','==',r.of).limit(201)
      );

      if (existing.size > 200)
        P.fail(409, 'Revisión manual requerida');

      if (existing.docs.some(d => d.data().data.state < 3))
        P.fail(409, 'La OF ya tiene una gestión activa');

      const [old, archived] = await Promise.all([
        tx.get(target),
        tx.get(trash.doc(String(id)))
      ]);

      if (old.exists || archived.exists)
        P.fail(409, 'Identificador ocupado');

      const at = now().getTime();

      const note = [
        'Portal Moda Chic',
        'Prioridad: ' + r.priority,
        'Destinatario: ' + r.recipient,
        'Comprobante: MC-LAB-' + body.id,
        r.description
      ].join('\n').slice(0,400);

      const data = {
        id, of:r.of, name:'Moda Chic',
        type, source:'normal', note,
        phone:'', rut:'', ticket:'',
        replacement:'', destination:'',
        destinationPhone:'', result:'',
        state:0, createdAt:at,
        history:[{
          from:type, to:type, at,
          actions:'Origen: MC-LAB-' + body.id +
            ' · Prioridad interna: ' + r.priority,
          actor:profile.username
        }]
      };

      for (const key of [
        'dls','mail','managed','notified',
        'verified','cancelled','contingency',
        'ticketSaved','dataRequested','ticketClosed',
        'newOfConfirmed','responseInitialized',
        'initialSent'
      ]) data[key] = false;

      tx.create(target,{
        data, revision:1,
        createdBy:uid, updatedBy:uid,
        updatedAt:timestamp()
      });

      tx.update(ref,{
        ...(pending ? {...classification,reviewedBy:uid,reviewedAt:timestamp()} : {}),
        gestionId:id,
        convertedBy:uid,
        convertedAt:timestamp()
      });

      return {id:body.id, gestionId:id, retry:false};
    });
  };
}

module.exports = {makeConvert,TYPES};
