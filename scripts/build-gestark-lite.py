"""Desde la raíz: python3 scripts/build-gestark-lite.py. No modifica los módulos originales."""
from pathlib import Path
import re

def read(path):
    return Path(path).read_text(encoding='utf-8')

def once(s,a,b):
    if s.count(a)!=1:
        raise ValueError('Revisar origen de Lite: '+a)
    return s.replace(a,b)

def save(name,s):
    Path('lite',name).write_text(s,encoding='utf-8')

def head(s,base=''):
    s=once(s,'<meta charset="utf-8">','<meta charset="utf-8">'+base+'<script src="'+('lite/' if base else './')+'compat.js?v=2"></script>')
    s=re.sub(r'<link rel="(?:manifest|apple-touch-icon)"[^>]*>', '',s)
    s=re.sub(r'<script src="(?:\.\./nova/|\.\./clientes/|\./(?:preingresos-|portal-visual-|oficina-jade-|gestark-updates|gestark-pwa))[^"]+"></script>', '',s)
    return once(s,'</head>','<link rel="stylesheet" href="'+('lite/' if base else './')+'lite.css?v=2"></head>')

brand='<img src="../identidad/v73/micro.svg?v=73a" data-gs-mark="micro" width="29" height="29" alt="">Gestark <b>LITE</b>'
o=head(read('gestark-gestiones/oficina.html'))
o=o.replace(' data-launch="70a"','').replace('Gestark Oficina','Gestark Lite')
o=once(o,'<script>document.documentElement.classList.add("gs-start")</script>','')
o=once(o,'<link rel="stylesheet" href="../gestark-apertura.css?v=73a">','')
o=o[:o.index('<div id="gs-intro"')]+o[o.index('<div class="shell"'):]
o=once(o,'<div class="brand">Gestark <small>Oficina</small></div>','<a class="lt-brand" href="./">'+brand+'</a><nav class="lt-nav" aria-label="Módulos"><strong aria-current="page">Gestiones</strong><a href="./notas-transferencias.html">Transferencias</a></nav>')
o=o.replace('PILOTO V7 · DATOS FICTICIOS','')
o=o[:o.index('function initial(){')]+o[o.index('let cases=[],selected='):]
o=o[:o.index("$('reset').onclick=")]+o[o.index("document.",o.index("$('reset').onclick=")):]
o=o.replace('src="./oficina-field','src="../gestark-gestiones/oficina-field').replace('href="./expediente-','href="../gestark-gestiones/expediente-')
o=re.sub(r'src="\./sync-v16-noah.js[^"]*"','src="./sync.js?v=1"',o)
o=re.sub(r'src="\./expediente-v6917.js[^"]*"','src="./expediente.js?v=1"',o)
o=once(o,'width<=1100&&(!available||width<available*.94)','width<=1100')
o=once(o,'function renderList(){',"""let ltPage=0,ltQuery='',ltSelection=null;
const ltSize=25;
$('list').addEventListener('click',e=>{
 const btn=e.target.closest('[data-lt-page]');
 if(!btn||finalizing)return;
 ltPage=Number(btn.dataset.ltPage);
 renderList();
 $('list').scrollTop=0;
 $('list').querySelector('.case')?.focus({preventScroll:true});
});
function renderList(){""")
o=once(o,"const scroll=$('list').scrollTop;const markup=rows.map", """const signature=JSON.stringify([view,f,t,terms]);
 const prior=ltPage;
 if(ltQuery!==signature){ltPage=0;ltQuery=signature;}
 else if(selected!==null&&selected!==ltSelection){
  const index=rows.findIndex(c=>c.id===selected);
  if(index>=0)ltPage=Math.floor(index/ltSize);
 }
 ltSelection=selected;
 const pages=Math.ceil(rows.length/ltSize);
 ltPage=Math.max(0,Math.min(ltPage,pages-1));
 const scroll=prior===ltPage?$('list').scrollTop:0;
 $('list').ltIds=rows.map(c=>c.id);
 const markup=rows.slice(ltPage*ltSize,(ltPage+1)*ltSize).map""")
o=once(o,"$('list').scrollTop=scroll;$('list-count')","""if(pages>1){
 const nav=document.createElement('nav');
 nav.className='lt-pages';nav.setAttribute('aria-label','Páginas de la bandeja');
 for(const d of [-1,1]){
  const b=document.createElement('button');b.type='button';b.dataset.ltPage=ltPage+d;
  b.disabled=ltPage+d<0||ltPage+d>=pages;b.textContent=d<0?'Anterior':'Siguiente';
  nav.append(b);if(d<0)nav.append(' '+(ltPage+1)+' / '+pages+' ');
 }
 $('list').append(nav);
}
$('list').scrollTop=scroll;$('list-count')""")
save('oficina.html',o)
e=read('gestark-gestiones/expediente-v6917.js')
save('expediente.js',once(e,'function renderedIds(){return candidateIds(list);}', 'function renderedIds(){return list.ltIds||candidateIds(list);}'))
s=read('gestark-gestiones/sync-v16-noah.js')
s=s[:s.index('const homeLink=')]+"""const paymentsLink=document.querySelector('.lt-nav a');
for(const link of [paymentsLink,document.querySelector('.lt-brand')]){
 link.addEventListener('click',e=>{
  e.preventDefault();
  if(!ready||blocked||finalizing)return;
  void flush().then(()=>{if(ready&&!blocked)location.assign(link.href)}).catch(()=>{});
 });
}
"""+s[s.index('const demo='):]
s=once(s,'Gestark · Gestiones','Gestark Lite · Gestiones').replace('../icon-192.png','../identidad/v73/micro.svg?v=73a')
s=once(s,'(async()=>{try{const [appSDK','if(window.gestarkLiteReady)(async()=>{try{const [appSDK')
s=once(s,'actor={uid:u.uid,username:p.username,role:p.role};',"""paymentsLink.hidden=(p.deniedPermissions||[]).includes('pagos');
actor={uid:u.uid,username:p.username,role:p.role};""")
s=re.sub(r'^function novaOfficeSnapshot\(s\).*$', 'function novaOfficeSnapshot(){}', s,flags=re.M)
s=once(s,'localStorage.removeItem(\'gestark:gestiones:ui:\'+actor.uid+\':\'+(MOBILE?\'m\':\'o\'))','ltPage=0;ltSelection=null')
save('sync.js',s)
p=head(read('notas-transferencias.html'),'<base href="../">')
p=p.replace('Gestark | Registro de transferencias','Gestark Lite · Transferencias')
p=re.sub(r'<nav class="bottom-nav".*?</nav>','',p)
p=once(p,'<script src="./gestark-whatsapp-business','<script src="./gestark-firebase-config.js"></script><script src="./gestark-whatsapp-business')
p=once(p,'<script>(()=>{const u=', '<script>if(window.gestarkLiteReady)(()=>{const u=')
p=p[:p.index('<div class="wrap">')]+"""<header class="lt-bar"><a class="lt-brand" href="lite/">"""+brand.replace('../identidad','./identidad')+"""</a>
<button type="button" id="quick-open" hidden>＋ Agregar gestión</button>
<button type="button" data-gs-appearance aria-label="Apariencia" title="Apariencia">◐</button></header>
<div class="wrap"><header class="hero lt-status"><h1 class="lt-title">Transferencias</h1></header>
"""+p[p.index('<main id="workspace"'):]
p=once(p,'<section class="panel cash-panel"','<details class="cash-fold"><summary>Efectivo</summary><section class="panel cash-panel"')
p=once(p,'<p class="micro-note data-note">','</details><p class="micro-note data-note">')
p=once(p,'<main id="workspace" hidden>',"""<div id="quick-ok" role="status" hidden></div>
<dialog id="quick-dialog" aria-labelledby="quick-title">
<form id="quick-form" autocomplete="off">
<h2 id="quick-title">Agregar gestión</h2>
<label>Cliente<input required maxlength="100" name="client"></label>
<label>Orden de flete<input required inputmode="numeric" pattern="[0-9]{9}" placeholder="9 dígitos" name="of"></label>
<label>Requerimiento<select required name="kind"><option value="">Selecciona una opción</option></select></label>
<label>Detalle<textarea rows="2" maxlength="1000" name="note"></textarea></label>
<div class="quick-grid"><label>Teléfono opcional<input type="tel" name="phone" maxlength="24"></label><label>RUT opcional<input name="rut" maxlength="16"></label></div>
<p id="quick-msg" role="alert"></p>
<div class="quick-grid"><button type="button" id="quick-cancel">Cancelar</button><button type="submit">Registrar gestión</button></div>
</form></dialog>
<main id="workspace" hidden>""")
p=once(p,'./notas-transferencias.js?v=71a','lite/pagos.js?v=5')
p=once(p,"id=\"amount\" inputmode=\"numeric\" placeholder=\"Ej. 12000\"","id=\"amount\" inputmode=\"text\" placeholder=\"Ej. 12000 o 100+100\"")
save('notas-transferencias.html',p.replace('lite/lite.css?v=2','lite/lite.css?v=3'))
catalog=o[o.index('const incorrectDeliveryType='):o.index('const received=c=>')]
phone=o[o.index('function cleanPhoneInput('):o.index('function clPhone(')]+o[o.index('function clPhone('):].splitlines()[0]
# Lite guarda sin preparar pestañas, abrir WhatsApp ni consultar datos de envío.
# El reenvío explícito y el envío manual de la lista siguen disponibles.
def lite_payments(source):
    start=source.index('async function registerAndShare(')
    end=source.index('async function resendTransfer(',start)
    block=source[start:end]
    block=once(block,'const id=await addManual(name,amount);','await addManual(name,amount);')
    block=once(block,'const committed=await fs.runTransaction','await fs.runTransaction')
    block=once(block,'await shareConfirmedTransfer(tab,name,id);','')
    block=once(block,"await shareConfirmedTransfer(tab,committed.name,record.id,'extra',{amount:n,committed:committed.amount});",'')
    for label in ('Transferencia guardada','Monto guardado'):
        block=once(block,"closeTransferTab(tab);toast(saved?'"+label+". No se abrió WhatsApp: '+errorText(err):errorText(err),true);","toast(errorText(err),true);")
    for token in ('let tab=null,saved=false;','tab=reserveTransferTab();','saved=true;'):
        if block.count(token)!=2:
            raise ValueError('Revisar guardado Lite: '+token)
        block=block.replace(token,'')
    if re.search(r'whatsapp|shareConfirmedTransfer|reserveTransferTab|window.open',block,re.I):
        raise ValueError('Envío inesperado durante el guardado Lite')
    result=(source[:start]+block+source[end:]).replace('registerAndShare','registerLite').replace('sumAndShare','sumLite')
    # Los montos de Lite admiten sumas enteras sin evaluar expresiones arbitrarias.
    result=once(result,"function amountParse(value){","function amountParse(value){\n const parts=String(value??'').trim().split('+');\n let total=0;\n for(const part of parts){\n  const n=amountParseTerm(part);\n  if(n===null||total+n>999999999)return null;\n  total+=n;\n }\n return total>0?total:null;\n}\nfunction amountParseTerm(value){")
    result=once(result,"Number.isSafeInteger(n)&&n>0&&n<=999999999?n:null","Number.isSafeInteger(n)&&n>=0&&n<=999999999?n:null")
    result=once(result,"inp.inputMode='numeric';inp.maxLength=32","inp.inputMode='text';inp.maxLength=32")
    result=once(result,"inp.placeholder='Monto adicional'","inp.placeholder='Ej. 100+100'")
    result=once(result,"id=\"gestark-edit-amount\" inputmode=\"numeric\"","id=\"gestark-edit-amount\" inputmode=\"text\" placeholder=\"Ej. 100+100\"")
    result=once(result,"Indica cliente y pesos enteros. Ejemplo 12.500.","Indica cliente y monto en pesos. Ejemplo 12.500+3.000.")
    result=once(result,"Usa pesos enteros. Ejemplo 12.500.","Usa pesos enteros o una suma. Ejemplo 12.500+3.000.")
    return result
save('pagos.js',once(lite_payments(read('notas-transferencias.js')),'\ninitEvents();','\ninitEvents();\n'+catalog+phone+'\n'+read('scripts/lite-alta.js')+'\n'+read('scripts/lite-predictor.js')))
