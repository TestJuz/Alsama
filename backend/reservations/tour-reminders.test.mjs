import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {costaRicaDate,sendDueTourReminders} from './tour-reminders.js';

const time = s => Date.parse(s+'-06:00');
const date = '2026-12-08';
const sameDay = (title, opts={})=>({date,category:'tours',service:title,...opts});
const ref = n => 'WEB-'+String(n).padStart(12,'0');
function setup() {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE reservations(reference TEXT PRIMARY KEY,status TEXT,payment_status TEXT,email TEXT,language TEXT,items_json TEXT,deleted_at TEXT);
  CREATE TABLE reservation_email_outbox(created_at TEXT);
  CREATE TABLE crm_reservation_mail(created_at TEXT);`);
  db.exec(readFileSync(new URL('./tour-reminders-migration.sql',import.meta.url),'utf8'));
  const DB = {prepare(query) {
    const stmt = db.prepare(query);
    return {bind(...args) {return {first:async()=>stmt.get(...args),run:async()=>({meta:stmt.run(...args)}),all:async()=>({results:stmt.all(...args)})}}};
  }};
  function add(n,items,status='confirmed',payment='paid',lang='es') {
    db.prepare('INSERT INTO reservations(reference,status,payment_status,email,language,items_json) VALUES(?,?,?,?,?,?)')
      .run(ref(n),status,payment,'customer'+n+'@example.invalid',lang,typeof items==='string'?items:JSON.stringify(items));
  }
  const sent = [];
  async function drive(anchor, send=async()=>Response.json({id:'offline-test'}), executionTime=anchor) {
    return sendDueTourReminders({DB,RESEND_API_KEY:'fixture'},anchor,async(url,o)=>{
      assert.equal(url,'https://api.resend.com/emails');
      assert.equal(o.headers.Authorization,'Bearer fixture');
      sent.push({key:o.headers['Idempotency-Key'],...JSON.parse(o.body)});
      return send(o);
    },executionTime);
  }
  function job(n, day=date) {return db.prepare('SELECT * FROM reservation_tour_reminders WHERE reference=? AND service_day=?').get(ref(n),day)}
  return {db,add,drive,sent,job};
}

test('24 hours before earliest timed tour, groups per day, excludes later weeks and non-tours',async()=>{
  const x=setup();
  x.add(1,[sameDay('Tour <A>',{time:'07:30'}),sameDay('Tour B',{time:'11:30',pickup:'Hotel'}),sameDay('Sin hora'),
    sameDay('Shuttle secreto',{category:'shuttles',time:'06:00'}),sameDay('Cotización',{quotation:true}),
    sameDay('Tour de la próxima semana',{date:'2026-12-15',time:'09:00'}),sameDay('Tour sin fecha',{date:''})]);
  x.add(2,[sameDay('Solicitud aún nueva',{time:'07:30'})],'pending','paid');
  x.add(3,[sameDay('Tour impago',{time:'07:30'})],'confirmed','link_sent');
  x.add(4,[sameDay('Cancelado',{time:'07:30'})],'cancelled');
  x.add(41,[sameDay('Completado',{time:'07:30'})],'completed');
  x.add(42,[sameDay('Pago cancelado',{time:'07:30'})],'confirmed','cancelled_customer');
  x.add(5,'{mala');
  x.add(6,[1,null,'bad']);
  await x.drive(time('2026-12-07T07:29:00'));
  assert.equal(x.sent.length,0);
  await x.drive(time('2026-12-07T07:30:00'));
  assert.equal(x.sent.length,1);
  const mail=x.sent[0];
  assert.match(mail.text,/Tour <A>/);
  assert.match(mail.html,/Tour &lt;A&gt;/);
  assert.match(mail.text,/Tour B/);
  assert.match(mail.text,/Sin hora/);
  assert.match(mail.text,/07:30/);
  assert.doesNotMatch(mail.text,/Shuttle secreto|Cotización|próxima semana|Tour sin fecha|Impago|Cancelado/);
  assert.equal(x.job(1).status,'accepted');
  await x.drive(time('2026-12-07T07:45:00'));
  assert.equal(x.sent.length,1);
  await x.drive(time('2026-12-14T09:00:00'));
  assert.equal(x.sent.length,2);
  assert.match(x.sent[1].text,/Tour de la próxima semana/);
  assert.doesNotMatch(x.sent[1].text,/Tour B/);
  assert.notEqual(mail.key,x.sent[1].key);
});

test('untimed tour fallback is 09:00 Costa Rica and daylight rollover is local',async()=>{
  const x=setup();
  x.add(7,[sameDay('Tour libre')],'confirmed','paid','fr');
  x.add(8,[sameDay('Tour de noche',{date:'2026-12-09',time:'00:00'})],'confirmed','paid','en');
  assert.equal(costaRicaDate(Date.parse('2026-12-08T05:59:00Z')),'2026-12-07');
  assert.equal(costaRicaDate(Date.parse('2026-12-08T06:00:00Z')),'2026-12-08');
  await x.drive(time('2026-12-07T08:45:00'));
  assert.equal(x.sent.length,0);
  await x.drive(time('2026-12-07T09:00:00'));
  assert.match(x.sent[0].subject,/Rappel/);
  await x.drive(time('2026-12-08T00:00:00'));
  assert.match(x.sent[1].subject,/Your tour reminder/);
});

test('retries provider errors with the same key, no backfill and no sends on failed cancellation recheck',async()=>{
  const x=setup();
  x.add(9,[sameDay('Reintento',{time:'07:30'})]);
  const due=time('2026-12-07T07:30:00');
  await x.drive(due,async()=>new Response(null,{status:503}));
  assert.equal(x.job(9).status,'retry');
  await x.drive(due+600000);
  assert.equal(x.sent.length,1);
  await x.drive(due+900000);
  assert.equal(x.sent.length,2);
  assert.equal(x.sent[0].key,x.sent[1].key);
  assert.equal(x.job(9).status,'accepted');
  x.add(10,[sameDay('No reenviar',{time:'07:30'})]);
  const before=x.sent.length;
  await x.drive(due+7200000);
  await x.drive(due,undefined,due+7200000);
  assert.equal(x.sent.length,before);
  const changed=setup();
  changed.add(11,[sameDay('Cancelado a tiempo',{time:'07:30'})]);
  await changed.drive(due,async()=>new Response(null,{status:503}));
  changed.db.exec("UPDATE reservations SET status='cancelled'");
  await changed.drive(due+900000);
  assert.equal(changed.sent.length,1);
});

test('concurrent schedules and a changed recipient after an uncertain send do not duplicate mail',async()=>{
  const x=setup();
  x.add(12,[sameDay('Una sola vez',{time:'07:30'})]);
  const due=time('2026-12-07T07:30:00');
  await Promise.all([x.drive(due),x.drive(due)]);
  assert.equal(x.sent.length,1);
  x.add(13,[sameDay('Correo anterior',{time:'07:30'})]);
  await x.drive(due,async()=>new Response(null,{status:503}));
  x.db.prepare('UPDATE reservations SET email=? WHERE reference=?').run('corrected@example.invalid',ref(13));
  await x.drive(due+900000);
  assert.equal(x.sent.length,2);
});


test('a job with no delivery attempt adopts a corrected recipient',async()=>{
  const x=setup();
  x.add(14,[sameDay('Tour local',{time:'07:30'})]);
  const due=time('2026-12-07T07:30:00');
  x.db.prepare('INSERT INTO reservation_tour_reminders(reference,service_day,payload_hash,due_epoch,created_epoch) VALUES(?,?,?,?,?)')
    .run(ref(14),date,'prior hash',due/1000,due/1000);
  x.db.prepare('UPDATE reservations SET email=? WHERE reference=?').run('corrected@example.invalid',ref(14));
  await x.drive(due);
  assert.deepEqual(x.sent.map(x=>x.to),[['corrected@example.invalid']]);
  assert.equal(x.job(14).attempts,1);
});

test('deployed Worker entrypoint starts only the designated Cron handler',async()=>{
  const {registerHooks}=await import('node:module');
  const hooks=registerHooks({resolve(specifier,context,next){
    if(specifier==='cloudflare:workers')return {url:'data:text/javascript,export class WorkerEntrypoint%7B%7D',shortCircuit:true};
    return next(specifier,context);
  }});
  try {
    const {default:worker}=await import('./worker.js');
    let reads=0;
    const promises=[],ctx={waitUntil(p){promises.push(p)}};
    const env={RESEND_API_KEY:'fixture',DB:{prepare(){reads++;return {bind(){return {all:async()=>({results:[]})}}}}}};
    worker.scheduled({cron:'*/5 * * * *',scheduledTime:Date.now()},env,ctx);
    assert.equal(promises.length,0);
    worker.scheduled({cron:'*/15 * * * *',scheduledTime:Date.now()},env,ctx);
    assert.equal(promises.length,1);
    await Promise.all(promises);
    assert.equal(reads,1);
  } finally { hooks.deregister(); }
});
