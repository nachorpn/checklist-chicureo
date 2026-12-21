import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const assets={
  "Gestark-Oficina.svg": "58e47743e0690b88a9307dd4d06e0619611afc1c",
  "icon-192.png": "86228b99032ccef002b501a08ca5ef39316f308d",
  "icon-512.png": "2e7eff0a9eea3c589416371db758c94861039b81",
  "icon-maskable-512.png": "95ce8ae26c068742c0fde62e0ea3ab155ac26e94",
  "apple-touch-icon.png": "a644f33552fd70dbab253cdc524fed3ce866258a",
  "favicon-32.png": "aee3dbda94ffcf23a7c060d49b69f3af27da1e93",
  "favicon.ico": "777e0d4f61b193f44d7924c508fe31d1f02123ee",
  "Gestark-Oficina-dark.svg": "f2a258aa0c1aa41739f368d0d5c4c38fc594f30f",
  "icon-dark-512.png": "4f854820522b5734e7fc5632534da4ed52fbbd15"
};
const base='gestark-gestiones/',dir='icons/oficina-v2/';
const html=read(base+'oficina.html').toString(),manifest=JSON.parse(read(base+'oficina.webmanifest'));
const sizes={'icon-192.png':192,'icon-512.png':512,'icon-maskable-512.png':512,'apple-touch-icon.png':180,'favicon-32.png':32,'icon-dark-512.png':512};
for(const [name,sha] of Object.entries(assets)){
 const b=read(base+dir+name);
 assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,name);
 if(name.endsWith('.png')){assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),sizes[name]);assert.equal(b.readUInt32BE(20),sizes[name]);}
}
for(const key of ['id','start_url','scope'])assert.equal(manifest[key],'./oficina.html');
assert.equal(manifest.name,'Gestark Oficina');assert.equal(manifest.display,'standalone');
assert.equal(manifest.icons.length,4);
// V2 se conserva en el archivo. La identidad GS V73 reutiliza el ID de instalación.
for(const icon of manifest.icons){
 assert.ok(icon.src.startsWith('../identidad/v73/oficina')&&icon.src.endsWith('?v=73a'));
 const asset=read(base+icon.src.split('?')[0]);
 if(icon.type==='image/png')assert.equal(asset.readUInt32BE(16)+'x'+asset.readUInt32BE(20),icon.sizes);
}
assert.ok(html.includes('oficina.webmanifest?v=73a'));
assert.ok(html.includes('data-gs-mark="oficina" src="../identidad/v73/oficina.svg?v=73a"'));
assert.ok(html.includes('rel="apple-touch-icon" sizes="180x180" href="../identidad/v73/oficina-180.png?v=73a"'));
assert.ok(!html.includes('icons/oficina-v2/'));
assert.ok(!html.includes('icons/oficina-v1/'));
assert.equal(JSON.parse(read('manifest.webmanifest')).id,'./');
console.log('PASS Oficina V73: nueve recursos originales, identidad estable, selección de tema local');
