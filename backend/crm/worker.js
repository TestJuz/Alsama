const HTML="<!doctype html><html lang=\"es\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>Alsama CRM</title><link rel=\"stylesheet\" href=\"/app.css\"></head><body><header><div><strong>ALSAMA</strong><small>CRM · Administración privada</small></div><a href=\"/cdn-cgi/access/logout\">Cerrar sesión</a></header><main><div id=\"who\" class=\"muted\"></div><h1>Gestión comercial</h1><nav><button id=\"orders\">Solicitudes</button><button id=\"prices\">Tarifas</button></nav><p id=\"notice\" role=\"status\"></p><section id=\"content\"></section></main><script src=\"/app.js\" defer></script></body></html>", CSS="*{box-sizing:border-box}body{margin:0;font:15px system-ui,sans-serif;background:#f0f4f0;color:#193c31}header{background:#163d32;color:white;padding:18px 5%;display:flex;align-items:center;justify-content:space-between}header strong{font-size:23px;letter-spacing:3px}header small{display:block;color:#c7d9ce}header a{color:white}main{max-width:1400px;margin:auto;padding:24px}h1{font-size:28px;margin:12px 0}nav,.filters,.actions{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0;align-items:center}button,select,input,textarea{font:inherit;padding:10px;border:1px solid #cbd9d0;border-radius:8px;background:white;color:#193c31}button{cursor:pointer;font-weight:600}button:hover{background:#dcece2}button:disabled{opacity:.5;cursor:default}input[type=search]{min-width:210px;flex:1}textarea{width:100%;min-height:90px}table{border-collapse:collapse;width:100%;background:white;font-size:14px}th,td{text-align:left;padding:11px;border-bottom:1px solid #e4ebe5;vertical-align:top}th{color:#577064}td{overflow-wrap:anywhere}.scroll{overflow:auto;border:1px solid #dae4dc;border-radius:10px}.panel{background:white;border:1px solid #dae4dc;padding:20px;border-radius:12px;margin:14px 0}.muted,#notice{color:#526c60}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}.metrics{display:flex;gap:12px;flex-wrap:wrap}.metric{min-width:120px;padding:12px;background:white;border-radius:8px;border:1px solid #dae4dc}.metric b{display:block;font-size:22px}.primary{background:#205e4a;color:white}.primary:hover{background:#164537}.priceInput{width:105px}@media(max-width:680px){main{padding:12px}td,th{padding:8px}}", JS="(function client(){\n const $=id=>document.getElementById(id), root=$('content'), notice=$('notice');\n const status={pending:'Nueva',contacted:'Contactada',quoted:'Cotizada',confirmed:'Confirmada',completed:'Completada',cancelled:'Cancelada'};\n const paymentMethods={\"unspecified\":\"Sin definir\",\"payment_link\":\"Link de pago\",\"card\":\"Tarjeta\",\"sinpe\":\"SINPE Móvil\",\"bank_transfer\":\"Transferencia bancaria\",\"cash\":\"Efectivo\",\"other\":\"Otros\"},paymentStates={\"unrecorded\":\"Sin registrar\",\"link_sent\":\"Link enviado\",\"pending_payment\":\"Pendiente de pago\",\"paid\":\"Pagado\",\"cancelled_provider\":\"Cancelado por proveedor\",\"cancelled_customer\":\"Cancelado por cliente\",\"cancelled_alsama\":\"Cancelado por Alsama\",\"alsama\":\"Alsama\",\"other\":\"Otros\"};\n let tab='orders',offset=0,query='',filter='',paymentFilter='',generation=0;\n function node(tag,text,parent){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(parent)parent.append(e);return e}\n function button(text,parent,fn){const b=node('button',text,parent);b.type='button';b.onclick=()=>Promise.resolve(fn()).catch(error=>say(error.message));return b}\n function say(s){notice.textContent=s}\n async function api(path,data){const r=await fetch('/api/'+path,{method:data===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Sesión vencida. Vuelve a cargar la página.');const j=await r.json();if(!r.ok)throw Error(j.error||'Error '+r.status);return j}\n function select(options,selected,parent){const s=node('select',undefined,parent);for(const [v,l] of options){const o=node('option',l,s);o.value=v} s.value=selected;return s}\n function table(cols,rows,parent){const wrap=node('div',undefined,parent);wrap.className='scroll';const t=node('table',undefined,wrap),head=node('tr',undefined,node('thead',undefined,t));cols.forEach(v=>node('th',v,head));const body=node('tbody',undefined,t);for(const row of rows){const tr=node('tr',undefined,body);for(const v of row){const td=node('td',undefined,tr);if(v instanceof Node)td.append(v);else td.textContent=v??'—'}}}\n const channel=r=>r.startsWith('WEB-')?'Web':r.startsWith('KIOSK-')?'Kiosco':'Otro';\n async function render(){\n  const gen=++generation; say('Cargando…');const params=new URLSearchParams({q:query,filter,payment:tab==='orders'?paymentFilter:'',offset:String(offset)});\n  const result=await api(tab==='orders'?'orders?'+params:'prices?'+params);if(gen!==generation)return;\n  root.replaceChildren();say('');\n  if(tab==='orders'){const metrics=node('div',undefined,root);metrics.className='metrics';for(const m of result.counts){const box=node('div',undefined,metrics);box.className='metric';node('span',status[m.status]||m.status,box);node('b',String(m.count),box)}}\n  const bar=node('div',undefined,root);bar.className='filters';const input=node('input',undefined,bar);input.type='search';input.placeholder=tab==='orders'?'Buscar referencia, nombre, correo o teléfono':'Buscar servicio o variante';input.value=query;\n  const choices=tab==='orders'?[['','Todos los estados'],...Object.entries(status)]:[['','Todas las categorías'],...['tour','shuttle','private','hotel','car','promotion'].map(x=>[x,x])];\n  const s=select(choices,filter,bar);s.setAttribute('aria-label','Estado comercial o categoría');const ps=tab==='orders'?select([['','Todos los estados de pago'],...Object.entries(paymentStates)],paymentFilter,bar):null;if(ps)ps.setAttribute('aria-label','Estado de pago');const search=()=>{query=input.value;filter=s.value;paymentFilter=ps?.value||'';offset=0;return render()};button('Buscar',bar,search);input.addEventListener('keydown',e=>{if(e.key==='Enter')search().catch(e=>say(e.message))});\n  if(tab==='orders')table(['Referencia','Canal','Cliente','Registro UTC','Estado comercial','Método de pago','Estado de pago','Correo','Acción'],result.rows.map(r=>[r.reference,channel(r.reference),r.full_name,r.created_at,status[r.status]||r.status,paymentMethods[r.payment_method]||'Sin definir',paymentStates[r.payment_status]||'Sin registrar',r.notification_status,button('Ver',undefined,()=>detail(r.reference))]),root);\n  else table(['Categoría','Servicio','Variante','Precio base USD','Acción'],result.rows.map(r=>{const i=node('input');i.type='number';i.min='0';i.max='1000000';i.step='0.01';i.className='priceInput';i.value=r.amount_cents===null?'':(r.amount_cents/100).toFixed(2);i.placeholder='Cotizar';i.setAttribute('aria-label','Precio de '+r.service_key+' '+r.variant);const b=button('Guardar',undefined,async()=>{if(!i.validity.valid)throw Error('Precio inválido');const amount=i.value===''?null:Math.round(Number(i.value)*100);if(!confirm('¿Actualizar esta tarifa?'))return;b.disabled=true;try{await api('price',{category:r.category,service_key:r.service_key,variant:r.variant,expected:r.amount_cents,amount_cents:amount});say('Tarifa actualizada');await render()}finally{b.disabled=false}});return [r.category,r.service_key,r.variant,i,b]}),root);\n  const pager=node('div',undefined,root);pager.className='actions';button('Anterior',pager,()=>{offset=Math.max(0,offset-50);return render()}).disabled=offset===0;node('span',String(offset+1)+'–'+String(offset+result.rows.length),pager);button('Siguiente',pager,()=>{offset+=50;return render()}).disabled=result.rows.length<50;\n }\n async function detail(ref){\n  const gen=++generation;const result=await api('order?reference='+encodeURIComponent(ref));if(gen!==generation)return;const r=result.order;\n  root.replaceChildren();button('Volver a solicitudes',root,render);const p=node('div',undefined,root);p.className='panel';node('h2',r.reference+' · '+channel(r.reference),p);node('p',r.full_name+' · '+r.email+' · '+r.phone,p);node('p','WhatsApp: '+(r.whatsapp?'Sí':'No')+' · Idioma: '+r.language+' · Registro UTC: '+r.created_at,p);\n  if(channel(r.reference)==='Kiosco')node('p','Recepción: '+(r.reception_assisted?(r.receptionist_name||'Sí'):'No'),p);\n  node('p','Descuento nacional solicitado: '+(r.national_discount_requested?'Sí':'No'),p);\n  const controls=node('div',undefined,p);controls.className='actions';const s=select(Object.entries(status),r.status,controls);button('Actualizar estado',controls,async()=>{await api('status',{reference:ref,expected:r.status,status:s.value});await detail(ref)});\n  let estimate={};try{estimate=JSON.parse(r.estimate_json)}catch{}node('p','Total estimado: '+(estimate.total||'Por confirmar')+' · No verificado por servidor',p);\n  const pay=node('section',undefined,p);pay.className='panel';\n  node('h3','Información de pago',pay);\n  const payFields=node('div',undefined,pay);payFields.className='actions';\n  const methodLabel=node('label','Método de pago: ',payFields);const method=select(Object.entries(paymentMethods),r.payment_method,methodLabel);\n  const stateLabel=node('label','Estado de pago: ',payFields);const payment=select(Object.entries(paymentStates),r.payment_status,stateLabel);\n  const savePay=button('Guardar información de pago',payFields,async()=>{\n   if(method.value===r.payment_method&&payment.value===r.payment_status){say('No hay cambios de pago.');return}\n   if(payment.value==='paid'&&r.payment_status!=='paid'&&!confirm('¿Confirmas que el pago fue recibido? Este registro es manual.'))return;\n   savePay.disabled=true;\n   try{await api('payment',{reference:ref,version:r.payment_version,method:method.value,status:payment.value});await detail(ref);say('Información de pago guardada.')}finally{savePay.disabled=false}\n  });savePay.className='primary';\n  node('small','Registro interno manual. No procesa pagos ni envía enlaces automáticamente.',pay);\n  node('h4','Historial de pagos',pay);\n  for(const h of result.paymentAudit){node('p',h.created_at+' UTC · '+h.actor+' · '+(paymentMethods[h.previous_method]||h.previous_method)+' → '+(paymentMethods[h.next_method]||h.next_method)+' · '+(paymentStates[h.previous_status]||h.previous_status)+' → '+(paymentStates[h.next_status]||h.next_status),pay)}\n  if(!result.paymentAudit.length)node('p','Sin cambios registrados.',pay);\n  node('h3','Servicios solicitados',p);let items=[];try{items=JSON.parse(r.items_json)}catch{}for(const item of items){const card=node('div',undefined,p);card.className='panel';node('strong',item.service,card);for(const [k,v] of Object.entries(item))if(k!=='service'&&v!==null&&v!==''&&v!==undefined)node('p',k+': '+String(v),card)}\n  node('h3','Notificaciones',p);for(const e of result.mail)node('p',e.audience+' · '+e.status+' · intentos '+e.attempts,p);\n  node('h3','Notas internas',p);for(const n of result.notes){node('small',n.actor+' · '+n.created_at,p);node('pre',n.note,p)}const note=node('textarea',undefined,p);note.maxLength=2000;note.placeholder='Seguimiento del cliente';button('Guardar nota',p,async()=>{if(!note.value.trim())return;await api('note',{reference:ref,note:note.value.trim()});await detail(ref)});\n  node('h3','Historial de estados',p);for(const h of result.audit)node('p',h.created_at+' · '+h.actor+' · '+(status[h.previous_status]||h.previous_status)+' → '+(status[h.next_status]||h.next_status),p);\n }\n $('orders').onclick=()=>{tab='orders';offset=0;query='';filter='';paymentFilter='';render().catch(e=>say(e.message))};$('prices').onclick=()=>{tab='prices';offset=0;query='';filter='';paymentFilter='';render().catch(e=>say(e.message))};\n api('me').then(r=>{$('who').textContent='Administrador: '+r.email;return render()}).catch(e=>say(e.message));\n})();";
const origin='https://alsama-crm.alsama-digital-id.workers.dev';
const headers={'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",'Permissions-Policy':'camera=(), microphone=(), geolocation=()','Strict-Transport-Security':'max-age=31536000'};
const respond=(s,status=200,type='text/plain; charset=utf-8')=>new Response(s,{status,headers:{...headers,'Content-Type':type}});
const json=(s,status=200)=>respond(JSON.stringify(s),status,'application/json; charset=utf-8');
const decode=s=>{if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error('bad encoding');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0))};
const parse=s=>JSON.parse(new TextDecoder().decode(decode(s)));
let keysCache=null;
async function authorize(req,env,ctx){
 const aud=env.ACCESS_AUD,admins=(env.ADMIN_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
 if(!aud||!admins.length)return null;
 // Cloudflare provides this context only when Access authenticates the invocation.
 // Never substitute a client-supplied email header for this trusted context.
 if(ctx?.access){
  const matches=Array.isArray(ctx.access.aud)?ctx.access.aud.includes(aud):ctx.access.aud===aud;
  if(!matches){console.warn('CRM_AUTH: ACCESS_AUDIENCE_MISMATCH');return null;}
  try{
   const identity=await ctx.access.getIdentity();
   if(typeof identity?.email==='string'){
    const email=identity.email.trim().toLowerCase();
    if(!admins.includes(email)){console.warn('CRM_AUTH: ADMIN_NOT_ALLOWED');return null;}
    return email;
   }
  }catch{console.warn('CRM_AUTH: IDENTITY_LOOKUP_FAILED');}
  // A verified application JWT is the only fallback if identity lookup is unavailable.
 }
 try{
  const email=await authorizeJwt(req,env);
  if(!email)console.warn(req.headers.has('Cf-Access-Jwt-Assertion')?'CRM_AUTH: JWT_REJECTED':'CRM_AUTH: MISSING_ACCESS_CONTEXT_AND_JWT');
  return email;
 }catch{console.warn('CRM_AUTH: JWT_VALIDATION_FAILED');return null;}
}
async function authorizeJwt(req,env){
 const team=env.ACCESS_TEAM_DOMAIN,aud=env.ACCESS_AUD,admins=(env.ADMIN_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
 if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(team||'')||!aud||!admins.length)return null;
 const token=req.headers.get('Cf-Access-Jwt-Assertion');if(!token||token.length>16384)return null;
 const parts=token.split('.');if(parts.length!==3)return null;
 const h=parse(parts[0]),p=parse(parts[1]),now=Date.now()/1000;
 if(h.alg!=='RS256'||typeof h.kid!=='string'||p.iss!==team||!(Array.isArray(p.aud)?p.aud.includes(aud):p.aud===aud)||!Number.isFinite(p.exp)||p.exp<=now||!Number.isFinite(p.iat)||p.iat>now+60||(p.nbf!==undefined&&(!Number.isFinite(p.nbf)||p.nbf>now))||typeof p.email!=='string'||!admins.includes(p.email.toLowerCase()))return null;
 if(!keysCache||keysCache.team!==team||keysCache.expires<Date.now()||!keysCache.keys.some(k=>k.kid===h.kid)){
  const r=await fetch(team+'/cdn-cgi/access/certs',{redirect:'error',signal:AbortSignal.timeout(5000)});if(!r.ok)return null;
  const data=await r.json();if(!Array.isArray(data.keys))return null;keysCache={team,keys:data.keys,expires:Date.now()+300000};
 }
 const jwk=keysCache.keys.find(k=>k.kid===h.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256'));if(!jwk)return null;
 const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1])))return null;
 return p.email.toLowerCase();
}
const statuses=['pending','contacted','quoted','confirmed','completed','cancelled'];
const paymentMethods=["unspecified","payment_link","card","sinpe","bank_transfer","cash","other"];
const paymentStatuses=["unrecorded","link_sent","pending_payment","paid","cancelled_provider","cancelled_customer","cancelled_alsama","alsama","other"];
const categories=['tour','shuttle','private','hotel','car','promotion'];
const refOk=v=>typeof v==='string'&&/^(KIOSK|WEB)-[A-F0-9-]{12}$/.test(v);
const amountOk=v=>v===null||(Number.isSafeInteger(v)&&v>=0&&v<=100000000);
async function body(req){
 if(!req.headers.get('content-type')?.startsWith('application/json'))throw Error('invalid');
 const reader=req.body?.getReader();if(!reader)throw Error('invalid');let size=0,txt='',dec=new TextDecoder();while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>8192){await reader.cancel();throw Error('invalid')}txt+=dec.decode(value,{stream:true})}return JSON.parse(txt+dec.decode());
}
export default {async fetch(req,env,ctx){
 const u=new URL(req.url);if(u.origin!==origin)return respond('Not found',404);
 let actor;try{actor=await authorize(req,env,ctx)}catch{}
 if(!actor)return respond('CRM privado. Se requiere autorización de Cloudflare Access.',403);
 const path=u.pathname;
 if(req.method==='GET'){
  if(path==='/')return respond(HTML,200,'text/html; charset=utf-8');
  if(path==='/app.css')return respond(CSS,200,'text/css; charset=utf-8');
  if(path==='/app.js')return respond(JS,200,'application/javascript; charset=utf-8');
  if(path==='/api/me')return json({email:actor});
  const q=(u.searchParams.get('q')||'').trim().slice(0,150),f=u.searchParams.get('filter')||'',offset=Math.min(100000,Math.max(0,parseInt(u.searchParams.get('offset')||'0',10)||0));
  try{
   if(path==='/api/orders'){
    const pf=u.searchParams.get('payment')||'';
    if((f&&!statuses.includes(f))||(pf&&!paymentStatuses.includes(pf)))return json({error:'Filtro inválido'},400);
    const {results:rows}=await env.DB.prepare("SELECT reference,full_name,created_at,status,notification_status,payment_method,payment_status FROM reservations WHERE (?='' OR status=?) AND (?='' OR payment_status=?) AND (?='' OR instr(lower(reference||' '||full_name||' '||email||' '||phone),lower(?))>0) ORDER BY created_at DESC,reference DESC LIMIT 50 OFFSET ?").bind(f,f,pf,pf,q,q,offset).all();
    const {results:counts}=await env.DB.prepare('SELECT status,count(*) count FROM reservations GROUP BY status').all();return json({rows,counts});
   }
   if(path==='/api/order'){
    const ref=u.searchParams.get('reference');if(!refOk(ref))return json({error:'Referencia inválida'},400);
    const order=await env.DB.prepare('SELECT reference,created_at,status,language,full_name,email,phone,whatsapp,reception_assisted,receptionist_name,national_discount_requested,items_json,estimate_json,notification_status,payment_method,payment_status,payment_version FROM reservations WHERE reference=?').bind(ref).first();if(!order)return json({error:'No existe'},404);
    const {results:notes}=await env.DB.prepare('SELECT actor,note,created_at FROM crm_notes WHERE reference=? ORDER BY id DESC LIMIT 100').bind(ref).all();
    const {results:audit}=await env.DB.prepare('SELECT actor,previous_status,next_status,created_at FROM crm_status_audit WHERE reference=? ORDER BY id DESC LIMIT 100').bind(ref).all();
    const {results:mail}=await env.DB.prepare('SELECT audience,status,attempts FROM reservation_email_outbox WHERE reference=?').bind(ref).all();const {results:paymentAudit}=await env.DB.prepare('SELECT actor,previous_method,next_method,previous_status,next_status,created_at FROM crm_payment_audit WHERE reference=? ORDER BY id DESC LIMIT 100').bind(ref).all();return json({order,notes,audit,mail,paymentAudit});
   }
   if(path==='/api/prices'){
    if(f&&!categories.includes(f))return json({error:'Filtro inválido'},400);
    const {results:rows}=await env.PRICES.prepare("SELECT category,service_key,variant,amount_cents,updated_at FROM service_prices WHERE (?='' OR category=?) AND (?='' OR instr(lower(service_key||' '||variant),lower(?))>0) ORDER BY category,service_key,variant LIMIT 50 OFFSET ?").bind(f,f,q,q,offset).all();return json({rows});
   }
  }catch{return json({error:'Error al consultar datos'},500)}
 }
 if(req.method==='POST'){
  if(req.headers.get('Origin')!==origin||req.headers.get('Sec-Fetch-Site')==='cross-site')return json({error:'Origen no permitido'},403);
  let p;try{p=await body(req);if(!p||typeof p!=='object'||Array.isArray(p))throw Error()}catch{return json({error:'Solicitud inválida'},400)}
  try{
   if(path==='/api/note'){
    if(!refOk(p.reference)||typeof p.note!=='string'||!p.note.trim()||p.note.length>2000)return json({error:'Nota inválida'},400);
    const r=await env.DB.prepare('INSERT INTO crm_notes(reference,actor,note) SELECT reference,?,? FROM reservations WHERE reference=?').bind(actor,p.note.trim(),p.reference).run();return r.meta.changes?json({ok:true}):json({error:'No existe'},404);
   }
   if(path==='/api/status'){
    if(!refOk(p.reference)||!statuses.includes(p.expected)||!statuses.includes(p.status))return json({error:'Estado inválido'},400);
    if(p.expected===p.status)return json({ok:true});
    const result=await env.DB.batch([env.DB.prepare('INSERT INTO crm_status_audit(reference,actor,previous_status,next_status) SELECT reference,?,status,? FROM reservations WHERE reference=? AND status=?').bind(actor,p.status,p.reference,p.expected),env.DB.prepare('UPDATE reservations SET status=? WHERE reference=? AND status=?').bind(p.status,p.reference,p.expected)]);
    return result[1].meta.changes?json({ok:true}):json({error:'Registro modificado. Actualiza la pantalla.'},409);
   }
   if(path==='/api/payment'){
    if(!refOk(p.reference)||!paymentMethods.includes(p.method)||!paymentStatuses.includes(p.status)||!Number.isSafeInteger(p.version)||p.version<0)return json({error:'Información de pago inválida'},400);
    const current=await env.DB.prepare('SELECT payment_method,payment_status,payment_version FROM reservations WHERE reference=?').bind(p.reference).first();
    if(!current)return json({error:'No existe'},404);
    if(current.payment_version!==p.version)return json({error:'Registro modificado. Actualiza la pantalla.'},409);
    if(current.payment_method===p.method&&current.payment_status===p.status)return json({ok:true});
    const result=await env.DB.batch([
     env.DB.prepare('INSERT INTO crm_payment_audit(reference,actor,previous_method,next_method,previous_status,next_status) SELECT reference,?,payment_method,?,payment_status,? FROM reservations WHERE reference=? AND payment_version=?').bind(actor,p.method,p.status,p.reference,p.version),
     env.DB.prepare('UPDATE reservations SET payment_method=?,payment_status=?,payment_version=payment_version+1 WHERE reference=? AND payment_version=?').bind(p.method,p.status,p.reference,p.version)
    ]);
    return result[1].meta.changes?json({ok:true}):json({error:'Registro modificado. Actualiza la pantalla.'},409);
   }
   if(path==='/api/price'){
    if(!categories.includes(p.category)||typeof p.service_key!=='string'||p.service_key.length>300||typeof p.variant!=='string'||p.variant.length>80||!amountOk(p.amount_cents)||!amountOk(p.expected)||(p.amount_cents===null&&!['private','hotel'].includes(p.category)))return json({error:'Tarifa inválida'},400);
    if(p.amount_cents===p.expected)return json({ok:true});
    const result=await env.PRICES.batch([env.PRICES.prepare('INSERT INTO crm_price_audit(category,service_key,variant,old_cents,new_cents,actor) SELECT category,service_key,variant,amount_cents,?,? FROM service_prices WHERE category=? AND service_key=? AND variant=? AND amount_cents IS ?').bind(p.amount_cents,actor,p.category,p.service_key,p.variant,p.expected),env.PRICES.prepare('UPDATE service_prices SET amount_cents=? WHERE category=? AND service_key=? AND variant=? AND amount_cents IS ?').bind(p.amount_cents,p.category,p.service_key,p.variant,p.expected)]);
    return result[1].meta.changes?json({ok:true}):json({error:'Tarifa modificada. Actualiza la pantalla.'},409);
   }
  }catch{return json({error:'No se pudo guardar'},500)}
 }
 return json({error:'No encontrado'},404);
}};
