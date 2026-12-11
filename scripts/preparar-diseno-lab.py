from pathlib import Path
import json,re,shutil,sys
w=Path(sys.argv[1]);src=w/'src';dst=w/'public'
allowed={'.html','.js','.css','.json','.webmanifest','.png','.jpg','.jpeg','.svg','.webp','.ico'}
excluded={'.github','scripts','tests','rules','docs'}
for p in src.rglob('*'):
 if not p.is_file(): continue
 rel=p.relative_to(src)
 if rel.parts[0] in excluded or p.suffix.lower() not in allowed or p.name.startswith('.'): continue
 target=dst/rel;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,target)
c=json.loads((w/'lab-config.json').read_text())
assert c.get('projectId')=='gestark-lab','Proyecto incorrecto'
assert c.get('authDomain')=='gestark-lab.firebaseapp.com','AuthDomain incorrecto'
assert c.get('apiKey') and c.get('appId'),'Configuración incompleta'
assert c.get('storageBucket','').startswith('gestark-lab.'),'Storage incorrecto'
keys=('apiKey','authDomain','projectId','storageBucket','messagingSenderId','appId','measurementId','databaseURL')
cfg={k:c[k] for k in keys if k in c};cfg['enabled']=True
(dst/'gestark-firebase-config.js').write_text('window.GestarkFirebaseConfig=Object.freeze('+json.dumps(cfg)+');\n')
lab=json.loads((w/'lab-push.json').read_text());prod=json.loads((w/'prod-push.json').read_text())
key=lab.get('vapidPublicKey','')
assert re.fullmatch(r'[A-Za-z0-9_-]{80,100}',key) and key!=prod.get('vapidPublicKey'),'No se confirmó VAPID exclusiva de Lab'
(dst/'gestark-push-config.json').write_text(json.dumps(lab)+'\n')
count=0
for p in dst.rglob('*.html'):
 rel=p.relative_to(dst)
 if rel.parts[0] in ('gestark-lab-v12','gestark-topdesk-prueba') or p.name.startswith('prueba-'): continue
 s=p.read_text();prefix='../'*(len(rel.parts)-1);name=rel.with_suffix('').as_posix().replace('/','-')
 attr=' data-gestark-design="'+name+'"';link='<link rel="stylesheet" href="'+prefix+'gestark-premium.css?v=20261210design1">\n'
 assert re.search(r'<html\b',s,re.I) and re.search(r'</head>',s,re.I),str(rel)
 out=re.sub(r'<html\b',lambda m:m.group(0)+attr,s,count=1,flags=re.I)
 out=re.sub(r'</head>',lambda m:link+m.group(0),out,count=1,flags=re.I)
 assert out.replace(attr,'',1).replace(link,'',1)==s,'Cambio no visual: '+str(rel)
 p.write_text(out);count+=1
sw=dst/'gestark-sw.js';s=sw.read_text()
assert '-cob592a-apps2' in s
s=s.replace('-cob592a-apps2','-cob592a-apps2-design1').replace('const CORE=[',"const CORE=[\n './gestark-premium.css?v=20261210design1',",1).replace('const ESSENTIAL=new Set([',"const ESSENTIAL=new Set(['./gestark-premium.css?v=20261210design1',",1)
sw.write_text(s)
# Only these known administrative links are retargeted; never globally replace project identifiers.
admin=dst/'admin.html';a=admin.read_text()
for route in ('authentication/users','firestore/data'):
 old='https://console.firebase.google.com/project/gestark-213f7/'+route
 assert old in a
 a=a.replace(old,'https://console.firebase.google.com/project/gestark-lab/'+route)
admin.write_text(a)
violations=[]
for p in dst.rglob('*'):
 if p.is_file() and p.suffix.lower() in {'.js','.json','.html','.webmanifest','.css'}:
  s=p.read_text()
  if 'gestark-213f7' in s: violations.append(str(p.relative_to(dst)))
assert not violations,'Referencias productivas: '+', '.join(violations)
(w/'firebase-design-lab.json').write_text(json.dumps({'hosting':{'site':'gestark-lab','public':'public','ignore':['**/.*','**/node_modules/**']}}))
print(f'Paquete Lab: {count} pantallas tematizadas; {sum(p.is_file() for p in dst.rglob("*"))} archivos web. Sin copia de datos.')
