const ISSUER='https://weathered-queen-e677.cloudflareaccess.com';
const HOST='https://alsama-crm.alsama-digital-id.workers.dev';
const statuses={pending:'Nueva',contacted:'Contactada',quoted:'Cotizada',confirmed:'Confirmada',completed:'Completada',cancelled:'Cancelada'};
const cats={tour:'Tours',shuttle:'Shuttles',private:'Transporte privado',hotel:'Hoteles',car:'Rent a Car',promotion:'Promociones'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const enc=new TextEncoder();
const dec=new TextDecoder();
const b64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store, private','Pragma':'no-cache','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; img-src https://alsamatourscr.com; form-action 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",'Strict-Transport-Security':'max-age=31536000'};
const respond=(html,status=200)=>new Response(html,{status,headers});
const deny=()=>respond('<h1>Acceso restringido</h1><p>Se requiere una sesión de administrador autorizada.</p>',403);
const redirect=p=>new Response(null,{status:303,headers:{...headers,Location:p}});
const money=v=>typeof v==='number'&&Number.isFinite(v)?new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(v):'Por confirmar';
const cents=v=>v===null?'Por confirmar':money(v/100);
const obj=v=>{try{return JSON.parse(v)}catch{return null}};
let jwks=null,expires=0;
async function identity(req,env){
 const token=req.headers.get('Cf-Access-Jwt-Assertion');
 if(!env.ACCESS_AUD||!env.ADMIN_EMAILS||!token||token.length>16384)return null;
 try{
  const parts=token.split('.');if(parts.length!==3)return null;
  const h=JSON.parse(dec.decode(b64(parts[0]))),p=JSON.parse(dec.decode(b64(parts[1]))),now=Math.floor(Date.now()/1000);
  if(h.alg!=='RS256'||typeof h.kid!=='string'||p.iss!==ISSUER||!Array.isArray(p.aud)||!p.aud.includes(env.ACCESS_AUD)||!Number.isFinite(p.exp)||p.exp<=now||!Number.isFinite(p.iat)||p.iat>now+60||(p.nbf!==undefined&&(!Number.isFinite(p.nbf)||p.nbf>now+60))||typeof p.email!=='string'||typeof p.sub!=='string'||!p.sub)return null;
  const email=p.email.toLowerCase();
  if(!env.ADMIN_EMAILS.split(',').map(s=>s.trim().toLowerCase()).includes(email))return null;
  if(!jwks||Date.now()>expires||!jwks.some(k=>k.kid===h.kid)){
   const r=await fetch(ISSUER+'/cdn-cgi/access/certs',{signal:AbortSignal.timeout(5000),redirect:'error'});if(!r.ok)return null;
   const j=await r.json();if(!Array.isArray(j.keys))return null;jwks=j.keys;expires=Date.now()+300000;
  }
  const jwk=jwks.find(k=>k.kid===h.kid&&k.kty==='RSA');if(!jwk)return null;
  const k=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',k,b64(parts[2]),enc.encode(parts[0]+'.'+parts[1])))return null;
  return {email,csrf:await digest('alsama-crm-csrf-v1|'+token)};
 }catch{return null}
}
const hidden=(name,v)=>'<input type="hidden" name="'+esc(name)+'" value="'+esc(v)+'">';
const options=(items,selected)=>Object.entries(items).map(([k,v])=>'<option value="'+esc(k)+'"'+(k===selected?' selected':'')+'>'+esc(v)+'</option>').join('');
const status=v=>statuses[v]||v;
const date=v=>esc(String(v??'').replace('T',' ').slice(0,19))+' UTC';
const url=(path,p)=>path+'?'+new URLSearchParams(p).toString();
const css='*{box-sizing:border-box}body{margin:0;background:#edf3ef;color:#173c33;font:15px system-ui,Arial,sans-serif}header{background:#163d32;color:white;padding:18px 4%;display:flex;align-items:center;justify-content:space-between;gap:15px;flex-wrap:wrap}header a{color:white}header .brand{display:flex;align-items:center;gap:12px;font-weight:800;font-size:19px;letter-spacing:1px}header img{width:42px;height:42px;object-fit:contain;background:white;border-radius:9px;padding:3px}nav{background:white;padding:13px 4%;display:flex;gap:24px;flex-wrap:wrap;border-bottom:1px solid #d5e1d9}a{color:#205e4a;font-weight:650;text-decoration:none}a:hover{text-decoration:underline}main{max-width:1400px;margin:auto;padding:26px 4% 50px}h1{font-size:30px;margin:0 0 8px}h2{font-size:19px}p{line-height:1.5}.muted{color:#526b60}.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:22px 0}.stat,.panel{background:white;border:1px solid #d6e2d9;border-radius:12px;padding:18px}.stat b{display:block;font-size:27px;margin-top:4px}.panel{margin:16px 0}.filters{display:flex;align-items:end;gap:10px;flex-wrap:wrap;margin:18px 0}label{display:flex;flex-direction:column;gap:5px;font-weight:600}input,select,textarea,button{font:inherit;border:1px solid #bfcfc4;border-radius:7px;padding:10px;background:white;color:#173c33}button{background:#205e4a;color:white;cursor:pointer;border-color:#205e4a;font-weight:650}input[type=number]{width:120px}textarea{width:100%;min-height:85px;resize:vertical}.table-wrap{overflow:auto;background:white;border:1px solid #d6e2d9;border-radius:12px}table{width:100%;border-collapse:collapse;text-align:left;min-width:650px}th,td{padding:12px 14px;border-bottom:1px solid #e1e9e3;vertical-align:top;overflow-wrap:anywhere}th{background:#f5f8f5;font-size:12px;text-transform:uppercase;letter-spacing:.5px}tr:last-child td{border-bottom:0}.tag{display:inline-block;background:#e2eee6;padding:5px 9px;border-radius:99px;font-size:12px;font-weight:650}.cols{display:grid;grid-template-columns:1fr 1fr;gap:18px}.kv{display:grid;grid-template-columns:minmax(100px,1fr) 2fr;gap:8px;margin:7px 0}.kv span{overflow-wrap:anywhere;white-space:pre-wrap}.small{font-size:12px}.pagination{display:flex;gap:20px;margin-top:20px}.note{white-space:pre-wrap;overflow-wrap:anywhere}.danger{color:#8e352b}.priceform{display:flex;gap:7px;align-items:center;flex-wrap:wrap}@media(max-width:700px){.cols{grid-template-columns:1fr}main{padding:20px 12px}header,nav{padding:14px 12px}}';
function page(who,title,body){return respond('<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' · Alsama CRM</title><style>'+css+'</style></head><body><header><div class="brand"><img src="https://alsamatourscr.com/img/tortuga.png" alt=""> ALSAMA · CRM</div><div>'+esc(who.email)+' · <a href="/cdn-cgi/access/logout">Cerrar sesión</a></div></header><nav><a href="/">Solicitudes</a><a href="/prices">Tarifas</a><a href="/customers">Clientes</a><a href="/audit">Historial de tarifas</a></nav><main><h1>'+esc(title)+'</h1>'+body+'</main></body></html>')}
const kv=(k,v)=>'<div class="kv"><span class="muted">'+esc(k)+'</span><span>'+esc(v??'—')+'</span></div>';
const channel=r=>r.reference.startsWith('WEB-')?'Web':'SUNMI';
const jsonArray=v=>{const x=obj(v);return Array.isArray(x)?x:[]};
const paginate=(path,params,n,rows)=>'<div class="pagination">'+(n>0?'<a href="'+esc(url(path,{...params,page:n-1}))+'">← Anterior</a>':'')+(rows>25?'<a href="'+esc(url(path,{...params,page:n+1}))+'">Siguiente →</a>':'')+'</div>';
async function list(req,env,who){
 const u=new URL(req.url),q=text(u.searchParams.get('q'),100),st=text(u.searchParams.get('status'),24),ch=text(u.searchParams.get('channel'),10),n=Math.min(10000,Math.max(0,parseInt(u.searchParams.get('page')||'0',10)||0));
 let where=['1=1'],args=[];if(q){where.push("(instr(lower(reference),lower(?))>0 OR instr(lower(full_name),lower(?))>0 OR instr(lower(email),lower(?))>0 OR instr(phone,?)>0)");args.push(q,q,q,q)}if(statuses[st]){where.push('status=?');args.push(st)}if(['web','kiosk'].includes(ch)){where.push(ch==='web'?"reference LIKE 'WEB-%'":"reference LIKE 'KIOSK-%'")}
 const [r,s]=await Promise.all([env.ORDERS.prepare('SELECT reference,created_at,status,full_name,email,phone,notification_status,estimate_json FROM reservations WHERE '+where.join(' AND ')+' ORDER BY created_at DESC,reference DESC LIMIT 26 OFFSET ?').bind(...args,n*25).all(),env.ORDERS.prepare('SELECT status,COUNT(*) n FROM reservations GROUP BY status').all()]);
 const counts=Object.fromEntries(s.results.map(x=>[x.status,x.n]));const stats='<div class="stats"><div class="stat">Total<b>'+s.results.reduce((t,x)=>t+x.n,0)+'</b></div>'+['pending','contacted','quoted','confirmed','completed','cancelled'].map(k=>'<div class="stat">'+statuses[k]+'<b>'+(counts[k]||0)+'</b></div>').join('')+'</div>';
 const rows=r.results.slice(0,25).map(x=>'<tr><td><a href="'+esc(url('/order',{ref:x.reference}))+'">'+esc(x.reference)+'</a><div class="small muted">'+date(x.created_at)+'</div></td><td>'+esc(x.full_name)+'<div class="small">'+esc(x.email)+'</div></td><td>'+channel(x)+'</td><td><span class="tag">'+esc(status(x.status))+'</span></td><td>'+esc(obj(x.estimate_json)?.total||'Por confirmar')+'</td><td>'+esc(x.notification_status)+'</td></tr>').join('');
 return page(who,'Solicitudes y reservas','<p class="muted">Bandeja unificada de solicitudes del sitio web y el kiosco.</p>'+stats+'<form class="filters" method="get"><label>Buscar<input name="q" value="'+esc(q)+'" placeholder="Nombre, referencia, correo"></label><label>Estado<select name="status">'+options({'':'Todos',...statuses},st)+'</select></label><label>Canal<select name="channel">'+options({'':'Todos',web:'Web',kiosk:'SUNMI'},ch)+'</select></label><button>Filtrar</button></form><div class="table-wrap"><table><thead><tr><th>Referencia</th><th>Cliente</th><th>Canal</th><th>Estado</th><th>Estimado USD</th><th>Correo</th></tr></thead><tbody>'+ (rows||'<tr><td colspan="6">No hay solicitudes.</td></tr>')+'</tbody></table></div>'+paginate('/',{q,status:st,channel:ch},n,r.results.length));
}
async function detail(req,env,who){
 const ref=text(new URL(req.url).searchParams.get('ref'),40);if(!/^(WEB|KIOSK)-[A-F0-9-]{12}$/.test(ref))return respond('Referencia inválida',400);
 const r=await env.ORDERS.prepare('SELECT reference,created_at,status,language,full_name,email,phone,whatsapp,reception_assisted,receptionist_name,national_discount_requested,items_json,estimate_json,notification_status,crm_version,message FROM reservations WHERE reference=?').bind(ref).first();if(!r)return respond('No encontrada',404);
 const [a,m]=await Promise.all([env.ORDERS.prepare('SELECT actor,old_status,new_status,note,created_at FROM crm_order_audit WHERE reference=? ORDER BY id DESC LIMIT 100').bind(ref).all(),env.ORDERS.prepare('SELECT audience,status,attempts,last_error,created_at FROM reservation_email_outbox WHERE reference=? ORDER BY audience').bind(ref).all()]);
 const items=jsonArray(r.items_json),estimate=obj(r.estimate_json)||{};
 const services=items.map((i,j)=>'<div class="panel"><h2>'+esc(j+1)+'. '+esc(i.service)+'</h2>'+[['Categoría',i.category],['Fecha',i.date],['Hasta',i.end],['Hora',i.time],['Adultos',i.adults],['Niños',i.children],['Cantidad',i.quantity],['Recogida',i.pickup],['Destino',i.dropoff],['Habitación',i.room],['Cobertura',i.coverage],['Notas de cliente',i.note],['Estimado USD',money(i.estimated_usd)]].filter(x=>x[1]!==undefined&&x[1]!==null&&x[1]!=='').map(([k,v])=>kv(k,v)).join('')+'</div>').join('');
 const details='<div class="cols"><div class="panel"><h2>Cliente</h2>'+kv('Nombre',r.full_name)+kv('Correo',r.email)+kv('Teléfono',r.phone)+kv('WhatsApp',r.whatsapp?'Sí':'No')+kv('Idioma',r.language)+kv('Canal',channel(r))+kv('Recepcionista',r.reception_assisted?r.receptionist_name:'No aplica')+kv('Descuento nacional',r.national_discount_requested?'Solicitado · no verificado':'No')+kv('Fecha de registro',r.created_at+' UTC')+'</div><div class="panel"><h2>Estimación de reserva</h2>'+kv('Subtotal',estimate.subtotal)+kv('Descuento',estimate.discount)+kv('Impuestos y plataforma',estimate.fees)+kv('Total estimado',estimate.total)+kv('Tarifas pendientes',estimate.pending?'Sí':'No')+'<p class="muted">No es un pago ni una reserva confirmada. Verificar precios y disponibilidad.</p><h2>Correos Resend</h2>'+kv('Estado general',r.notification_status)+m.results.map(x=>kv(x.audience==='staff'?'Alsama':'Cliente',x.status+' · intentos '+x.attempts+(x.last_error?' · '+x.last_error:''))).join('')+'</div></div>';
 const form='<form class="panel" method="post" action="/order/update">'+hidden('csrf',who.csrf)+hidden('ref',ref)+hidden('version',r.crm_version)+'<h2>Seguimiento</h2><label>Estado<select name="status">'+options(statuses,r.status)+'</select></label><p><label>Nota interna<textarea name="note" maxlength="2000" placeholder="Contacto, cotización, seguimiento…"></textarea></label></p><button>Guardar seguimiento</button><p class="small muted">El cambio queda auditado. No envía un correo ni realiza un cobro.</p></form>';
 const audit='<div class="panel"><h2>Historial interno</h2>'+(a.results.map(x=>'<p class="note"><b>'+esc(status(x.old_status))+' → '+esc(status(x.new_status))+'</b> · '+date(x.created_at)+'<br><span class="muted">'+esc(x.actor)+'</span><br>'+esc(x.note)+'</p>').join('')||'<p class="muted">Sin cambios registrados.</p>')+'</div>';
 return page(who,ref,'<a href="/">← Solicitudes</a> · <span class="tag">'+esc(status(r.status))+'</span>'+details+(r.message?'<div class="panel"><h2>Consulta</h2><p class="note">'+esc(r.message)+'</p></div>':'')+form+'<h2>Servicios solicitados</h2>'+services+audit);
}
async function prices(req,env,who){
 const u=new URL(req.url),q=text(u.searchParams.get('q'),100),cat=text(u.searchParams.get('category'),20),n=Math.min(10000,Math.max(0,parseInt(u.searchParams.get('page')||'0',10)||0));
 const where=[],args=[];if(cats[cat]){where.push('category=?');args.push(cat)}if(q){where.push('(instr(lower(service_key),lower(?))>0 OR instr(lower(variant),lower(?))>0)');args.push(q,q)}
 const r=await env.PRICES.prepare('SELECT category,service_key,variant,amount_cents,crm_version,updated_at FROM service_prices'+(where.length?' WHERE '+where.join(' AND '):'')+' ORDER BY category,service_key,variant LIMIT 26 OFFSET ?').bind(...args,n*25).all();
 const rows=r.results.slice(0,25).map(x=>'<tr><td>'+esc(cats[x.category]||x.category)+'</td><td>'+esc(x.service_key)+'</td><td>'+esc(x.variant)+'</td><td>'+esc(cents(x.amount_cents))+'</td><td><form class="priceform" method="post" action="/price/update">'+hidden('csrf',who.csrf)+hidden('category',x.category)+hidden('key',x.service_key)+hidden('variant',x.variant)+hidden('version',x.crm_version)+hidden('q',q)+hidden('filter',cat)+hidden('page',n)+'<input aria-label="Precio base USD" name="usd" type="number" min="0" max="1000000" step=".01" '+(!['hotel','private'].includes(x.category)?'required ':'')+'value="'+esc(x.amount_cents===null?'':(x.amount_cents/100).toFixed(2))+'" placeholder="Cotizar"><button>Guardar</button></form></td></tr>').join('');
 return page(who,'Tarifas','<p class="muted">Precios base en USD. No incluyen el 15,5 %. Una tarifa vacía solo se permite para hoteles o transporte privado.</p><form class="filters"><label>Buscar<input name="q" value="'+esc(q)+'" placeholder="Servicio o variante"></label><label>Categoría<select name="category">'+options({'':'Todas',...cats},cat)+'</select></label><button>Filtrar</button></form><div class="table-wrap"><table><thead><tr><th>Categoría</th><th>Servicio</th><th>Variante</th><th>Actual</th><th>Nuevo precio USD</th></tr></thead><tbody>'+ (rows||'<tr><td colspan="5">Sin resultados.</td></tr>')+'</tbody></table></div>'+paginate('/prices',{q,category:cat},n,r.results.length));
}
async function customers(req,env,who){
 const q=text(new URL(req.url).searchParams.get('q'),100);
 const r=await env.ORDERS.prepare("SELECT lower(email) email, COUNT(*) n, MAX(created_at) last_seen FROM reservations WHERE instr(lower(email),lower(?))>0 OR instr(lower(full_name),lower(?))>0 GROUP BY lower(email) ORDER BY last_seen DESC LIMIT 100").bind(q,q).all();
 return page(who,'Clientes','<p class="muted">Contactos agrupados por correo a partir de las solicitudes recibidas. Hasta 100 resultados.</p><form class="filters"><label>Buscar<input name="q" value="'+esc(q)+'"></label><button>Buscar</button></form><div class="table-wrap"><table><thead><tr><th>Correo</th><th>Solicitudes</th><th>Última solicitud</th></tr></thead><tbody>'+r.results.map(x=>'<tr><td><a href="'+esc(url('/',{q:x.email}))+'">'+esc(x.email)+'</a></td><td>'+x.n+'</td><td>'+date(x.last_seen)+'</td></tr>').join('')+'</tbody></table></div>');
}
async function audit(env,who){
 const r=await env.PRICES.prepare('SELECT category,service_key,variant,actor,old_cents,new_cents,created_at FROM crm_price_audit ORDER BY id DESC LIMIT 100').all();
 return page(who,'Historial de tarifas','<p class="muted">Últimos 100 cambios realizados desde el CRM.</p><div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Servicio</th><th>Antes</th><th>Después</th><th>Administrador</th></tr></thead><tbody>'+r.results.map(x=>'<tr><td>'+date(x.created_at)+'</td><td>'+esc(x.category+' / '+x.service_key+' / '+x.variant)+'</td><td>'+esc(cents(x.old_cents))+'</td><td>'+esc(cents(x.new_cents))+'</td><td>'+esc(x.actor)+'</td></tr>').join('')+'</tbody></table></div>');
}
async function readForm(req){
 if(req.headers.get('Origin')!==HOST||!req.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded'))return null;
 const r=req.body?.getReader();if(!r)return null;
 let s='',len=0;const d=new TextDecoder();for(;;){const {done,value}=await r.read();if(done)break;len+=value.length;if(len>12000){await r.cancel();return null}s+=d.decode(value,{stream:true})}s+=d.decode();return new URLSearchParams(s);
}
async function mutate(req,env,who,path){
 const p=await readForm(req);if(!p||p.get('csrf')!==who.csrf)return deny();
 const raw=p.get('version');if(!/^\d{1,10}$/.test(raw||''))return respond('Versión inválida',400);const version=Number(raw);
 if(path==='/order/update'){
  const ref=text(p.get('ref'),40),st=p.get('status'),note=text(p.get('note'),2000);
  if(!/^(WEB|KIOSK)-[A-F0-9-]{12}$/.test(ref)||!Object.hasOwn(statuses,st))return respond('Datos inválidos',400);
  const r=await env.ORDERS.prepare('UPDATE reservations SET status=?,crm_note=?,crm_actor=?,crm_version=crm_version+1 WHERE reference=? AND crm_version=?').bind(st,note,who.email,ref,version).run();
  if(r.meta.changes!==1)return respond('La solicitud cambió. Regrese y actualice antes de editar.',409);
  return redirect(url('/order',{ref}));
 }
 if(path==='/price/update'){
  const category=p.get('category'),service=text(p.get('key'),300),variant=text(p.get('variant'),100),usd=p.get('usd');
  if(!Object.hasOwn(cats,category)||!service||!variant||usd===null)return respond('Datos inválidos',400);
  let amount=null;if(usd===''){if(!['hotel','private'].includes(category))return respond('Precio requerido',400)}else{if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(usd)||Number(usd)>1000000)return respond('Precio inválido',400);amount=Math.round(Number(usd)*100)}
  const r=await env.PRICES.prepare('UPDATE service_prices SET amount_cents=?,crm_actor=?,crm_version=crm_version+1 WHERE category=? AND service_key=? AND variant=? AND crm_version=?').bind(amount,who.email,category,service,variant,version).run();
  if(r.meta.changes!==1)return respond('La tarifa cambió. Regrese y actualice antes de editar.',409);
  return redirect(url('/prices',{q:text(p.get('q'),100),category:text(p.get('filter'),20),page:text(p.get('page'),10)}));
 }
 return respond('No encontrado',404);
}
export default {async fetch(req,env){
 if(new URL(req.url).origin!==HOST)return deny();
 const who=await identity(req,env);if(!who)return deny();
 const path=new URL(req.url).pathname;
 try{
  if(req.method==='GET'){if(path==='/')return await list(req,env,who);if(path==='/order')return await detail(req,env,who);if(path==='/prices')return await prices(req,env,who);if(path==='/customers')return await customers(req,env,who);if(path==='/audit')return await audit(env,who)}
  if(req.method==='POST')return await mutate(req,env,who,path);
  return respond('No encontrado',404);
 }catch{return respond('Error interno. Intente de nuevo.',500)}
}};