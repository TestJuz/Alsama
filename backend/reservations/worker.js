import { WorkerEntrypoint } from "cloudflare:workers";
import { sendDueTourReminders } from "./tour-reminders.js";
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, GET, OPTIONS','Access-Control-Allow-Headers':'Content-Type'}});
const digest=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))),b=>b.toString(16).padStart(2,'0')).join('');
const clean=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
// Public intake must not carry external links into staff email or CRM.
const hasPublicLink=v=>{
 if(typeof v!=='string')return false;
 const s=v.normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g,'').replace(/\[\s*\.\s*\]|\(\s*\.\s*\)/g,'.');
 return /https?\s*:|(?:^|[^a-z0-9])www\s*\.|drshare\s*\.\s*online|(?:[a-z0-9-]+\.)+[a-z]{2,63}(?=[/:?#])/i.test(s);
};
const STAFF='info@alsamatourscr.com';
const FROM='Alsama Tours <reservations@mail.alsamatourscr.com>';
const copies={
 en:{subject:'Reservation request received',intro:'Alsama Tours has received your reservation request.',ref:'Reference',services:'Requested services',total:'Estimated total (USD)',note:'This is not a confirmed or paid booking. Our team will verify availability and contact you. If you did not make this request, please ignore this email.',categories:{tours:'Tour',shuttles:'Shared shuttle',private:'Private transfer',hotels:'Hotel',cars:'Car rental',promotion:'Special offer'}},
 es:{subject:'Solicitud de reserva recibida',intro:'Alsama Tours ha recibido tu solicitud de reserva.',ref:'Referencia',services:'Servicios solicitados',total:'Total estimado (USD)',note:'Esta no es una reserva confirmada ni pagada. Nuestro equipo verificará disponibilidad y te contactará. Si no realizaste esta solicitud, ignora este correo.',categories:{tours:'Tour',shuttles:'Shuttle compartido',private:'Traslado privado',hotels:'Hotel',cars:'Alquiler de vehículo',promotion:'Oferta especial'}},
 fr:{subject:'Demande de réservation reçue',intro:'Alsama Tours a reçu votre demande de réservation.',ref:'Référence',services:'Services demandés',total:'Total estimé (USD)',note:'Cette réservation n’est ni confirmée ni payée. Notre équipe vérifiera la disponibilité et vous contactera. Si vous n’avez pas effectué cette demande, ignorez ce message.',categories:{tours:'Excursion',shuttles:'Navette partagée',private:'Transfert privé',hotels:'Hôtel',cars:'Location de voiture',promotion:'Offre spéciale'}}
};

const mailLabels={
 en:{heading:'Your next adventure starts here',status:'REQUEST RECEIVED',name:'Customer name',phone:'Phone number',email:'Email',details:'Reservation details',date:'Service date',price:'Estimated price',subtotal:'Subtotal',discount:'National discount',fees:'Taxes and platform (15.5%)',quote:'To be confirmed',pending:'Services with prices to be confirmed are excluded from the estimated total.',contact:'Need help with your reservation?',contactIntro:'Our team is here to help you plan your trip.',website:'Visit our website',whatsapp:'Contact us on WhatsApp',adults:'Adults',children:'Children'},
 es:{heading:'Tu próxima aventura comienza aquí',status:'SOLICITUD RECIBIDA',name:'Nombre del cliente',phone:'Número de teléfono',email:'Correo electrónico',details:'Detalles de la reserva',date:'Fecha del servicio',price:'Precio estimado',subtotal:'Subtotal',discount:'Descuento nacional',fees:'Impuestos y plataforma (15,5 %)',quote:'Por confirmar',pending:'Los servicios con precio por confirmar no están incluidos en el total estimado.',contact:'¿Necesitas ayuda con tu reserva?',contactIntro:'Nuestro equipo está para ayudarte a planificar tu viaje.',website:'Visita nuestro sitio web',whatsapp:'Contáctanos por WhatsApp',adults:'Adultos',children:'Niños'},
 fr:{heading:'Votre prochaine aventure commence ici',status:'DEMANDE REÇUE',name:'Nom du client',phone:'Numéro de téléphone',email:'E-mail',details:'Détails de la réservation',date:'Date du service',price:'Prix estimé',subtotal:'Sous-total',discount:'Réduction nationale',fees:'Taxes et plateforme (15,5 %)',quote:'À confirmer',pending:'Les services dont le tarif reste à confirmer ne sont pas inclus dans le total estimé.',contact:'Besoin d’aide pour votre réservation ?',contactIntro:'Notre équipe est là pour vous aider à préparer votre voyage.',website:'Visitez notre site',whatsapp:'Contactez-nous sur WhatsApp',adults:'Adultes',children:'Enfants'}
};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labelText=(v,max=160)=>String(v??'').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} \-–—'’&(),/]/gu,' ').replace(/\s+/g,' ').trim().slice(0,max);
const phoneText=v=>String(v??'').replace(/[^0-9+() -]/g,'').slice(0,40);
const asDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v:'—';
const asCount=v=>/^\d{1,3}$/.test(String(v??''))?String(v):'—';
function usd(value,lang,unknown){
 const n=typeof value==='number'?value:typeof value==='string'&&/^\$[0-9,]+\.\d{2}$/.test(value)?Number(value.replace(/[$,]/g,'')):NaN;
 return Number.isFinite(n)&&n>=0&&n<=100000000?new Intl.NumberFormat({en:'en-US',es:'es-CR',fr:'fr-FR'}[lang]||'en-US',{style:'currency',currency:'USD',currencyDisplay:'code'}).format(n):unknown;
}
function makeMail(row,items,estimate,audience){
 const staff=audience==='staff',lang=staff?'es':(copies[row.language]?row.language:'en'),c=copies[lang],l=mailLabels[lang];
 const name=staff?row.full_name:labelText(row.full_name),phone=staff?row.phone:phoneText(row.phone);
 const reference=row.reference;
 const web=reference.startsWith('WEB-'),channel=web?'Web':'SUNMI · Autoservicio';
 const inquiry=items.every(i=>i.category==='inquiry');
 const hasQuote=items.some(i=>i.quotation===true),onlyQuote=hasQuote&&items.every(i=>i.quotation===true);
 const quoteTitle={en:'Transport quote request received',es:'Solicitud de cotización de transporte recibida',fr:'Demande de devis de transport reçue'}[lang];
 const quoteIntro={en:'Our agents will contact you with transport options and a personalized quote.',es:'Nuestros agentes te contactarán con las opciones de transporte y una cotización personalizada.',fr:'Notre équipe vous contactera avec les options de transport et un devis personnalisé.'}[lang];
 const heading=inquiry?(staff?'Nueva consulta desde la web':({en:'Your inquiry has been received',es:'Recibimos tu consulta',fr:'Votre demande a été reçue'})[lang]):onlyQuote?(staff?'Nueva cotización de transporte':quoteTitle):staff?'Nueva solicitud de reserva':l.heading;
 const intro=inquiry?(staff?'Nueva consulta registrada desde la página web.':({en:'Our team will contact you to help plan your trip.',es:'Nuestro equipo te contactará para ayudarte a planificar tu viaje.',fr:'Notre équipe vous contactera pour préparer votre voyage.'})[lang]):onlyQuote?quoteIntro:staff?'Se ha registrado una nueva solicitud desde '+channel+'. Revisa los datos y confirma disponibilidad y tarifas con el cliente.':c.intro;
 const yesno=v=>v?'Sí':'No';
 const format=v=>usd(v,lang,l.quote);
 const detailRows=[
 [c.ref,reference],[l.name,name],[l.phone,phone],
 ...(staff?[[l.email,row.email],['WhatsApp',yesno(row.whatsapp)],['Idioma del cliente',({en:'Inglés',es:'Español',fr:'Francés'})[row.language]||row.language],['Fecha de registro (UTC)',row.created_at],['Canal',channel]]:[])
 ];
 const rowHtml=(k,v)=>'<tr><td style="padding:7px 0;color:#64756d;font-size:13px;vertical-align:top;width:42%">'+esc(k)+'</td><td style="padding:7px 0;color:#163d32;font-weight:600;overflow-wrap:anywhere;vertical-align:top">'+esc(v||'—')+'</td></tr>';
 const box=(title,html)=>'<h2 style="margin:26px 0 12px;font-size:19px;color:#163d32">'+esc(title)+'</h2><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #dce6df;border-radius:12px;background:#f7faf7"><tr><td style="padding:14px 18px">'+html+'</td></tr></table>';
 const fields=rows=>'<table role="presentation" width="100%" cellspacing="0" cellpadding="0">'+rows.map(([k,v])=>rowHtml(k,v)).join('')+'</table>';
 const itemRows=items.map((i,index)=>{
  const quoteName=i.category==='private'?{en:'Private transport quotation',es:'Cotización de transporte privado',fr:'Devis de transport privé'}[lang]:{en:'Shared shuttle quotation',es:'Cotización de shuttle compartido',fr:'Devis de navette partagée'}[lang];
  const title=i.category==='inquiry'?({en:'Travel inquiry',es:'Consulta de viaje',fr:'Demande de voyage'})[lang]:i.quotation===true&&['private','shuttles'].includes(i.category)?quoteName:staff?i.service:labelText(i.service,200);
  const dates=asDate(i.date)+(['hotels','cars'].includes(i.category)&&i.end?' — '+asDate(i.end):'');
  const extra=[];
  if(!['cars','inquiry'].includes(i.category)){extra.push([l.adults,asCount(i.adults)],[l.children,asCount(i.children)])}
  if(!staff&&i.quotation===true&&['private','shuttles'].includes(i.category)){const placeLabels={en:['Pickup','Destination'],es:['Recogida','Destino'],fr:['Prise en charge','Destination']}[lang];extra.push([placeLabels[0],labelText(i.pickup,120)],[placeLabels[1],labelText(i.dropoff,120)])}
  if(staff){
   for(const [k,v] of [['Hora preferida',i.time],['Recogida / hotel',i.pickup],['Destino / devolución',i.dropoff],['Habitación',i.room],['Cobertura',i.category==='cars'?({seguro_basico:'Seguro básico',full_cover:'Cobertura completa'}[i.coverage]||i.coverage):null],['Cantidad',i.quantity],['Solicitudes adicionales',i.note]]) {
    if(v&& (k!=='Hora preferida'||['private','cars'].includes(i.category)))extra.push([k,String(v).slice(0,500)]);
   }
  }
  return {title,dates,extra,price:i.quotation===true?l.quote:format(i.estimated_usd),category:c.categories[i.category]||(i.category==='inquiry'?({en:'Inquiry',es:'Consulta',fr:'Demande'})[lang]:''),index};
 });
 const cards=itemRows.map(i=>'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:12px;border:1px solid #dce6df;border-radius:12px"><tr><td style="padding:16px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="color:#648076;font-size:12px;font-weight:bold;letter-spacing:1px">'+esc(String(i.index+1).padStart(2,'0')+' / '+i.category)+'</td><td align="right" style="font-size:11px;color:#64756d">'+esc(l.price)+'</td></tr><tr><td style="padding:7px 8px 10px 0;font-size:18px;font-weight:bold;color:#163d32;overflow-wrap:anywhere">'+esc(i.title||i.category)+'</td><td align="right" style="padding:7px 0 10px;font-weight:bold;font-size:17px;color:#205e4a;white-space:nowrap">'+esc(i.price)+'</td></tr></table><div style="border-top:1px solid #e3ebe5;padding-top:8px">'+fields([[l.date,i.dates],...i.extra])+'</div></td></tr></table>').join('');
 const totals=onlyQuote||inquiry?[]:[[l.subtotal,format(estimate.subtotal)],[l.discount,format(estimate.discount)],[l.fees,format(estimate.fees)]];
 const reception=[...(!web?[['Asistencia de recepción',yesno(row.reception_assisted)],['Recepcionista',row.receptionist_name||'No aplica']]:[]),['Descuento nacional solicitado',yesno(row.national_discount_requested)]];
 const note=staff?'Solicitud pendiente de validación. Los precios provienen del canal de solicitud y no han sido verificados por el servidor. No se ha efectuado ningún pago.':c.note;
 const contact='<h2 style="font-size:19px;color:#163d32;margin:0 0 8px">'+esc(l.contact)+'</h2><p style="margin:0 0 14px;color:#52665b">'+esc(l.contactIntro)+'</p><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:4px 0"><a style="color:#205e4a" href="mailto:info@alsamatourscr.com">info@alsamatourscr.com</a></td></tr><tr><td style="padding:4px 0"><a style="color:#205e4a" href="tel:+50661672539">+506 6167 2539</a></td></tr><tr><td style="padding:4px 0"><a style="color:#205e4a" href="https://alsamatourscr.com/">alsamatourscr.com</a></td></tr><tr><td style="padding:14px 0 0"><a href="https://wa.me/50661672539" style="display:inline-block;padding:13px 20px;background:#205e4a;color:#ffffff;font-weight:bold;text-decoration:none;border-radius:8px">'+esc(l.whatsapp)+'</a></td></tr></table><p style="margin:18px 0 0;font-size:13px"><a href="https://www.instagram.com/alsama_tours_cr/" style="color:#205e4a">Instagram</a> &nbsp;·&nbsp; <a href="https://www.facebook.com/AlsamaToursCR" style="color:#205e4a">Facebook</a></p>';
 const html='<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(heading)+'</title></head><body style="margin:0;padding:0;background:#edf2ed;font-family:Arial,Helvetica,sans-serif;color:#203e34;line-height:1.5"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#edf2ed"><tr><td align="center" style="padding:24px 10px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:660px;background:#ffffff;border:1px solid #dce6df;border-radius:18px;overflow:hidden"><tr><td style="background:#163d32;padding:32px 26px;color:#ffffff"><table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="vertical-align:middle;padding-right:16px"><img src="https://alsamatourscr.com/img/tortuga.png" width="72" height="72" alt="Alsama Tours" style="display:block;width:72px;height:72px;object-fit:contain;background:#ffffff;border-radius:12px;padding:4px;border:0"></td><td style="vertical-align:middle"><div style="font-size:26px;font-weight:bold;letter-spacing:4px;color:#ffffff">ALSAMA</div><div style="font-size:11px;color:#eac882;letter-spacing:3px">TOURS · COSTA RICA</div></td></tr></table><div style="height:1px;background:#537468;margin:22px 0"></div><div style="color:#eac882;font-size:11px;letter-spacing:2px;font-weight:bold">'+esc(l.status)+'</div><h1 style="font-size:29px;line-height:1.2;color:#ffffff;margin:10px 0 12px">'+esc(heading)+'</h1><p style="color:#e7f1e9;font-size:15px;margin:0">'+esc(intro)+'</p></td></tr><tr><td style="padding:8px 24px 26px">'+box(l.details,fields(detailRows))+'<h2 style="font-size:19px;margin:26px 0 12px;color:#163d32">'+esc(c.services)+' ('+items.length+')</h2>'+cards+(staff?box(web?'Descuento nacional':'Recepción y descuento nacional',fields(reception)):'')+'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#e7f0e7;border-radius:12px;margin-top:22px"><tr><td style="padding:16px 18px">'+fields(totals)+'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #bdcec0;margin-top:10px"><tr><td style="padding-top:14px;font-size:15px;font-weight:bold">'+esc(c.total)+'</td><td align="right" style="padding-top:14px;font-size:23px;font-weight:bold;color:#163d32">'+esc(((onlyQuote||inquiry)?l.quote:format(estimate.total)))+'</td></tr></table>'+(estimate.pending?'<p style="font-size:13px;margin:10px 0 0;color:#51665b">'+esc(l.pending)+'</p>':'')+'</td></tr></table><p style="padding:12px 14px;border-left:3px solid #d4ab56;background:#fcf8ee;font-size:13px;color:#685529;margin:20px 0">'+esc(note)+'</p>'+(staff?'<p style="font-size:14px;color:#52665b">Responde a este correo para contactar directamente al cliente.</p>':contact)+'</td></tr><tr><td align="center" style="background:#163d32;color:#dfebe2;padding:18px;font-size:12px">ALSAMA TOURS · COSTA RICA</td></tr></table></td></tr></table></body></html>';
 const text=[heading,intro,'',...detailRows.map(([k,v])=>k+': '+v),'',c.services+':',...itemRows.flatMap(i=>[i.title+' | '+i.category+' | '+i.price,l.date+': '+i.dates,...i.extra.map(([k,v])=>k+': '+v),'']),...(staff?reception.map(([k,v])=>k+': '+v):[]),...totals.map(([k,v])=>k+': '+v),c.total+': '+((onlyQuote||inquiry)?l.quote:format(estimate.total)),...(estimate.pending?[l.pending]:[]),'',note,'',...(staff?['Responde a este correo para contactar al cliente.']:[l.contact,'info@alsamatourscr.com','+506 6167 2539','https://alsamatourscr.com/','https://wa.me/50661672539'])].join('\n');
 return {subject:(inquiry?(staff?'Nueva consulta web':({en:'Inquiry received',es:'Consulta recibida',fr:'Demande reçue'})[lang]):onlyQuote?(staff?'Nueva cotización de transporte':quoteTitle):staff?(hasQuote?'Nueva solicitud de reserva y cotización':'Nueva solicitud de reserva'):c.subject)+' | '+reference,html,text,reply_to:staff?row.email:STAFF};
}

async function sendNotice(env,row,audience){
 const recipient=audience==='staff'?STAFF:row.email.toLowerCase();
 // Atomic admission caps limit abuse of the public intake: at most 80 notifications/day, 2 customer receipts per address/day.
 const admission=await env.DB.prepare("INSERT INTO reservation_email_outbox(reference,audience,recipient) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM reservation_email_outbox WHERE created_at>=datetime('now','-1 day'))<80 AND (?='staff' OR (SELECT COUNT(*) FROM reservation_email_outbox WHERE audience='customer' AND recipient=? AND created_at>=datetime('now','-1 day'))<2) ON CONFLICT(reference,audience) DO NOTHING").bind(row.reference,audience,recipient,audience,recipient).run();
 const job=await env.DB.prepare("SELECT * FROM reservation_email_outbox WHERE reference=? AND audience=?").bind(row.reference,audience).first();
 if(!job)return 'limited';
 if(job.status==='accepted')return 'accepted';
 if(job.status==='failed'||job.attempts>=3)return 'failed';
 const claim=await env.DB.prepare("UPDATE reservation_email_outbox SET status='sending',attempts=attempts+1,lease_until=datetime('now','+2 minutes') WHERE reference=? AND audience=? AND status IN ('pending','retry','sending') AND (lease_until IS NULL OR lease_until<datetime('now')) AND created_at>=datetime('now','-23 hours') AND attempts<3 AND EXISTS(SELECT 1 FROM reservations r WHERE r.reference=reservation_email_outbox.reference AND r.deleted_at IS NULL)").bind(row.reference,audience).run();
 if(!claim.meta.changes)return 'pending';
 const items=JSON.parse(row.items_json),estimate=JSON.parse(row.estimate_json);
 const body=makeMail(row,items,estimate,audience);
 let status='retry',error='network',providerId=null;
 try{
  const resp=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'alsama/'+row.reference+'/'+audience},body:JSON.stringify({from:env.RESEND_FROM||FROM,to:[recipient],...body}),signal:AbortSignal.timeout(10000)});
  if(resp.ok){const result=await resp.json();if(typeof result.id==='string'){status='accepted';providerId=result.id;error=null}else error='invalid_response'}
  else{error='http_'+resp.status;if(resp.status>=400&&resp.status<500&&![409,429].includes(resp.status))status='failed'}
 }catch{}
 await env.DB.prepare("UPDATE reservation_email_outbox SET status=?,provider_id=?,last_error=?,lease_until=NULL WHERE reference=? AND audience=?").bind(status,providerId,error,row.reference,audience).run();
 return status;
}
async function notify(env,ref){
 if(!env.RESEND_API_KEY){await env.DB.prepare("UPDATE reservations SET notification_status='not_configured' WHERE reference=? AND notification_status IN ('pending','not_configured')").bind(ref).run();return}
 const row=await env.DB.prepare('SELECT * FROM reservations WHERE reference=? AND deleted_at IS NULL').bind(ref).first();if(!row)return;
 const staff=await sendNotice(env,row,'staff');
 // Customer receipts use escaped, restricted display fields and fixed contact links.
 const customer=await sendNotice(env,row,'customer');
 await env.DB.prepare('UPDATE reservations SET notification_status=? WHERE reference=?').bind(staff==='accepted'&&customer==='accepted'?'accepted':staff==='accepted'||customer==='accepted'?'partial':staff==='limited'||customer==='limited'?'limited':'pending',ref).run();
}
export default {scheduled(controller,env,ctx){
 if(controller.cron==='*/15 * * * *')ctx.waitUntil(sendDueTourReminders(env,controller.scheduledTime));
},async fetch(req,env,ctx){
 const path=new URL(req.url).pathname;
 if(req.method==='OPTIONS')return response({});
 if(path==='/health'&&req.method==='GET'){try{await env.DB.prepare('SELECT 1').first();return response({ok:true,service:'alsama-reservations'})}catch{return response({ok:false},503)}}
 if(path!=='/reservations'||req.method!=='POST')return response({success:false,code:'NOT_FOUND'},404);
 try{
 if(!req.headers.get('content-type')?.includes('application/json'))return response({success:false,code:'INVALID'},415);
 if(Number(req.headers.get('content-length')||0)>64000)return response({success:false,code:'INVALID'},413);
 const reader=req.body?.getReader();if(!reader)return response({success:false,code:'INVALID'},400);
 const decoder=new TextDecoder();let body='',size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>64000){await reader.cancel();return response({success:false,code:'INVALID'},413)}body+=decoder.decode(value,{stream:true})}body+=decoder.decode();
 let p;try{p=JSON.parse(body)}catch{return response({success:false,code:'INVALID'},400)}
 const ref=clean(p.request_reference,40),name=clean(p.full_name,120),email=clean(p.email,160),phone=clean(p.phone,40),staff=clean(p.receptionist_name,120),lang=p.language;
 if(!/^(KIOSK|WEB)-[A-F0-9-]{12}$/.test(ref)||!name||! /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(email)||!phone||p.consent!=='Yes'||!['en','es','fr'].includes(lang)||!['yes','no'].includes(p.whatsapp_on_this_number)||!['yes','no'].includes(p.reception_assisted)||!['yes','no'].includes(p.costa_rican_national)||(p.reception_assisted==='yes'&&!staff))return response({success:false,code:'INVALID'},400);
 const web=ref.startsWith('WEB-');
 if(web&&(p.reception_assisted!=='no'||p.receptionist_name))return response({success:false,code:'INVALID'},400);
 let items;try{items=p.selected_items.split('\n').map(s=>JSON.parse(s))}catch{return response({success:false,code:'INVALID'},400)}
 if(!items.length||items.length>30||items.some(x=>!x||!clean(x.service,200)||!['tours','shuttles','private','hotels','cars','promotion',...(web?['inquiry']:[])].includes(x.category)||(!/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&!(web&&!x.date))))return response({success:false,code:'INVALID'},400);
 if([name,phone,staff].some(hasPublicLink)||items.some(i=>['service','note','pickup','dropoff','room','coverage','variant','time','end'].some(k=>hasPublicLink(i[k]))))return response({success:false,code:'LINK_NOT_ALLOWED'},400);
 if(web){items=items.map(i=>({service:clean(i.service,200),category:i.category,date:clean(i.date,10),end:clean(i.end,10),time:clean(i.time,10),pickup:clean(i.pickup,120),dropoff:clean(i.dropoff,120),room:clean(i.room,120),coverage:clean(i.coverage,40),note:clean(i.note,1500),adults:Math.min(99,Math.max(0,Number(i.adults)||0)),children:Math.min(99,Math.max(0,Number(i.children)||0)),quantity:Math.min(99,Math.max(1,Number(i.quantity)||1)),quotation:i.quotation===true,estimated_usd:typeof i.estimated_usd==='number'&&Number.isFinite(i.estimated_usd)&&i.estimated_usd>=0&&i.estimated_usd<=100000000?i.estimated_usd:null}));}
 const estimate={subtotal:clean(p.subtotal,40),discount:clean(p.national_discount_amount,40),fees:clean(p.taxes_and_platform_15_5_percent,40),total:clean(p.estimated_total,40),pending:p.pending_prices==='Yes',verified:false};
 const normalized=[ref,lang,name,email,phone,p.whatsapp_on_this_number==='yes'?1:0,p.reception_assisted==='yes'?1:0,p.reception_assisted==='yes'?staff:null,p.costa_rican_national==='yes'?1:0,JSON.stringify(items),JSON.stringify(estimate)];
 const hash=await digest(JSON.stringify(normalized));
 const existing=await env.DB.prepare('SELECT payload_hash FROM reservations WHERE reference=?').bind(ref).first();
 if(existing){if(existing.payload_hash!==hash)return response({success:false,code:'CONFLICT'},409);ctx.waitUntil(notify(env,ref).catch(()=>{}));return response({success:true,reference:ref,status:'pending',duplicate:true})}
 const source=await digest((req.headers.get('CF-Connecting-IP')||'unknown')+'|'+new Date().toISOString().slice(0,10));
 const result=await env.DB.prepare("INSERT INTO reservations(reference,language,full_name,email,phone,whatsapp,reception_assisted,receptionist_name,national_discount_requested,items_json,estimate_json,payload_hash,source_hash) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM reservations WHERE source_hash=? AND created_at>=datetime('now','-1 hour') AND (?=0 OR reference LIKE 'WEB-%'))<? ON CONFLICT(reference) DO NOTHING").bind(...normalized,hash,source,source,web?1:0,web?15:60).run();
 if(result.meta.changes===1){ctx.waitUntil(notify(env,ref).catch(()=>{}));return response({success:true,reference:ref,status:'pending'},201)}
 const saved=await env.DB.prepare('SELECT payload_hash FROM reservations WHERE reference=?').bind(ref).first();
 if(saved){if(saved.payload_hash!==hash)return response({success:false,code:'CONFLICT'},409);ctx.waitUntil(notify(env,ref).catch(()=>{}));return response({success:true,reference:ref,status:'pending',duplicate:true})}
 return response({success:false,code:'RATE_LIMIT'},429);
 }catch{return response({success:false,code:'SERVER'},500)}
}};

function safePaymentLink(v){
 if(typeof v!=='string'||v.length>2048||/[\u0000-\u0020]/.test(v))return null;
 try{const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password||u.port||!/^([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i.test(u.hostname)||/\.(local|internal|localhost|test|invalid|example)$/i.test(u.hostname))return null;return u.href}catch{return null}
}
function crmEmail(row,items,estimate,paid,link){
 const lang=['es','en','fr'].includes(row.language)?row.language:'es';
 const t={
 es:{confirmed:'Reserva confirmada',pending:'Reserva pendiente',confirmedText:'Hemos registrado tu pago. Tu reserva con Alsama Tours está confirmada.',pendingText:'Tu reserva está pendiente de pago. Favor proceder con el pago utilizando el enlace proporcionado por nuestro equipo.',button:'Proceder con el pago',reference:'Referencia',name:'Cliente',email:'Correo',phone:'Teléfono',services:'Servicios de la reserva',date:'Fecha',end:'Fecha de salida / devolución',time:'Hora',pickup:'Recogida / hotel',dropoff:'Destino / devolución',room:'Habitación',coverage:'Cobertura',adults:'Adultos / pasajeros',children:'Niños',quantity:'Cantidad',note:'Detalles adicionales',variant:'Tarifa / variante',price:'Importe (USD)',total:'Total de la reserva (USD)',paidStatus:'Pagado',pendingStatus:'Pendiente de pago',method:'Método de pago',contact:'¿Necesitas ayuda? Contáctanos',quote:'Por cotizar',status:'Estado'},
 en:{confirmed:'Booking confirmed',pending:'Booking pending',confirmedText:'We have recorded your payment. Your Alsama Tours booking is confirmed.',pendingText:'Your booking is awaiting payment. Please proceed with payment using the link provided by our team.',button:'Proceed to payment',reference:'Reference',name:'Customer',email:'Email',phone:'Phone',services:'Booked services',date:'Date',end:'Checkout / return date',time:'Time',pickup:'Pickup / hotel',dropoff:'Destination / return',room:'Room',coverage:'Coverage',adults:'Adults / passengers',children:'Children',quantity:'Quantity',note:'Additional details',variant:'Rate / option',price:'Amount (USD)',total:'Booking total (USD)',paidStatus:'Paid',pendingStatus:'Awaiting payment',method:'Payment method',contact:'Need help? Contact us',quote:'To be quoted',status:'Status'},
 fr:{confirmed:'Réservation confirmée',pending:'Réservation en attente',confirmedText:'Nous avons enregistré votre paiement. Votre réservation Alsama Tours est confirmée.',pendingText:'Votre réservation est en attente de paiement. Veuillez procéder au paiement via le lien fourni par notre équipe.',button:'Procéder au paiement',reference:'Référence',name:'Client',email:'E-mail',phone:'Téléphone',services:'Services réservés',date:'Date',end:'Date de départ / retour',time:'Heure',pickup:'Prise en charge / hôtel',dropoff:'Destination / retour',room:'Chambre',coverage:'Couverture',adults:'Adultes / passagers',children:'Enfants',quantity:'Quantité',note:'Détails supplémentaires',variant:'Tarif / option',price:'Montant (USD)',total:'Total de la réservation (USD)',paidStatus:'Payé',pendingStatus:'En attente de paiement',method:'Mode de paiement',contact:'Besoin d’aide ? Contactez-nous',quote:'À deviser',status:'Statut'}
 }[lang];
 const methods={es:{payment_link:'Link de pago',card:'Tarjeta',sinpe:'SINPE Móvil',bank_transfer:'Transferencia bancaria',cash:'Efectivo',other:'Otros',unspecified:'Sin definir'},en:{payment_link:'Payment link',card:'Card',sinpe:'SINPE Móvil',bank_transfer:'Bank transfer',cash:'Cash',other:'Other',unspecified:'Not specified'},fr:{payment_link:'Lien de paiement',card:'Carte',sinpe:'SINPE Móvil',bank_transfer:'Virement bancaire',cash:'Espèces',other:'Autre',unspecified:'Non précisé'}}[lang];
 const title=paid?t.confirmed:t.pending,intro=paid?t.confirmedText:t.pendingText;
 const format=v=>usd(v,lang,t.quote),rows=[[t.reference,row.reference],[t.name,row.full_name],[t.email,row.email],[t.phone,row.phone],[t.status,paid?t.paidStatus:t.pendingStatus],...(paid?[[t.method,methods[row.payment_method]||row.payment_method]]:[])];
 const details=items.map(i=>({title:String(i.service||'').slice(0,200),category:copies[lang].categories[i.category]||i.category,fields:[[t.date,i.date],[t.end,i.end],[t.time,i.time],[t.pickup,i.pickup],[t.dropoff,i.dropoff],[t.room,i.room],[t.coverage,i.coverage],[t.variant,i.variant],[t.adults,i.adults],[t.children,i.children],[t.quantity,i.quantity],[t.note,i.note]].filter(([,v])=>v!==undefined&&v!==null&&v!==''),amount:i.quotation===true?t.quote:format(i.estimated_usd)}));
 const fields=arr=>arr.map(([k,v])=>'<tr><td style="padding:6px 0;color:#64756d;font-size:13px;width:42%;vertical-align:top">'+esc(k)+'</td><td style="padding:6px 0;font-weight:600;overflow-wrap:anywhere">'+esc(v)+'</td></tr>').join('');
 const card=arr=>'<table role="presentation" width="100%" cellspacing="0" style="border:1px solid #dce8df;border-radius:13px;background:#f8fbf8;margin:12px 0"><tr><td style="padding:14px"><table role="presentation" width="100%">'+fields(arr)+'</table></td></tr></table>';
 const l=mailLabels[lang],totals=[[l.subtotal,format(estimate.subtotal)],[l.discount,format(estimate.discount)],[l.fees,format(estimate.fees)],[t.total,format(estimate.total)]];
 const html='<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f1f5ef;font:15px/1.6 Arial,sans-serif;color:#203e34"><table role="presentation" width="100%" cellspacing="0"><tr><td align="center" style="padding:24px 8px"><table role="presentation" width="100%" cellspacing="0" style="max-width:660px;background:#fff;border-radius:20px;overflow:hidden"><tr><td style="background:#164c3e;color:white;padding:27px"><img src="https://alsamatourscr.com/img/tortuga.png" width="68" height="68" alt="Alsama Tours" style="background:white;border-radius:14px;padding:5px;vertical-align:middle"><span style="font-size:23px;letter-spacing:2px;font-weight:bold;margin-left:12px">ALSAMA TOURS</span><h1 style="font-size:28px;line-height:1.2;margin:20px 0 8px">'+esc(title)+'</h1><p style="margin:0;color:#e1eee6">'+esc(intro)+'</p></td></tr><tr><td style="padding:22px">'+card(rows)+'<h2 style="font-size:20px">'+esc(t.services)+'</h2>'+details.map(i=>'<h3 style="font-size:17px;margin:20px 0 4px">'+esc(i.title)+'</h3><div style="font-size:12px;color:#658075">'+esc(i.category)+'</div>'+card([...i.fields,[t.price,i.amount]])).join('')+card(totals)+(paid?'':'<div style="margin:24px 0;text-align:center"><a href="'+esc(link)+'" style="display:inline-block;border-radius:10px;background:#166a52;color:white;padding:15px 25px;text-decoration:none;font-weight:bold">'+esc(t.button)+'</a><p style="font-size:12px;color:#64756d;overflow-wrap:anywhere">'+esc(link)+'</p></div>')+'<p>'+esc(t.contact)+': <a href="mailto:info@alsamatourscr.com">info@alsamatourscr.com</a> · <a href="https://wa.me/50661672539">+506 6167 2539</a></p></td></tr><tr><td align="center" style="background:#164c3e;color:#e2efe8;padding:16px">ALSAMA TOURS · COSTA RICA</td></tr></table></td></tr></table></body></html>';
 const text=[title,intro,...rows.map(([k,v])=>k+': '+v),'',t.services,...details.flatMap(i=>[i.title+' · '+i.category,...i.fields.map(([k,v])=>k+': '+v),t.price+': '+i.amount,'']),...totals.map(([k,v])=>k+': '+v),...(!paid?[t.button+': '+link]:[]),t.contact,'info@alsamatourscr.com','+506 6167 2539'].join('\n');
 return {subject:title+' | '+row.reference,html,text,reply_to:STAFF};
}
function recordedPaymentEmail(row){
 let [title,intro,ref,help]=({
  es:['Pago recibido','Hemos registrado el pago de tu reserva con Alsama Tours. Este comprobante no confirma por sí solo la disponibilidad de los servicios.','Referencia','¿Necesitas ayuda?'],
  en:['Payment received','We have recorded payment for your Alsama Tours reservation. This receipt does not itself confirm service availability.','Reference','Need help?'],
  fr:['Paiement reçu','Nous avons enregistré le paiement de votre réservation Alsama Tours. Ce reçu ne confirme pas à lui seul la disponibilité des services.','Référence','Besoin d’aide ?']
 })[row.language]||['Payment received','We have recorded payment for your Alsama Tours reservation. This receipt does not itself confirm service availability.','Reference','Need help?'];
 if(['confirmed','completed'].includes(row.status)){
  const confirmed={es:'Tu reserva ya está confirmada.',en:'Your booking is already confirmed.',fr:'Votre réservation est déjà confirmée.'};
  intro=intro.split('. ')[0]+'. '+(confirmed[row.language]||confirmed.en);
 }
 const contact=help+' '+STAFF;
 return {subject:title+' | '+row.reference,text:[title,intro,ref+': '+row.reference,contact].join('\n'),html:'<h1>'+esc(title)+'</h1><p>'+esc(intro)+'</p><p>'+esc(ref)+': '+esc(row.reference)+'</p><p>'+esc(contact)+'</p>',reply_to:STAFF};
}
const supplierEmailOk = v => typeof v==='string' && v.length<=254 && /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(v);
const supplierIndexesOk = v => Array.isArray(v)&&v.length>0&&v.length<=30&&v.every(n=>Number.isSafeInteger(n)&&n>=0&&n<30)&&new Set(v).size===v.length;
const supplierWords = (v,n=200) => labelText(String(v??'').replace(/(?:[$₡€£]|\b(?:USD|CRC|EUR|GBP)\b)\s*[\d.,]+|[\d.,]+\s*(?:[$₡€£]|\b(?:USD|CRC|EUR|GBP|dólares|colones)\b)/gi,'').replace(/\b(?:precio|price|tarifa|total|descuento|discount)\s*[:=]?\s*[\d.,]+/gi,''),n);
function supplierRows(row,items,lang){
 const es=lang==='es', fields=[];
 const add=(a,b,v)=>{if(v!==''&&v!=null&&v!=='—')fields.push([es?a:b,String(v)])};
 add('Referencia','Reference',row.reference);add('Cliente','Guest',supplierWords(row.full_name,120));
 add('Idioma del cliente','Guest language',({es:'Español',en:'English',fr:'Français'})[row.language]||'—');
 const groups=items.map(i=>{
  const rows=[],field=(a,b,v)=>{if(v!==''&&v!=null&&v!=='—')rows.push([es?a:b,String(v)])};
  field('Fecha','Date',asDate(i.date));field('Fecha final','End date',asDate(i.end));
  field('Hora','Time',/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(i.time||'')?i.time:'');
  if(i.category!=='cars'){field('Adultos','Adults',asCount(i.adults));field('Niños','Children',asCount(i.children))}
  field('Cantidad','Quantity',asCount(i.quantity));
  field('Recogida / hotel','Pickup / hotel',supplierWords(i.pickup,120));field('Destino / devolución','Destination / return',supplierWords(i.dropoff,120));
  field('Habitación','Room',supplierWords(i.room,120));
  field('Cobertura','Coverage',({seguro_basico:es?'Seguro básico':'Basic insurance',full_cover:es?'Cobertura completa':'Full coverage'})[i.coverage]||'');
  return {title:supplierWords(i.service,200)|| (es?'Servicio':'Service'),rows};
 });
 return {fields,groups,heading:es?'Solicitud de reserva para proveedor':'Supplier reservation request',intro:es?'Por favor, verifica disponibilidad y confirma los servicios solicitados con Alsama Tours.':'Please verify availability and confirm the requested services with Alsama Tours.'};
}
function supplierMail(data,reference,lang){
 const t=([k,v])=>'<tr><td style="padding:6px;color:#527263">'+esc(k)+'</td><td style="padding:6px;font-weight:bold">'+esc(v)+'</td></tr>';
 const html='<div style="font:15px Arial,sans-serif;max-width:650px;margin:auto;color:#163d32"><div style="padding:24px;background:#163d32;color:white"><strong>ALSAMA TOURS · COSTA RICA</strong><h1>'+esc(data.heading)+'</h1></div><p>'+esc(data.intro)+'</p><table>'+data.fields.map(t).join('')+'</table>'+data.groups.map(g=>'<div style="border:1px solid #cdded3;padding:14px;margin:12px 0"><h2 style="font-size:18px">'+esc(g.title)+'</h2><table>'+g.rows.map(t).join('')+'</table></div>').join('')+'<p>Alsama Tours · info@alsamatourscr.com</p></div>';
 const text=[data.heading,data.intro,...data.fields.map(([k,v])=>k+': '+v),'',...data.groups.flatMap(g=>[g.title,...g.rows.map(([k,v])=>k+': '+v),'']),'Alsama Tours · info@alsamatourscr.com'].join('\n');
 return {subject:data.heading+' | '+reference,html,text,reply_to:STAFF};
}
function supplierPdf(data){
 // ASCII PDF with WinAnsi escaped text. Every xref offset is an ASCII byte offset.
 const cp={'€':128,'’':146,'‘':145,'“':147,'”':148,'–':150,'—':151,'…':133};
 const literal=s=>Array.from(String(s).normalize('NFC'),c=>{const n=cp[c]||c.codePointAt(0);return n>=32&&n<=126?(/[()\\]/.test(c)?'\\'+c:c):n>=128&&n<=255?'\\'+n.toString(8).padStart(3,'0'):'?'}).join('');
 const wrap=s=>String(s).match(/.{1,84}(?:\s+|$)|.{1,84}/g)||[''];
 const lines=['ALSAMA TOURS | COSTA RICA',data.heading,data.intro,'',...data.fields.map(([k,v])=>k+': '+v),'',...data.groups.flatMap(g=>[g.title,...g.rows.map(([k,v])=>'  '+k+': '+v),'']),'info@alsamatourscr.com'].flatMap(wrap);
 const pages=[];for(let i=0;i<lines.length;i+=44)pages.push(lines.slice(i,i+44));
 const objects=['','<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
 const kid=[];for(const [i,page] of pages.entries()){
   const pageId=objects.length, streamId=pageId+1;kid.push(pageId+' 0 R');
   const header='0.09 0.24 0.20 rg 0 770 612 22 re f\n0 0 0 rg\n';
   const content=header+'BT /F1 11 Tf 15 TL 44 748 Td '+page.map((line,j)=>(j?'T* ':'')+'('+literal(line)+') Tj').join('\n')+' ET\nBT /F1 9 Tf 44 28 Td ('+(i+1)+' / '+pages.length+') Tj ET';
   objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents '+streamId+' 0 R >>','<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream');
 }
 objects[2]='<< /Type /Pages /Count '+pages.length+' /Kids ['+kid.join(' ')+'] >>';
 let pdf='%PDF-1.4\n',offsets=[0];for(let i=1;i<objects.length;i++){offsets.push(pdf.length);pdf+=i+' 0 obj\n'+objects[i]+'\nendobj\n'}
 const xref=pdf.length;pdf+='xref\n0 '+objects.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return btoa(pdf);
}
async function prepareSupplier(env,p){
 if(!p||!p.actor||typeof p.actor!=='string'||!/^(KIOSK|WEB|CRM)-[A-F0-9-]{12}$/.test(p.reference||'')||!Number.isSafeInteger(p.version)||p.version<0||!supplierIndexesOk(p.indexes)||!['en','es'].includes(p.language))return {ok:false,status:400,error:'Selecciona servicios válidos'};
 const row=await env.DB.prepare('SELECT reference,language,full_name,status,payment_status,payment_version,items_json,deleted_at FROM reservations WHERE reference=?').bind(p.reference).first();
 if(!row||row.deleted_at)return {ok:false,status:404,error:'Reserva inexistente'};
 if(row.status==='cancelled'||String(row.payment_status).startsWith('cancelled')||row.payment_version!==p.version)return {ok:false,status:409,error:'La reserva cambió o está cancelada. Vuelve a abrirla.'};
 let items;try{items=JSON.parse(row.items_json)}catch{}
 const indexes=[...p.indexes].sort((a,b)=>a-b);
 if(!Array.isArray(items)||indexes.some(n=>!items[n]||typeof items[n].service!=='string'||!items[n].service.trim()||items[n].category==='inquiry'))return {ok:false,status:400,error:'Servicios seleccionados inválidos'};
 const data=supplierRows(row,indexes.map(n=>items[n]),p.language);
 return {ok:true,row,indexes,data};
}

export class CrmMailer extends WorkerEntrypoint {
 async supplierPdf(p){
  const prepared=await prepareSupplier(this.env,p);if(!prepared.ok)return prepared;
  return {ok:true,pdf:supplierPdf(prepared.data)};
 }
 async sendSupplierReservation(p){
  const env=this.env;
  if(!env.RESEND_API_KEY)return {ok:false,status:503,error:'Servicio de correo no configurado'};
  if(p?.confirm!==true||!supplierEmailOk(p.recipient)||p.recipient.toLowerCase()===STAFF)return {ok:false,status:400,error:'Confirma un correo de proveedor válido y distinto de la copia de Alsama'};
  const prepared=await prepareSupplier(env,p);if(!prepared.ok)return prepared;
  const {row,indexes,data}=prepared,recipient=p.recipient.toLowerCase();
  const body=supplierMail(data,row.reference,p.language);
  const key=await digest(JSON.stringify([row.reference,recipient,indexes,body]));
  await env.DB.prepare("INSERT INTO crm_supplier_mail(id,reference,recipient,actor,item_indexes,language) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM crm_supplier_mail WHERE created_at>=datetime('now','-1 day'))<25 AND (SELECT COUNT(*) FROM crm_supplier_mail WHERE recipient=? AND created_at>=datetime('now','-1 day'))<8 AND (SELECT COUNT(*) FROM crm_supplier_mail WHERE created_at>=datetime('now','-1 day'))+(SELECT COUNT(*) FROM crm_reservation_mail WHERE created_at>=datetime('now','-1 day'))+(SELECT COUNT(*) FROM reservation_email_outbox WHERE created_at>=datetime('now','-1 day'))<90 ON CONFLICT(id) DO NOTHING").bind(key,row.reference,recipient,p.actor,JSON.stringify(indexes),p.language,recipient).run();
  const job=await env.DB.prepare('SELECT status,attempts FROM crm_supplier_mail WHERE id=?').bind(key).first();
  if(!job)return {ok:false,status:429,error:'Límite de correos alcanzado'};
  if(job.status==='accepted')return {ok:true,duplicate:true};
  const claim=await env.DB.prepare("UPDATE crm_supplier_mail SET status='sending',attempts=attempts+1,lease_until=datetime('now','+2 minutes'),updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('pending','retry','sending') AND attempts<3 AND created_at>=datetime('now','-23 hours') AND (lease_until IS NULL OR lease_until<datetime('now')) AND EXISTS(SELECT 1 FROM reservations r WHERE reference=crm_supplier_mail.reference AND deleted_at IS NULL AND status<>'cancelled' AND payment_status NOT LIKE 'cancelled_%' AND payment_version=? AND items_json=?)").bind(key,row.payment_version,row.items_json).run();
  if(!claim.meta.changes)return {ok:false,status:409,error:'La reserva cambió, el correo está en proceso o agotó sus intentos'};
  let status='retry',providerId=null,error='network';
  try{const resp=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'alsama/supplier/'+key},body:JSON.stringify({from:env.RESEND_FROM||FROM,to:[recipient],cc:[STAFF],...body}),signal:AbortSignal.timeout(10000)});
   if(resp.ok){const x=await resp.json();if(typeof x.id==='string'&&x.id){status='accepted';providerId=x.id;error=null}else error='invalid_response'}
   else {error='http_'+resp.status;if(resp.status>=400&&resp.status<500&&![409,429].includes(resp.status))status='failed'}
  }catch{}
  await env.DB.prepare('UPDATE crm_supplier_mail SET status=?,provider_id=?,last_error=?,lease_until=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(status,providerId,error,key).run();
  if(status!=='accepted')return {ok:false,status:502,error:'No se confirmó el envío al proveedor. Revisa el historial antes de reintentar.'};
  return {ok:true};
 }

 async sendReservation(p){
  const env=this.env;
  if(!env.RESEND_API_KEY)return {ok:false,status:503,error:'Servicio de correo no configurado'};
  if(!p||typeof p.actor!=='string'||!p.actor||p.confirm!==true||!/^(KIOSK|WEB|CRM)-[A-F0-9-]{12}$/.test(p.reference||'')||!Number.isSafeInteger(p.version)||typeof p.paid!=='boolean')return {ok:false,status:400,error:'Solicitud inválida'};
  const row=await env.DB.prepare('SELECT * FROM reservations WHERE reference=?').bind(p.reference).first();
  if(!row||row.deleted_at)return {ok:false,status:404,error:'Reserva inexistente o eliminada'};
  row.language=p.language==='es'?'es':'en';
  const paid=row.payment_status==='paid',cancelled=row.status==='cancelled'||['cancelled_provider','cancelled_customer','cancelled_alsama'].includes(row.payment_status);
  if(cancelled||paid!==p.paid||row.payment_version!==p.version)return {ok:false,status:409,error:'El estado de la reserva cambió o está cancelada. Recarga la página.'};
  const recipient=String(row.email||'').toLowerCase();
  if(!/^[^\s@]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(recipient))return {ok:false,status:400,error:'El correo del cliente no es válido'};
  const link=paid?'':safePaymentLink(p.link);
  if(!paid&&!link)return {ok:false,status:400,error:'Pega un enlace HTTPS de pago válido'};
  const automaticReceipt=paid&&p.paymentReceipt===true;
  let items,estimate;try{items=JSON.parse(row.items_json);estimate=JSON.parse(row.estimate_json)}catch{}
  const priced=Array.isArray(items)&&items.length&&!items.some(i=>!i||i.category==='inquiry'||i.quotation===true||typeof i.estimated_usd!=='number'||!Number.isFinite(i.estimated_usd)||i.estimated_usd<0)&&estimate&&!estimate.pending&&usd(estimate.total,row.language,'INVALID')!=='INVALID';
  if(!priced&&!automaticReceipt)return {ok:false,status:409,error:'Hay servicios por cotizar o importes pendientes. Confirma las tarifas antes de enviar la reserva.'};
  const kind=paid?'confirmed':'pending',linkHash=automaticReceipt?'payment-receipt':link?await digest(link):'',key=await digest(JSON.stringify(automaticReceipt?[row.reference,linkHash]:[row.reference,recipient,kind,linkHash,row.full_name,row.phone,row.items_json,row.estimate_json,row.language,paid?row.payment_method:'']));
  await env.DB.prepare("INSERT INTO crm_reservation_mail(id,reference,recipient,actor,kind,link_hash) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM crm_reservation_mail WHERE created_at>=datetime('now','-1 day'))+(SELECT COUNT(*) FROM reservation_email_outbox WHERE created_at>=datetime('now','-1 day'))<90 AND (SELECT COUNT(*) FROM crm_reservation_mail WHERE recipient=? AND created_at>=datetime('now','-1 day'))<4 ON CONFLICT(id) DO NOTHING").bind(key,row.reference,recipient,p.actor,kind,linkHash,recipient).run();
  const job=await env.DB.prepare('SELECT status,attempts FROM crm_reservation_mail WHERE id=?').bind(key).first();
  if(!job)return {ok:false,status:429,error:'Límite diario de correos alcanzado'};
  if(job.status==='accepted')return {ok:true,duplicate:true,kind};
  const claim=await env.DB.prepare("UPDATE crm_reservation_mail SET status='sending',attempts=attempts+1,lease_until=datetime('now','+2 minutes'),updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('pending','retry','sending') AND attempts<3 AND created_at>=datetime('now','-23 hours') AND (lease_until IS NULL OR lease_until<datetime('now')) AND EXISTS(SELECT 1 FROM reservations r WHERE r.reference=crm_reservation_mail.reference AND r.deleted_at IS NULL)").bind(key).run();
  if(!claim.meta.changes)return {ok:false,status:409,error:'El correo ya está en proceso o agotó sus reintentos'};
  let status='retry',providerId=null,error='network';
  try{
   const body=automaticReceipt?recordedPaymentEmail(row):crmEmail(row,items,estimate,paid,link);
   const resp=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'alsama/crm/'+key},body:JSON.stringify({from:env.RESEND_FROM||FROM,to:[recipient],...body}),signal:AbortSignal.timeout(10000)});
   if(resp.ok){const x=await resp.json();if(typeof x.id==='string'){status='accepted';providerId=x.id;error=null}else error='invalid_response'}
   else{error='http_'+resp.status;if(resp.status>=400&&resp.status<500&&![409,429].includes(resp.status))status='failed'}
  }catch{}
  if(status!=='accepted'){await env.DB.prepare('UPDATE crm_reservation_mail SET status=?,provider_id=?,last_error=?,lease_until=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(status,providerId,error,key).run();return {ok:false,status:502,error:'No se confirmó el envío. Reintenta con el mismo enlace y verifica el historial.'}}
  const statements=[env.DB.prepare("UPDATE crm_reservation_mail SET status='accepted',provider_id=?,last_error=NULL,lease_until=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(providerId,key)];
  if(paid&&!automaticReceipt){
   statements.push(env.DB.prepare("INSERT INTO crm_status_audit(reference,actor,previous_status,next_status) SELECT reference,?,status,'confirmed' FROM reservations WHERE reference=? AND deleted_at IS NULL AND payment_version=? AND payment_status='paid' AND status NOT IN ('confirmed','completed','cancelled')").bind(p.actor,row.reference,row.payment_version));
   statements.push(env.DB.prepare("UPDATE reservations SET status='confirmed' WHERE reference=? AND deleted_at IS NULL AND payment_version=? AND payment_status='paid' AND status NOT IN ('confirmed','completed','cancelled')").bind(row.reference,row.payment_version));
  }else if(!paid){
   statements.push(env.DB.prepare("INSERT INTO crm_payment_audit(reference,actor,previous_method,next_method,previous_status,next_status) SELECT reference,?,payment_method,'payment_link',payment_status,'link_sent' FROM reservations WHERE reference=? AND deleted_at IS NULL AND payment_version=? AND status<>'cancelled' AND payment_status NOT IN ('paid','cancelled_provider','cancelled_customer','cancelled_alsama') AND (payment_status<>'link_sent' OR payment_method<>'payment_link')").bind(p.actor,row.reference,row.payment_version));
   statements.push(env.DB.prepare("UPDATE reservations SET payment_status='link_sent',payment_method='payment_link',payment_version=payment_version+1 WHERE reference=? AND deleted_at IS NULL AND payment_version=? AND status<>'cancelled' AND payment_status NOT IN ('paid','cancelled_provider','cancelled_customer','cancelled_alsama') AND (payment_status<>'link_sent' OR payment_method<>'payment_link')").bind(row.reference,row.payment_version));
  }
  await env.DB.batch(statements);
  const after=await env.DB.prepare('SELECT status,payment_status FROM reservations WHERE reference=?').bind(row.reference).first();
  return {ok:true,kind,warning:paid?!(after?.payment_status==='paid'&&(automaticReceipt||['confirmed','completed'].includes(after?.status))):after?.payment_status!=='link_sent'};
 }
}
