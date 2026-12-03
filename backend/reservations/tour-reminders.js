// Uses the reservations Worker's existing Resend credentials and D1 binding.
const TZ = 'America/Costa_Rica';
const DEFAULT_HOUR = '09:00';
const DAY = 86400;
const RETRY_WINDOW = 3600;
const CRON_LAG_LIMIT = 1800;
const MAX_PER_RUN = 8;
const MAX_REMINDERS_PER_ROLLING_DAY = 25;
const MAX_EMAILS_PER_ROLLING_DAY = 95;
const staff = 'info@alsamatourscr.com';
const defaultSender = 'Alsama Tours <reservations@mail.alsamatourscr.com>';
const dayFormatter = new Intl.DateTimeFormat('en-CA', {timeZone:TZ, year:'numeric', month:'2-digit', day:'2-digit'});
const copies = {
  es: {title:'Recordatorio de tu tour',intro:'Te recordamos las excursiones de Alsama Tours que tienes programadas para la fecha indicada.',date:'Fecha en Costa Rica',reference:'Reserva',time:'Hora local',pickup:'Punto de recogida',help:'¿Necesitas ayuda?'},
  en: {title:'Your tour reminder',intro:'Here are the Alsama Tours excursions scheduled for the date below.',date:'Date in Costa Rica',reference:'Booking',time:'Local time',pickup:'Pickup',help:'Need help?'},
  fr: {title:'Rappel de votre excursion',intro:'Voici les excursions Alsama Tours prévues à la date indiquée.',date:'Date au Costa Rica',reference:'Réservation',time:'Heure locale',pickup:'Lieu de prise en charge',help:'Besoin d’aide ?'}
};
const emailOk = s => typeof s === 'string' && s.length <= 254 && /^[^\s@<>]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(s);
const refOk = s => /^(KIOSK|WEB|CRM)-[A-F0-9-]{12}$/.test(s);
const timeOk = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const safe = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0,n) : '';
const esc = s => String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function costaRicaDate(epochMs) {
  const parts = Object.fromEntries(dayFormatter.formatToParts(epochMs).map(p=>[p.type,p.value]));
  return parts.year + '-' + parts.month + '-' + parts.day;
}

export function reminderMail(row, day) {
  const locale = Object.hasOwn(copies,row.language) ? row.language : 'es';
  const t = copies[locale];
  let items;
  try { items = JSON.parse(row.items_json); } catch { return null; }
  if (!Array.isArray(items)) return null;
  const tours = items.filter(i=>i && (i.category==='tours' || i.category==='tour') && i.date===day && i.quotation!==true)
    .map(i=>({title:safe(i.service || i.title,200), time:timeOk(i.time)?i.time:'', pickup:safe(i.pickup,120)}))
    .filter(i=>i.title);
  if (!tours.length || !refOk(row.reference)) return null;
  const dateLabel = new Intl.DateTimeFormat(locale,{dateStyle:'full',timeZone:TZ}).format(new Date(day+'T12:00:00-06:00'));
  const lines = tours.map(i=>[i.title,...(i.time?[t.time+': '+i.time]:[]),...(i.pickup?[t.pickup+': '+i.pickup]:[])]);
  const html = '<div lang="'+locale+'" style="max-width:640px;margin:auto;font:16px/1.5 Arial,sans-serif;color:#204239"><header style="padding:22px;background:#164c3e;color:white"><p>ALSAMA TOURS · COSTA RICA</p><h1>'+esc(t.title)+'</h1></header><main style="padding:22px"><p>'+esc(t.intro)+'</p><p>'+esc(t.date+': '+dateLabel)+'<br>'+esc(t.reference+': '+row.reference)+'</p><ul>'+lines.map(line=>'<li style="margin-bottom:16px"><strong>'+esc(line[0])+'</strong>'+line.slice(1).map(v=>'<br>'+esc(v)).join('')+'</li>').join('')+'</ul><p>'+esc(t.help)+' <a href="mailto:'+staff+'">'+staff+'</a> · <a href="https://wa.me/50661672539">WhatsApp</a></p></main></div>';
  return {subject:t.title+' | '+day+' | '+row.reference,
    text:[t.title,t.intro,'',t.date+': '+dateLabel,t.reference+': '+row.reference,'',...lines.flatMap(line=>[...line,'']),t.help,staff,'https://wa.me/50661672539'].join('\n'),
    html,reply_to:staff};
}

const candidatesSql = `WITH eligible AS (
  SELECT reference,email,language,items_json FROM reservations
  WHERE deleted_at IS NULL AND status='confirmed' AND payment_status='paid'
), objects AS (
  SELECT r.reference,CASE WHEN j.type='object' THEN j.value ELSE '{}' END AS item
  FROM eligible r, json_each(CASE WHEN json_valid(r.items_json) THEN
   CASE WHEN json_type(r.items_json)='array' THEN r.items_json ELSE '[]' END ELSE '[]' END) j
), fields AS (
  SELECT reference,json_extract(item,'$.date') AS service_day,json_extract(item,'$.time') AS booked_time
  FROM objects
  WHERE json_extract(item,'$.category') IN ('tour','tours') AND COALESCE(json_extract(item,'$.quotation'),0)<>1
    AND length(trim(COALESCE(json_extract(item,'$.service'),json_extract(item,'$.title'),'')))>0
), dates AS (
  SELECT reference,service_day,COALESCE(MIN(CASE WHEN booked_time GLOB '[0-2][0-9]:[0-5][0-9]'
    AND substr(booked_time,1,2)<='23' THEN booked_time END),?) AS first_time
  FROM fields WHERE service_day BETWEEN ? AND ? AND date(service_day,'+0 days')=service_day GROUP BY reference,service_day
), due AS (
  SELECT *,unixepoch(service_day||'T'||first_time||':00-06:00')-86400 AS due_epoch FROM dates
)
SELECT r.*,d.service_day,d.due_epoch
FROM due d JOIN eligible r ON r.reference=d.reference
LEFT JOIN reservation_tour_reminders q ON q.reference=d.reference AND q.service_day=d.service_day
WHERE d.due_epoch > ? AND d.due_epoch <= ?
  AND (q.reference IS NULL OR (q.status IN ('pending','retry','sending') AND q.attempts<3
    AND q.next_attempt_epoch <= ? AND COALESCE(q.lease_until_epoch,0) <= ?))
ORDER BY d.due_epoch,d.reference LIMIT ?`;

async function sendOne(env, row, now, fetcher) {
  const recipient = row.email?.trim().toLowerCase();
  if (!emailOk(recipient) || !refOk(row.reference)) return;
  const mail = reminderMail(row,row.service_day);
  if (!mail) return;
  const payload = JSON.stringify({from:env.RESEND_FROM || defaultSender,to:[recipient],...mail});
  const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload));
  const hash = Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  await env.DB.prepare(`INSERT INTO reservation_tour_reminders(reference,service_day,payload_hash,due_epoch,created_epoch)
    SELECT ?,?,?,?,? WHERE
      (SELECT COUNT(*) FROM reservation_tour_reminders WHERE created_epoch>?) < ?
      AND (SELECT COUNT(*) FROM reservation_tour_reminders WHERE created_epoch>?)
        +(SELECT COUNT(*) FROM reservation_email_outbox WHERE created_at>datetime(?,'unixepoch'))
        +(SELECT COUNT(*) FROM crm_reservation_mail WHERE created_at>datetime(?,'unixepoch')) < ?
    ON CONFLICT(reference, service_day) DO NOTHING`)
    .bind(row.reference,row.service_day,hash,row.due_epoch,now,now-DAY,MAX_REMINDERS_PER_ROLLING_DAY,now-DAY,now-DAY,now-DAY,MAX_EMAILS_PER_ROLLING_DAY).run();
  const claim = await env.DB.prepare(`UPDATE reservation_tour_reminders
    SET status='sending',attempts=attempts+1,lease_until_epoch=?,payload_hash=?,due_epoch=? WHERE reference=? AND service_day=?
      AND (payload_hash=? OR (status='pending' AND attempts=0)) AND status IN ('pending','retry','sending')
      AND attempts<3 AND next_attempt_epoch<=? AND COALESCE(lease_until_epoch,0)<=?
      AND EXISTS (SELECT 1 FROM reservations r WHERE r.reference=? AND r.deleted_at IS NULL AND r.status='confirmed' AND r.payment_status='paid'
        AND lower(trim(r.email))=? AND r.items_json=? AND r.language IS ?)
    RETURNING attempts,lease_until_epoch`).bind(now+120,hash,row.due_epoch,row.reference,row.service_day,hash,now,now,row.reference,recipient,row.items_json,row.language).first();
  if (!claim) return;
  let status = 'retry', reason = 'network';
  try {
    const response = await fetcher('https://api.resend.com/emails',{method:'POST',
      headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json',
        'Idempotency-Key':'alsama/tour-reminder/'+row.reference+'/'+row.service_day},
      body:payload,signal:AbortSignal.timeout(8000)});
    if (response.ok) {
      const result = await response.json();
      if (typeof result.id === 'string') { status = 'accepted'; reason = null; }
      else reason = 'invalid_response';
    } else {
      reason = 'http_'+response.status;
      if (response.status>=400 && response.status<500 && ![409,429].includes(response.status)) status = 'failed';
    }
  } catch {}
  if (status==='retry' && (claim.attempts>=3 || now+900>=row.due_epoch+RETRY_WINDOW)) status='failed';
  await env.DB.prepare(`UPDATE reservation_tour_reminders SET status=?,last_error=?,
      next_attempt_epoch=?,lease_until_epoch=NULL,accepted_epoch=?
    WHERE reference=? AND service_day=? AND attempts=? AND lease_until_epoch=?`)
    .bind(status,reason,now+900,status==='accepted'?now:null,row.reference,row.service_day,claim.attempts,claim.lease_until_epoch).run();
}

export async function sendDueTourReminders(env, scheduledTime, fetcher=fetch, nowMs=Date.now()) {
  if (!env.RESEND_API_KEY || !Number.isFinite(scheduledTime)) return;
  const now = Math.floor(nowMs/1000), anchor = Math.floor(scheduledTime/1000);
  if (now-anchor>CRON_LAG_LIMIT || anchor>now) return; // ignore stale or future invocations
  const after = Math.max(now-RETRY_WINDOW,anchor-RETRY_WINDOW);
  const startDay = costaRicaDate((after+DAY)*1000);
  const endDay = costaRicaDate((anchor+DAY)*1000);
  const rows = (await env.DB.prepare(candidatesSql)
    .bind(DEFAULT_HOUR,startDay,endDay,after,anchor,now,now,MAX_PER_RUN).all()).results || [];
  const results = await Promise.allSettled(rows.map(row=>sendOne(env,row,now,fetcher)));
  if (results.some(r=>r.status==='rejected')) throw Error('TOUR_REMINDER_JOB_FAILED');
}
