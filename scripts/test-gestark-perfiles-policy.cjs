'use strict';
const assert=require('node:assert/strict'),p=require('../functions/perfiles/policy');
assert(p.actorAllowed('owner',{active:true,role:'admin',username:'CIBC'},'owner'));
for(const [u,v] of [['other',{active:true,role:'admin',username:'CIBC'}],['owner',{active:false,role:'admin',username:'CIBC'}],['owner',{active:true,role:'user',username:'CIBC'}],['owner',{active:true,role:'admin',username:'AGCH'}]])assert(!p.actorAllowed(u,v,'owner'));
for(const username of ['CIBC','AGCH','SCMN']){assert(p.protectedUser({role:'user',username}));assert.throws(()=>p.alias(username))}
assert(p.protectedUser({role:'admin',username:'OTHER'}));assert(!p.protectedUser({role:'user',username:'TEST'}));
assert.throws(()=>p.denies(['admin']));assert.throws(()=>p.denies(['pagos','pagos']));assert.throws(()=>p.profile('admin'));assert.throws(()=>p.email('not-email'));assert.deepEqual(p.denies(['ventas','pagos']),['pagos','ventas']);
console.log('OK políticas de administración y permisos protegidos');
