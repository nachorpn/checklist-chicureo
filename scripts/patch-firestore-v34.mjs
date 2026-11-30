// Offline, no publicación. Uso: node scripts/patch-firestore-v34.mjs reglas-activas.txt reglas-v34.txt
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const fragment=readFileSync(new URL('../rules/v34-operations.fragment',import.meta.url),'utf8');
export function patchRules(s){
 function exactly(a,b){if(s.split(a).length!==2)throw Error('No coincide la regla esperada: '+a);s=s.replace(a,()=>b);}
 if(s.includes('match /gestark_anulaciones_v1/'))throw Error('V34 ya presente; revisar manualmente.');
 exactly('      function validCase(d) {', '      function cancellationPath(d) {\n        return /databases/$(database)/documents/gestark_anulaciones_v1/$(d.of);\n      }\n      function cancellationQueued(d) {\n        return d.cancelled || (existsAfter(cancellationPath(d)) && getAfter(cancellationPath(d)).data.of == d.of && getAfter(cancellationPath(d)).data.replacement == d.replacement);\n      }\n      function validCase(d) {');
 exactly('d.newOfConfirmed && d.mail && d.verified && d.cancelled','d.newOfConfirmed && d.mail && d.verified && cancellationQueued(d)');
 exactly('(d.mail && d.cancelled)','(d.mail && cancellationQueued(d))');
 exactly('    match /{document=**} {',fragment+'    match /{document=**} {');
 return s;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){const [src,dst]=process.argv.slice(2);if(!src||!dst||path.resolve(src)===path.resolve(dst))throw Error('Indica dos archivos distintos.');writeFileSync(dst,patchRules(readFileSync(src,'utf8')),{flag:'wx'});console.log('V34 preparada; no se publicó ninguna regla.');}
