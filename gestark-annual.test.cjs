// node --test gestark-annual.test.cjs · Datos ficticios únicamente.
const test = require('node:test');
const assert = require('node:assert/strict');
require('./gestark-analytics-future.js');
require('./gestark-annual.js');
const { reduceCSV, commercial, html } = globalThis.GestarkAnnual;
const heading = 'OF;Emisión;Estado;Kgs Totales;Ancho;Alto;Largo;Tipo Pago;Tipo Entrega;Rut Remitente;Remitente;Comuna Destino;Valor OF';
const rows = Array.from({length:12}, (_,i) =>
  [i+1,'01-'+String(i+1).padStart(2,'0')+'-2026','ENTREGADO',1,10,10,10,'CONTADO','AGENCIA',
   '12345678-0','"Prueba; con ""comillas"""','ÑUÑOA','$ 500'].join(';'));
const fixture = extra => [heading,...rows,...extra].join('\r\n');
test('Separa anuladas y totales nominales sin exponer remitentes', () => {
  const d = reduceCSV(fixture([rows[0].replace(/^1;/,'90;').replace('ENTREGADO','ANULADO')]));
  assert.equal(d.all.n,13);
  assert.equal(d.valid.v,6000);
  assert.equal(d.areas[6].n,12);
  assert.equal(d.count,1);
  assert.equal(d.market[0].active,12);
  assert.doesNotMatch(JSON.stringify(d),/12345678|Prueba/);
  assert.equal(reduceCSV(fixture([]),true).market[0].name,'Prueba; con "comillas"');
});
test('Rechaza repetidos, cortes parciales y fechas de otro año', () => {
  assert.throws(()=>reduceCSV(fixture([rows[0]])),/repetidas/);
  assert.throws(()=>reduceCSV([heading,rows[0]].join('\n')),/enero/);
  assert.throws(()=>reduceCSV(fixture([]).replace('2026','2025')),/fechas/);
});
test('No suma peso negativo ni volumen incompleto y clasifica excepciones', () => {
  const d = reduceCSV(fixture([]).replace('ENTREGADO;1;10','CERRADO CON EXCEPCION;-2;0'));
  assert.equal(d.valid.kg,11);
  assert.equal(d.invalidVol,1);
  assert.equal(d.valid.inc,1);
});
test('No proyecta un histórico insuficiente ni incorpora un mes en conflicto', () => {
  const h = commercial([{month:'2026-01',closed:true,orders:1,sale:500,conflicts:['diferencia']}]);
  assert.equal(h.rows[0].sale,null);
  assert.equal(h.rows[0].closed,false);
  assert.ok(!h.forecast);
  const doc = html({...h,...reduceCSV(fixture([]).replaceAll('ÑUÑOA','</script><script>bad()'))});
  assert.equal(doc.match(/<script>/g).length,1);
});
