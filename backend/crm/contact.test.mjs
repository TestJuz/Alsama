import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import worker from './worker.js';

const origin='https://alsama-crm.alsama-digital-id.workers.dev';
const ref='WEB-12345678-123';
function fixture(){
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE reservations(reference TEXT PRIMARY KEY,full_name TEXT,email TEXT,phone TEXT,payment_version INTEGER,payment_status TEXT,status TEXT);
 CREATE TABLE crm_users(email TEXT,role TEXT,seller_id INTEGER,active INTEGER,removed_at TEXT);
 INSERT INTO reservations VALUES('${ref}','Ana Ejemplo','ana@example.invalid','+506 5555 0101',0,'link_sent','pending');
 INSERT INTO crm_users VALUES('seller@example.invalid','sales',1,1,NULL),('disabled@example.invalid','sales',2,0,NULL);
 `);
 db.exec(readFileSync(new URL('./contact-edit-migration.sql',import.meta.url),'utf8'));
 db.exec('ALTER TABLE reservations ADD COLUMN deleted_at TEXT');
 const DB={
  prepare(query){const stmt=db.prepare(query),wrap=(params)=>({
   first:async()=>stmt.get(...params),run:()=>({meta:stmt.run(...params)}),bind:(...args)=>wrap(args)
  });return wrap([])},
  async batch(statements){db.exec('BEGIN');try{const out=statements.map(s=>s.run());db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}}
 };
 const env={DB,ACCESS_AUD:'fixture',ADMIN_EMAILS:'owner@example.invalid',MAILER:{sendReservation(){throw Error('Contact update must not send email')}}};
 const actor=(email)=>({access:{aud:'fixture',getIdentity:async()=>({email})}});
 const send=(email,path='contact',overrides={},requestOrigin=origin)=>worker.fetch(
  new Request(origin+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json','Origin':requestOrigin},body:JSON.stringify({reference:ref,version:0,email:'ana.nueva@example.invalid',phone:'+506 5555 0123',...overrides})}),env,email?actor(email):{});
 const row=()=>db.prepare('SELECT reference,full_name,email,phone,payment_version,payment_status,status FROM reservations').get();
 const audit=()=>db.prepare('SELECT actor,email_changed,phone_changed FROM crm_contact_audit').all();
 return {send,row,audit};
}
for(const role of ['seller','owner'])test(role+' can edit email and phone without changing other reservation fields',async()=>{
 const f=fixture(),email=role+'@example.invalid';
 const result=await f.send(email);
 assert.equal(result.status,200);
 assert.deepEqual({...f.row()},{reference:ref,full_name:'Ana Ejemplo',email:'ana.nueva@example.invalid',phone:'+506 5555 0123',payment_version:1,payment_status:'link_sent',status:'pending'});
 assert.deepEqual(f.audit().map(x=>({...x})),[{actor:email,email_changed:1,phone_changed:1}]);
 assert.equal((await f.send(email,'contact',{phone:'5555 0199'})).status,409);
 assert.equal(f.audit().length,1);
});
test('name edits, invalid data, cross-origin and unrelated seller actions are rejected',async()=>{
 const f=fixture(),seller='seller@example.invalid';
 for(const body of [{name:'Do not change'},{full_name:'Do not change'},{phone:'not a number'},{email:'bad@'}])
  assert.equal((await f.send(seller,'contact',body)).status,400);
 for(const path of ['payment','send-reservation','user','price'])
  assert.equal((await f.send(seller,path)).status,403);
 assert.equal((await f.send(seller,'contact',{},'https://example.invalid')).status,403);
 assert.equal((await f.send(null)).status,403);
 assert.equal((await f.send('disabled@example.invalid')).status,403);
 assert.equal(f.row().email,'ana@example.invalid');
 assert.equal(f.audit().length,0);
});
