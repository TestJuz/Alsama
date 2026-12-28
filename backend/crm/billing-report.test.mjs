import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
import crm from './worker.js';

const origin='https://alsama-crm.alsama-digital-id.workers.dev';
const owner='admin@example.invalid', seller='sales@example.invalid';
function setup(){
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE reservations(reference TEXT PRIMARY KEY,full_name TEXT,created_at TEXT,status TEXT,payment_status TEXT,
 deleted_at TEXT,items_json TEXT,estimate_json TEXT,crm_seller_id INT,receptionist_name TEXT);
 CREATE TABLE crm_sellers(id INT,name TEXT);
 CREATE TABLE crm_users(email TEXT,role TEXT,seller_id INT,active INT,removed_at TEXT);
 CREATE TABLE crm_payment_audit(id INTEGER PRIMARY KEY,reference TEXT,created_at TEXT,previous_method TEXT,next_method TEXT,previous_status TEXT,next_status TEXT);
 INSERT INTO crm_sellers VALUES(1,'Recepción');
 INSERT INTO crm_users VALUES('${seller}','sales',1,1,NULL);`);
 const items=JSON.stringify([{service:'Kayak, manglar',category:'tour',date:'2026-12-18',adults:2}]);
 const estimates=JSON.stringify({subtotal:'$100.00',discount:'$10.00',fees:'$13.95',total:'$103.95',pending:false});
 const ins=db.prepare("INSERT INTO reservations VALUES(?,?,'2026-11-15 22:00:00','confirmed','paid',?,?,?,1,'')");
 for(const [ref,name,deleted] of [['WEB-A','André "Demo"',null],['KIOSK-B',' =1+2','2026-12-05'],['CRM-C','Lucía',null],['WEB-D','Sin auditoría',null],['WEB-E','Sin precio',null]])
  ins.run(ref,name,deleted,items,ref==='WEB-E'?'{"pending":true,"total":"$0.00"}':estimates);
 const a=db.prepare('INSERT INTO crm_payment_audit VALUES(?,?,?, ?,?,?,?)');
 for(const [id,ref,date,prev,next,old,n] of [
  [1,'WEB-A','2026-12-01 05:59:59','pending_payment','paid','unspecified','card'],
  [2,'WEB-A','2026-12-01 06:00:00','paid','paid','card','cash'],
  [3,'WEB-A','2026-12-01 06:01:00','paid','pending_payment','cash','cash'],
  [4,'WEB-A','2026-12-01 06:02:00','pending_payment','paid','cash','sinpe'],
  [5,'KIOSK-B','2026-12-01 07:00:00','pending_payment','paid','unspecified','cash'],
  [6,'CRM-C','2026-12-02 06:00:00','pending_payment','paid','unspecified','bank_transfer'],
  [7,'CRM-C','2026-12-02 06:15:00','paid','paid','bank_transfer','bank_transfer'],
  [8,'WEB-E','2026-12-01 08:00:00','pending_payment','paid','unspecified','card'],
 ]) a.run(id,ref,date,old,n,prev,next);
 const DB={prepare(query){const stmt=db.prepare(query);return {bind:(...params)=>({all:async()=>({results:stmt.all(...params)}),first:async()=>stmt.get(...params)})}}};
 const env={DB,ACCESS_AUD:'billing-test',ADMIN_EMAILS:owner};
 const authenticated=(email)=>({access:{aud:'billing-test',getIdentity:async()=>({email})}});
 const get=(params='',email=owner)=>crm.fetch(new Request(origin+'/api/billing-report?'+params),env,email?authenticated(email):{});
 return {get,db,env,authenticated};
}
function parse(line){
 return [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,"]*))/g)].map(m=>(m[1]??m[2]).replaceAll('""','"'));
}
test('inclusive Costa Rica dates, corrections/re-marking, soft deletes and no inferred cash amount',async()=>{
 const {get}=setup(), res=await get('from=2026-12-01&to=2026-12-01');
 assert.equal(res.status,200);assert.match(res.headers.get('content-disposition'),/alsama-facturacion-2026-12-01_2026-12-01.csv/);
 assert.match(res.headers.get('cache-control'),/no-store/);assert.equal(res.headers.get('x-report-rows'),'5');
 const csv=await res.text(), [h,...rows]=csv.trimEnd().split('\r\n').map(parse), col=(x)=>h.indexOf(x);
 assert(rows.every(r=>r.length===h.length));
 assert.deepEqual(rows.map(r=>r[0]),['2','3','4','5','8']);
 assert.equal(rows[0][1],'2026-12-01 00:00:00');
 assert.equal(rows[0][2],'Corrección de método');
 assert.match(rows[1][2],/Cambio desde Pagado/);
 assert.match(rows[2][2],/nuevamente/);
 assert.deepEqual(rows.map(r=>r[col('Total estimado USD (solo primer registro de pago)')]),['','','','103.95','']);
 assert.equal(rows[3][col('Reserva retirada del CRM')],'Sí');
 assert.equal(rows[3][col('Cliente')],"' =1+2");
 assert(rows.every(r=>r[col('Importe cobrado (completar con comprobante)')]===''));
 assert.doesNotMatch(csv,/Sin auditoría|example\.invalid/);
 const second=await get('from=2026-12-02&to=2026-12-02');assert.equal(second.headers.get('x-report-rows'),'1');
});
test('bounds, leap dates, empty periods, and authenticated admin-only access',async()=>{
 const {get,env,authenticated}=setup();
 for(const [a,b] of [['','2026-12-01'],['2026-02-29','2026-03-01'],['2026-12-02','2026-12-01'],['2025-01-01','2026-12-31']])
  assert.equal((await get(new URLSearchParams({from:a,to:b}))).status,400);
 const period='from=2024-02-29&to=2024-02-29';
 assert.equal((await get(period,seller)).status,403);assert.equal((await get(period,null)).status,403);
 const res=await get(period);assert.equal(res.status,200);assert.equal(res.headers.get('x-report-rows'),'0');
 const root=await crm.fetch(new Request(origin),env,authenticated(owner));assert.match(await root.text(),/id="billing"[^>]*hidden/);
});
test('large exports fail explicitly instead of truncating',async()=>{
 const {get,db}=setup();
 db.exec(`WITH RECURSIVE n(i) AS (VALUES(100) UNION ALL SELECT i+1 FROM n WHERE i<2101)
  INSERT INTO crm_payment_audit SELECT i,'CRM-C','2026-12-20 14:00:00','cash','card','paid','paid' FROM n;`);
 const r=await get('from=2026-12-20&to=2026-12-20');
 assert.equal(r.status,422);assert.match((await r.json()).error,/2.000/);
});

test('billing preview matches CSV and is paginated without changing the export',async()=>{
 const {get,db}=setup();const dates='from=2026-12-01&to=2026-12-01';
 assert.equal((await get(dates+'&view=preview',seller)).status,403);
 const a=await (await get(dates+'&view=preview')).json();
 assert.equal(a.count,5);assert.equal(a.first,2);
 assert.deepEqual(a.rows.map(r=>r[0]),[2,3,4,5,8]);assert.equal(a.rows[3][21],103.95);
 db.exec(`WITH RECURSIVE n(i) AS(VALUES(100) UNION ALL SELECT i+1 FROM n WHERE i<160)
 INSERT INTO crm_payment_audit SELECT i,'WEB-A','2026-12-01 12:00:00','cash','card','paid','paid' FROM n;`);
 const b=await (await get(dates+'&view=preview&offset=50')).json();
 assert.equal(b.count,66);assert.equal(b.rows.length,16);assert.equal(b.offset,50);
 assert.equal((await get(dates)).headers.get('x-report-rows'),'66');
});

test('native Excel download preserves Spanish characters, numeric cells and literal user input',async()=>{
 const {get,db}=setup();
 db.prepare('UPDATE reservations SET full_name=? WHERE reference=?').run('=1+2 & Muñoz <José> 🐢','KIOSK-B');
 const params='from=2026-12-01&to=2026-12-01&format=xlsx';
 const r=await get(params);assert.equal(r.status,200);
 assert.match(r.headers.get('content-type'),/spreadsheetml/);
 assert.match(r.headers.get('content-disposition'),/\.xlsx"/);
 assert.equal(r.headers.get('x-report-rows'),'5');
 const b=Buffer.from(await r.arrayBuffer()), xml=b.toString('utf8');
 assert.deepEqual([...b.subarray(0,4)],[80,75,3,4]);assert.match(xml,/N\.º de movimiento/);
 assert.match(xml,/=1\+2 &amp; Muñoz &lt;José&gt; 🐢/);assert.doesNotMatch(xml,/<f>/);
 assert.match(xml,/<c r="V5"><v>103\.95<\/v><\/c>/);
 assert.equal((await get(params,seller)).status,403);
 if(process.env.BILLING_XLSX_TEST_FILE)writeFileSync(process.env.BILLING_XLSX_TEST_FILE,b);
});
