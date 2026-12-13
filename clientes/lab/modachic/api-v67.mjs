// Candidate adapter; intentionally not loaded by V67.0 simulator.
export function createLabApi({endpoint,appCheck,getLimitedUseToken,auth,fetcher=fetch}){
 const url=new URL(endpoint);if(url.protocol!=='https:'||url.hostname!=='southamerica-west1-gestark-lab.cloudfunctions.net'||url.pathname!=='/gestarkClientesLab'||url.search||url.hash||url.username||url.password)throw Error('Endpoint Lab inválido');
 async function send(path,body,header){const r=await fetcher(url.href+path,{method:'POST',headers:{'Content-Type':'application/json',...header},body:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error'});const data=await r.json();if(!r.ok){const error=Error(data.error||'No se pudo completar la solicitud');error.status=r.status;throw error;}return data;}
 async function internal(path,b){const u=auth.currentUser;if(!u)throw Error('Sesión requerida');return send(path,b,{Authorization:'Bearer '+await u.getIdToken()});}
 return {newId:()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''),receive:async b=>send('/receive',b,{'X-Firebase-AppCheck':(await getLimitedUseToken(appCheck)).token}),list:status=>internal('/list',{status}),decide:b=>internal('/decide',b),convert:id=>internal('/convert',{id})};
}
