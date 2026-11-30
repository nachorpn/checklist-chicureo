// Offline only. Apply to a fresh backup of the actual V34 rules.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const fragment=readFileSync(new URL('../rules/v35-base.fragment',import.meta.url),'utf8');
export function patchV35(s){
 const marker='    match /{document=**} {';
 if(!s.includes('match /gestark_metas_mensuales_v1/{month}')||!s.includes('match /gestark_ventas_diarias_v1/{day}')||s.includes('match /gestark_bases_mensuales_v1/')||s.split(marker).length!==2)throw Error('Reglas V34 no coinciden, o V35 ya presente.');
 return s.replace(marker,()=>fragment+marker);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){const [src,dst]=process.argv.slice(2);if(!src||!dst||path.resolve(src)===path.resolve(dst))throw Error('Indica dos archivos distintos.');writeFileSync(dst,patchV35(readFileSync(src,'utf8')),{flag:'wx'});console.log('V35 preparada; no se publicó ninguna regla.');}
