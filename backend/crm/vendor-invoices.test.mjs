import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import crm from './worker.js';
const origin='https://alsama-crm.alsama-digital-id.workers.dev';
const admin='admin@example.invalid',seller='sales@example.invalid';
const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Costa_Rica'}).format(new Date());
function setup(){
 const sql=new DatabaseSync(':memory:');
 sql.exec(`PRAGMA foreign_keys=ON;
 CREATE TABLE reservations(reference TEXT PRIMARY KEY,full_name TEXT,status TEXT,deleted_at TEXT,payment_method TEXT,payment_status TEXT,items_json TEXT);
 CREATE TABLE crm_users(email TEXT,role TEXT,seller_id INT,active INT,removed_at TEXT);
 INSERT INTO crm_users VALUES('${seller}','sales',1,1,NULL);
 CREATE TABLE crm_payment_audit(id INTEGER PRIMARY KEY,reference TEXT,created_at TEXT,previous_status TEXT,next_status TEXT);
 INSERT INTO crm_payment_audit VALUES(1,'WEB-001','2026-12-15 05:59:59','pending_payment','paid');`);
 const add=sql.prepare("INSERT INTO reservations VALUES(?, 'José Muñoz', ?, NULL, 'card', ?, ?)");
 const items=JSON.stringify([{service:'Kayak',category:'tour',date:'2026-12-15',adults:2,estimated_usd:160},{service:'Hotel',category:'hotel',date:'2026-12-16',end:'2026-12-18',quantity:2,estimated_usd:240}]);
 add.run('WEB-001','confirmed','paid',items);add.run('CRM-002','pending','pending_payment',items);add.run('CRM-003','cancelled','pending_payment',items);
 sql.exec(readFileSync(new URL('./vendor-invoices-migration.sql',import.meta.url),'utf8'));
 sql.exec(readFileSync(new URL('./vendor-invoices-migration.sql',import.meta.url),'utf8'));
 sql.exec(readFileSync(new URL('./client-invoice-amount-migration.sql',import.meta.url),'utf8'));
 const DB={prepare(q){const s=sql.prepare(q);return {bind:(...a)=>({first:async()=>s.get(...a),all:async()=>({results:s.all(...a)}),run:async()=>({meta:s.run(...a)})})}}};
 const env={DB,ACCESS_AUD:'test',ADMIN_EMAILS:admin};
 function ctx(email){return email?{access:{aud:'test',getIdentity:async()=>({email})}}:{}}
 const get=(query='',email=admin)=>crm.fetch(new Request(origin+'/api/vendor-services?'+query),env,ctx(email));
 const save=(body,email=admin,source=origin)=>crm.fetch(new Request(origin+'/api/vendor-service',{method:'POST',headers:{Origin:source,'Content-Type':'application/json'},body:JSON.stringify(body)}),env,ctx(email));
 return {sql,get,save};
}
function data(overrides={}){
 return {id:'R:WEB-001:0',version:-1,provider:'Proveedor Demo',invoice_number:'000-Á-123',payment_reference:'SINPE-42',vendor_status:'paid',vendor_method:'sinpe',paid_on:date,amount_cents:825000,currency:'CRC',note:'Factura del tour',...overrides};
}
test('each booked service has separate supplier data and payment filters stay distinct',async()=>{
 const {get,save,sql}=setup();
 const initial=await (await get()).json();
 assert.equal(initial.rows.length,4);assert(initial.rows.every(r=>r.vendor_status==='unregistered'));
 assert.equal((await save(data())).status,201);
 const paid=await (await get('supplier=paid')).json();
 assert.equal(paid.rows.length,1);assert.equal(paid.rows[0].service_name,'Kayak');assert.equal(paid.rows[0].client_paid_at,'2026-12-14 23:59:59');
 assert.equal(paid.rows[0].invoice_number,'000-Á-123');assert.equal(paid.rows[0].amount_cents,825000);
 assert.equal((await (await get('client=paid')).json()).rows.length,2);
 assert.equal((await (await get('supplier=pending')).json()).rows.length,3);
 assert.equal((await (await get('from=2026-12-18&to=2026-12-18')).json()).rows.length,2);
 assert.equal((await save(data({id:'R:CRM-003:0'}))).status,404);
 assert.equal((await save(data({id:'R:WEB-001:3'}))).status,404);
 assert.equal(sql.prepare("SELECT payment_status FROM reservations WHERE reference='WEB-001'").get().payment_status,'paid');
 sql.exec("UPDATE reservations SET deleted_at='2026-12-16' WHERE reference='WEB-001'");
 const retained=await (await get('supplier=paid')).json();
 assert.equal(retained.rows[0].reservation_status,'retirada');
});
test('manual services, validations, roles, optimistic versions and filtered native Excel',async()=>{
 const {get,save}=setup();
 const manual=data({id:'M:abcddddd-abcd-4000-8888-000000000001',service_name:'Traslado extra 🐢',service_date:'2026-12-15'});
 assert.equal((await save({...manual,paid_on:''})).status,400);
 assert.equal((await save({...manual,provider:''})).status,400);
 assert.equal((await save({...manual,amount_cents:null})).status,400);
 assert.equal((await save(manual,seller)).status,403);assert.equal((await get('',seller)).status,403);
 assert.equal((await save(manual,admin,'https://unrelated.invalid')).status,403);
 assert.equal((await save(manual)).status,201);assert.equal((await save(manual)).status,409);
 assert.equal((await save({...manual,version:0,invoice_number:'000007'})).status,200);
 assert.equal((await save({...manual,version:0,invoice_number:'otra'})).status,409);
 assert.equal((await (await get('client=pending&supplier=paid')).json()).rows.length,0);
 const file=await get('supplier=paid&format=xlsx');
 const buf=Buffer.from(await file.arrayBuffer());assert.equal(file.headers.get('x-report-rows'),'1');
 assert.match(buf.toString('utf8'),/Traslado extra 🐢/);assert.match(buf.toString('utf8'),/000007/);
 assert.doesNotMatch(buf.toString('utf8'),/>Kayak</);
 if(process.env.VENDOR_DEMO_XLSX)writeFileSync(process.env.VENDOR_DEMO_XLSX,buf);
});

test('actual OTA sale amount is independently editable, supports zero and exports currency',async()=>{
 const {get,save,sql}=setup();
 const d=data({client_amount_cents:23456,client_currency:'USD'});
 assert.equal((await save(d)).status,201);
 let row=(await (await get('supplier=paid')).json()).rows[0];
 assert.equal(row.client_amount_cents,23456);assert.equal(row.client_currency,'USD');
 assert.equal(row.estimated_usd,160);assert.equal(row.amount_cents,825000);
 assert.equal((await save({...d,version:0,client_amount_cents:-1})).status,400);
 assert.equal((await save({...d,version:0,client_currency:'EUR'})).status,400);
 assert.equal((await save({...d,version:0,client_amount_cents:0,client_currency:'CRC'})).status,200);
 row=(await (await get('supplier=paid')).json()).rows[0];assert.equal(row.client_amount_cents,0);assert.equal(row.client_currency,'CRC');
 const legacy=data({version:1,amount_cents:900000});assert.equal((await save(legacy)).status,200);
 row=(await (await get('supplier=paid')).json()).rows[0];assert.equal(row.client_amount_cents,0);assert.equal(row.amount_cents,900000);
 const book=Buffer.from(await(await get('supplier=paid&format=xlsx')).arrayBuffer()).toString('utf8');assert.match(book,/Monto real de venta/);assert.match(book,/Moneda de venta/);
 assert.equal((await save({...d,version:2,client_amount_cents:null,client_currency:null})).status,200);
 assert.equal(sql.prepare('SELECT client_amount_cents FROM crm_vendor_invoices').get().client_amount_cents,null);
});
