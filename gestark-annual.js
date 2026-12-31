/* Gestark · Informe gerencial. El CSV se reduce localmente, sin red ni persistencia. */
(function(root){
'use strict';
const regions=['Arica y Parinacota','Tarapacá','Antofagasta','Atacama','Coquimbo','Valparaíso','Metropolitana','O’Higgins','Maule','Ñuble','Biobío','La Araucanía','Los Ríos','Los Lagos','Aysén','Magallanes','Sin asignar'];
// Coincidencias conservadoras de comuna / localidad. No inferir por agencia.
const lookup=new Map();
[
'ARICA|CAMARONES|PUTRE|GENERAL LAGOS',
'IQUIQUE|ALTO HOSPICIO|POZO ALMONTE|PICA|HUARA|CAMINA|COLCHANE',
'ANTOFAGASTA|CALAMA|MEJILLONES|MARIA ELENA|SAN PEDRO DE ATACAMA|TALTAL|TOCOPILLA|SIERRA GORDA|OLLAGUE',
'COPIAPO|CALDERA|CHANARAL|DIEGO DE ALMAGRO|FREIRINA|HUASCO|TIERRA AMARILLA|VALLENAR|BAHIA INGLESA|PAIPOTE|EL SALVADOR|ALTO DEL CARMEN',
'COQUIMBO|LA SERENA|ILLAPEL|LOS VILOS|VICUNA|OVALLE|MONTE PATRIA|COMBARBALA|ANDACOLLO|CANELA|SALAMANCA|LA HIGUERA|PAIHUANO|PUNITAQUI|RIO HURTADO|TONGOY|GUANAQUEROS|PICHIDANGUI',
'VALPARAISO|VINA DEL MAR|QUILPUE|VILLA ALEMANA|QUILLOTA|LA CALERA|CALERA|SAN ANTONIO|SAN FELIPE|LOS ANDES|LIMACHE|ALGARROBO|CABILDO|CALLE LARGA|CARTAGENA|CASABLANCA|CATEMU|CONCON|EL QUISCO|EL TABO|HIJUELAS|ISLA DE PASCUA|LA CRUZ|LA LIGUA|LLAILLAY|LLAY LLAY|NOGALES|OLMUE|PANQUEHUE|PAPUDO|PETORCA|PUCHUNCAVI|PUTAENDO|QUINTERO|RINCONADA|SAN ESTEBAN|SANTA MARIA|ZAPALLAR|REÑACA|RENACA|ROCAS DE SANTO DOMINGO|CACHAGUA|CATAPILCO|CURAUMA|EL MELON|ISLA NEGRA|LAS CRUCES|LLOLLEO|PENABLANCA|PLACILLA (VINA DEL MAR)|PLAYA ANCHA|SAN PEDRO DE QUILLOTA|JUAN FERNANDEZ|SANTO DOMINGO',
'ALHUE|BUIN|CALERA DE TANGO|CERRILLOS|CERRO NAVIA|COLINA|CONCHALI|CURACAVI|EL BOSQUE|EL MONTE|ESTACION CENTRAL|HUECHURABA|INDEPENDENCIA|ISLA DE MAIPO|LA CISTERNA|LA FLORIDA|LA GRANJA|LA PINTANA|LA REINA|LAMPA|LAS CONDES|LO BARNECHEA|LO ESPEJO|LO PRADO|MACUL|MAIPU|MARIA PINTO|MELIPILLA|NUNOA|PADRE HURTADO|PAINE|PEDRO AGUIRRE CERDA|PENAFLOR|PENALOLEN|PIRQUE|PROVIDENCIA|PUDAHUEL|PUENTE ALTO|QUILICURA|QUINTA NORMAL|RECOLETA|RENCA|SAN BERNARDO|SAN JOAQUIN|SAN JOSE DE MAIPO|SAN MIGUEL|SAN PEDRO DE MELIPILLA|SAN RAMON|SANTIAGO|TALAGANTE|TILTIL|TIL TIL|VITACURA|BATUCO (RM)|CHICUREO|CIUDAD DE LOS VALLES|FARELLONES|LINDEROS|LOMAS DE LO AGUIRRE|MALLOCO|NOVICIADO|POMAIRE|RUNGUE',
'RANCAGUA|SAN FERNANDO|MACHALI|CHIMBARONGO|CHEPICA|CODEGUA|COINCO|COLTAUCO|DONIHUE|GRANEROS|LA ESTRELLA|LAS CABRAS|LITUECHE|LOLOL|MALLOA|MARCHIHUE|NANCAGUA|NAVIDAD|OLIVAR ALTO|OLIVAR BAJO|PALMILLA SAN FERNANDO|PAREDONES|PERALILLO|PEUMO|PICHIDEGUA|PICHILEMU|PLACILLA (SAN FERNANDO)|PUMANQUE|QUINTA DE TILCO|QUINTA DE TILCOCO|RENGO|REQUINOA|SAN FRANCISCO DE MOSTAZAL|SAN VICENTE DE TAGUATAGUA|SANTA CRUZ|CAHUIL|MOSTAZAL|OLIVAR|PALMILLA',
'TALCA|CURICO|LINARES|CAUQUENES|CHANCO|COLBUN|CONSTITUCION|CUREPTO|EMPEDRADO|HUALANE|LICANTEN|LONGAVI|MAULE|MOLINA|PARRAL|PELARCO|PELLUHUE|PENCAHUE|RAUCO|RETIRO|RIO CLARO|ROMERAL|SAGRADA FAMILIA|SAN CLEMENTE|SAN JAVIER|SAN RAFAEL|TENO|VICHUQUEN|VILLA ALEGRE|YERBAS BUENAS|CURANIPE|LONTUE',
'CHILLAN|CHILLAN VIEJO|BULNES|COBQUECURA|COELEMU|COIHUECO|EL CARMEN CHILLAN|GUARILIHUE|NIPAS|NIQUEN|PEMUCO|PINTO|QUILLON|QUIRIHUE|RANQUIL|SAN CARLOS|SAN FABIAN DE ALICO|SAN IGNACIO|SAN NICOLAS|TREHUACO|TREGUACO|YUNGAY|PORTEZUELO|SAN FABIAN',
'CONCEPCION|LOS ANGELES|TALCAHUANO|CHIGUAYANTE|ALTO BIO BIO|ANTUCO|ARAUCO|CABRERO|CANETE|CONTULMO|CORONEL|CURANILAHUE|FLORIDA|HUALPEN|HUALPENCILLO|HUALQUI|HUEPIL|LAJA|LARAQUETE|LEBU|LIRQUEN|LOS ALAMOS|LOTA|MONTE AGUILA|MULCHEN|NACIMIENTO|NEGRETE|PENCO|PINGUERAL|QUILACO|QUILLECO|SAN PEDRO DE LA PAZ|SAN ROSENDO|SANTA BARBARA|SANTA JUANA|TOME|TUCAPEL|YUMBEL|TIRUA',
'TEMUCO|ANGOL|CARAHUE|CHOLCHOL|COLLIPULLI|CUNCO|CURACAUTIN|CURARREHUE|ERCILLA|FREIRE|GALVARINO|GORBEA|LABRANZA|LAUTARO|LICANRAY|LONCOCHE|LONQUIMAY|LOS SAUCES|LUMACO|MALALCAHUELLO|MELIPEUCO|NUEVA IMPERIAL|PADRE LAS CASAS|PERQUENCO|PITRUFQUEN|PUCON|PUERTO SAAVEDRA|PUREN|QUEPE|RENAICO|TEODORO SCHMIDT|TOLTEN|TRAIGUEN|VICTORIA|VILCUN|VILLARRICA',
'VALDIVIA|CHOSHUENCO|CONARIPE|CORRAL|FUTRONO|LA UNION|LAGO RANCO|LANCO|LOS LAGOS|MAFIL|NIEBLA|PAILLACO|PANGUIPULLI|RIO BUENO|SAN JOSE DE LA MARIQUINA|MARIQUINA',
'PUERTO MONTT|OSORNO|PUERTO VARAS|ANCUD|CALBUCO|CASTRO|CHAITEN|CHAMIZA|CHONCHI|DALCAHUE|FRESIA|FRUTILLAR|FUTALEUFU|HUALAIHUE|LLANQUIHUE|LOS MUERMOS|MAULLIN|PARGUA|PUERTO OCTAY|PUQUELDON|PURRANQUE|PUYEHUE|QUEILEN|QUELLON|QUEMCHI|QUINCHAO|RIO NEGRO|SAN PABLO|COCHAMO|PALENA|CURACO DE VELEZ|SAN JUAN DE LA COSTA',
'COCHRANE|COYHAIQUE|PUERTO AYSEN|PUERTO CISNES|AYSEN|CHILE CHICO|CISNES|TORTEL|RIO IBANEZ',
'PORVENIR|PUERTO NATALES|PUERTO WILLIAMS|PUNTA ARENAS|NATALES|CABO DE HORNOS'
].forEach((str,i)=>str.split('|').forEach(s=>lookup.set(s,i)));
const clean=s=>s.trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
const compare=k=>(a,b)=>b[k]-a[k];
const sum=(a,k)=>a.reduce((s,r)=>s+r[k],0);
const empty=name=>({name,n:0,v:0,kg:0,m3:0,inc:0});
function add(a,v,kg,m3,inc){a.n++;a.v+=v;a.kg+=kg;a.m3+=m3;a.inc+=+inc}
function bucket(map,k){
 if(!map.has(k))map.set(k,empty(k));
 return map.get(k);
}
function parse(input,each){
 let fields=[],field='',quoted=false;
 for(let i=0;i<=input.length;i++){
  const c=input[i]??'\n';
  if(c==='"'){
   if(quoted&&input[i+1]==='"'){field+='"';i++}else quoted=!quoted;
  }else if(!quoted&&(c===';'||c==='\n')){
   fields.push(field.trim());field='';
   if(c==='\n'){if(fields.length>1||fields[0])each(fields);fields=[]}
  }else field+=c;
 }
 if(quoted)throw Error('El CSV termina en un campo incompleto.');
}
function reduceCSV(input,named=false){
 const all=empty('OF'),valid=empty('Vigentes'),seen=new Set(),clients=new Map(),days=new Map(),places=new Map(),
 states=new Map(),payments=new Map(),types=new Map(),weights=new Map(),areas=regions.map(empty),
 months=Array.from({length:12},(_,i)=>empty(i+1)),fields=['OF','Emisión','Estado','Kgs Totales','Ancho','Alto','Largo','Tipo Pago','Tipo Entrega','Rut Remitente','Remitente','Comuna Destino','Valor OF'];
 let cols,width,duplicates=0,invalidKg=0,invalidVol=0,valueKg=0,missingClient=0;
 const dates=new Set(),variants=new Map();
 parse(input,row=>{
  if(!cols){
   width=row.length;cols=fields.map(f=>row.indexOf(f));
   if(cols.includes(-1))throw Error('Usa el consolidado de OF en CSV con sus encabezados originales y separador de punto y coma.');
   return;
  }
  const [id,date,state,weight,w,h,l,pay,type,rut,name,town,value]=cols.map(i=>row[i]);
  if(row.length!==width||!/^\d+$/.test(id)||!/^\d\d-\d\d-2026$/.test(date)||!state||!/^\$?\s*\d+$/.test(value))throw Error('Hay datos incompletos, un formato diferente o fechas ajenas a 2026.');
  const iso=date.split('-').reverse().join('-'),m=+date.slice(3,5);
  if(!dates.has(iso)){
   if(!Number.isFinite(Date.parse(iso))||new Date(iso).toISOString().slice(0,10)!==iso)throw Error('Fecha de emisión inválida.');
   dates.add(iso);
  }
  if(seen.has(id)){duplicates++;return}
  seen.add(id);
  const v=Number(value.replace('$','')),status=clean(state);
  const inc=/EXTRAVIO|EXCEPCION|DECOMISADO|REMATADO|ENTREGADO PARCIAL/.test(status);
  add(all,v,0,0,inc);add(bucket(states,status),v,0,0,inc);
  if(status==='ANULADO')return;
  const kg=Number(weight)>0&&Number.isFinite(+weight)?+weight:0;
  const vol=[w,h,l].every(x=>+x>0&&Number.isFinite(+x))?w*h*l/1e6:0;
  if(!kg)invalidKg++;else valueKg+=v;
  if(!vol)invalidVol++;
  const place=clean(town).replace(/ DOMICILIO$/,'')||'SIN DATO';
  const region=lookup.get(place)??16;
  const dest=bucket(places,place);dest.region=region;
  const groups=[valid,months[m-1],bucket(days,iso),dest,areas[region],bucket(payments,pay),bucket(types,type)];
  if(kg)groups.push(bucket(weights,kg<=1?'Hasta 1 kg':kg<=5?'Más de 1 a 5 kg':kg<=20?'Más de 5 a 20 kg':'Más de 20 kg'));
  for(const a of groups)add(a,v,kg,vol,inc);
  const key=rut.toUpperCase().replace(/[.\s-]/g,'');
  if(!/^\d{6,9}[0-9K]$/.test(key)){missingClient++;return}
  if(!clients.has(key))clients.set(key,{n:0,v:0,h1:0,h2:0,months:new Set(),last:iso,label:''});
  const r=clients.get(key);
  r.n++;r.v+=v;r[m<=6?'h1':'h2']+=v;r.months.add(m);
  if(iso>=r.last)r.last=iso;
  if(named&&name){
   const label=name.trim().replace(/\s+/g,' ').replace(/\d[\d. -]{5,}[kK]?/g,'').trim().slice(0,65);
   if(!variants.has(key))variants.set(key,new Map());
   const freq=variants.get(key);
   freq.set(label,(freq.get(label)||0)+1);
   if(label&&freq.get(label)>(freq.get(r.label)||0))r.label=label;
  }
 });
 if(!valid.n||months.some(m=>!m.n))throw Error('Se necesitan órdenes de enero a diciembre de 2026.');
 if(duplicates)throw Error('Se detectaron OF repetidas. Revisa los duplicados antes de generar el informe.');
 const keys=[...dates].sort(),end=keys.at(-1),gaps=[];
 for(let t=Date.UTC(2026,0,1);t<=Date.parse(end);t+=86400000){
  const day=new Date(t).toISOString().slice(0,10);if(!dates.has(day))gaps.push(day);
 }
 const list=[...clients.values()].sort(compare('v')).map(({label,months,...r},i)=>({...r,name:label||'Cartera '+String(i+1).padStart(3,'0'),active:months.size,diff:r.h2-r.h1}));
 const segments=[empty('Una OF'),empty('2 a 11 OF'),empty('12 a 99 OF'),empty('100 OF o más')];
 for(const r of list){const s=segments[r.n===1?0:r.n<12?1:r.n<100?2:3];s.n++;s.v+=r.v;s.orders=(s.orders||0)+r.n}
 const quiet=list.filter(r=>r.last<'2026-10-01'),recover=quiet.filter(r=>r.active>=3),rise=list.filter(r=>r.h1>0&&r.diff>0).sort(compare('diff'));
 const market=list.slice(0,20),volume=list.slice().sort(compare('n')).slice(0,20);
 const daily=[...days.values()].sort((a,b)=>a.name.localeCompare(b.name));
 const events=[['CyberDay','2026-06-01','2026-06-03'],['CyberMonday','2026-10-05','2026-10-07'],['Previo a Navidad','2026-12-21','2026-12-23']].map(([name,start,end])=>{
  const period=offset=>daily.filter(d=>Date.parse(d.name)>=Date.parse(start)-offset&&Date.parse(d.name)<=Date.parse(end)-offset);
  const a=period(0),b=period(7*86400000);
  return {name,start,end,n:a.length===3?sum(a,'n'):null,b:b.length===3?sum(b,'n'):null};
 });
 return {all,valid,duplicates,invalidKg,invalidVol,valueKg,missingClient,dates:dates.size,end,gaps,months,events,
 states:[...states.values()].sort(compare('n')),payments:[...payments.values()].sort(compare('n')),types:[...types.values()].sort(compare('n')),weights:[...weights.values()].sort(compare('n')),
 areas,places:[...places.values()].filter(p=>p.name!=='SIN DATO').sort(compare('n')),missingPlace:places.get('SIN DATO')?.n||0,
 count:list.length,segments,market,volume,quiet:quiet.length,recover:recover.length,targets:recover.slice(0,8),rise:rise.slice(0,8),named,
 daily:daily.map(({name,n,v})=>({name,n,v}))};
}

function commercial(history){
 const rows=history.filter(m=>/^202[456]-\d\d$/.test(m.month)).map(m=>{
  const ok=!m.issues?.length&&!m.conflicts?.length;
  const daily=(m.rows||m.daily||[]).map(({day,sale,orders})=>({day,sale,orders})).sort((a,b)=>a.day.localeCompare(b.day));
  const sale=m.sale??(daily.length?sum(daily,'sale'):null),orders=m.orders??(daily.length?sum(daily,'orders'):null);
  const valid=ok&&Number.isFinite(sale)&&sale>0&&Number.isFinite(orders)&&orders>0&&
    (!daily.length||(sum(daily,'sale')===sale&&sum(daily,'orders')===orders));
  return {month:m.month,closed:!!m.closed&&valid,sale:valid?sale:null,orders:valid?orders:null,greenbox:m.greenbox,daily:valid?daily:[]};
 }).sort((a,b)=>a.month.localeCompare(b.month));
 let forecast=null;
 try{forecast=root.GestarkFuture?.reportOutlook(rows,'2026-12')?.annual}catch{/* Proyección opcional */}
 return {rows,forecast};
}
// Se serializa esta función sin dependencias para el visor privado y la copia portátil.
function renderReport(D){
 'use strict';
 const {all:A,valid:V,forecast:F,rows:H}=D;
 const months='Ene Feb Mar Abr May Jun Jul Ago Sep Oct Nov Dic'.split(' ');
 const long='enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const n=(x,p=0)=>Number.isFinite(x)?x.toLocaleString('es-CL',{maximumFractionDigits:p,minimumFractionDigits:p}):'—';
 const money=x=>Number.isFinite(x)?'$'+n(x):'—',mm=x=>Number.isFinite(x)?'$'+n(x/1e6,1)+' M':'—';
 const pct=(x,y,p=1)=>Number.isFinite(x)&&y>0?n(x/y*100,p)+' %':'—';
 const delta=(x,y)=>Number.isFinite(x)&&y>0?(x>y?'+':'')+pct(x-y,y):'—';
 const date=x=>x?+x.slice(8)+' '+months[+x.slice(5,7)-1].toLowerCase():'—';
 const sum=(r,k)=>r.length&&r.every(x=>Number.isFinite(x[k]))?r.reduce((a,b)=>a+b[k],0):null;
 const sort=(r,k)=>r.slice().sort((a,b)=>b[k]-a[k]);
 const byYear=y=>Array.from({length:12},(_,i)=>H.find(h=>h.month===y+'-'+String(i+1).padStart(2,'0'))||{daily:[]});
 const curr=byYear(2026),prev=byYear(2025),old=byYear(2024);
 const idx=curr.findIndex(m=>!m.closed),limit=idx<0?12:idx;
 const actual=curr.slice(0,limit),prior=prev.slice(0,limit).map(m=>m.closed?m:{}),gbDays=curr.flatMap(m=>m.daily).filter(r=>r.sale>0);
 const sales=sum(actual,'sale'),orders=sum(actual,'orders'),target=sum(actual,'greenbox'),base=sum(prior,'sale'),prevOrders=sum(prior,'orders');
 const range=limit?'Ene–'+months[limit-1]:'Sin cierre',through=limit?'enero a '+long[limit-1]:'sin meses cerrados';
 const cum=curr.filter(m=>m.sale>0),cut=cum.length&&cum.every((m,i)=>m===curr[i])?(cum.at(-1).closed?months[cum.length-1]:date(cum.at(-1).daily.at(-1)?.day)):'—';
 const amount=cut==='—'?null:sum(cum,'sale');
 const get=s=>D.states.find(t=>t.name===s)||{n:0,v:0};
 const delivered=get('ENTREGADO'),cancel=get('ANULADO'),redirect=get('REDESTINADO');
 const top=D.market.slice(0,5),exposure=sum(top,'v'),big=D.segments[3],nc=D.segments[0].n;
 const rm=D.areas[6],unknown=D.areas[16],away=V.n-rm.n-unknown.n;
 const avg=V.kg/(V.n-D.invalidKg),inc=V.inc,heavy=D.weights.find(r=>r.name==='Hasta 1 kg')?.n||0;
 const strong=sort(actual,'sale')[0],weak=sort(actual,'sale').at(-1);
 const busiest=sort(D.daily,'n')[0],topDays=sort(gbDays,'sale').slice(0,10);
 const weekdays=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'].map((name,i)=>{
  const r=gbDays.filter(d=>new Date(d.day).getUTCDay()===i);
  return {name,days:r.length,avg:r.length?sum(r,'sale')/r.length:null};
 }).filter(r=>r.days&&r.name!=='Sábado');
 const peak=sort(weekdays,'avg')[0];
 const chars=['#116956','#5486a0','#bd803f','#756aa3','#849993'];
 const note=s=>`<p class="note">${s}</p>`;
 const box=(t,html)=>`<section><h3>${t}</h3>${html}</section>`;
 const pair=(a,b)=>`<div class="pair">${a}${b}</div>`;
 const kpis=(...rows)=>`<div class="kpis">${rows.map(([label,val,sub])=>`<div><small>${label}</small><strong>${val}</strong><span>${sub||''}</span></div>`).join('')}</div>`;
 const call=(t,s)=>`<aside><b>${t}</b><span>${s}</span></aside>`;
 const table=(heads,rows,compact=false)=>`<div class="scroll"><table class="${compact?'compact':''}"><thead><tr>${heads.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(s=>`<td>${s}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 const bars=(r,k,fmt=n)=>r.map((x,i)=>`<div class="bar"><span>${esc(x.name)}</span><i><em style="width:${100*x[k]/(Math.max(...r.map(y=>y[k]))||1)}%;background:${chars[i?1:0]}"></em></i><b>${fmt(x[k])}</b></div>`).join('');
 const strip=(items,total)=>`<div class="strip">${items.map(([name,v],i)=>`<i title="${esc(name)} · ${n(v)}" style="width:${100*v/total}%;background:${chars[i]}"></i>`).join('')}</div><div class="legend">${items.map(([name,v],i)=>`<span><i style="background:${chars[i]}"></i>${esc(name)} <b>${pct(v,total,2)}</b></span>`).join('')}</div>`;
 const jump=(no,label)=>`<button class="jump screen" data-jump="${no}">${label} →</button>`;
 const steps=arr=>arr.map(([a,b],i)=>`<div class="step"><mark>0${i+1}</mark><div><b>${a}</b><p>${b}</p></div></div>`).join('');
 const tab=(key,opts,sel)=>`<div class="tabs screen">${opts.map((x,i)=>`<button data-key="${key}" data-opt="${i}" aria-pressed="${sel===i}">${x}</button>`).join('')}</div>`;
 const chart=(arr,fmt=mm,labels=months)=>{const max=Math.max(...arr,1);return `<div class="plot">${arr.map((x,i)=>`<div><b>${Number.isFinite(x)?fmt(x):'—'}</b><i style="height:${110*(x||0)/max}px;background:${x===max?'#116956':'#96beb5'}"></i><span>${labels[i]}</span></div>`).join('')}</div>`};
 const label=t=>esc(t.toLowerCase().replace(/\b[a-z]/g,x=>x.toUpperCase()).replace('Nunoa','Ñuñoa').replace('Vina Del Mar','Viña del Mar').replace('Concepcion','Concepción').replace('Maipu','Maipú').replace('Valparaiso','Valparaíso').replace('Presuncion','Presunción').replace('Excepcion','Excepción').replace('Extravio','Extravío').replace('Transito','tránsito').replace('Cta Cte','Cuenta corriente').replace('Por Pagar','Por pagar').replace('Chillan','Chillán').replace('Penalolen','Peñalolén').replace('Pucon','Pucón'));
 const navNames=['Panorama','Ventas','Cartera','Operación','Decisiones','Historia comercial','Jornadas y eventos','Retención','Top 20 por valor','Top 20 por OF','Mapa regional','Destinos','Calidad','Capacidad','Ingresos','Escenarios 2027','Plan de trabajo','Fuentes'];
 let pos=0,full=false,scenario=1,metric=0,region=16,orderBy=0,month=Math.max(0,limit-1);
 function page(i,title,subtitle,body,source='Consolidado OF · excluye anuladas'){
  return `<article id="s${i}" class="${i>5?'detail':''}"><div class="brand"><b><span class="stars">✦<em>✦</em><u>✦</u></span> Gestark</b><span>CHICUREO &nbsp; / &nbsp; INFORME ANUAL 2026</span><strong>${String(i).padStart(2,'0')}</strong></div><div class="tag">${i>5?'ANÁLISIS':'GERENCIA'} &nbsp;·&nbsp; ${navNames[i-1]}</div><h1>${title}</h1><p class="intro">${subtitle}</p>${body}<footer><span>${source}</span><span>Uso interno · CLP · OF al ${date(D.end)}</span></footer></article>`;
 }
 const scenarios=F?.scenarios?.every(r=>r.sale>0&&r.orders>0)?F.scenarios:[];
 const scenarioNames=['Conservador','Base','Optimista'];
 const change=(value,ref)=>value===ref?'se mantiene':(value>ref?'sube':'baja')+' un '+pct(Math.abs(value-ref),ref);
 const trend=base&&sales?delta(sales,base):'—';
 const annualTarget=sum(curr,'greenbox');
 const rates=D.places.filter(x=>x.n>=200).map(x=>({...x,rate:x.inc*1000/x.n})).sort((a,b)=>b.rate-a.rate||b.n-a.n);
 const metaText=target&&sales?(sales>=target?'Sobre la meta por ':'Brecha de ')+money(Math.abs(target-sales)):'Meta pendiente';
 const trendText=base&&sales?`Las ventas ${sales>=base?'crecen':'caen'} un ${pct(Math.abs(sales-base),base)}${target?(sales>=target?' y superan la meta':' y quedan bajo la meta'):''}`:'Balance comercial y operativo';
 function build(){
 const pages=[];
 const growth=delta(orders,prevOrders),ticket=orders?sales/orders:null;
 const selected=actual[month]||{},ref=prior[month]||{};
 const focus=actual.length?`<div class="focus screen"><select aria-label="Detalle del mes" id="month">${actual.map((x,i)=>`<option value="${i}" ${month===i?'selected':''}>${long[i][0].toUpperCase()+long[i].slice(1)}</option>`).join('')}</select><span>${money(selected.sale)} · ${n(selected.orders)} OF</span><span>${pct(selected.sale,selected.greenbox)} de la meta</span><span>${delta(selected.sale,ref.sale)} anual</span></div>`:'';
 
 pages.push(page(1,trendText,`De ${through} frente a 2025. ${orders&&prevOrders?'El volumen de OF de Greenbox '+change(orders,prevOrders)+' y el ticket promedio '+change(ticket,base/prevOrders)+'.':'Comparación sujeta al cierre de Greenbox.'}`,
 kpis(['Ventas · '+range,mm(sales),money(sales)],['Cumplimiento · '+range,pct(sales,target),metaText],['OF emitidas al '+date(D.end),n(A.n),'Incluye '+n(cancel.n)+' anuladas'],['Entregadas',pct(delivered.n,A.n,2),n(delivered.n)+' registradas'])+
 pair(box('Dónde se concentra el negocio',`<div class="hero">${pct(exposure,V.v)}</div><p>del valor nominal depende de cinco remitentes. Juntos suman ${n(sum(top,'n'))} envíos.</p>`+jump(3,'Explorar cartera')),
 box('Prioridades para la reunión',steps([['Proteger la cartera',`Revisar ${n(D.recover)} cuentas con actividad en tres o más meses y sin OF desde octubre.`],['Preparar los picos',`El ${date(busiest.name)} hubo ${n(busiest.n)} OF sin anulación. Revisar turnos y retiros para días similares.`]])))+
 call('Dos cortes',`Greenbox al ${cut} · ${money(amount)} en ventas registradas. OF al ${date(D.end)} · ${money(V.v)} de valor nominal sin anuladas. Son bases distintas.`),'Greenbox · meses cerrados / OF · estados al corte'));
 const series=[actual.map(x=>x.sale),actual.map(x=>x.orders),actual.map(x=>x.sale/x.orders)][metric];
 pages.push(page(2,'Qué impulsa las ventas',`${range} · La comparación considera únicamente meses cerrados. Las entregas se registran por separado.`,
 kpis(['OF Greenbox',n(orders),growth+' frente a 2025'],['Ticket promedio',money(ticket),'Venta de envío por OF'],['Meta del año',mm(annualTarget),pct(amount,annualTarget)+' al '+cut],['Variación en ventas',trend,'Mismos meses de 2025'])+
 box(['Venta por emisión · millones de pesos','OF mensuales','Venta promedio por orden'][metric],tab('metric',['Ventas','Órdenes','Ticket'],metric)+chart(series,metric===0?x=>n(x/1e6,1):metric===1?n:money)+focus)+
 call('Máximo y mínimo',strong?`Mayor venta en ${long[+strong.month.slice(5)-1]} (${money(strong.sale)}). La menor fue en ${long[+weak.month.slice(5)-1]} (${money(weak.sale)}).`:'Faltan cierres comerciales.')+jump(6,'Ver comparativa y metas'),'Greenbox · venta de envíos · incluye sábados en totales'));
 pages.push(page(3,'El peso de los clientes frecuentes',`${n(big.n)} remitentes con al menos 100 órdenes generan el ${pct(big.v,V.v)} del valor nominal.`,
 kpis(['Remitentes',n(D.count),'Identificados por RUT'],['Recurrentes',n(D.count-nc),'Dos o más órdenes'],['Una sola OF',n(nc),pct(nc,D.count)+' de la cartera'],['Frecuencia media',n((V.n-D.missingClient)/D.count,1),'OF por remitente'])+
 box('Participación por frecuencia',table(['Envíos por remitente','Remitentes','Órdenes','Valor nominal','Participación'],D.segments.map(x=>[x.name,n(x.n),n(x.orders||0),money(x.v),pct(x.v,V.v)])))+
 call('Exposición',`Sin los cinco mayores remitentes, el valor nominal pasaría de ${mm(V.v)} a ${mm(V.v-exposure)} si el resto se mantuviera igual. Es una simulación, no una pérdida prevista.`)+jump(8,'Ver oportunidades')+jump(9,'Ver principales clientes')));
 pages.push(page(4,'Carga y calidad del servicio','Los estados reflejan la situación al corte. Una OF abierta todavía puede completar su entrega.',
 kpis(['Peso registrado',n(V.kg/1000,1)+' t',n(avg,2)+' kg por OF válida'],['Volumen estimado',n(V.m3)+' m³','Dimensiones en cm'],['Incidencias',n(inc),n(1000*inc/V.n,2)+' por mil sin anular'],['Fuera de la RM',pct(away,V.n),n(away)+' OF asignadas'])+
 pair(box('Estado de las '+n(A.n)+' OF',strip([['Entregadas',delivered.n],['Anuladas',cancel.n],['Redestinadas',redirect.n],['Otras',A.n-delivered.n-cancel.n-redirect.n]],A.n)+note('Incidencias agrupadas por excepción, presunción de extravío, entrega parcial, decomiso o remate.')),
 box('Regiones con mayor demanda',bars(sort(D.areas.slice(0,16),'n').slice(0,5),'n'))) +
 call('Capacidad',`El ${pct(heavy,V.n-D.invalidKg)} de las OF con peso válido registra hasta 1 kg. Evaluar una fila rápida para bultos livianos en jornadas de alta demanda.`)+jump(11,'Explorar mapa')+jump(13,'Ver incidencias'),'Estados · todas las OF / Peso y destinos · sin anuladas'));
 const scenarioTable=scenarios.length?table(['Escenario','Venta estimada','OF estimadas','Ticket','OF por mes'],scenarios.map((x,i)=>[scenarioNames[i],money(x.sale),n(x.orders),money(x.sale/x.orders),n(x.orders/12)]),true):note('Sin histórico suficiente para estimar ventas y órdenes.');
 pages.push(page(5,'Tres decisiones para 2027','Propuesta para gerencia · los escenarios sirven para dimensionar recursos y no constituyen metas aprobadas.',
 box('Escenarios comerciales',scenarioTable)+steps([['Acordar un plan de retención',`Asignar un responsable a las cinco cuentas que concentran ${mm(exposure)} y revisar cada mes su actividad.`],['Ajustar turnos antes de campañas',`Contrastar la dotación disponible con el máximo de ${n(busiest.n)} OF diarias y medir el tiempo de espera.`],['Revisar excepciones cada semana',`Separar los ${n(inc)} casos por causa y etapa antes de atribuirlos a la agencia o a la red.`]])+
 jump(16,'Simular escenarios')+jump(17,'Abrir plan de trabajo'),'Gestark · proyección con cierres Greenbox hasta '+(limit?months[limit-1]:'—')+' 2026'));


 pages.push(page(6,'Tres años de ventas por emisión','Ticket y OF de 2026. La variación compara las ventas con el mismo mes de 2025. El asterisco indica un mes sin cerrar.',
 table(['Mes','2024','2025','2026','OF 2026','Ticket','Meta 2026','Var. anual'],months.map((m,i)=>{
  const r=curr[i];
  return [m+(!r.closed?' *':''),money(old[i].sale),money(prev[i].sale),money(r.sale),n(r.orders),money(r.orders?r.sale/r.orders:null),money(r.greenbox),r.closed&&prev[i].closed?delta(r.sale,prev[i].sale):'—']
 }).concat([[range,money(sum(old.slice(0,limit),'sale')),money(base),money(sales),n(orders),money(ticket),money(target),trend]]),true)+
 note('Guion = dato no disponible o sin validar. Si falta una venta mensual se omite el total de ese período. Solo se utiliza la meta Greenbox.'),'Greenbox · ventas de envíos en pesos chilenos'));
 pages.push(page(7,'Dónde reforzar la atención',peak?`La mayor venta promedio se registró el ${peak.name.toLowerCase()}, con ${money(peak.avg)} por jornada registrada.`:'Se necesita detalle diario para comparar jornadas.',
 pair(box('Diez días con mayor venta · Greenbox',table(['Fecha','Venta','OF'],topDays.map(x=>[date(x.day),money(x.sale),n(x.orders)]),true)),
 box('Promedio por día · Greenbox',bars(sort(weekdays,'avg'),'avg',money)+note('Solo jornadas con ventas. Sábados incluidos en los totales y excluidos de este gráfico.')+
 '<h3>Envíos durante campañas · OF</h3>'+table(['Período','OF','Var.'],D.events.map(x=>[x.name+' · '+date(x.start)+'–'+Number(x.end.slice(8)),n(x.n),delta(x.n,x.b)]),true)))+
 note('Cada ventana de tres días se compara con los mismos días de la semana previa. La diferencia no permite atribuir el cambio a la campaña.'),'Greenbox al '+cut+' / OF sin anulaciones · fechas Cyber según CCS'));
 pages.push(page(8,'A quién volver a contactar',`De ${n(D.quiet)} remitentes sin envíos en el cuarto trimestre, ${n(D.recover)} habían enviado en tres o más meses. Son candidatos a revisión.`,
 pair(box('Mayor aumento de valor',table(['Remitente','Cambio S2 − S1'],D.rise.map(x=>[esc(x.name),money(x.diff)]),true)),
 box('Oportunidades de reactivación',table(['Remitente','Última OF','Valor'],D.targets.map(x=>[esc(x.name),date(x.last),mm(x.v)]),true)))+
 call('Criterio',`Izquierda · aumento absoluto entre semestres con actividad en ambos. Derecha · cuentas sin actividad desde octubre, ordenadas por valor acumulado. Confirmar estacionalidad antes del contacto.`)+note('Segundo semestre hasta el '+date(D.end)+'. Los códigos de cartera corresponden al orden por valor en este corte.')));
 for(const [j,group] of [D.market,D.volume].entries()){
  pages.push(page(9+j,j?'Los 20 mayores por volumen':'Los 20 mayores por valor',`Este grupo representa el ${pct(sum(group,'n'),V.n)} de los envíos y el ${pct(sum(group,'v'),V.v)} del valor nominal.`,
  pair(...[0,10].map(start=>box('Puestos '+(start+1)+' a '+(start+10),table(['Remitente','OF','Valor','Meses'],group.slice(start,start+10).map((x,i)=>[String(start+i+1).padStart(2,'0')+' · '+esc(x.name),n(x.n),mm(x.v),n(x.active)]),true))))+
  note('Meses con al menos una OF. M = millones de pesos. '+(D.named?'Uso restringido. Se muestra el último nombre disponible por RUT.':'Identificadores anónimos compartidos entre ambos rankings.'))));
 }
 // BCN / OCHA ROLAC via geoBoundaries CHL-ADM1-47653553 (CC BY 3.0 IGO).
 // Simplificado, recortado a Chile continental e islas próximas y adaptado al visor.
 const outline=["M80,18 78,20 70,19 65,21 64,16 65,12 64,11 70,9 71,7 71,3 72,3 74,1 77,7 79,8 78,9 79,11Z", "M65,21 72,19 75,19 76,20 80,18 87,23 83,27 85,28 85,30 82,31 84,34 83,35 86,37 85,38 85,42 81,45 76,46 74,49 71,46 68,46 66,42 67,30Z", "M85,90 80,91 79,96 74,98 65,97 62,98 61,99 61,98 60,96 63,90 62,82 63,78 62,74 64,71 63,69 61,70 62,69 62,67 62,66 62,65 64,65 65,63 68,46 71,46 74,49 76,46 81,45 86,41 89,45 90,53 92,54 92,57 93,59 93,62 96,63 101,62 103,64 99,76 88,80 86,82 85,85 87,88 85,89Z", "M85,91 84,92 87,100 85,102 84,104 88,109 88,110 86,110 85,112 84,111 82,112 82,113 80,115 78,120 72,126 71,134 68,136 69,138 66,139 65,137 63,137 62,133 58,134 56,137 55,135 51,135 51,132 55,125 56,118 58,117 57,112 59,110 59,108 61,102 61,99 65,97 74,98 77,97 79,96 80,91Z", "M52,135 55,135 56,137 58,134 62,133 63,137 65,137 66,139 69,138 70,142 69,145 70,146 69,148 67,148 65,155 65,156 64,157 63,157 62,161 63,165 66,166 64,167 65,170 60,167 57,167 53,169 51,169 51,164 49,151 50,147 51,147 53,146 52,144 54,143 53,137Z", "M60,167 67,172 68,178 66,180 64,178 63,179 62,178 57,178 57,180 55,181 54,182 53,183 53,185 52,186 53,187 51,187 51,188 49,189 47,189 50,184 49,183 50,182 48,179 51,178 52,174 52,171 51,169 53,169 57,167Z", "M63,178 66,180 67,179 68,182 69,181 71,182 69,187 71,192 68,193 66,190 65,190 63,188 59,189 58,191 56,192 54,190 49,189 51,187 53,187 52,186 53,185 53,183 54,182 55,181 57,180 57,178 62,178 63,179Z", "M47,189 50,190 54,190 56,192 58,191 59,189 63,188 65,190 66,190 68,194 65,198 66,199 64,201 55,199 53,199 53,200 49,199 49,200 45,197 46,191Z", "M54,199 64,201 64,203 62,204 63,205 64,208 65,210 64,211 64,214 62,214 60,217 58,217 57,218 56,217 53,219 45,214 44,215 41,215 42,214 40,214 40,213 37,213 39,210 38,208 43,202 45,197 49,200 49,199 53,200Z", "M56,217 57,220 56,220 55,222 56,223 54,224 56,225 51,224 51,225 43,226 43,224 41,223 38,223 39,222 39,221 36,217 37,212 42,214 41,215 44,215 45,214 53,219Z", "M36,217 39,221 39,222 38,222 38,223 41,223 43,224 42,226 51,225 51,224 56,225 54,227 56,229 55,232 57,236 53,236 50,239 49,236 47,236 41,233 40,231 33,231 33,232 34,233 32,236 33,237 30,239 31,241 30,240 28,241 29,237 27,232 27,230 26,228 27,226 32,226 32,221 33,219 33,221 34,221 34,219Z", "M57,237 57,240 59,242 58,244 52,246 53,250 51,253 51,254 46,251 43,253 35,252 36,250 32,251 31,251 28,241 30,240 31,241 30,239 33,237 32,236 34,233 33,232 33,231 40,231 41,233 47,236 49,236 50,239 53,236Z", "M49,253 49,256 50,257 49,259 48,259 48,260 50,262 48,263 46,265 39,266 33,262 26,261 26,258 29,256 29,257 31,258 32,257 31,257 33,257 31,256 32,256 32,255 33,255 32,254 33,253 31,254 31,255 30,256 30,257 30,255 31,251 34,250 36,250 35,252 43,253 46,251Z", "M26,261 33,262 39,266 48,265 46,266 48,270 47,273 49,282 47,283 44,282 44,285 45,286 44,289 44,291 49,294 49,296 46,297 47,298 50,300 48,301 50,303 49,304 47,303 45,303 42,302 42,300 40,301 37,301 36,299 36,301 34,301 34,298 33,296 36,295 36,293 38,293 36,292 37,291 36,290 36,289 36,287 40,287 38,287 37,284 36,284 39,283 40,286 41,286 40,284 41,284 40,283 42,283 40,282 41,280 39,281 38,281 36,280 37,279 38,278 40,278 42,277 42,274 41,277 40,277 39,277 35,275 34,275 33,276 34,277 32,277 32,278 26,278 27,276 28,277 29,275 30,275 26,275 26,276 24,275 25,273 23,269 25,268 25,266 26,265 26,264 25,263ZM25,279 29,279 28,280 29,282 29,283 30,284 27,285 26,286 28,287 25,287 25,288 29,291 26,290 29,294 26,293 26,295 27,296 24,295 25,296 25,297 24,296 23,297 23,296 22,297 21,296 18,295 21,291 21,287 21,284 22,282 23,280 22,279 24,278 24,279 23,279Z", "M8,355 8,354 9,354 9,355 9,356 8,356 6,357 5,357 6,356 5,356 5,354 6,355ZM7,351 8,349 8,350 8,351 9,351 9,352 10,353 10,354 11,354 11,355 10,355 9,357 10,356 9,356 8,355 9,354 8,354 9,353 7,354 6,353 8,353 8,352 6,352 5,350 7,350ZM9,350 13,351 13,352 14,351 13,353 14,352 14,353 12,354 10,352 11,351 10,351ZM12,348 12,349 14,350 13,350 12,350 11,350 13,351 10,350 11,349 10,349 9,350 9,349 10,348 11,348ZM15,351 15,352 17,354 15,354 16,356 18,356 18,357 12,356 12,355 14,353 14,355 14,354 15,355 14,352ZM19,320 20,321 19,321 20,322 21,323 18,323 20,323 18,324 17,322 18,322ZM22,348 23,347 22,347 24,348 26,348 25,349 23,348 23,349 20,349 17,348 19,347 21,348 20,347ZM20,314 24,315 18,315 19,315ZM23,310 25,312 23,311 23,312 20,313 19,312 21,312 22,312 18,311 19,311 20,311 20,310ZM23,321 24,322 24,323 22,323 22,322 22,321ZM25,319 24,319 23,319 22,319 21,319 21,318 23,317 23,318 24,318 25,318ZM25,315 26,316 26,317 26,318 25,318 23,318 25,317 22,317 21,317 21,316 20,317 21,315ZM25,326 27,327 26,329 25,328 26,328 24,327ZM27,325 27,327 25,326 26,325 24,326 24,325 25,325 26,324ZM27,320 28,322 27,322 28,323 27,324 26,323 25,323 25,322 26,320ZM26,310 27,310 27,311 28,310 26,312 27,312 28,312 24,310 25,311 25,310ZM14,335 11,334 13,331 11,332 10,334 10,333 9,333 9,334 8,334 7,333 5,334 6,335 5,336 8,335 7,335 7,336 8,336 8,337 6,337 4,336 5,333 6,333 6,332 7,331 8,332 8,331 9,331 10,332 9,330 11,331 10,330 11,330 11,329 13,330 13,328 14,329 16,328 14,328 14,327 16,327 17,327 15,327 15,325 13,327 11,328 11,327 14,326 11,326 12,326 11,325 12,325 13,325 15,324 17,325 18,325 17,326 18,326 18,327 19,326 18,324 20,325 22,324 22,325 23,326 22,327 22,328 19,328 21,328 23,327 23,328 20,329 18,329 19,329 22,329 25,330 23,329 26,329 23,333 25,332 26,332 27,333 27,332 26,331 28,330 30,331 30,330 31,330 31,331 29,330 28,329 30,327 31,327 31,326 32,326 30,326 31,325 34,325 33,325 33,324 32,324 28,325 30,323 32,323 33,322 31,322 29,323 28,324 29,320 30,320 30,321 30,319 32,318 33,319 34,320 36,321 37,320 36,319 35,320 31,318 30,318 29,318 28,317 31,317 30,314 33,314 37,312 38,313 38,312 39,312 40,312 40,311 41,311 37,311 38,310 40,310 39,309 39,307 38,308 38,309 37,308 35,308 36,307 32,306 34,306 33,306 33,305 31,306 31,305 32,305 32,304 33,304 33,303 34,302 34,301 35,302 36,301 36,302 37,302 38,302 36,300 34,300 36,299 37,301 40,301 42,300 42,302 45,303 48,303 49,304 47,305 48,308 53,308 56,309 56,310 55,310 54,313 45,312 45,314 51,315 53,318 51,319 52,321 48,321 48,325 50,325 50,326 49,327 48,328 47,328 48,329 49,329 50,334 46,336 47,340 45,340 46,341 42,343 42,345 41,346 40,346 40,348 41,349 43,353 41,353 41,355 39,355 40,358 37,360 35,360 33,363 23,357 21,357 20,357 21,356 20,356 19,357 19,356 21,354 24,356 23,354 25,354 22,354 22,353 20,353 21,353 23,353 24,353 20,351 17,350 18,350 19,349 16,350 16,349 17,348 20,349 20,352 21,351 21,352 22,351 21,349 21,350 22,349 23,349 25,349 25,350 26,349 26,350 26,351 28,351 27,352 28,352 29,352 29,351 30,351 30,352 31,352 32,352 33,351 33,350 32,351 32,349 31,351 28,349 29,349 27,349 27,348 30,349 33,349 34,349 34,350 29,348 29,347 26,346 27,345 26,345 27,344 26,344 26,347 24,347 23,346 21,347 19,346 17,347 18,346 16,346 15,346 16,345 17,345 16,344 17,344 19,345 17,346 18,345 20,345 20,346 21,346 22,346 22,345 21,345 23,345 22,344 24,343 20,344 21,343 22,343 19,344 19,343 18,343 20,342 18,342 17,342 20,340 21,340 21,342 22,341 21,341 22,342 22,340 23,340 23,339 24,340 24,341 24,338 21,339 21,338 22,338 23,338 25,337 21,336 22,336 19,335 20,335 22,335 22,334 21,335 17,335 16,335 18,335 16,336 15,336ZM29,325 31,325 30,325 29,327 28,328 27,329 28,329 27,330 27,326 28,326 28,325ZM35,308 34,310 36,308 38,310 36,311 35,310 37,311 36,312 32,314 30,313 32,313 30,310 30,311 32,311 31,310 33,310 32,308 34,309 34,308 33,308Z", "M10,387 10,388 11,387 12,387 11,388 10,389 10,390 8,391 8,389 9,387ZM8,377 8,378 11,378 9,378 9,379 8,379 9,380 8,380 8,381 7,381 7,380 6,380 7,379 6,378ZM5,368 6,368 6,367 7,367 7,368 10,371 8,370 9,371 7,370 4,370 5,370 4,369 5,369 6,369ZM5,362 6,362 8,360 8,361 9,361 6,363 4,363ZM9,358 11,359 10,360 11,360 10,361 9,360 9,361 8,359 8,360 6,361 5,360 6,360 4,360 4,359 5,359 6,358 7,358 6,359 7,359 8,358 9,359ZM7,373 8,372 8,373 10,372 10,373 11,374 12,373 12,374 14,374 13,374 13,373 14,373 13,375 12,375 11,375 10,376 11,376 9,377 11,377 10,377 8,377 9,375 8,376 8,375 7,376 6,376 7,374 9,374 10,375 10,374ZM12,361 13,361 13,364 11,362 9,362 10,362 10,361 11,361 10,360ZM12,393 12,394 14,393 14,394 12,395 13,396 12,396 11,396 11,395 11,394ZM8,368 10,366 8,367 9,366 8,366 8,365 7,366 6,364 8,363 7,364 8,364 9,365 10,365 12,365 9,363 11,365 11,364 10,363 12,363 11,363 13,364 13,365 13,363 14,363 14,362 15,362 12,360 14,360 14,361 15,361 13,359 12,359 14,359 14,358 11,358 12,358 13,358 14,357 15,357 16,358 16,359 15,359 17,357 18,357 18,359 17,360 16,360 18,360 17,361 18,362 18,364 17,366 18,368 17,367 16,368 18,369 17,369 18,370 18,371 17,370 17,372 16,371 16,373 16,372 14,373 13,372 15,371 13,371 12,371 13,370 14,371 14,370 15,370 16,370 15,369 13,369 12,368 14,368 13,367 15,368 15,366 14,366 16,365 15,365 16,364 14,364 13,366 12,367 12,366 11,366 10,367 11,368 11,369 11,370 12,369 11,371 10,370 9,368 10,368ZM15,393 16,393 15,395 15,394 16,394 14,396 13,397ZM16,386 17,387 15,386 17,388 14,387 14,388 11,389 12,387 14,386ZM16,380 17,380 17,381 18,381 17,382 18,383 18,382 19,384 18,384 17,383 16,384 15,385 15,384 14,384 16,383 13,384 14,383 13,383 12,383 13,382 12,382 15,382 16,381 16,382 15,380ZM14,380 15,380 15,381 14,381 15,382 16,381 12,382 13,381 12,380 13,380ZM21,382 20,381 19,382 19,380 16,379 19,378 17,378 17,377 15,378 19,377 19,379 20,380 18,379ZM21,396 26,398 25,399 26,399 24,399 23,398 22,396 20,396ZM21,390 22,390 23,391 22,392 23,392 23,393 25,393 25,394 24,393 24,394 23,394 20,392 22,391ZM14,403 19,406 22,406 21,406 24,407 24,406 25,407 26,407 27,408 27,407 28,409 29,409 29,408 31,409 30,409 33,410 30,410 29,410 27,410 27,409 26,408 25,408 22,407 23,407 22,408 20,407 20,408 19,408 19,407 18,406 17,406 17,405 16,406 15,405ZM25,400 27,400 26,401 25,401 26,402 25,403 24,403 23,403 25,402 23,402 22,402 24,400 24,401ZM22,394 25,395 27,397 26,397 25,396 24,396 22,395ZM27,411 30,411 28,412 30,413 29,413 27,412 27,413 25,411 29,411ZM34,411 34,412 35,411 35,412 36,412 35,414 36,413 36,411 37,412 38,412 37,413 38,413 38,414 41,413 39,414 40,414 40,415 41,414 42,414 43,414 42,415 44,415 43,416 42,416 41,415 41,416 40,416 42,417 41,417 40,417 41,418 40,418 39,418 39,419 38,419 38,418 37,419 36,419 35,419 34,419 36,418 35,418 34,418 37,418 36,417 38,417 38,416 36,416 37,415 36,415 35,416 34,417 33,416 36,414 33,414 32,414 34,414 35,413 31,413 32,413 29,412 32,412 33,411 32,411ZM52,402 52,404 47,406 45,408 44,408 43,407 42,407 43,408 41,407 39,407 39,408 41,409 39,409 40,410 39,410 38,410 41,412 39,412 31,408 33,409 35,408 37,410 36,408 37,409 37,408 38,408 37,407 35,407 36,407 35,405 34,405 36,404 38,403 39,404 37,405 38,405 40,404 41,405 44,402 45,403 46,402 48,403ZM47,416 47,417 48,417 48,416 50,417 49,418 48,418 50,419 48,420 46,418 49,420 47,421 48,421 46,421 46,420 47,420 44,420 46,419 44,419 45,419 44,418 43,419 42,421 41,420 41,421 42,422 39,422 41,422 40,421 39,421 39,420 41,419 42,419 43,418 44,417 42,417 46,417 45,416ZM65,428 61,429 62,429 63,429 60,429 63,430 64,429 65,429 64,430 65,430 63,431 64,431 62,431 62,430 60,430 57,430 57,429 58,428 58,429ZM52,427 57,427 58,428 56,428 54,427 53,428 52,428ZM51,417 52,417 52,419 53,417 54,418 55,420 55,419 57,419 56,420 57,420 57,421 55,421 56,422 55,422 53,421 52,420 53,419 51,419 51,421 51,420 50,420 49,419 50,418 50,417ZM62,413 64,418 61,417 61,418 62,418 62,420 63,420 63,419 65,420 66,421 61,420 59,419 58,418 59,417 58,416 59,416 61,416 60,414ZM58,421 62,422 60,423 60,425 60,424 61,425 66,424 65,423 67,424 63,422 62,421 58,419 67,423 68,422 66,421 69,421 69,422 70,423 69,423 71,423 70,424 71,424 72,423 70,421 73,422 73,423 74,423 74,421 75,422 78,423 74,425 76,426 76,425 77,424 78,424 80,423 68,418 67,417 66,416 66,415 76,412 76,411 73,410 66,412 63,410 64,410 64,406 65,406 65,407 66,407 67,405 65,405 65,404 63,404 67,403 69,404 72,403 73,401 75,400 78,403 82,401 84,402 84,428 82,427 83,428 79,429 77,428 75,428 72,427 73,426 72,426 71,427 71,426 69,427 69,425 67,427 65,427 66,425 64,427 62,426 61,427 64,428 61,428 59,427 60,426 58,426 57,426 58,425 55,426 53,425 54,425 55,425 53,423 52,424 53,424 51,425 50,424 49,425 50,425 49,424 47,425 46,424 47,424 45,423 47,423 48,423 49,423 51,424 47,422 51,423 52,423 50,423 50,422 57,423ZM33,363 34,366 28,371 29,372 28,374 30,375 29,376 30,378 33,379 32,381 37,379 42,379 42,381 43,384 41,385 43,386 41,390 46,393 45,394 68,395 86,399 77,397 75,398 72,401 70,400 62,403 63,402 58,403 59,403 59,404 60,404 58,405 59,405 57,411 58,413 57,415 54,416 44,414 42,413 43,412 42,412 41,412 40,411 41,410 42,409 44,409 44,411 43,411 42,411 45,411 45,410 45,409 47,409 48,411 48,412 47,412 45,412 44,413 46,413 48,410 49,409 53,408 56,405 55,404 53,404 53,403 51,401 42,401 41,402 39,402 41,401 38,401 39,401 36,401 34,403 36,402 38,403 33,405 35,405 34,407 29,407 31,405 30,405 29,405 28,404 32,404 31,403 31,404 30,401 30,403 30,402 29,402 27,403 27,404 26,403 28,402 27,402 27,401 28,401 29,401 28,400 29,400 27,400 28,399 27,398 28,397 26,395 30,397 31,397 32,396 34,395 33,397 34,397 35,397 34,398 35,398 36,398 36,396 37,396 35,395 37,394 40,397 38,399 37,399 37,400 34,400 39,400 38,400 39,399 38,395 40,394 40,392 40,391 38,391 38,390 33,389 33,388 33,387 31,389 34,389 33,390 36,390 39,392 37,393 36,392 35,392 33,391 32,391 32,390 31,390 31,391 33,392 34,392 32,392 34,393 32,394 33,393 35,393 33,394 32,395 33,396 31,393 30,391 28,396 27,393 29,395 27,392 28,392 29,391 27,391 26,392 26,391 25,391 24,390 25,390 25,389 24,389 23,389 23,388 24,388 25,388 26,389 26,388 27,390 28,390 27,389 28,389 27,387 25,386 27,385 25,384 24,386 23,385 22,386 21,384 22,383 20,383 21,382 24,382 24,383 25,383 27,383 26,381 26,379 27,379 29,380 26,378 28,377 28,376 25,378 25,381 22,382 21,381 22,380 21,380 20,379 22,379 19,377 21,378 23,378 23,379 24,378 23,377 22,378 21,377 22,377 22,376 23,376 20,377 20,376 19,375 17,375 18,375 16,375 16,374 15,374 16,373 17,374 17,373 18,373 18,372 19,373 20,373 19,374 20,374 21,375 22,375 23,375 23,374 21,374 21,373 19,372 19,371 20,371 23,372 23,373 24,372 25,371 24,371 25,370 21,371 19,370 20,370 20,369 21,369 22,369 23,369 19,368 22,367 23,367 22,368 24,367 25,369 26,368 25,368 24,366 22,366 23,364 24,364 25,365 26,365 23,363 21,363 22,364 22,365 21,365 21,367 20,365 19,365 18,365 19,363 19,361 18,360 18,361 19,360 20,360 18,359 19,357 20,357 19,358 20,358 23,357ZM71,428 74,428 74,429 78,429 71,429 70,430 69,429 69,428 70,429 70,428 72,428ZM85,428 88,430 86,429 87,430 86,430 85,430 84,430 84,431 83,431 80,429 79,429 79,430 80,430 82,431 85,431 87,431 88,432 87,432 89,432 85,433 84,432 83,432 84,433 87,433 88,434 89,433 89,434 90,433 91,434 90,435 91,435 91,436 91,437 90,437 90,436 88,436 89,435 87,434 85,434 84,434 83,434 82,434 82,435 81,434 83,433 82,433 81,433 82,432 81,432 80,432 79,432 79,431 78,431 77,431 77,432 76,432 75,432 74,432 75,433 76,433 77,433 78,434 77,434 79,434 79,435 78,435 77,435 76,434 76,435 75,435 75,434 74,434 73,434 73,433 74,433 72,433 71,433 72,432 74,431 70,432 69,431 70,431 71,431 68,431 69,430 73,430 74,430 76,430 76,429 78,429 82,429 83,428 84,428ZM87,428 94,428 95,428 97,428 100,428 102,430 102,431 100,433 98,433 97,432 98,432 98,431 97,431 93,432 93,431 94,432 90,432 91,431 89,431 90,430 89,429Z"];
 const map=`<svg role="img" aria-label="Chile, volumen regional de órdenes" viewBox="0 0 115 448">${D.areas.slice(0,16).map((r,i)=>{
  return `<path data-area="${i}" d="${outline[i]}" style="cursor:pointer" stroke="white" stroke-width="0.6" fill="#09634f" fill-opacity="${.19+.81*Math.sqrt(r.n/Math.max(...D.areas.map(x=>x.n),1))}"><title>${r.name} · ${n(r.n)} OF</title></path>`
 }).join('')}</svg>`;
 pages.push(page(11,'Chile de norte a sur',`La Región Metropolitana concentra el ${pct(rm.n,V.n)} de las OF. El ${pct(away,V.n)} se dirige a otras regiones y el ${pct(unknown.n,V.n)} queda sin clasificar.`,
 `<div class="map">${map}<div>${D.areas.slice(0,16).map((r,i)=>`<button data-area="${i}"><span>${r.name}</span><i><em style="width:${r.n/Math.max(...D.areas.map(t=>t.n),1)*100}%"></em></i><b>${n(r.n)}</b><span>${pct(r.n,V.n)}</span><span>${mm(r.v)}</span></button>`).join('')}</div></div>`+
 note('Región · OF · participación · valor en millones. Mayor intensidad indica más órdenes. Mapa simplificado de Chile continental e islas cercanas. BCN y OCHA ROLAC vía <a href="https://www.geoboundaries.org/" target="_blank" rel="noopener">geoBoundaries</a> · <a href="https://creativecommons.org/licenses/by/3.0/igo/" target="_blank" rel="noopener">CC BY 3.0 IGO</a>.')));
 const dest=D.places.filter(r=>region===16||r.region===region);
 const ranked=sort(dest,orderBy?'v':'n').slice(0,15);
 pages.push(page(12,region===16?'Los destinos más frecuentes':D.areas[region].name,'Las comunas y localidades se agrupan por nombre de destino. Se comparan incidencias solo en destinos con 200 OF o más.',
 `<div class="controls screen"><select aria-label="Región" id="region">${[...D.areas.slice(0,16),{name:'Todo Chile'}].map((r,i)=>`<option value="${i}" ${region===i?'selected':''}>${r.name}</option>`).join('')}</select>${tab('orderBy',['Por volumen','Por valor'],orderBy)}</div>`+
 pair(box('Top 15 · '+(orderBy?'valor nominal':'órdenes'),table(['Destino','OF','Valor'],ranked.map(r=>[label(r.name),n(r.n),money(r.v)]),true)),
 box('Mayor valor nominal',bars(sort(dest,'v').slice(0,4).map(x=>({...x,name:label(x.name)})),'v',mm)+
 '<h3>Incidencias por mil OF</h3>'+table(['Destino','Casos','Por mil'],rates.filter(x=>region===16||x.region===region).slice(0,5).map(x=>[label(x.name),n(x.inc),n(x.rate,2)]),true)+note('Tasa por destino. No identifica la etapa responsable del incidente.')))));
 const open=D.states.filter(s=>/PENDIENTE|TRANSITO|NOMINADO|EN REPARTO/.test(s.name)).reduce((a,b)=>a+b.n,0);
 pages.push(page(13,'Qué requiere seguimiento',`${n(A.n)} órdenes únicas · ${n(D.duplicates)} duplicadas. Los estados se cuentan una sola vez por orden.`,
 kpis(['Entregadas',n(delivered.n),pct(delivered.n,A.n,2)],['Anuladas',n(cancel.n),money(cancel.v)+' nominales'],['Redestinadas',n(redirect.n),pct(redirect.n,A.n,2)],['En curso',n(open),'Pendientes o en tránsito'])+
 pair(...[0,Math.ceil(D.states.length/2)].map((start,i)=>box(i?'Otros estados':'Estados más frecuentes',table(['Estado','OF','%'],D.states.slice(start,start+Math.ceil(D.states.length/2)).map(x=>[label(x.name),n(x.n),pct(x.n,A.n,2)]),true))))+
 note('En curso incluye nominadas y en reparto. Una presunción de extravío no confirma pérdida. Las anulaciones reflejan el precio registrado, no un ingreso perdido.'),'Oficina de origen · todas las OF del archivo'));
 pages.push(page(14,'Capacidad logística',`Se registraron ${n(V.kg/1000,2)} toneladas. El valor nominal por kilo fue de ${money(D.valueKg/V.kg)} en los registros con peso válido.`,
 pair(box('Carga mensual',table(['Mes','OF','Toneladas','m³ est.'],D.months.map((x,i)=>[months[i],n(x.n),n(x.kg/1000,2),n(x.m3,1)]),true)),
 box('Distribución por peso',bars(D.weights,'n')+note('Clasificación para planificación. Hasta 1 kg, liviano. Más de 1 a 5 kg, mediano. Más de 5 kg, pesado.')+
 '<h3>Calidad del registro</h3>'+steps([['Peso',`${n(D.invalidKg)} OF sin peso positivo se excluyen del promedio y del cálculo por kilo.`],['Dimensiones',`${n(D.invalidVol)} OF sin las tres medidas positivas. Volumen aproximado con ancho × alto × largo en cm, una caja por OF.`]])))));
 const mix=arr=>table(['Tipo','OF','% OF','Valor nominal','% valor','Promedio'],arr.map(x=>[label(x.name),n(x.n),pct(x.n,V.n),money(x.v),pct(x.v,V.v),money(x.v/x.n)]));
 pages.push(page(15,'Cómo se compone el valor',`Las órdenes sin anulación suman ${money(V.v)}, con un promedio nominal de ${money(V.v/V.n)} por envío.`,
 box('Modalidad de pago',mix(D.payments))+box('Modalidad de entrega',mix(D.types))+
 call('Lectura',`Los dos cuadros desglosan las mismas ${n(V.n)} órdenes. El tipo de pago no acredita que una factura esté pagada. El valor nominal no sustituye las ventas de Greenbox.`)));
 const plan=scenarios[scenario],baseKg=V.kg/V.n;
 pages.push(page(16,'Cuánta capacidad prever','La proyección usa el historial comercial cerrado de Gestark. Para convertir órdenes a carga se mantiene el peso registrado por OF del consolidado.',
 scenarioTable+tab('scenario',scenarioNames,scenario)+
 (plan?kpis([scenarioNames[scenario]+' · peso anual',n(baseKg*plan.orders/1000,1)+' t','Estimación de carga'],['Promedio mensual',n(plan.orders/12)+' OF',mm(plan.sale/12)+' en ventas'],['Volumen anual',n(V.m3/V.n*plan.orders)+' m³','Con cobertura actual']):'')+
 (scenarios.length?box('Carga estimada según escenario',table(['Escenario','OF al mes','Toneladas al mes','m³ al mes'],scenarios.map((x,i)=>[scenarioNames[i],n(x.orders/12),n(baseKg*x.orders/12000,1),n(V.m3/V.n*x.orders/12,1)]),true)):'')+
 note('Modelo estacional con tendencia interanual amortiguada. Frente al escenario base, el conservador reduce gradualmente las OF un 5 % y el ticket un 2 % hacia diciembre. El optimista invierte esos ajustes. La estimación de carga incluye ceros en datos faltantes y puede subestimarse.'),'Proyección de Gestark · 2027 · supuestos de planificación'));
 pages.push(page(17,'Plan de trabajo para gerencia','Propuestas para el primer trimestre. El avance se puede revisar cada mes con tres responsables.',
 box('Acciones sugeridas',table(['Área','Acción prioritaria','Indicador de seguimiento'],[
 ['Comercial','Revisar las cinco cuentas principales','Participación y OF por cuenta'],
 ['Comercial','Validar '+n(D.recover)+' posibles reactivaciones','Cuentas que vuelven a enviar'],
 ['Operaciones','Clasificar motivos de anulación','Anulaciones por mil OF'],
 ['Postventa','Revisar excepciones por etapa','Casos abiertos y resueltos'],
 ['Jefatura','Ajustar turnos durante campañas','OF por hora y tiempo de espera'],
 ['Comercial','Ofrecer retiro a clientes recurrentes','Pilotos y envíos adicionales']
 ]))+call('Antes de ampliar la dotación','Medir durante cuatro semanas las llegadas por hora, la dotación y la espera. Comparar jornadas similares con y sin refuerzo antes de decidir.')+
 note('La planilla no contiene tiempos de atención, costos ni turnos. Esos indicadores requieren una medición adicional.'),'Recomendaciones · responsables y plazos propuestos'));
 pages.push(page(18,'Cómo leer las cifras','Los datos comerciales y los operativos corresponden a registros distintos. No deben sumarse ni utilizarse como si fueran intercambiables.',
 pair(box('Comercial · Greenbox',steps([['Venta por emisión',`El acumulado al ${cut} considera envíos, sin sumar entregas. Los comparativos usan meses cerrados de ${through}.`],['Meta y ticket','La meta proviene de Greenbox. Ticket = venta de envío dividida por las OF comerciales del mismo período.'],['Proyección','Se usan meses validados de 2024 a 2026. Si un mes tiene órdenes sin venta válida, se omite del cálculo.']])),
 box('Operación · consolidado OF',steps([['Cobertura',`${n(D.dates)} fechas con registros hasta el ${date(D.end)}. ${D.gaps.length?'Sin filas en '+D.gaps.slice(0,5).map(date).join(', ')+(D.gaps.length>5?' y otras fechas':'')+'.':'Sin fechas intermedias faltantes.'}`],['Cartera',`Se agrupa por RUT remitente normalizado. ${n(D.missingClient)} OF sin identificador utilizable se excluyen de la segmentación.`],['Geografía',`${n(unknown.n)} sin región asignada, incluidas ${n(D.missingPlace)} sin destino informado. La región se infiere por localidad.`]])))+
 note('Las tasas de entrega se calculan sobre todas las OF. Los análisis comerciales del CSV excluyen anulaciones. Incidencia = excepción, presunción de extravío, entrega parcial, decomiso o remate.'),'Greenbox · VTA CHI 26, METAS y VTAS HIST. / OF Chicureo / Calendario Cyber CCS'));
 return pages;
 }


 const $=s=>document.querySelector(s);
 function paint(reset=false){
  const pages=build(),len=full?18:5;
  $('#report').innerHTML=pages.join('');
  $('#list').innerHTML=navNames.slice(0,len).map((v,i)=>`<option value="${i}">${String(i+1).padStart(2,'0')} · ${v}</option>`).join('');
  $('#list').value=pos;
  $('#mode').innerHTML=tab('full',['Ejecutivo','Integral'],+full);
  $('#s'+(pos+1)).classList.add('current');
  document.body.classList.toggle('full',full);
  $('#count').textContent=(pos+1)+' / '+len;
  $('#prev').disabled=!pos;$('#next').disabled=pos===len-1;
  $('#progress').style.width=100*(pos+1)/len+'%';
  document.title='Gestark-Chicureo-2026-'+(full?'Integral':'Ejecutivo');
  if(reset)window.scrollTo(0,0);
 }
 function go(i){if(i<0||i>=18)return;if(i>=5)full=true;pos=i;paint(true)}
 document.addEventListener('click',e=>{
  const b=e.target.closest('button,[data-area]');if(!b)return;
  const {key,opt,jump,area}=b.dataset;
  if(jump)return go(+jump-1);
  if(area!=null){region=+area;return go(11)}
  if(b.id==='next'||b.id==='prev')return go(pos+(b.id==='next'?1:-1));
  if(b.id==='print'){window.print();return}
  if(key){
   if(key==='full'){full=!!+opt;if(!full&&pos>=5)pos=0}
   if(key==='scenario')scenario=+opt;
   if(key==='orderBy')orderBy=+opt;
   if(key==='metric')metric=+opt;
   paint(key==='full');
   document.querySelector('[data-key="'+key+'"][data-opt="'+opt+'"]')?.focus({preventScroll:true});
  }
 });
 document.addEventListener('change',e=>{
  if(e.target.id==='list')go(+e.target.value);
  if(e.target.id==='month'){month=+e.target.value;paint();$('#month').focus({preventScroll:true})}
  if(e.target.id==='region'){region=+e.target.value;paint();$('#region').focus({preventScroll:true})}
 });
 document.addEventListener('keydown',e=>{
  if(e.target.closest('select,input')||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==='ArrowRight'&&pos<(full?17:4))go(pos+1);
  if(e.key==='ArrowLeft'&&pos)go(pos-1);
 });
 let previousView;
 window.addEventListener('beforeprint',()=>{previousView={region,orderBy,scenario,metric};region=16;orderBy=metric=0;scenario=1;paint()});
 window.addEventListener('afterprint',()=>{if(previousView){({region,orderBy,scenario,metric}=previousView);paint()}});
 paint();
}
const style=`
*{box-sizing:border-box}body{margin:0;color:#18382f;background:#ebf0ed;font:15px/1.45 -apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;font-variant-numeric:tabular-nums;--jade:#09634f;--muted:#526961;--line:#dbe5df;--soft:#edf5f1}
header{position:sticky;top:0;background:#123d34;z-index:4;color:white}nav{display:flex;align-items:center;gap:12px;max-width:1150px;margin:auto;padding:13px 22px}nav>#list{flex:1;min-width:0}#progress{height:3px;background:#d8b575;transition:width .2s}button,select{cursor:pointer;min-height:38px;background:white;color:#15493d;line-height:1.25;font-family:inherit;font-size:14px;font-weight:600;border:1px solid #d9e4df;padding:8px 14px;border-radius:9px}a{color:inherit}.map path:hover{fill:#ba7e38;fill-opacity:1}button:disabled{opacity:.38;cursor:default}button:not(:disabled):hover{background:#d9efe6;color:#0b4939}button:focus-visible,select:focus-visible{outline:3px solid #dc9f48;outline-offset:2px}nav button,nav select{border-color:#55766d;background:#224d43;color:white}nav option{background:white;color:#173e33}#print{background:#e8f5ee;color:#174937}#count{font-size:13px;min-width:45px;text-align:center}
.focus{display:flex;flex-wrap:wrap;align-items:center;gap:10px 24px;border-top:1px solid #dfe9e4;padding-top:12px;margin-top:15px;font-size:14px;color:#285743}.tabs,.controls{display:flex;gap:5px;align-items:center;flex-wrap:wrap}.tabs button[aria-pressed=true]{background:#dceee7;color:#114f3f}section>.tabs{margin-bottom:12px}.controls{justify-content:space-between}
article{display:none;max-width:1110px;min-height:min(780px,90vh);margin:22px auto 45px;padding:31px 44px 22px;border-radius:18px;background:#fff;box-shadow:0 8px 33px #152e2510;flex-direction:column;gap:17px}article.current{display:flex}
.brand,footer{display:flex;align-items:center;gap:20px;justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:15px}.brand b{font-size:20px;letter-spacing:-.7px}.brand>span,.tag,footer{font-size:11px;font-weight:650;letter-spacing:1.45px;color:var(--muted)}.brand strong{font-size:18px;color:var(--jade)}.stars{color:#14775f;font-size:24px;letter-spacing:-5px;margin-right:11px}.stars em,.stars u{font-size:17px;color:#c39149;font-style:normal;vertical-align:top;text-decoration:none}.stars u{color:#658eb7;vertical-align:bottom;font-size:14px}.tag{color:var(--jade);text-transform:uppercase;margin-top:6px}
h1,h3,p{margin:0}h1{font-size:clamp(28px,3.3vw,42px);line-height:1.09;letter-spacing:-1.45px;margin-top:-7px;font-weight:670}h3{font-size:17px;letter-spacing:-.35px;margin:0 0 13px;color:#173b31}p,.intro,.note,aside span,.step p{color:var(--muted)}.intro{font-size:16px;margin-top:-6px}.note{font-size:13px;line-height:1.45}section .note{margin-top:12px}section h3:not(:first-child){margin-top:16px}
section{border:1px solid var(--line);border-radius:14px;padding:20px;min-width:0}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.kpis{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;border-radius:14px;background:var(--soft);padding:19px 0}.kpis>div{display:flex;flex-direction:column;gap:4px;padding:0 20px;min-width:0}.kpis>div+div{border-left:1px solid #c7dad2}.kpis strong{font-size:clamp(23px,2.7vw,33px);letter-spacing:-1px;line-height:1.23;color:var(--jade)}small,.kpis span{font-size:13px;color:var(--muted)}small{font-weight:650}.kpis span{font-size:12px}.hero{font-size:58px;color:#09634f;line-height:1.15;font-weight:650;letter-spacing:-2px;margin:11px 0 6px}
#s1 .pair section:first-child{background:#124b40;color:#fff;position:relative;overflow:hidden;border:none}#s1 .pair section:first-child:after{content:'';right:-90px;top:-110px;width:260px;height:260px;border-radius:100%;box-shadow:0 0 0 20px #ffffff08,0 0 0 44px #ffffff08,0 0 0 68px #ffffff08;position:absolute;pointer-events:none}#s1 .pair section:first-child :is(.hero,h3,p){color:white}#s1 .pair p{max-width:395px}
.step{display:flex;gap:12px;align-items:flex-start}.step+.step{padding-top:12px;margin-top:12px;border-top:1px solid var(--line)}.step p{font-size:14px;margin-top:3px}mark{color:var(--jade);background:#e8f3ee;font-size:12px;padding:5px 7px;border-radius:8px;font-weight:700}
aside{display:flex;gap:20px;padding:15px 18px;border-left:3px solid #c6a063;background:#f8f6ef;font-size:14px}aside b{flex-shrink:0;max-width:180px}footer{border-top:1px solid var(--line);border-bottom:none;padding:13px 0 0;margin-top:auto;font-weight:500;letter-spacing:.2px}footer span:last-child{text-align:right}.jump{background:#edf6f0;align-self:flex-start;border:none}.pair .jump{margin-top:17px}
.scroll{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px}th,td{padding:9px 7px;text-align:right;border-bottom:1px solid #e8eeeb;white-space:nowrap}th{font-size:12px;background:#f1f5f3;color:var(--muted);font-weight:650}th:first-child,td:first-child{text-align:left}td:first-child{font-weight:550;max-width:240px;overflow:hidden;text-overflow:ellipsis}td:last-child{color:var(--jade);font-weight:600}tbody tr:last-child td{border:none}tbody tr:hover{background:#f3f8f6}.compact{font-size:13px}.compact :is(th,td){padding:5px 6px}.pair .compact td:first-child{max-width:169px}#s13 td:first-child{max-width:267px}
.bar,.map button{display:grid;grid-template-columns:35% 1fr 23%;gap:9px;align-items:center;font-size:13px;padding:6px 0}.bar b{text-align:right}.bar i,.map i{height:8px;background:#eef3f1;border-radius:2px}.bar em,.map em{display:block;background:#438473;height:100%;border-radius:2px}
.strip{height:21px;display:flex;border-radius:4px;overflow:hidden;margin:21px 0}.legend{display:grid;grid-template-columns:1fr 1fr;gap:14px;font-size:13px}.legend i{display:inline-block;width:10px;height:10px;margin-right:6px;border-radius:3px}.legend b{display:block;margin-left:16px;font-size:18px}.plot{display:flex;gap:8px;align-items:flex-end;min-height:156px}.plot>div{flex:1;display:flex;align-items:center;flex-direction:column;font-size:12px;color:var(--muted);gap:6px}.plot i{border-radius:4px 4px 0 0;width:75%;min-height:1px}.plot b{color:#204a3d;font-size:13px}.map{display:grid;grid-template-columns:14% 1fr;align-items:center}.map svg{width:100%;height:448px}.map button{grid-template-columns:25% 1fr 10% 10% 15%;width:100%;height:28px;min-height:0;border:0;border-radius:0;border-bottom:1px solid #edf2ef;padding:1px 8px;font-weight:400;text-align:right}.map button span:first-child{text-align:left}
@media screen and (max-width:880px){article{border-radius:0;margin:0;padding:23px;gap:16px}nav{flex-wrap:wrap;gap:6px;padding:9px 14px}#mode{flex:1 0 58%}#list{order:3;flex-basis:46%!important}#prev,#next,#count{order:4}.pair{grid-template-columns:1fr}.kpis{grid-template-columns:1fr 1fr;grid-auto-flow:row;row-gap:18px}.kpis>div:nth-child(odd){border:0}.plot{overflow:auto}.brand>span{font-size:10px;letter-spacing:1px;text-align:right}.brand b{white-space:nowrap}.brand{gap:10px}aside{flex-direction:column;gap:5px}.map button{grid-template-columns:42% 1fr 16% 16%;font-size:12px}.map button span:last-child{display:none}.map{grid-template-columns:13% 1fr}.controls{gap:12px}.bar{grid-template-columns:37% 1fr 27%}}
@media screen and (max-width:540px){article{padding:16px}section{padding:13px}button,select{font-size:13px;padding:8px 10px}.kpis>div{padding:0 12px}.kpis strong{font-size:22px}.kpis span{font-size:11px}.brand b{font-size:17px}.brand strong{display:none}.legend{gap:9px}h1{letter-spacing:-.9px}.map button{font-size:11px;gap:4px;padding:0 2px}.map button span:first-child{line-height:1.05}.intro{font-size:15px}footer{font-size:10px}.plot{gap:10px}.plot>div{min-width:45px}#count{min-width:36px}#mode button{font-size:12px}}
@page{size:A4 landscape;margin:0}
@media print{
 *{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{background:white}.screen,header{display:none!important}
 article,article.current{margin:0;display:flex;width:297mm;height:210mm;max-width:none;min-height:0;border-radius:0;box-shadow:none;break-after:page;gap:16px;padding:11mm 15mm 10mm}
 body:not(.full) article.detail{display:none}article:last-child,body:not(.full) article:nth-child(5){break-after:auto}
 a{color:inherit}
 article{gap:13px;padding:9mm 14mm 9mm}
 #s12,#s15,#s16,#s7{gap:11px}
 #s12 section,#s15 section,#s16 section{padding:13px 17px}
 #s12 .compact td{padding:3px 5px}#s12 .bar{padding:5px 0}
 #s15 td,#s15 th{padding:7px 5px}#s16 .kpis{padding:13px 0}
 #s16 .kpis strong{font-size:26px}#s16 .note{font-size:13px}
 #s11 .map svg{height:416px}#s11 .map button{height:26px}
 #s7 .bar{padding:6px 0}
 h1{font-size:36px}.kpis strong{font-size:29px}.scroll{overflow:visible}.map svg{height:432px}.map button{height:27px}.compact td{padding:4px 6px}.pair .compact td:first-child{max-width:191px}
 .step p,aside{font-size:15px}.note{font-size:14px}.intro{font-size:17px}#s1 .pair section{padding:24px}.bar{padding:8px 0}
}
`;
function html(data){
 const payload=JSON.stringify(data).replace(/</g,'\\u003c');
 return `<!doctype html><html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Gestark · Chicureo</title><style>${style}</style></head><body><header><nav aria-label="Informe anual"><div id="mode"></div><select aria-label="Sección" id="list"></select><button id="prev" aria-label="Anterior">←</button><span id="count" aria-live="polite"></span><button id="next" aria-label="Siguiente">→</button><button id="print">Imprimir / PDF</button></nav><div id="progress"></div></header><main id="report"></main><script>(${renderReport.toString()})(${payload});<\/script></body></html>`;
}


// Dibuja el informe fuera del árbol del panel para que una actualización del mes
// no interrumpa la lectura. Al perder la sesión se destruyen el visor y su modelo.
let modal=null,last=null;
function close(){modal?.remove();modal=null}
function clear(){close();last=null}
function open(data,history){
 close();
 const doc=html({...data,...commercial(history)});
 const box=document.createElement('dialog');
 box.setAttribute('aria-label','Informe gerencial 2026');
 box.style.cssText='position:fixed;inset:0;width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;padding:0;border:0;margin:0;background:#123d34;display:flex;flex-direction:column;border-radius:0';
 const actions=document.createElement('div');
 actions.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px;padding:calc(6px + env(safe-area-inset-top)) 12px 4px';
 function action(label,fn){
  const b=document.createElement('button');b.textContent=label;b.type='button';b.onclick=fn;
  b.style.cssText='color:white;background:#224d43;border:1px solid #548579;border-radius:9px;padding:9px;font:600 13px system-ui;cursor:pointer';
  actions.append(b);
 }
 action('← Volver a Analytics',close);
 if(!data.named)action('Guardar HTML privado',()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([doc],{type:'text/html;charset=utf-8'}));
  a.download='Gestark-Chicureo-2026.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 });
 const frame=document.createElement('iframe');
 frame.title='Gestark · Informe anual de Chicureo';frame.setAttribute('sandbox','allow-scripts allow-modals');
 frame.style.cssText='border:0;width:100%;min-height:0;flex:1;background:white';
 frame.srcdoc=doc;
 box.append(actions,frame);document.body.append(box);modal=box;
 box.addEventListener('cancel',e=>{e.preventDefault();close()});
 box.showModal();
}
function mount(host,getHistory,valid){
 const node=(tag,label)=>{const e=document.createElement(tag);e.textContent=label;return e};
 const group=node('div','');
 group.style.cssText='padding:18px;border:1px solid #b6d2c4;border-radius:16px;background:#edf6f1;color:#143e33;display:grid;gap:12px;margin:12px 0';
 group.append(node('strong','Gerencia · Chicureo 2026'),node('span','Selecciona el CSV anual de OF para el PNG comercial y el informe interactivo. El PNG de ventas se descarga abajo sin CSV.'));
 const file=document.createElement('input');file.type='file';file.accept='.csv,text/csv';file.setAttribute('aria-label','Consolidado anual de OF');file.style.cssText='max-width:100%;width:100%;min-width:0';
 const label=node('label',' Mostrar nombres de remitentes en pantalla, PDF y PNG comercial');
 const names=document.createElement('input');names.type='checkbox';names.style.cssText='width:auto;height:auto';label.prepend(names);
 const status=node('small','Los clientes se identifican con códigos por defecto. Nada se sube al servidor.');
 status.setAttribute('role','status');
 const go=node('button','Abrir informe interactivo');go.type='button';go.dataset.action='primary';
 const commercial=node('button','Descargar resumen comercial · PNG');commercial.type='button';commercial.dataset.action='download';
 const reset=node('button','Quitar datos locales');reset.type='button';reset.hidden=!last;
 function sync(){
  const reuse=!!last&&!names.checked&&!file.files.length;
  commercial.disabled=go.disabled=!reuse&&!file.files.length;
  reset.hidden=!last;
  if(reuse)status.textContent='Consolidado disponible en esta sesión · '+last.all.n.toLocaleString('es-CL')+' OF. Imprimir / PDF guarda la edición elegida.';
  else status.textContent=names.checked?'El PDF y el PNG comercial incluirán nombres. Elige el CSV para esta vista privada.':'El CSV se procesa en memoria. Se excluyen nombres y RUT del informe. Usa Imprimir / PDF para guardar la edición elegida.';
 }
 reset.onclick=()=>{clear();file.value='';names.checked=false;sync()};
 names.onchange=file.onchange=sync;
 go.onclick=()=>prepare(false);commercial.onclick=()=>prepare(true);
 async function prepare(asPNG){
  if(!valid())return;
  const source=file.files[0],named=names.checked;
  commercial.disabled=go.disabled=file.disabled=names.disabled=reset.disabled=true;status.textContent='Preparando el informe…';
  let error='';
  try{
   if(source&&source.size>100*1024*1024)throw Error('El CSV supera 100 MB.');
   const raw=source?await source.text():null;
   if(!valid())return;
   const data=source?reduceCSV(raw,named):last;
   if(!data||data.named!==named)throw Error('Selecciona el consolidado anual de OF.');
   if(!named)last=data;
   else last=null;
   file.value='';
   if(asPNG)root.GestarkAnalyticsPrint.commercialPNG(data);else open(data,getHistory());
  }catch(e){error=e.message||'No fue posible leer el archivo.'}
  finally{file.disabled=names.disabled=reset.disabled=false;sync();if(error)status.textContent=error}
 };
 sync();group.append(file,label,commercial,go,reset,status);host.append(group);
}
root.GestarkAnnual={mount,clear,reduceCSV,commercial,html};
})(globalThis);

