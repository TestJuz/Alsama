import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import crm from './worker.js';

const src=readFileSync(new URL('../reservations/worker.js',import.meta.url),'utf8').replace(/^import .* from ["']cloudflare:workers["'];$/m,'const WorkerEntrypoint=class {constructor(env){this.env=env}};')
 .replace('./tour-reminders.js',new URL('../reservations/tour-reminders.js',import.meta.url).href);
const {CrmMailer}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const reference='WEB-12345678-123',origin='https://alsama-crm.alsama-digital-id.workers.dev',actor='admin@example.invalid';
function make(options={}){
 const sql=new DatabaseSync(':memory:');
 sql.exec(`CREATE TABLE reservations(reference TEXT PRIMARY KEY,email TEXT,full_name TEXT,phone TEXT,items_json TEXT,estimate_json TEXT,language TEXT,payment_method TEXT,payment_status TEXT,payment_version INT,status TEXT);
 CREATE TABLE crm_payment_audit(reference TEXT,actor TEXT,previous_method TEXT,next_method TEXT,previous_status TEXT,next_status TEXT);
 CREATE TABLE crm_status_audit(reference TEXT,actor TEXT,previous_status TEXT,next_status TEXT);
 CREATE TABLE reservation_email_outbox(created_at TEXT);`);
 // The first assertion tests the same DDL loaded by production.
 sql.exec(readFileSync(new URL('./payment-receipt-migration.sql',import.meta.url),'utf8'));
 sql.exec(readFileSync(new URL('./reservation-create-mail-migration.sql',import.meta.url),'utf8').replace(/^ALTER TABLE .*$/m,''));
 const items=options.unpriced?[{service:'Excursión',category:'tours',quotation:true}]:[{service:'Excursión',category:'tours',estimated_usd:50}];
 sql.prepare('INSERT INTO reservations VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(reference,'customer@example.invalid','Example Customer','55550100',JSON.stringify(items),JSON.stringify({total:'$57.75',pending:!!options.unpriced}),options.lang||'es','unspecified',options.paid?'paid':'unrecorded',0,'pending');
 sql.exec('ALTER TABLE reservations ADD COLUMN created_at TEXT');
 sql.exec(readFileSync(new URL('./reservation-delete-email-language-migration.sql',import.meta.url),'utf8'));
 const DB={prepare(query){const stmt=sql.prepare(query);const wrap=params=>({first:async()=>stmt.get(...params),run:()=>({meta:stmt.run(...params)}),bind:(...args)=>wrap(args)});return wrap([])},async batch(list){sql.exec('BEGIN');try{const out=list.map(x=>x.run());sql.exec('COMMIT');return out}catch(e){sql.exec('ROLLBACK');throw e}}};
 const env={DB,ACCESS_AUD:'test',ADMIN_EMAILS:actor,RESEND_API_KEY:'not-a-real-key'};
 env.MAILER=new CrmMailer(env);
 const request=(path,fields)=>crm.fetch(new Request(origin+'/api/'+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({reference,...fields})}),env,{access:{aud:'test',getIdentity:async()=>({email:actor})}});
 const mark=(quick=false,version=0,method='card')=>request('payment',{status:'paid',method,version,quick,language:options.lang==='es'||!options.lang?'es':'en'});
 return {sql,env,request,mark};
}
test('quick and full save send customer payment receipt once; only once; manual reservation confirmation remains a separate action',async(t)=>{
 const fetches=[];t.mock.method(globalThis,'fetch',async(url,opts)=>{assert.equal(url,'https://api.resend.com/emails');fetches.push({body:JSON.parse(opts.body),key:opts.headers['Idempotency-Key']});return Response.json({id:'mock'})});
 for(const quick of [true,false]){
  const f=make(),n=fetches.length;
  const saved=await f.mark(quick);assert.equal(saved.status,200);assert.equal((await saved.json()).receipt,'accepted');
  assert.equal(fetches.length,n+1);assert.equal(fetches[n].body.to[0],'customer@example.invalid');assert.match(fetches[n].body.text,/registrado el pago/);
  assert.equal(f.sql.prepare('SELECT payment_status FROM reservations').get().payment_status,'paid');
  assert.equal(f.sql.prepare('SELECT status FROM reservations').get().status,'pending');
  await f.mark(false,1,'cash');assert.equal(fetches.length,n+1,'editing payment method while already paid sends nothing');
  const other=make();await other.mark();
  const manual=await other.env.MAILER.sendReservation({reference,actor,version:1,paid:true,confirm:true,link:''});
  assert.equal(manual.ok,true);assert.equal(fetches.length,n+3);
  assert.equal(other.sql.prepare('SELECT status FROM reservations').get().status,'confirmed');
  assert.notEqual(fetches[n+1].key,fetches[n+2].key);
 }
});
test('a provider failure does not roll back payment; retry with same provider idempotency key',async(t)=>{
 const keys=[];t.mock.method(globalThis,'fetch',async(url,opts)=>{keys.push(opts.headers['Idempotency-Key']);return keys.length===1?new Response(null,{status:503}):Response.json({id:'mock'})});
 const f=make({lang:'fr',unpriced:true});
 const saved=await f.mark();assert.equal(saved.status,200);assert.equal((await saved.json()).receipt,'retry');
 assert.equal(f.sql.prepare('SELECT payment_status FROM reservations').get().payment_status,'paid');
 const result=await f.request('payment-receipt',{version:1});assert.equal((await result.json()).receipt,'accepted');
 assert.equal(keys.length,2);assert.equal(keys[0],keys[1]);
 assert.equal(f.sql.prepare('SELECT status FROM reservations').get().status,'pending','unpriced receipt does not claim the booking is confirmed');
 const again=await f.request('payment-receipt',{version:1});assert.equal((await again.json()).receipt,'accepted');assert.equal(keys.length,2);
});
test('existing paid reservations never send retroactively',async(t)=>{
 const proxy=t.mock.method(globalThis,'fetch',async()=>{throw Error('must not send')});
 const f=make({paid:true});
 assert.equal((await f.mark(false)).status,200);
 assert.equal((await f.request('payment-receipt',{version:1})).status,404);
 assert.equal(proxy.mock.calls.length,0);
});

test('payment to driver is paid for the reservation, recorded separately in audit and does not resend receipt',async(t)=>{
 let sends=0;t.mock.method(globalThis,'fetch',async()=>{sends++;return Response.json({id:'mock'})});
 const f=make();
 const saved=await f.request('payment',{status:'paid_driver',method:'cash',version:0,quick:true,language:'es'});
 assert.equal(saved.status,200);assert.equal((await saved.json()).receipt,'accepted');
 assert.equal(f.sql.prepare('SELECT payment_status FROM reservations').get().payment_status,'paid');
 assert.equal(f.sql.prepare('SELECT next_status FROM crm_payment_audit').get().next_status,'paid_driver');
 const downloaded=await f.request('customer-pdf',{version:1});assert.equal(downloaded.status,200);
 assert.match(Buffer.from((await downloaded.json()).pdf,'base64').toString('latin1'),/PAYMENT RECORDED/);
 assert.equal((await f.request('payment',{status:'paid',method:'cash',version:1,quick:false,language:'es'})).status,200);
 assert.equal(sends,1);
});
