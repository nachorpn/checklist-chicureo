import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
for(const mode of ['movil','oficina']){
 const html=read('gestark-gestiones/'+mode+'.html');
 const helper=html.slice(html.indexOf('function newFormNotice('),html.indexOf('function toast(s)'));
 const handler=html.slice(html.indexOf("$('new-form').onsubmit=e=>"),html.indexOf(";$('reset').onclick",html.indexOf("$('new-form').onsubmit=e=>")));
 const phone=html.match(/function clPhone\(v\)\{[^\n]+\}/)[0];
 const make=new Function('values','duplicates',helper+'\n'+phone+'\n'+`
 const elements=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{value:v,focus(){this.focused=true}}]));
 elements['new-form']={};elements['new-dialog']={open:true,close(){this.open=false}};elements['new-form-notice']={hidden:true,textContent:'',scrollIntoView(){}};elements.query={value:''};
 const $=id=>elements[id],catalog=['Reemplazo de orden'],received=c=>c.source==='topdesk';let cases=duplicates,serial=10,stage=0,saved=0;
 function showView(){}function selectCase(){}function renderDetail(){}function toast(){}function saveCaseAdvance(c,change,complete){saved++;complete()}
 `+handler+`;return {submit:()=>$('new-form').onsubmit({preventDefault(){}}),notice:()=>elements['new-form-notice'].textContent,open:()=>elements['new-dialog'].open,saved:()=>saved,invalid:id=>newFormInvalid({id}),count:()=>cases.length};`);
 const base={'new-of':'123456789','new-name':'Cliente ficticio','new-type':'Reemplazo de orden','m-phone':'','m-rut':'','new-note':''};
 let h=make({...base,'new-of':'123'},[]);h.submit();assert.match(h.notice(),/9 dígitos/);assert.equal(h.open(),true);assert.equal(h.saved(),0);
 h=make({...base,'new-name':'  '},[]);h.submit();assert.match(h.notice(),/nombre/);assert.equal(h.open(),true);
 h=make({...base,'m-phone':'123'},[]);h.submit();assert.match(h.notice(),/teléfono/);assert.equal(h.open(),true);assert.equal(h.saved(),0);
 h=make(base,[{of:base['new-of'],state:0}]);h.submit();assert.match(h.notice(),/pendiente/);assert.equal(h.count(),1);assert.equal(h.saved(),0);
 h=make({...base,'new-type':''},[]);h.submit();assert.match(h.notice(),/requerimiento/);assert.equal(h.open(),true);
 h=make(base,[]);h.submit();assert.equal(h.saved(),1);assert.equal(h.open(),false);assert.equal(h.count(),1);
 h=make({...base,'m-phone':'+56 9 12345678'},[]);h.submit();assert.equal(h.saved(),1);
 assert.match(h.invalid('new-of'),/9 dígitos/);assert.match(html,/id="new-form-notice" role="alert"/);assert.ok(html.includes("addEventListener('invalid'"));assert.ok(html.includes("if(newFormNotice(s))return"));
 console.log('OK formulario '+mode+': campos requeridos, duplicado, teléfono opcional y registro válido');
}
