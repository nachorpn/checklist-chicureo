import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const js=readFileSync(new URL('../lite/pagos.js',import.meta.url),'utf8');
const parser=js.slice(js.indexOf('function amountParse('),js.indexOf('function today('));
const handlers=js.slice(js.indexOf('async function registerLite('),js.indexOf('async function resendTransfer('));
assert.doesNotMatch(handlers,/whatsapp|window\.open|reserveTransferTab|shareConfirmedTransfer/i);
assert.match(js,/addEventListener\('submit',registerLite\)/);
assert.match(js,/sumLite\(record,inp,ok\)/);
assert.match(js,/function resendTransfer/);
const button={},fields={client:{value:'Cliente',focus(){}},amount:{value:'1000+2500'},'note-form':{querySelector:()=>button},entries:{children:[]},'clear-bank':{}};
const writes=[],messages=[];
const ctx={state:{busy:false,online:true,user:{uid:'test'},fs:{doc:()=>1,serverTimestamp:()=>0,runTransaction:async(_,fn)=>fn({get:async()=>({exists:()=>true,data:()=>({client:'Cliente',amount:3500})}),update:(_,data)=>writes.push(data.amount)})}},
 $:id=>fields[id],clean:x=>x,requireOnline(){},activeSession:()=>true,checkPayment(){},nameKey:x=>x,COLLECTION:'test',addAmount:async(_,raw)=>writes.push(3500+ctx.amountParse(raw)),addManual:async(_,amount)=>writes.push(amount),toast:m=>messages.push(m),errorText:e=>e.message};
vm.runInNewContext(parser+'\n'+handlers,ctx);
for(const [input,expected] of [
 ['100+100',200],['1.000 + 2.500 + 300',3800],['$ 1.200 + $ 300',1500],
 ['1 000+2 000',3000],['100+0',100],['999999998+1',999999999],['0',null],
 ['0+0',null],['100+',null],['+100',null],['100++100',null],['100-10',null],
 ['100*2',null],['100,5',null],['999999999+1',null],['1.00+1',null],['',null],
 ['12.500',12500],['1e3',null],['Infinity',null],['100+alert(1)',null]
])assert.equal(ctx.amountParse(input),expected,input);
const submit=()=>ctx.registerLite({preventDefault(){}});
await submit();
assert.equal(fields.amount.value,'');
const input={value:'100+400'};
await ctx.sumLite({id:'a',client:'Cliente'},input,button);
assert.equal(input.value,'');
assert.deepEqual(writes,[3500,4000]);
assert.deepEqual(messages,['Transferencia guardada','Monto sumado']);
fields.client.value='Cliente';fields.amount.value='100+';
await submit();
assert.equal(fields.amount.value,'100+');
assert.equal(writes.length,2);
fields.amount.value='1000+200';
ctx.addManual=async()=>{throw Error('Sin conexión')};
await submit();
assert.equal(fields.amount.value,'1000+200');
assert.equal(button.disabled,false);
assert.equal(messages.at(-1),'Sin conexión');
console.log('OK Lite: alta, suma y error sin apertura automática');
