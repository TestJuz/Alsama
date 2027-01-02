import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import crm from './worker.js';
const origin='https://alsama-crm.alsama-digital-id.workers.dev';
const en='en-CA', cr=new Intl.DateTimeFormat(en,{timeZone:'America/Costa_Rica',year:'numeric',month:'2-digit',day:'2-digit'});
const today=cr.format(new Date());
const dx=n=>new Date(Date.parse(today)+n*86400000).toISOString().slice(0,10);

function setup(){
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE reservations(reference TEXT PRIMARY KEY,full_name TEXT,status TEXT,payment_status TEXT,deleted_at TEXT,crm_seller_id INT,items_json TEXT);
 CREATE TABLE crm_users(email TEXT,role TEXT,seller_id INT,active INT,removed_at TEXT);
 INSERT INTO crm_users VALUES('a@example.invalid','sales',1,1,NULL),('b@example.invalid','sales',NULL,1,NULL);`);
 db.exec('CREATE TABLE crm_payment_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,reference TEXT NOT NULL,actor TEXT NOT NULL,previous_method TEXT NOT NULL,next_method TEXT NOT NULL,previous_status TEXT NOT NULL,next_status TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);');
 const i=db.prepare("INSERT INTO reservations VALUES(?, 'Demo', ?,?,?,?,?)");
 const tour=(date,time)=>({category:'tour',service:'Kayak',date,time});
 const reservation=(id,owner,status,pay,items,deleted=null)=>i.run(id,status,pay,deleted,owner,Array.isArray(items)?JSON.stringify(items):items);
 reservation('WEB-A',1,'pending','pending_payment',[tour(today,'08:00'),tour(dx(7),'09:00'),{category:'shuttle',date:today,service:'Shuttle'}, {category:'hotel',date:dx(-2),end:today,service:'Hotel'}]);
 reservation('WEB-B',2,'confirmed','paid',[tour(today,'07:00'),tour(dx(8)),tour(dx(-1))]);
 reservation('WEB-C',1,'cancelled','pending_payment',[tour(today)]);
 reservation('WEB-D',1,'confirmed','cancelled_provider',[tour(today)]);
 reservation('WEB-E',1,'confirmed','pending_payment',[tour(dx(8))]);
 reservation('WEB-F',1,'pending','link_sent',[tour(today)],today);
 reservation('WEB-G',1,'confirmed','paid','invalid');
 reservation('WEB-H',2,'confirmed','paid',['string',null,{category:'tour',date:'2026-02-30'}]);
 const DB={prepare(q){const stmt=db.prepare(q);return {bind:(...a)=>({first:async()=>stmt.get(...a)})}}};
 const get=async email=>crm.fetch(new Request(origin+'/api/dashboard'),{DB,ACCESS_AUD:'test',ADMIN_EMAILS:'admin@example.invalid'},email?{access:{aud:'test',getIdentity:async()=>({email})}}:{});
 return get;
}
test('dashboard uses Costa Rica service dates, excludes cancellations and counts separate tour items',async()=>{
 const get=setup();const r=await get('admin@example.invalid');assert.equal(r.status,200);
 const o=await r.json();assert.equal(o.today,today);assert.equal(o.scope,'all');
 assert.deepEqual(o.metrics,{tours_today:2,other_today:2,upcoming_tours:1,unpaid_tours:3,unpaid_today:1,total:7,new_count:1,unpaid_count:2});
 assert.deepEqual(o.rows.filter(r=>r.section==='today').map(r=>r.reference),['WEB-B','WEB-A']);
 assert.deepEqual(o.rows.filter(r=>r.section==='unpaid').map(r=>r.reference),['WEB-A','WEB-A','WEB-E']);
 assert(o.rows.some(r=>r.section==='other'&&r.category==='hotel'));
});
test('seller dashboard only shows assignments and rejects unauthenticated requests',async()=>{
 const get=setup(), a=await (await get('a@example.invalid')).json(), b=await (await get('b@example.invalid')).json();
 assert.equal(a.scope,'assigned');assert.equal(a.metrics.tours_today,1);assert(a.rows.every(r=>r.reference!=='WEB-B'));
 assert.equal(b.metrics.total,0);assert.deepEqual(b.rows,[]);assert.equal((await get(null)).status,403);
});
