import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import {readFileSync} from 'node:fs';
import worker from './worker.js';

const origin='https://alsama-crm.alsama-digital-id.workers.dev';
function fixture(){
 const sqlite=new DatabaseSync(':memory:');
 sqlite.exec(`CREATE TABLE reservations(reference TEXT PRIMARY KEY,full_name TEXT,email TEXT,phone TEXT,created_at TEXT,status TEXT,notification_status TEXT,payment_method TEXT,payment_status TEXT,payment_version INTEGER,items_json TEXT);CREATE TABLE crm_reservation_mail(reference TEXT,created_at TEXT,status TEXT,kind TEXT,link_hash TEXT);`);
 sqlite.exec('CREATE TABLE crm_payment_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,reference TEXT NOT NULL,actor TEXT NOT NULL,previous_method TEXT NOT NULL,next_method TEXT NOT NULL,previous_status TEXT NOT NULL,next_status TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);');
 const add=sqlite.prepare("INSERT INTO reservations VALUES(?,?,'a@example.invalid','5550123',?,'confirmed','accepted','card',?,0,?)");
 add.run('R1','Ana','2026-11-15T07:00:00Z','paid',JSON.stringify([{category:'tours',date:'2026-12-02'},{category:'tours',date:'2026-12-11'}]));
 add.run('R2','Beto','2026-12-02T07:00:00Z','paid',JSON.stringify([{category:'tours',date:'2026-12-10'}]));
 add.run('R3','Cata','2026-11-18T07:00:00Z','pending_payment',JSON.stringify([{category:'hotels',date:'2026-12-01',end:'2026-12-03'}]));
 add.run('R4','Dani','2026-12-02T07:00:00Z','paid',JSON.stringify([{category:'tours',date:''}]));
 add.run('R5','Elia','2026-12-02T07:00:00Z','paid','broken');
 add.run('R6','Fede','2026-12-02T07:00:00Z','paid',JSON.stringify([1,'string',{date:'2026-11-31'}]));
 add.run('R7','Gabi','2026-12-02T07:00:00Z','paid',JSON.stringify({x:{date:'2026-12-02'}}));
 sqlite.exec('ALTER TABLE reservations ADD COLUMN deleted_at TEXT');
 sqlite.exec(readFileSync(new URL('./vendor-invoices-migration.sql',import.meta.url),'utf8'));
 const DB={prepare(query){const stmt=sqlite.prepare(query);const wrap=args=>({first:async()=>stmt.get(...args),all:async()=>({results:stmt.all(...args)}),bind:(...next)=>wrap(next)});return wrap([])}};
 const env={DB,ACCESS_AUD:'fixture',ADMIN_EMAILS:'owner@example.invalid'};
 const ctx={access:{aud:'fixture',getIdentity:async()=>({email:'owner@example.invalid'})}};
 const list=query=>worker.fetch(new Request(origin+'/api/orders?'+new URLSearchParams(query)),env,ctx);
 return {list};
}
const ids=async(res)=>{assert.equal(res.status,200);return (await res.json()).rows.map(r=>r.reference).sort()};
test('filters scheduled items, not reservation creation dates; includes a multi-day service',async()=>{
 const {list}=fixture();
 assert.deepEqual(await ids(await list({service_from:'2026-12-02',service_to:'2026-12-02'})),['R1','R3']);
 assert.deepEqual(await ids(await list({service_from:'2026-12-10',service_to:'2026-12-11'})),['R1','R2']);
 assert.deepEqual(await ids(await list({service_to:'2026-12-02'})),['R1','R3']);
 assert.deepEqual(await ids(await list({service_from:'2026-12-11'})),['R1']);
 assert.deepEqual(await ids(await list({service_from:'2026-12-02',service_to:'2026-12-02',payment:'paid',q:'Ana'})),['R1']);
 assert.equal((await ids(await list({}))).length,7);
});
test('rejects inverted ranges and impossible calendar dates',async()=>{
 const {list}=fixture();
 assert.equal((await list({service_from:'2026-12-11',service_to:'2026-12-10'})).status,400);
 assert.equal((await list({service_from:'2026-02-31'})).status,400);
 assert.equal((await list({service_to:'2026-1-1'})).status,400);
});
