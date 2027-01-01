import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import crm from './worker.js';
const src=readFileSync(new URL('../reservations/worker.js',import.meta.url),'utf8').replace(/^import .* from ["']cloudflare:workers["'];$/m,'const WorkerEntrypoint=class {constructor(env){this.env=env}};').replace('./tour-reminders.js',new URL('../reservations/tour-reminders.js',import.meta.url).href);
const {CrmMailer}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const origin='https://alsama-crm.alsama-digital-id.workers.dev',reference='CRM-12345678-123',actor='admin@example.invalid',seller='seller@example.invalid';
function setup(){
 const sql=new DatabaseSync(':memory:');
 sql.exec(`CREATE TABLE reservations(reference TEXT PRIMARY KEY,language TEXT,full_name TEXT,email TEXT,phone TEXT,status TEXT,payment_status TEXT,payment_version INTEGER,payment_method TEXT,items_json TEXT,estimate_json TEXT,deleted_at TEXT);
 CREATE TABLE crm_users(email TEXT,role TEXT,seller_id INTEGER,active INTEGER,removed_at TEXT);
 INSERT INTO crm_users VALUES('${seller}','sales',1,1,NULL);
 CREATE TABLE reservation_email_outbox(created_at TEXT);
 CREATE TABLE crm_status_audit(reference TEXT,actor TEXT,previous_status TEXT,next_status TEXT);`);
 sql.exec(readFileSync(new URL('./supplier-mail-migration.sql',import.meta.url),'utf8'));
 sql.exec(readFileSync(new URL('./reservation-create-mail-migration.sql',import.meta.url),'utf8').replace(/^ALTER TABLE .*$/m,''));
 const items=[{service:'Kayak',category:'tours',date:'2027-01-05',adults:2,note:'CLIENTE PRIVADO',supplier_note:'PROVEEDOR A',estimated_usd:70},{service:'Safari',category:'tours',note:'CLIENTE DOS',supplier_note:'PROVEEDOR B',estimated_usd:50}];
 sql.prepare("INSERT INTO reservations VALUES(?,?,?,?,?,'confirmed','paid',0,'card',?,?,NULL)").run(reference,'en','Guest','guest@example.invalid','5550123',JSON.stringify(items),JSON.stringify({total:'$120.00'}));
 const DB={prepare(q){const s=sql.prepare(q);const wrap=a=>({first:async()=>s.get(...a),run:()=>({meta:s.run(...a)}),bind:(...args)=>wrap(args)});return wrap([])},async batch(stmts){return stmts.map(s=>s.run())}};
 const env={DB,ACCESS_AUD:'test',ADMIN_EMAILS:actor,RESEND_API_KEY:'mock'};
 env.MAILER=new CrmMailer(env);
 const request=(path,data,email=actor)=>crm.fetch(new Request(origin+'/api/'+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({reference,...data})}),env,{access:{aud:'test',getIdentity:async()=>({email})}});
 return {sql,env,request,items};
}
test('admin updates only notes and revision, validates ownership and stale writes, leaves prices and payment intact',async()=>{
 const f=setup(),p={version:0,index:0,note:'Nueva nota cliente',supplier_note:'Nueva nota proveedor'};
 assert.equal((await f.request('service-notes',p,seller)).status,403);
 assert.equal((await f.request('service-notes',{...p,index:4})).status,404);
 assert.equal((await f.request('service-notes',{...p,supplier_note:'x'.repeat(501)})).status,400);
 assert.equal((await f.request('service-notes',p)).status,200);
 assert.equal((await f.request('service-notes',p)).status,409);
 const row=f.sql.prepare('SELECT * FROM reservations').get(),items=JSON.parse(row.items_json);
 assert.deepEqual(items,[{...f.items[0],note:p.note,supplier_note:p.supplier_note},f.items[1]]);
 assert.equal(row.payment_version,1);assert.equal(row.payment_status,'paid');
});
test('supplier mail and PDF include selected supplier notes only, customer email excludes them',async(t)=>{
 const f=setup(),messages=[];t.mock.method(globalThis,'fetch',async(url,opts)=>{assert.equal(url,'https://api.resend.com/emails');messages.push(JSON.parse(opts.body));return Response.json({id:'mock'})});
 const input={version:0,indexes:[0],language:'es',recipient:'supplier@example.invalid',confirm:true};
 let r=await f.request('supplier-pdf',input);assert.equal(r.status,200);const pdf=Buffer.from((await r.json()).pdf,'base64').toString('latin1');assert.match(pdf,/PROVEEDOR A/);assert.doesNotMatch(pdf,/CLIENTE PRIVADO|PROVEEDOR B|Safari/);
 r=await f.request('send-supplier-reservation',input);assert.equal(r.status,200);assert.match(messages[0].html,/PROVEEDOR A/);assert.match(messages[0].text,/PROVEEDOR A/);assert.doesNotMatch(messages[0].text,/CLIENTE PRIVADO|PROVEEDOR B|Safari|70\.00/);assert.deepEqual(messages[0].cc,['info@alsamatourscr.com']);
 r=await f.request('send-reservation',{version:0,language:'en',paid:true,link:'',confirm:true});assert.equal(r.status,200);assert.match(messages[1].text,/CLIENTE PRIVADO/);assert.match(messages[1].text,/CLIENTE DOS/);assert.doesNotMatch(messages[1].html,/PROVEEDOR A|PROVEEDOR B/);
});
