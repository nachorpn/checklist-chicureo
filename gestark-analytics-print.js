/* Gestark Analytics: plantillas locales, sin servicios externos. V60. */
(function(root){'use strict';
const fmt=n=>Number.isFinite(n)?Math.round(n).toLocaleString('es-CL'):'—',money=n=>Number.isFinite(n)?'$'+fmt(n):'—',percent=n=>Number.isFinite(n)?n.toLocaleString('es-CL',{maximumFractionDigits:2,minimumFractionDigits:2})+'%':'—';
const green='#315f49',ink='#202923',muted='#687b70',pastel='#e3efe6',blue='#e8edf5',gold='#f4f0e6',line='#dce6df';
const monthNames=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function surface(w=1240,h=1754){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const c=canvas.getContext('2d');c.fillStyle='white';c.fillRect(0,0,w,h);return {canvas,c,w,h};}
function rect(c,x,y,w,h,fill,r=22,stroke=null){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}}
function text(c,s,x,y,size=28,color=ink,bold=false,align='left',max=Infinity){c.fillStyle=color;c.font=(bold?'700 ':'400 ')+size+'px Arial, sans-serif';c.textAlign=align;c.textBaseline='alphabetic';if(Number.isFinite(max))c.fillText(String(s),x,y,max);else c.fillText(String(s),x,y);}
function wrap(c,s,x,y,w,size=26,color=muted,step=36){c.font='400 '+size+'px Arial';let line='';for(const word of s.split(' ')){if(c.measureText(line+' '+word).width>w&&line){text(c,line,x,y,size,color);y+=step;line=word;}else line+=(line?' ':'')+word;}if(line){text(c,line,x,y,size,color);y+=step;}return y;}
function metric(c,x,y,w,label,v,fill=pastel){rect(c,x,y,w,143,fill);text(c,label,x+25,y+44,26,muted);text(c,v,x+25,y+107,53,green,true,'left',w-50);}
function header(p,k,title,subtitle,number){const {c,w,h}=p;text(c,'GESTARK ANALYTICS',70,74,24,green,true);text(c,'STGO. CHICUREO',w-70,74,23,muted,false,'right');text(c,k,70,150,25,green,true);text(c,title,70,216,58,ink,true,'left',w-140);text(c,subtitle,70,266,26,muted,false,'left',w-140);c.strokeStyle=line;c.beginPath();c.moveTo(70,290);c.lineTo(w-70,290);c.stroke();text(c,'USO INTERNO · GESTARK ANALYTICS · V60',70,h-48,20,muted);text(c,number,w-70,h-48,20,muted,false,'right');}
function chart(c,values,labels,x,y,w,h,format){const finite=values.filter(Number.isFinite);if(!finite.length)return;const lo=Math.min(...finite),hi=Math.max(...finite),scale=hi-lo||Math.max(hi,1)*.1;const points=values.map((v,i)=>Number.isFinite(v)?[x+80+(w-160)*i/Math.max(1,values.length-1),y+h-65-(v-lo)/scale*(h-120)]:null);c.strokeStyle=line;c.setLineDash([5,6]);for(let i=0;i<3;i++){c.beginPath();c.moveTo(x,y+30+i*(h-80)/2);c.lineTo(x+w,y+30+i*(h-80)/2);c.stroke();}c.setLineDash([]);c.lineWidth=5;c.strokeStyle=green;for(let i=1;i<points.length;i++){if(!points[i-1]||!points[i])continue;c.beginPath();c.moveTo(...points[i-1]);c.lineTo(...points[i]);c.stroke();}for(let i=0;i<points.length;i++){const p=points[i];if(p){c.beginPath();c.arc(p[0],p[1],7,0,Math.PI*2);c.fillStyle=green;c.fill();text(c,format(values[i]),p[0],p[1]-18,25,ink,true,'center',w/Math.max(1,values.length)-10);}text(c,labels[i],x+80+(w-160)*i/Math.max(1,values.length-1),y+h-7,22,muted,false,'center');}}
function goal(c,x,y,w,label,actual,target){rect(c,x,y,w,116,'#f1f5f2');text(c,label,x+22,y+36,29,ink,true);text(c,'Meta '+money(target),x+22,y+83,26,muted);if(Number.isFinite(actual)&&target>0){const v=(actual/target-1)*100; text(c,Math.abs(v)<.005?'Meta alcanzada':percent(Math.abs(v))+(v>0?' sobre la meta':' por debajo'),x+w-22,y+36,27,v>=0?green:'#a75e5e',true,'right');text(c,money(Math.abs(actual-target))+(v>=0?' adicionales':' pendientes'),x+w-22,y+83,26,muted,false,'right');}}
function validClosed(d){return d&&d.closed&&Number.isFinite(d.sale)&&Number.isFinite(d.orders)&&!d.conflicts?.length&&!d.issues?.length;}
function dailyPanels(c,rows,start,end,x,y,w,h){const rs=root.GestarkAnalyticsCore.dailyChartRows(rows,start,end).weekdays;text(c,'Lunes a viernes · Jornada completa',x,y+24,24,ink,true,'left',w);const note="Los sábados no se contabilizan en este gráfico por tratarse de media jornada. Sus ventas y OF sí están incluidas en los acumulados.";if(!rs.length){text(c,'Sin registros de lunes a viernes.',x,y+72,23,muted);wrap(c,note,x,y+h-48,w,21,muted,26);return;}const left=x+36,right=x+w-36,top=y+63,base=y+h-100,lo=Math.min(...rs.map(r=>r.sale)),hi=Math.max(...rs.map(r=>r.sale)),scale=hi-lo||Math.max(hi,1)*.1,pts=rs.map((r,i)=>[rs.length===1?(left+right)/2:left+i*(right-left)/(rs.length-1),base-(r.sale-lo)/scale*Math.max(1,base-top-12)]);c.strokeStyle=line;c.lineWidth=1;c.setLineDash([5,6]);for(const yy of [top,(top+base)/2,base]){c.beginPath();c.moveTo(left,yy);c.lineTo(right,yy);c.stroke();}c.setLineDash([]);c.strokeStyle=green;c.lineWidth=4;c.lineJoin='round';c.lineCap='round';if(pts.length>1){c.beginPath();pts.forEach(([px,py],i)=>i===0?c.moveTo(px,py):c.lineTo(px,py));c.stroke();}rs.forEach((r,i)=>{const [px,py]=pts[i];c.beginPath();c.arc(px,py,5,0,Math.PI*2);c.fillStyle=green;c.fill();const step=(right-left)/Math.max(1,rs.length-1);if(rs.length<=7)text(c,money(r.sale),px,py-15,21,ink,true,'center',Math.max(60,step-8));if(rs.length<=10||i===0||i===rs.length-1||i%4===0)text(c,r.day.slice(8)+'/'+r.day.slice(5,7),px,base+28,19,muted,false,'center');});wrap(c,note,x,y+h-48,w,21,muted,26);}
const jade='#095444',navy='#234d81',fog='#edf4fd';
const longMonth=m=>monthNames[+m.slice(5)-1]+' de '+m.slice(0,4);
const ticketOf=r=>r.orders>0&&Number.isFinite(r.sale)?r.sale/r.orders:null;
function drawStars(c,x,y){
  for(const color of ['#e8a838','#00a86b','#5b8bb3']){
    c.save();c.translate(x,y);c.scale(.68,.68);
    c.beginPath();c.moveTo(0,-24);
    c.bezierCurveTo(3,-11,11,-3,24,0);c.bezierCurveTo(11,3,3,11,0,24);
    c.bezierCurveTo(-3,11,-11,3,-24,0);c.bezierCurveTo(-11,-3,-3,-11,0,-24);
    c.fillStyle=color;c.fill();c.restore();x+=36;
  }
}
function reportHeader(p,k,title,subtitle,n,total){
  const {c}=p;
  drawStars(c,86,71);
  text(c,'Gestark  /  Analytics',193,81,29,jade,true);
  text(c,'STGO. CHICUREO',1170,79,23,muted,true,'right');
  text(c,k,70,151,23,n===5?navy:jade,true);
  text(c,title,70,218,56,ink,true,'left',1100);
  text(c,subtitle,70,266,26,muted,false,'left',1100);
  rect(c,70,1663,1100,2,line,0);
  text(c,'USO INTERNO     /     CLP     /     CHICUREO',70,1708,20,muted,true);
  text(c,total?'0'+n+'  /  0'+total:'RESUMEN',1170,1708,21,jade,true,'right');
}
function reportValues(c,r,y){
  for(const [x,l,v,w] of [[100,'Ventas',money(r.sale),440],[570,'Órdenes de flete',fmt(r.orders),255],[850,'Promedio por OF',money(ticketOf(r)),290]]){
    text(c,l,x,y,25,navy);
    text(c,v,x,y+58,44,navy,true,'left',w);
  }
}
function reportTarget(c,y,label,sale,target){
  text(c,label,70,y,29,ink,true);
  text(c,target>0?'Meta '+money(target):'Sin meta registrada',285,y,26,muted);
  if(!(target>0))return;
  text(c,percent(100*sale/target),1170,y,30,jade,true,'right');
  rect(c,70,y+20,1100,13,'#e7efeb',6);
  if(sale>0)rect(c,70,y+20,1100*Math.min(1,sale/target),13,label==='Green Box'?'#00a86b':'#5b8bb3',6);
  text(c,sale===target?'Meta alcanzada':money(Math.abs(sale-target))+(sale>target?' sobre la meta':' para alcanzar la meta'),70,y+70,24,sale>=target?jade:'#915424');
}
function cover(p,d,opt,annual,period,total){
  const c=p.c,f=opt.projection,prev=annual?opt.annualPrevious:opt.previous;
  reportHeader(p,'RESULTADOS  /  '+(annual?'ACUMULADO ANUAL':'CIERRE MENSUAL'),annual?'Balance anual '+opt.period.slice(0,4):'Balance de '+longMonth(opt.period),annual?period:'Resultados conciliados del mes',1,total);
  rect(c,70,310,1100,260,jade,28);
  text(c,'VENTAS POR EMISIÓN',105,372,25,'#bbefdb',true);
  text(c,money(d.sale),100,478,91,'white',true,'left',1030);
  text(c,validClosed(prev)&&prev.sale>0?percent((d.sale/prev.sale-1)*100)+' frente al mismo período del año anterior':'Ventas consolidadas en pesos chilenos',105,535,27,'#cef5e5');
  metric(c,70,593,535,'Órdenes de flete',fmt(d.orders),'#eef6f2');
  metric(c,635,593,535,'Promedio por OF',money(d.avg),'#eef6f2');
  text(c,'Cumplimiento de metas',70,807,35,ink,true);
  reportTarget(c,867,'Starken',d.sale,d.starken);
  reportTarget(c,993,'Green Box',d.sale,d.greenbox);
  rect(c,70,1110,1100,213,fog);rect(c,70,1140,7,152,'#5b8bb3',3);
  if(f){
    text(c,'Proyección para '+(f.year||longMonth(f.month)),100,1168,33,navy,true);
    text(c,'ESCENARIO CENTRAL',1140,1165,21,navy,true,'right');
    reportValues(c,f,1225);
  }else{
    text(c,'Proyección no disponible',100,1195,32,navy,true);
    text(c,'Revisa el historial de cierres y la disponibilidad del modelo.',100,1252,26,navy);
  }
  const refs=(annual?opt.annualComparison:opt.comparison)||[];
  text(c,annual?'Ventas acumuladas al mismo mes':'Ventas del mismo mes por año',70,1390,30,ink,true);
  chart(c,refs.map(x=>validClosed(x)?x.sale:null),refs.map(x=>x.month.slice(0,4)),90,1400,1060,annual?178:230,money);
  if(annual)text(c,'Entregas registradas por separado  ·  '+money(d.deliveries),70,1630,24,muted);
}
function forecastPage(d,opt,annual,standalone=false,pageNumber=5){
  const p=surface(),c=p.c,f=opt.projection;
  reportHeader(p,'PLANIFICACIÓN  /  ESTIMACIÓN','Proyección para '+(f.year||longMonth(f.month)),'Escenario central  ·  Información hasta '+longMonth(opt.period),standalone?1:pageNumber,standalone?1:pageNumber);
  rect(c,70,309,1100,156,fog);
  reportValues(c,f,363);
  const compare=!standalone&&(!annual||opt.period.endsWith('-12'))&&d.sale>0&&Number.isFinite(f.sale);
  text(c,compare?percent(100*(f.sale/d.sale-1))+' en ventas frente a '+(annual?opt.period.slice(0,4):longMonth(opt.period)):annual?'Estimación anual sin comparación con un cierre parcial.':'Sin base comparable para la variación de ventas.',70,519,26,navy,true);
  function tableAt(y,first,names,rows,step){
    rect(c,70,y,1100,58,navy,10);
    const xs=[94,634,843,1142];
    [first,'Ventas','OF','Promedio OF'].forEach((s,j)=>text(c,s,xs[j],y+38,24,'white',true,j?'right':'left'));
    rows.forEach((r,i)=>{
      const top=y+58+i*step;
      if(i%2===0)rect(c,70,top,1100,step,'#f1f6fb',0);
      [names[i],money(r.sale),fmt(r.orders),money(ticketOf(r))].forEach((s,j)=>text(c,s,xs[j],top+step/2+9,26,ink,j===1,j?'right':'left',[235,300,185,270][j]));
    });
  }
  if(annual){
    tableAt(560,'Mes',monthNames.map(m=>m[0].toUpperCase()+m.slice(1)),f.months,52);
  }else{
    text(c,'Rango orientativo',70,601,32,ink,true);
    for(const [i,k,l,format] of [[0,'sale','Ventas',money],[1,'orders','Órdenes de flete',fmt]]){
      const y=670+i*82;
      text(c,l,70,y,28,muted);
      text(c,Number.isFinite(f[k+'Low'])?format(f[k+'Low'])+'  –  '+format(f[k+'High']):'Historial insuficiente',1170,y,30,navy,true,'right');
    }
    wrap(c,'El rango refleja errores históricos de pronóstico a un mes. Se muestra cuando hay al menos ocho errores observados. Los resultados pueden quedar fuera de esos límites.',70,836,1090,26,muted,38);
  }
  const y=annual?1280:1030;
  tableAt(y,'Escenarios',['Prudente','Central','Favorable'],f.scenarios,annual?48:74);
  wrap(c,'Supuestos anuales sobre el escenario central, aplicados gradualmente. Prudente reduce las OF un 5 % y el valor medio un 2 %. Favorable los aumenta un 5 % y un 2 %, respectivamente. Son estimaciones para planificar, no metas ni ventas realizadas.',70,y+(annual?244:340),1100,23,muted,32);
  return p;
}
// Consolidado OF Chicureo 2026. Solo agregados, independientes de Greenbox.
function orderSnapshot(total){
  const p=surface(),c=p.c,unique=96926,delivered=92711,cancelled=2346,redirected=617;
  reportHeader(p,'OPERACIÓN  /  CHICUREO','Estado de las órdenes de flete','Emisiones del 1 de enero al 30 de diciembre de 2026',5,total);
  metric(c,70,330,535,'OF únicas',fmt(unique));
  metric(c,635,330,535,'OF duplicadas','0',blue);
  rect(c,70,513,1100,184,pastel);
  text(c,percent(delivered*100/unique),105,626,68,green,true);
  text(c,'de las órdenes figuran como entregadas',440,617,32,ink,true,'left',690);
  const groups=[['Entregadas',delivered,green],['Anuladas',cancelled,'#bc6848'],
    ['Redestinadas',redirected,'#5275a4'],['Otros estados',unique-delivered-cancelled-redirected,'#84749c']];
  let x=70;
  for(const [,n,color] of groups){
    const width=1100*n/unique;
    rect(c,x,755,width,33,color,0);
    x+=width;
  }
  text(c,'Estado',74,866,25,muted,true);
  text(c,'Órdenes',886,866,25,muted,true,'right');
  text(c,'Porcentaje',1165,866,25,muted,true,'right');
  groups.forEach(([label,n,color],i)=>{
    const y=945+i*87;
    rect(c,70,y-53,1100,2,line,0);
    rect(c,75,y-25,22,22,color,6);
    text(c,label,122,y,31,ink,true);
    text(c,fmt(n),886,y,31,ink,true,'right');
    text(c,percent(n*100/unique),1165,y,31,ink,false,'right');
  });
  text(c,'Cobertura del consolidado',70,1345,32,green,true);
  wrap(c,'El archivo contiene 361 fechas de emisión. No hay registros del 19 de julio, 31 de agosto ni 18 de octubre. El 31 de diciembre queda fuera del corte.',70,1405,1090,26,ink,37);
  wrap(c,'Fuente: consolidado de OF de Chicureo. Se incluyen las anuladas. Los estados corresponden al archivo recibido y no modifican los totales de Greenbox.',70,1540,1090,24,muted,34);
  return p;
}
function pages(d,opt,summaryOnly=false){
  if(!validClosed(d))throw Error('Cierre no conciliado');
  const annual=opt.label.includes('anual'),period=annual?'Enero a '+longMonth(opt.period):longMonth(opt.period),p=surface(),snapshot=annual&&opt.period==='2026-12'&&!summaryOnly,total=(opt.projection?5:4)+Number(snapshot);
  cover(p,d,opt,annual,period,summaryOnly?0:total);
  if(summaryOnly)return [p];
const p2=surface();reportHeader(p2,'CRECIMIENTO','Evolución comercial',period,2,total);const cp=p2.c,ds=annual?(opt.annualComparison||[]):(opt.comparison||[]),labels=ds.map(x=>x.month.slice(0,4));for(const [i,k,l,format] of [[0,'sale','Ventas por emisión',money],[1,'orders','OF emitidas',fmt],[2,'avg','Valor promedio por OF',money]]){let y=320+i*320;rect(cp,70,y,1100,300,'#f5f7f5');text(cp,l,94,y+42,31,ink,true);chart(cp,ds.map(x=>validClosed(x)?x[k]:null),labels,90,y+50,1060,230,format);}const prev=annual?opt.annualPrevious:opt.previous;text(cp,'¿Qué explica la variación de ventas?',70,1340,34,ink,true);if(validClosed(prev)&&prev.orders>0&&d.orders>0){const vol=(d.orders-prev.orders)*prev.sale/prev.orders,val=d.sale-prev.sale-vol;text(cp,'Variación total: '+money(d.sale-prev.sale),70,1400,33,green,true);text(cp,'Efecto volumen de OF',70,1460,28,muted);text(cp,money(vol),1170,1460,33,ink,true,'right');text(cp,'Efecto valor promedio (incluye interacción)',70,1515,28,muted);text(cp,money(val),1170,1515,33,ink,true,'right');}else text(cp,'Sin referencia equivalente conciliada.',70,1400,27,muted);
const p3=surface();reportHeader(p3,'DESEMPEÑO OPERATIVO',annual?'Actividad del año':'Rendimiento por jornada',period,3,total);const c3=p3.c,rows=d.monthlyOnly?[]:d.rows||[];const monthlyMean=annual&&!d.days&&opt.annualMonths?.length,units=d.days||monthlyMean;
metric(c3,70,330,535,monthlyMean?'Ventas promedio por mes':'Venta media por jornada',money(units?d.sale/units:null));metric(c3,635,330,535,monthlyMean?'OF promedio por mes':'OF promedio por jornada',fmt(units?d.orders/units:null),blue);if(rows.length&&!annual){text(c3,'Ventas diarias',70,560,34,ink,true);dailyPanels(c3,rows,d.month+'-01',d.month+'-31',75,585,1090,450);}else if(annual&&opt.annualMonths?.length){text(c3,'Ventas mensuales en millones de pesos',70,560,34,ink,true);const rs=opt.annualMonths,max=Math.max(1,...rs.map(r=>r.sale||0));rs.forEach((r,i)=>{if(!Number.isFinite(r.sale))return;const x=75+i*(1090/rs.length),bh=r.sale/max*350;const bw=1090/rs.length-12;
  rect(c3,x,990-bh,bw,bh,r.sale===max?jade:'#93bdae',6);
  text(c3,(r.sale/1e6).toLocaleString('es-CL',{maximumFractionDigits:1}),x+bw/2,970-bh,22,ink,true,'center',bw);
  text(c3,monthNames[+r.month.slice(5)-1].slice(0,3).toUpperCase(),x+bw/2,1025,20,muted,true,'center');});}else text(c3,'Sin detalle diario completo disponible.',70,590,29,muted);
if(annual&&opt.annualMonths?.length){
  const best=opt.annualMonths.reduce((a,b)=>a.sale>b.sale?a:b);
  metric(c3,70,1110,535,'Mayor venta · '+monthNames[+best.month.slice(5)-1],money(best.sale));
  metric(c3,635,1110,535,'OF de ese mes',fmt(best.orders),blue);
}
if(rows.length){const best=rows.reduce((a,b)=>a.sale>b.sale?a:b);text(c3,'Mayor venta diaria registrada  ·  '+best.day,70,annual?1330:1170,27,ink,true);text(c3,money(best.sale),1170,annual?1330:1170,32,jade,true,'right');}wrap(c3,'Las ventas por jornada y el volumen de OF describen actividad comercial, no productividad laboral ni rentabilidad. Los días sin registro no se consideran cero.',70,1400,1100);
const p4=surface();reportHeader(p4,'REGISTROS Y METODOLOGÍA',annual?'Consolidado mensual':'Registro de ventas',period,4,total);const c4=p4.c,rs=annual?(opt.annualMonths||[]):rows;rect(c4,70,320,1100,56,pastel,8);for(const [s,x,a] of [['Fecha / mes',90,'left'],['Venta',640,'right'],['OF',850,'right'],['Promedio OF',1145,'right']])text(c4,s,x,358,25,green,true,a);const spacing=annual?64:34;rs.slice(0,31).forEach((r,i)=>{const y=(annual?417:408)+i*spacing;if(i%2===0)rect(c4,70,y-(annual?40:25),1100,spacing,'#f1f7f4',0);text(c4,r.day||r.month,90,y,22);text(c4,money(r.sale),640,y,22,ink,false,'right');text(c4,fmt(r.orders),850,y,22,ink,false,'right');text(c4,money(r.orders?r.sale/r.orders:null),1145,y,22,ink,false,'right');});let yy=rs.length?Math.max(1030,445+Math.min(rs.length,31)*34):500;if(annual){
  const y=382+rs.length*spacing;
  rect(c4,70,y,1100,68,jade,10);
  for(const [v,x] of [['Total acumulado',90],[money(d.sale),640],[fmt(d.orders),850],[money(d.avg),1145]])text(c4,v,x,y+44,26,'white',true,x===90?'left':'right');
  yy=Math.max(930,y+165);
}
text(c4,'Metodología',70,yy,30,green,true);wrap(c4,'Venta por emisión: suma de registros conciliados. Promedio OF: venta total dividida por OF totales. Variación: comparación de períodos completos equivalentes. Efecto volumen: variación de OF por valor medio previo; efecto valor: diferencia restante. Cifras en pesos chilenos, redondeadas al peso. Entregas independientes.',70,yy+45,1100,22,muted,30);const result=[p,p2,p3,p4];if(snapshot)result.push(orderSnapshot(total));if(opt.projection)result.push(forecastPage(d,opt,annual,false,total));return result;}
function thermometerSurface(d,p,label,target){if(!p||!Number.isFinite(d.sale)||!(target>0)||d.conflicts?.length||d.issues?.length)throw Error('Datos no conciliados');const a=surface(2448,3168),c=a.c,w=1224,h=1584;c.scale(2,2);const accent=label==='Starken'?'#405b7c':green,tint=label==='Starken'?blue:pastel;const actual=d.sale/target*100,expected=(p.total-p.remaining)/p.total*100,gap=Math.max(0,target-d.sale),needed=p.remaining?Math.ceil(gap/p.remaining):null;rect(c,40,40,w-80,h-80,'#fff',33,accent);c.lineWidth=6;c.strokeStyle=accent;c.stroke();rect(c,40,40,w-80,250,accent,30);text(c,label.toUpperCase()+' · CHICUREO',w/2,112,29,'#e4ede6',true,'center');text(c,'RUMBO A LA META',w/2,196,66,'white',true,'center',w-140);text(c,monthNames[Number(d.month.slice(5))-1].toUpperCase()+' '+d.month.slice(0,4),w/2,252,38,'white',false,'center');
const tx=190,top=350,bottom=870,bulb=934;
 // Una sola silueta cerrada: nunca conectar un roundRect con arc mediante una diagonal.
 function tube(){c.beginPath();c.moveTo(tx-57,bulb-62);c.lineTo(tx-57,top+15);c.bezierCurveTo(tx-57,top-60,tx+57,top-60,tx+57,top+15);c.lineTo(tx+57,bulb-62);c.bezierCurveTo(tx+96,bulb-25,tx+91,bulb+38,tx+58,bulb+66);c.bezierCurveTo(tx+24,bulb+96,tx-24,bulb+96,tx-58,bulb+66);c.bezierCurveTo(tx-91,bulb+38,tx-96,bulb-25,tx-57,bulb-62);c.closePath();}
 const glass=c.createLinearGradient(tx-57,0,tx+57,0);glass.addColorStop(0,'#d9e5dd');glass.addColorStop(.5,'#ffffff');glass.addColorStop(1,'#d2dfd7');tube();c.fillStyle=glass;c.fill();c.save();tube();c.clip();const y=bottom-Math.min(100,Math.max(0,actual))/100*(bottom-top);const g=c.createLinearGradient(tx-72,0,tx+72,0);g.addColorStop(0,accent);g.addColorStop(.45,label==='Starken'?'#b2c9e0':'#aed3b9');g.addColorStop(1,accent);c.fillStyle=g;c.fillRect(tx-100,y,200,bulb+105-y);c.beginPath();c.ellipse(tx,y,57,10,0,0,Math.PI*2);c.fillStyle=label==='Starken'?'#b2c9e0':'#aed3b9';c.fill();rect(c,tx-41,y+18,12,Math.max(0,bulb-y-12),'#ffffff55',6);c.restore();tube();c.strokeStyle=accent;c.lineWidth=4;c.stroke();for(let i=0;i<=100;i+=5){const yy=bottom-i/100*(bottom-top);c.strokeStyle=accent;c.lineWidth=i%20===0?3:1.5;c.beginPath();c.moveTo(tx+65,yy);c.lineTo(tx+(i%20===0?90:78),yy);c.stroke();if(i%20===0)text(c,i+'%',tx+99,yy+7,23,accent,true);}c.strokeStyle='#647586';c.lineWidth=4;c.setLineDash([8,6]);c.beginPath();c.moveTo(tx-68,bottom-expected/100*(bottom-top));c.lineTo(tx+65,bottom-expected/100*(bottom-top));c.stroke();c.setLineDash([]);text(c,percent(actual),tx,1080,63,accent,true,'center');text(c,'Avance de la meta',tx,1114,24,muted,false,'center');const x=422,ww=w-x-75;for(const [i,l,v,bg] of [[0,'Meta mensual',money(target),'#f1f5f2'],[1,'Hemos vendido',money(d.sale),tint],[2,gap?'Nos falta':'Sobre la meta',money(gap||d.sale-target),gold]]){const yy=330+i*185;rect(c,x,yy,ww,162,bg);text(c,l,x+26,yy+48,30,muted,true);text(c,v,x+26,yy+121,70,accent,true,'left',ww-52);}text(c,p.remaining+' días hábiles restantes',x+8,985,46,accent,true,'left',ww-20);rect(c,75,1150,w-150,170,tint);text(c,'¿Cuánto debemos vender al día?',w/2,1200,34,accent,true,'center');text(c,gap===0?'Meta alcanzada':money(needed),w/2,1286,79,accent,true,'center',w-200);text(c,'Avance actual '+percent(actual)+'  ·  Esperado '+percent(expected),w/2,1370,32,muted,false,'center');text(c,actual>=expected?'¡Vamos por delante!':'Sigamos avanzando hacia la meta',w/2,1428,40,accent,true,'center',w-160);text(c,(p.missing.length?'PROVISIONAL · Faltan jornadas · ':'')+'Lunes a viernes, sin feriados · Ventas y OF de sábados incluidas',w/2,1468,22,muted,false,'center',w-160);text(c,'gestark. · Generado automáticamente por Gestark Analytics',w/2,1500,25,accent,true,'center');return a;}
function thermometer(d,p,label,target){const a=thermometerSurface(d,p,label,target);download(pdf([a],[612,792]),'Gestark-Termometro-'+label.replace(' ','-')+'-'+d.month+'.pdf');}
function thermometerPreview(d,p,label,target){const a=thermometerSurface(d,p,label,target),preview=surface(612,792);preview.c.drawImage(a.canvas,0,0,612,792);return preview.canvas.toDataURL('image/png');}
function pdf(pages,size=[595.28,841.89]){const enc=new TextEncoder(),chunks=[],offsets=[0];let len=0;const push=x=>{const a=typeof x==='string'?enc.encode(x):x;chunks.push(a);len+=a.length;};const obj=(n,body)=>{offsets[n]=len;push(n+' 0 obj\n');for(const a of body)push(a);push('\nendobj\n');};push('%PDF-1.4\n');obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);obj(2,['<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>']);pages.forEach((p,i)=>{const n=3+i*3,img=Uint8Array.from(atob(p.canvas.toDataURL('image/jpeg',.94).split(',')[1]),x=>x.charCodeAt(0)),content='q '+size[0]+' 0 0 '+size[1]+' 0 0 cm /Im0 Do Q\n';obj(n,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+size.join(' ')+'] /Resources << /XObject << /Im0 '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>']);obj(n+1,['<< /Type /XObject /Subtype /Image /Width '+p.w+' /Height '+p.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.length+' >>\nstream\n',img,'\nendstream']);obj(n+2,['<< /Length '+enc.encode(content).length+' >>\nstream\n',content,'endstream']);});const start=len;push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n');push('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');return new Blob(chunks,{type:'application/pdf'});}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function pngBlob(canvas){const url=canvas.toDataURL('image/png'),bytes=Uint8Array.from(atob(url.split(',')[1]),x=>x.charCodeAt(0));return new Blob([bytes],{type:'image/png'});}
async function shareFile(blob,name,message){const file=new File([blob],name,{type:blob.type});if(typeof navigator.share==='function'&&(typeof navigator.canShare!=='function'||navigator.canShare({files:[file]}))){try{await navigator.share({files:[file],title:'Gestark · Analytics Chicureo',text:message});return 'shared';}catch(e){if(e.name==='AbortError')return 'cancelled';}}download(blob,name);let copied=false;try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(message);copied=true;}}catch(_){}if(copied)alert('Se descargó el archivo y se copió el mensaje para WhatsApp.');else prompt('Archivo descargado. Copia el mensaje para WhatsApp:',message);return 'downloaded';}
// Dos láminas independientes. Las ventas nunca usan el valor nominal del CSV.
function sheet(title,sub,period){
 const p=surface(1600,2080),c=p.c;c.scale(1.6,1.6);
 const dark='#103d34',gray='#506c63',sand='#f5f6f1',mint='#a9d7c8';
 const put=(s,x,y,size=22,color=dark,bold=false,align='left',max=880)=>text(c,s,x,y,size,color,bold,align,max);
 const box=(x,y,w,h,bg='white',r=22)=>rect(c,x,y,w,h,bg,r);
 box(0,0,1000,1300,sand,0);
 drawStars(c,69,61);put('Gestark',163,72,32,dark,true);
 put('CHICUREO    /    '+period,946,69,18,gray,true,'right');
 put(title,53,166,59,dark,true);put(sub,55,212,23,gray);
 box(54,248,892,218,'#0a493e');
 c.save();c.clip();for(const radius of [150,188,226]){
  c.beginPath();c.arc(933,245,radius,0,Math.PI*2);c.lineWidth=17;c.strokeStyle='#ffffff09';c.stroke()
 }c.restore();
 box(54,1214,892,1,'#cbdad1',0);
 put('GESTARK   /   ANALYTICS',54,1258,17,jade,true);
 put('USO INTERNO    ·    CLP',946,1258,17,gray,true,'right');
 return {p,c,put,box,gray,dark,mint};
}
function salesSheet(d,opt){
 if(!validClosed(d))throw Error('Cierre no conciliado');
 const year=opt.period.slice(0,4),count=+opt.period.slice(-2),prev=opt.annualPrevious;
 const {p,c,put,box,gray,dark,mint}=sheet('Ventas '+year,'Enero a '+monthNames[count-1]+'   ·   Ventas por emisión de órdenes de flete','INFORME ANUAL '+year);
 put('VENTAS ACUMULADAS',88,299,19,mint,true);
 put(money(d.sale),85,382,73,'white',true,'left',595);
 const change=validClosed(prev)&&prev.sale>0?(d.sale/prev.sale-1)*100:null;
 put(change==null?'Sin período anterior comparable':(change>0?'+':'')+percent(change)+' frente al mismo período de '+(+year-1),89,430,22,'white');
 const target=d.greenbox;
 if(target>0){
  const ratio=d.sale/target;
  c.lineCap='round';
  for(const [n,col] of [[1,'#397163'],[Math.min(1,ratio),'#edce89']]){
   c.beginPath();c.arc(812,357,81,-Math.PI/2,Math.PI*(2*n-.5));c.strokeStyle=col;c.lineWidth=12;c.stroke();
  }
  put(percent(100*ratio),812,357,31,'white',true,'center',139);
  put('de la meta',812,385,18,mint,false,'center');
 }
 for(const [i,[label,v]] of [['OF comerciales',fmt(d.orders)],['Ticket promedio',money(ticketOf(d))],['Meta Greenbox',money(target)]].entries()){
  const x=54+302*i;box(x,490,288,122);put(label,x+23,532,20,gray);put(v,x+23,583,35,dark,true,'left',243);
 }
 box(54,636,892,341);put('Ventas mensuales',84,688,29,dark,true);
 put('Millones de pesos',916,685,19,gray,false,'right');
 const ms=opt.annualMonths||[],max=Math.max(1,...ms.map(x=>x.sale));
 ms.forEach((x,i)=>{
  const mid=84+832*(i+.5)/ms.length,h=151*x.sale/max;
  put((x.sale/1e6).toLocaleString('es-CL',{minimumFractionDigits:1,maximumFractionDigits:1}),mid,891-h,19,dark,true,'center',62);
  box(mid-23,906-h,46,h,x.sale===max?jade:'#9bc4b7',6);
  put(monthNames[i].slice(0,3),mid,941,19,gray,false,'center');
 });
 const high=ms.slice().sort((a,b)=>b.sale-a.sale)[0],f=opt.projection;
 box(54,1009,5,102,'#c59b4a',2);
 if(high)put('Mayor venta mensual en '+monthNames[+high.month.slice(-2)-1]+' · '+money(high.sale),80,1044,26,dark,true);
 if(target>0)put((d.sale>=target?'Meta superada por ':'Faltaron ')+money(Math.abs(d.sale-target))+(d.sale<target?' para alcanzar la meta Greenbox.':'.'),80,1090,22,gray);
 put(f?.sale?'Proyección base '+f.year+'   ·   '+money(f.sale)+'   ·   Estimación con los meses consolidados.':'Fuente · Greenbox y registros comerciales de Gestark.',55,1154,20,jade,true);
 put('Fuente · Greenbox y Gestark. Incluye sábados y excluye cobros por entregas.',55,1190,18,gray);
 return p;
}
function commercialPNG(data){
 const {valid:v,market,count,segments,end}=data,top=market.slice(0,5);
 if(!top.length||!v.v)throw Error('Faltan remitentes con valor nominal.');
 const total=k=>top.reduce((s,x)=>s+x[k],0);
 const date=Number(end.slice(8))+' de '+monthNames[+end.slice(5,7)-1]+' de '+end.slice(0,4);
 const {p,put,box,gray,dark,mint}=sheet('Resumen comercial','Los '+top.length+' principales remitentes por valor nominal de envíos.','CARTERA '+end.slice(0,4));
 put('PARTICIPACIÓN EN EL VALOR TOTAL',88,299,19,mint,true);
 put(percent(100*total('v')/v.v),86,382,71,'white',true);
 put(money(total('v'))+' en conjunto',88,427,22,'white',false,'left',407);
 box(525,321,1,106,'#599584',0);
 put(fmt(total('n')),566,382,67,'white',true,'left',338);
 put('envíos sin anular',569,427,22,'white');
 box(54,489,892,528);
 for(const [x,title] of [[85,'N.º'],[155,'REMITENTE'],[678,'ENVÍOS'],[916,'VALOR NOMINAL']])put(title,x,534,17,gray,true,x>500?'right':'left');
 top.forEach((r,i)=>{
  const y=556+i*90;
  box(84,y,832,1,'#dce6df',0);
  box(83,y+23,44,44,['#faedcc','#e6ecf3','#f4e4d7'][i]||'#edf2ef',22);
  put(i+1,105,y+53,21,['#90661c','#53677b','#925333'][i]||gray,true,'center');
  put(r.name,155,y+40,22,dark,true,'left',399);
  box(155,y+56,396,9,'#edf2ef',5);
  box(155,y+56,396*r.v/top[0].v,9,i?'#63a894':jade,5);
  put(fmt(r.n),678,y+53,23,dark,false,'right');
  put(money(r.v),916,y+53,25,dark,true,'right',210);
 });
 box(54,1045,5,75,'#c59b4a',2);
 put(fmt(count)+' remitentes identificados por RUT',80,1071,26,dark,true);
 put(fmt(count-segments[0].n)+' enviaron más de una vez. '+fmt(segments[0].n)+' registraron un solo envío.',80,1110,22,gray);
 put('Fuente · Consolidado de '+fmt(v.n)+' OF sin anular al '+date+'.',54,1156,19,gray);
 put((data.named?'Nombres según el CSV. ':'Cartera anonimizada. ')+'El valor nominal de las OF no equivale a las ventas de Greenbox.',54,1190,18,gray);
 download(pngBlob(p.canvas),'Gestark-Comercial-'+end+'.png');
}
async function report(d,kind,opt){const annual=opt.label.includes('anual'),sales=annual&&kind==='png'&&opt.annualMonths?.length,ps=sales?[salesSheet(d,opt)]:pages(d,opt,kind==='png'),name='Gestark-'+(sales?'Ventas':annual?'Anual':'Mensual')+'-'+opt.period+'.'+kind,blob=kind==='pdf'?pdf(ps):pngBlob(ps[0].canvas);if(opt.share){const period=monthNames[Number(opt.period.slice(5))-1]+' '+opt.period.slice(0,4),message='Hola! Les comparto '+(annual?'el informe anual acumulado a '+period:'el informe mensual de '+period)+' de nuestra sucursal Chicureo.'+(opt.projection?' Incluye la proyección para '+(opt.projection.year||longMonth(opt.projection.month))+'.':'')+' Generado por Gestark Analytics.';return shareFile(blob,name,message);}download(blob,name);}
async function weekly(d,prev,kind,share=false){if(!d.complete||!Number.isFinite(d.sale)||!Number.isFinite(d.orders))throw Error('Semana incompleta');const p=surface(),{c,w}=p;header(p,'CONTROL DE GESTIÓN · SEMANAL','Resumen semanal',d.start+' al '+d.end,'01 / 01');metric(c,70,330,1100,'Ventas por emisión',money(d.sale));metric(c,70,490,535,'OF emitidas',fmt(d.orders));metric(c,635,490,535,'Valor promedio por OF',money(d.avg),blue);text(c,'Rendimiento por jornada',70,705,34,ink,true);dailyPanels(c,d.rows,d.start,d.end,90,730,1060,310);d.rows.forEach((r,i)=>{const yy=1100+i*52;text(c,r.day,80,yy,27,muted);text(c,money(r.sale),820,yy,30,ink,true,'right');text(c,fmt(r.orders)+' OF',1170,yy,26,ink,false,'right');});if(prev?.complete&&prev.days===d.days&&prev.sale>0&&prev.orders>0){text(c,'Variación semanal de ventas: '+percent((d.sale/prev.sale-1)*100),70,1490,29,green,true);text(c,'Variación de OF: '+percent((d.orders/prev.orders-1)*100),70,1535,27,muted);}else text(c,'Sin comparación semanal equivalente disponible.',70,1490,26,muted);text(c,d.days+' jornadas verificadas · Sin días faltantes',70,1600,25,muted);const name='Gestark-Semanal-'+d.start+'-'+d.end+'.'+kind,blob=kind==='pdf'?pdf([p]):pngBlob(p.canvas);if(share)return shareFile(blob,name,'Hola! Les comparto el resumen de la semana del '+d.start+' al '+d.end+' de nuestra sucursal Chicureo.'+(opt.projection?' Incluye la proyección para '+(opt.projection.year||longMonth(opt.projection.month))+'.':'')+' Generado por Gestark Analytics.');download(blob,name);}
function dateLabel(d){return new Intl.DateTimeFormat('es-CL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));}
// Composición 4:5 para WhatsApp. El gráfico usa exclusivamente jornadas completas.
function advanceLine(c,d,x,y,w,h){const rs=root.GestarkAnalyticsCore.dailyChartRows(d.rows,d.start,d.end).weekdays;const left=x+78,right=x+w-78,top=y+36,base=y+h-44;if(!rs.length){text(c,'Sin registros de lunes a viernes.',x,y+45,24,muted);return;}const lo=Math.min(...rs.map(r=>r.sale)),hi=Math.max(...rs.map(r=>r.sale)),scale=hi-lo||Math.max(hi,1)*.1;const pts=rs.map((r,i)=>[rs.length===1?(left+right)/2:left+i*(right-left)/(rs.length-1),base-(r.sale-lo)/scale*(base-top)]);c.lineWidth=1;c.strokeStyle=line;c.setLineDash([5,6]);for(const yy of [top,(top+base)/2,base]){c.beginPath();c.moveTo(left,yy);c.lineTo(right,yy);c.stroke();}c.setLineDash([]);if(pts.length>1){c.beginPath();pts.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));c.lineTo(right,base);c.lineTo(left,base);c.closePath();c.fillStyle='#edf4ee';c.fill();c.beginPath();pts.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));c.strokeStyle='#548c70';c.lineWidth=4;c.lineJoin='round';c.lineCap='round';c.stroke();}const step=(right-left)/Math.max(1,rs.length-1);rs.forEach((r,i)=>{const [px,py]=pts[i];c.beginPath();c.arc(px,py,5,0,Math.PI*2);c.fillStyle=green;c.fill();if(rs.length<=7)text(c,money(r.sale),px,py-14,20,ink,true,'center',Math.min(145,step-6));if(rs.length<=8||i===0||i===rs.length-1||i%4===0)text(c,r.day.slice(8)+'/'+r.day.slice(5,7),px,base+30,20,muted,false,'center');});}
function advanceSurface(d,g){const p=surface(1080,1350),{c,w}=p,pad=48,wide=w-2*pad,a=root.GestarkAnalyticsCore.greenBoxAdvance(d,g),cw=(wide-16)/2;const value=(v,x,y,max,color=green,size=43)=>text(c,v,x,y,size,color,true,'left',max);
drawStars(c,64,49);
text(c,'Gestark Analytics',169,59,30,jade,true);
text(c,'STGO. CHICUREO',w-pad,58,22,muted,true,'right');
text(c,'Avance comercial',pad,128,51,ink,true);
text(c,'Datos hasta el '+dateLabel(d.cutoff),pad,169,27,green,true,'left',wide);
rect(c,pad,196,wide,208,'#0b4236',25);
text(c,'Ventas acumuladas',pad+26,245,26,'#c8eddf',true);
text(c,money(d.sale),pad+24,326,66,'white',true,'left',wide*.56);
text(c,'Período del '+d.start.slice(8)+'/'+d.start.slice(5,7)+' al '+d.cutoff.slice(8)+'/'+d.cutoff.slice(5,7),pad+26,373,24,'#c8eddf');
for(const [i,l,v] of [[0,'OF emitidas',fmt(d.orders)],[1,'Promedio por OF',money(d.avg)]]){
 text(c,l,w-pad-26,242+i*87,23,'#c8eddf',false,'right');
 text(c,v,w-pad-26,283+i*87,37,'white',true,'right',wide*.37);
}
text(c,'Meta Green Box · '+(a.month?monthNames[Number(a.month.slice(5))-1]+' '+a.month.slice(0,4):'—'),pad,455,27,jade,true,'left',wide*.57);
text(c,money(a.target),w-pad,455,34,jade,true,'right',wide*.42);
if(!a.samePeriod)text(c,'Venta del mes '+money(a.monthSale)+' · corte '+(a.cutoff?dateLabel(a.cutoff):'sin datos'),pad,489,22,muted,false,'left',wide);
const tx=pad,tw=wide;
rect(c,tx,512,tw,16,'#e5eeea',8);
if(Number.isFinite(a.achievement)&&a.achievement>0)rect(c,tx,512,Math.max(1,tw*Math.min(100,a.achievement)/100),16,'#00a86b',8);
if(Number.isFinite(a.expected)){
 const mx=tx+tw*Math.min(100,Math.max(0,a.expected))/100;
 rect(c,mx-3,504,6,32,'#5b8bb3',3);
}
text(c,percent(a.achievement)+' cumplido',tx,572,30,jade,true,'left',tw*.52);
text(c,percent(a.expected)+' esperado al corte',w-pad,572,24,navy,true,'right',tw*.46);
function tile(x,y,l,v,fill,color){
 rect(c,x,y,cw,112,fill,16);
 text(c,l,x+20,y+35,24,color,false,'left',cw-40);
 value(v,x+20,y+85,cw-40,color,40);
}
tile(pad,600,!a.verified&&Number.isFinite(a.perDay)?'Venta diaria necesaria · provisional':'Venta diaria necesaria',money(a.perDay),'#fff3d9','#794805');
tile(pad+cw+16,600,'Días operativos restantes',fmt(a.remaining),'#ebf3fa',navy);
tile(pad,727,'Venta pendiente',money(a.gap),'#f2f6f4',ink);
tile(pad+cw+16,727,'Venta promedio diaria',money(a.periodAverage),'#f2f6f4',ink);
c.strokeStyle=line;c.lineWidth=1;c.beginPath();c.moveTo(pad,875);c.lineTo(w-pad,875);c.stroke();text(c,'Evolución diaria de ventas',pad,914,30,ink,true);text(c,'Lunes a viernes · Jornada completa',pad,945,23,muted);advanceLine(c,d,pad,965,wide,230);
wrap(c,'Días operativos del avance: lunes a viernes, sin feriados. Las ventas y OF de sábados se mantienen en los acumulados.',pad,1216,wide,20,muted,24);
let status=!d.complete?'Avance parcial · '+d.missing.length+' jornadas faltantes · '+d.unknown.length+' fechas sin calendario validado.':d.days+' jornadas registradas · Cobertura verificada.';if(!a.verified)status+=Number.isFinite(a.perDay)?' Venta diaria provisional.':' Ritmo pendiente de validación.';text(c,status,pad,1281,20,!d.complete?'#8c4b4b':muted,false,'left',wide);text(c,'Gestark Analytics · Uso interno',pad,1322,18,muted);return p;}
async function advance(d,kind,share=false,g){if(!d.exportable||!d.cutoff||!Number.isFinite(d.sale)||!Number.isFinite(d.orders))throw Error('Sin registros exportables');const p=advanceSurface(d,g),name='Gestark-Avance-'+d.start+'-'+d.cutoff+'.'+kind,blob=kind==='pdf'?pdf([p],[540,675]):pngBlob(p.canvas);if(share)return shareFile(blob,name,'Hola! Les comparto el avance comercial de nuestra sucursal Chicureo. Datos hasta el '+dateLabel(d.cutoff)+'.'+(d.complete?'':' Avance parcial, sujeto a actualización.')+' Generado por Gestark Analytics.');download(blob,name);}
function emergencyPages(m){if(!m.exportable)throw Error('Informe no conciliado');const d=m.current,g=m.goals,core=root.GestarkAnalyticsCore,cut='Datos hasta el '+dateLabel(m.cutoff),ps=[],total=5+Math.ceil(m.months.length/30);const create=(section,title)=>{const p=surface();header(p,section,title,cut,String(ps.length+1).padStart(2,'0')+' / '+String(total).padStart(2,'0'));ps.push(p);return p.c;};
let c=create('01 / RESUMEN EJECUTIVO','PILOTO CHICUREO');rect(c,70,320,1100,180,pastel);text(c,'INFORME DE EMERGENCIA · DESEMPEÑO COMERCIAL',95,370,27,green,true,'left',1050);text(c,'Gerencia y Supervisión Zonal',95,435,42,green,true);metric(c,70,530,1100,'Ventas del mes',money(d.sale));metric(c,70,690,535,'OF emitidas',fmt(d.orders));metric(c,635,690,535,'Promedio por OF',money(d.avg),blue);metric(c,70,850,535,'Venta acumulada del año',money(m.ytd.sale));metric(c,635,850,535,'OF acumuladas del año',fmt(m.ytd.orders),blue);text(c,'Lectura ejecutiva',70,1080,35,ink,true);let yy=1140;const facts=[d.days+' jornadas con registro en el mes. Las ventas por emisión y las OF son indicadores de actividad comercial; no equivalen a utilidad.',m.ytd.sale===null?'Acumulado anual no disponible por cobertura incompleta o diferencias. No se suman meses no conciliados.':'Acumulado anual: meses cerrados conciliados más el avance del mes actual.',m.coverage.complete?'Cobertura de jornadas anteriores verificada según calendario disponible.':'Avance parcial: '+m.coverage.missing.length+' jornadas anteriores sin registro y '+m.coverage.unknown.length+' fechas sin calendario validado.', 'Entregas registradas en Excel: '+money(d.deliveries)+'; indicador independiente, con corte '+(d.deliveryCoverage||'no informado')+'.'];for(const q of facts){yy=wrap(c,q,70,yy,1100,26,muted,34)+24;}
c=create('02 / OBJETIVOS COMERCIALES','Cumplimiento y ritmo');metric(c,70,330,1100,'Días operativos restantes',fmt(g.remaining));for(const [i,a] of g.goals.entries()){const y=510+i*370;rect(c,70,y,1100,342,i?pastel:blue);text(c,a.label,95,y+45,35,ink,true);text(c,'Meta mensual: '+money(a.target),95,y+90,28,muted);text(c,percent(a.achievement),95,y+175,73,green,true);rect(c,95,y+198,1050,16,'#d3ded6',8);if(Number.isFinite(a.achievement))rect(c,95,y+198,Math.max(1,1050*Math.min(100,Math.max(0,a.achievement))/100),16,'#80a793',8);text(c,'Venta pendiente: '+money(a.gap),95,y+260,28,ink,true);text(c,'Venta diaria necesaria: '+money(a.perDay),95,y+310,33,green,true,'left',1050);}wrap(c,g.verified?'El cumplimiento usa la misma venta acumulada contra cada meta, sin sumar metas ni duplicar ventas. La venta diaria requerida utiliza las jornadas operativas pendientes.':'Ritmo diario no disponible por calendario o jornadas pendientes. El porcentaje describe únicamente las ventas registradas.',70,1305,1100,26,muted,34);
c=create('03 / EVOLUCIÓN HISTÓRICA','Resultados 2024 en adelante');text(c,'Años disponibles · meses cerrados conciliados',70,345,29,green,true);const headers=['Año','Ventas / meses','OF / meses','Entregas / meses'];const xx=[90,500,795,1165];headers.forEach((v,i)=>text(c,v,xx[i],410,24,green,true,i?'right':'left'));m.years.slice(-8).forEach((y,i)=>{const pos=460+i*60;if(i%2===0)rect(c,70,pos-34,1100,53,'#f1f5f2',8);[y.year,money(y.sale)+' · '+y.coverage+'/'+y.expected,fmt(y.orders)+' · '+y.ordersCoverage+'/'+y.expected,money(y.deliveries)+' · '+y.deliveryCoverage+'/'+y.expected].forEach((v,j)=>text(c,v,xx[j],pos,23,ink,j===0,j?'right':'left',j===1?370:285));});const cy=930;text(c,'Comparación equivalente · enero a '+(m.limit?monthNames[m.limit-1]:'—'),70,cy,30,ink,true);const yr=m.years.slice(-3);text(c,'Ventas por emisión',90,cy+50,24,muted);text(c,'Órdenes de flete',650,cy+50,24,muted);chart(c,yr.map(y=>y.comparableSale),yr.map(y=>y.year),90,cy+75,500,275,money);chart(c,yr.map(y=>y.comparableOrders),yr.map(y=>y.year),650,cy+75,500,275,fmt);const a=yr.at(-2),b=yr.at(-1);const v=core.delta(a?.comparableSale,b?.comparableSale),vo=core.delta(a?.comparableOrders,b?.comparableOrders);text(c,'Variación comparable: ventas '+percent(v)+' · OF '+percent(vo),70,cy+390,29,green,true,'left',1100);wrap(c,'Los acumulados históricos parciales se identifican por cobertura. Solo se calcula variación entre períodos con todos los meses cerrados equivalentes. Mes sin datos no equivale a cero.',70,cy+450,1100,25,muted,32);
c=create('04 / RENDIMIENTO OPERATIVO','Actividad comercial');metric(c,70,330,535,'Venta promedio por jornada',money(d.days?d.sale/d.days:null));metric(c,635,330,535,'OF promedio por jornada',fmt(d.days?d.orders/d.days:null),blue);dailyPanels(c,d.rows,d.month+'-01',m.generated,80,520,1080,430);if(d.best)metric(c,70,990,1100,'Mejor jornada · '+d.best.day,money(d.best.sale));text(c,'Desglose por día de la semana',70,1180,31,ink,true);const daynames=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];for(const [i,r] of [...d.byWeek].sort((a,b)=>(a.day+6)%7-(b.day+6)%7).entries()){const y=1230+i*44;text(c,daynames[r.day]+' · '+r.count+' jornadas',80,y,24,muted);text(c,money(r.sale/r.count)+' promedio',740,y,24,ink,true,'right');text(c,fmt(r.orders/r.count)+' OF',1160,y,24,ink,false,'right');}
c=create('05 / PROYECCIONES Y CONCLUSIONES','Perspectiva de cierre');const f=m.forecast;metric(c,70,330,1100,'Venta estimada al cierre del mes',money(f?.sale));metric(c,70,490,535,'OF estimadas',fmt(f?.orders));metric(c,635,490,535,'Promedio OF estimado',money(f?.avg),blue);let y=700;text(c,'Interpretación de objetivos',70,y,32,ink,true);y+=55;for(const a of g.goals){const gap=f&&a.target>0?f.sale-a.target:null;const q=a.label+': '+(gap===null?'sin estimación comparable disponible.':gap>=0?'proyección '+money(gap)+' sobre la meta.':'proyección '+money(-gap)+' por debajo de la meta.');y=wrap(c,q,70,y,1100,28,muted,36)+22;}text(c,'Metodología y límites',70,y+30,32,ink,true);y+=85;for(const q of [f?f.method+'. Muestra histórica: '+f.sample+' jornadas; '+f.completed+' de '+f.total+' jornadas operativas registradas. Estimación, no garantía.':'Proyección no disponible: requiere al menos tres jornadas, calendario validado y ausencia de diferencias o faltantes.', 'Fuente: histórico Excel privado y registros Gestark conciliados. En coincidencias se prioriza el registro Gestark y se identifica la diferencia; no se duplica el día.', 'Sábados incluidos en acumulados, promedios y metas; excluidos únicamente del gráfico diario. Entregas se informan separadamente.','Meses históricos con cobertura incompleta o no conciliados: '+m.invalidMonths.length+'. El anexo permite identificarlos. No se estiman datos faltantes ni se infieren rentabilidad o productividad.']){y=wrap(c,q,70,y,1100,25,muted,32)+18;}
for(let start=0;start<m.months.length;start+=30){c=create('ANEXO / BASE COMERCIAL','Histórico mensual');const xs=[80,290,420,565,755,945,1160];['Mes','Venta','OF','Entregas','Meta Starken','Meta Green Box','Estado'].forEach((s,i)=>text(c,s,xs[i],340,19,green,true,i?'right':'left',i?175:100));m.months.slice(start,start+30).forEach((r,i)=>{const y=385+i*42;if(i%2===0)rect(c,70,y-28,1100,39,'#f1f5f2',5);const state=r.conflicts.length||r.issues.length?'Revisar':!Number.isFinite(r.sale)||!Number.isFinite(r.orders)?'Sin cobertura':r.closed?'Cerrado':'Avance';const fields=[r.month,money(r.sale),fmt(r.orders),money(r.deliveries),money(r.starken),money(r.greenbox),state];fields.forEach((v,j)=>text(c,v,xs[j],y,20,j===6&&state==='Revisar'?'#965858':ink,false,j?'right':'left',j===0?105:j===2?125:j===3?140:j===6?200:180));});}
return ps;}
async function emergency(m,share=false){const ps=emergencyPages(m),blob=pdf(ps),name='Gestark-Piloto-Chicureo-Emergencia-'+m.cutoff+'.pdf';if(share)return shareFile(blob,name,'Hola! Les comparto el informe ejecutivo de desempeño comercial del Piloto Chicureo. Datos hasta el '+dateLabel(m.cutoff)+'. Preparado por Gestark Analytics.');download(blob,name);}
function forecastOnly(period,projection){
  const page=forecastPage(null,{period,projection},true,true);
  download(pdf([page]),'Gestark-Proyeccion-'+projection.year+'-corte-'+period+'.pdf');
}
root.GestarkAnalyticsPrint={commercialPNG,forecastOnly,report,thermometer,thermometerPreview,weekly,advance,emergency};
})(window);
