'use strict';
const {initializeApp}=require('firebase-admin/app');
const {getAppCheck}=require('firebase-admin/app-check');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const {createHash}=require('node:crypto');
const P=require('./policy'),{makeService}=require('./service');
const PROJECT='gestark-213f7',ORIGIN='https://nachorpn.github.io',APP_ID=process.env.GESTARK_CLIENTES_APP_ID||'';
if(process.env.GESTARK_PROJECT_ID!==PROJECT||[process.env.GCLOUD_PROJECT,process.env.GOOGLE_CLOUD_PROJECT].some(v=>v&&v!==PROJECT)||!/^1:746928659283:web:[0-9a-f]+$/.test(APP_ID))throw Error('Configuración exclusiva de producción requerida');
const app=initializeApp({projectId:PROJECT});
const service=makeService({db:getFirestore(app),hash:s=>createHash('sha256').update(s).digest('hex'),timestamp:()=>FieldValue.serverTimestamp()});
exports.gestarkClientes=async(req,res)=>{
 if(process.env.GESTARK_CLIENTES_ENABLED!=='true'){res.set('Cache-Control','no-store');return res.status(503).json({error:'Canal no habilitado'});}
 res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');
 if(req.get('Origin')!==ORIGIN)return res.status(403).json({error:'Origen no permitido'});
 res.set('Access-Control-Allow-Origin',ORIGIN);res.set('Vary','Origin');res.set('Access-Control-Allow-Methods','POST, OPTIONS');res.set('Access-Control-Allow-Headers','Content-Type, X-Firebase-AppCheck, Authorization');
 if(req.method==='OPTIONS')return res.status(204).end();
 if(req.method!=='POST')return res.status(405).json({error:'Método no permitido'});
 if(!/^application\/json(?:\s*;|$)/i.test(req.get('Content-Type')||'')||!Buffer.isBuffer(req.rawBody)||req.rawBody.length>16384)return res.status(400).json({error:'Solicitud inválida o demasiado grande'});
 try{
 if(req.path==='/receive'){P.receive(req.body);const token=req.get('X-Firebase-AppCheck');if(!token||token.length>8192)P.fail(401,'Verificación requerida');let a;try{a=await getAppCheck(app).verifyToken(token,{consume:true});}catch{P.fail(401,'Verificación inválida');}if(a.appId!==APP_ID||a.alreadyConsumed!==false)P.fail(401,'Verificación inválida o reutilizada');return res.status(200).json(await service.receive(req.body));}
 if(!['/list','/decide','/convert'].includes(req.path))P.fail(404,'Ruta no disponible');
 const m=/^Bearer (\S+)$/.exec(req.get('Authorization')||'');if(!m||m[1].length>8192)P.fail(401,'Sesión requerida');let token;try{token=await getAuth(app).verifyIdToken(m[1],true);}catch{P.fail(401,'Sesión inválida');}if(!token.uid||token.aud!==PROJECT)P.fail(403,'Sin permiso');
 return res.status(200).json(await (req.path==='/list'?service.list(token.uid,req.body):(req.path==='/convert'?service.convert(token.uid,req.body):service.decide(token.uid,req.body))));
 }catch(e){return res.status(e instanceof P.Fault?e.status:503).json({error:e instanceof P.Fault?e.message:'Servicio temporalmente no disponible'});}
};
