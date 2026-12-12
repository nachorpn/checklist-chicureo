import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const assets={
  "oficina-192.png": "2742842bf72a7f1b46635143c0adf7f422298528",
  "oficina-512.png": "728e188dcd8eeccc0f94971c43c871c4d9588147",
  "apple-touch-icon.png": "aad204bc5d4af1d8aa2bde93cd6a4d985b686111",
  "favicon-32.png": "5e9bdb7ef14e911157c510fa48b8359369e1b1b7",
  "favicon.ico": "b595c46bf47b1105888aa4b4124ebe87181a0ff2",
  "maskable-512.png": "1ee4799d90b8d54d305c88e3bf856253df30b949",
  "oficina.svg": "6de5c958fe22b129710516b12e38bf7903497ead",
  "maskable.svg": "56c55e670fcfc34cfd1fecc9fe9ce6b9f6ef8d87"
};
const base='gestark-gestiones/';
const dir='icons/oficina-v1/';
const manifest=JSON.parse(read(base+'oficina.webmanifest'));
const html=read(base+'oficina.html').toString();
for(const [name,sha] of Object.entries(assets)){
 const b=read(base+dir+name);
 assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,name);
 if(name.endsWith('.png')){
  const size={'oficina-192.png':192,'oficina-512.png':512,'apple-touch-icon.png':180,'favicon-32.png':32,'maskable-512.png':512}[name];
  assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(b.readUInt32BE(16),size);assert.equal(b.readUInt32BE(20),size);
 }
}
assert.equal(manifest.name,'Gestark Oficina');
assert.equal(manifest.id,'./oficina.html');assert.equal(manifest.start_url,'./oficina.html');assert.equal(manifest.scope,'./oficina.html');
assert.equal(manifest.display,'standalone');
for(const icon of manifest.icons){assert.ok(assets[icon.src.split('/').at(-1)]);assert.ok(read(base+icon.src).length>0)}
assert.ok(html.includes('rel="manifest" href="./oficina.webmanifest?v=20261212icon1"'));
assert.ok(html.includes('rel="apple-touch-icon" sizes="180x180"'));
assert.ok(html.includes('src="./'+dir+'oficina.svg"'));
assert.ok(!html.includes('rel="manifest" href="../manifest.webmanifest"'));
assert.equal(JSON.parse(read('manifest.webmanifest')).id,'./');
console.log('PASS: identidad independiente, iconos originales, dimensiones y metadatos');
