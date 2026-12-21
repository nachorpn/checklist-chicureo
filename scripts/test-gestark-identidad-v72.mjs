import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
const bytes=name=>readFileSync(new URL('../'+name,import.meta.url));
const source=name=>bytes(name).toString();
const dir='identidad/v73/';
const manifest=JSON.parse(source('manifest.webmanifest'));
assert.deepEqual([manifest.id,manifest.start_url,manifest.scope],['./','./gestark-app.html','./']);
for(const icon of manifest.icons){
 assert.ok(icon.src.endsWith('?v=73a'));
 assert.ok(source('gestark-sw.js').includes("'"+icon.src+"'"));
 assert.equal(bytes(icon.src.split('?')[0]).readUInt32BE(16)+'',icon.sizes.split('x')[0]);
}
for(const name of readdirSync(new URL('../'+dir,import.meta.url)).filter(n=>n.endsWith('.svg'))){
 const svg=source(dir+name);
 assert.doesNotMatch(svg,/<image|<script|<text|<foreignObject|data:|href=/i);
 assert.doesNotMatch(svg,/M317 386L356 425|M10 13.7L11.2/);
 assert.ok(svg.includes('id="gs"')&&svg.includes('id="estrellas"'));
 assert.equal(svg.split('id="estrellas">')[1].split('</g>')[0].match(/<path /g).length,3,name);
 assert.equal(svg.split('id="gs">')[1].split('</g>')[0].match(/<path /g).length,2,name);
 assert.ok(svg.includes('M245 128L272 101V131L245 158Z'));
 if(!name.startsWith('mono-')){
  for(const c of name.includes('oscur')?['#22edaa','#ffb936','#57baff']:['#00a86b','#e8a838','#5b8bb3'])assert.ok(svg.includes(c),name);
 }
 if(name.startsWith('mono-'))assert.equal(new Set(svg.match(/#[a-f0-9]{6}/gi)).size,1);
}
for(const [name,n] of Object.entries({'icon-512':512,'icon-192':192,'icon-maskable-512':512,'apple-touch-icon':180,'favicon-16':16,'favicon-32':32,'badge-96':96})){
 const b=bytes((n<100?dir:'')+name+'.png');
 assert.equal(b.readUInt32BE(16),n);assert.equal(b.readUInt32BE(20),n);
 assert.equal(b[24],8);assert.equal(b[25],6);
 // Decodificar las filas RGBA para medir la zona visible de la máscara y el canal alfa.
 const chunks=[];
 for(let p=8;p<b.length;){const size=b.readUInt32BE(p);if(b.toString('ascii',p+4,p+8)==='IDAT')chunks.push(b.subarray(p+8,p+8+size));p+=12+size}
 const data=inflateSync(Buffer.concat(chunks)),stride=n*4+1;
 assert.equal(data.length,n*stride);
 let radius=0,opaque=0,transparent=0;
 for(let y=0;y<n;y++){
  const row=y*stride,filter=data[row];assert.ok(filter<=4);
  for(let x=0;x<4*n;x++){
   const i=row+x+1,a=x>=4?data[i-4]:0,c=y&&x>=4?data[i-stride-4]:0,u=y?data[i-stride]:0;
   const p=a+u-c,pa=Math.abs(p-a),pb=Math.abs(p-u),pc=Math.abs(p-c);
   data[i]+=[0,a,u,(a+u)>>1,pa<=pb&&pa<=pc?a:pb<=pc?u:c][filter];
   if(x%4!==3)continue;
   if(data[i]===255)opaque++;
   if(data[i]===0)transparent++;
   if(name==='icon-maskable-512'&&!data.subarray(i-3,i).equals(data.subarray(1,4)))radius=Math.max(radius,Math.hypot((x>>2)+.5-n/2,y+.5-n/2));
  }
 }
 assert.ok(opaque>0);
 if(name==='icon-maskable-512'||n===180)assert.equal(opaque,n*n);
 else assert.ok(transparent>0);
 if(name==='icon-maskable-512'){assert.ok(radius>155&&radius<=n*.4);console.log('Radio visible',radius.toFixed(2),'de',n*.4)}
}
for(const [key,size] of [['oficina-180',180],['oficina-192',192],['oficina-512',512],['oficina-maskable-512',512]]){
 const b=bytes(dir+key+'.png');assert.equal(b.readUInt32BE(16),size);assert.equal(b.readUInt32BE(20),size)
}
const ico=bytes(dir+'favicon.ico');
assert.equal(ico.readUInt16LE(2),1);assert.equal(ico.readUInt16LE(4),3);
for(const [i,n] of [16,32,48].entries()){
 const p=6+i*16,offset=ico.readUInt32LE(p+12);
 assert.equal(ico[p],n);assert.equal(ico.readUInt32BE(offset+16),n);
 assert.ok(offset+ico.readUInt32LE(p+8)<=ico.length);
}
console.log('OK Gestark V73 · PWA, trazados, dimensiones, máscaras, alfa e ICO');
