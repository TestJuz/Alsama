import { isPriceLoading } from "./priceSync";
const ENDPOINT='https://alsama-tour-reservations.alsama-digital-id.workers.dev/reservations';
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}/.test(v)?v.slice(0,10):'';
const categories={'Tour':'tours','Shuttle':'shuttles','Private transport':'private','Hotel':'hotels','Rent a car':'cars'};
export function buildWebRequest({items=[],name,email,phone,whatsapp,national='no',language='en',message=''}){
 if(items.length&&isPriceLoading())throw Error('PRICE_LOADING');
 const selected=items.map(i=>{
  const d=i.details||{},category=String(i.id).startsWith('promotion-')?'promotion':categories[i.type]||'inquiry',quantity=Math.max(1,Number(i.quantity)||1);
  const price=category!=='promotion'&&category!=='inquiry'&&typeof i.price==='number'&&Number.isFinite(i.price)&&i.price>=0?i.price*quantity:null;
  return {service:String(i.title||'Travel inquiry').slice(0,200),category,date:date(d.tourDate||d.departureDate||d.checkIn||d.startDateTime),end:date(d.checkOut||d.endDateTime),time:d.startDateTime?.slice(11,16)||d.departureTime||'',pickup:d.hotel||'',dropoff:d.deliveryLabel||'',room:d.roomType||'',coverage:d.coverage||'',adults:d.adults??d.passengers??(category==='shuttles'?quantity:0),children:d.children??0,quantity,note:[...(i.meta||[]),message].filter(Boolean).join(' | ').slice(0,1500),estimated_usd:price};
 });
 if(!selected.length)selected.push({service:'Travel inquiry',category:'inquiry',date:'',note:message.slice(0,1500),estimated_usd:null});
 const subtotal=selected.reduce((s,i)=>s+(i.estimated_usd??0),0),discount=national==='yes'?subtotal*.1:0,fees=(subtotal-discount)*.155;
 const hasPrice=selected.some(i=>i.estimated_usd!==null);
 const formatted=n=>hasPrice?money(n):'Price on request';
 return {language:language==='es'?'es':'en',full_name:name,email,phone,whatsapp_on_this_number:whatsapp,reception_assisted:'no',receptionist_name:'',costa_rican_national:national,subtotal:formatted(subtotal),national_discount_amount:formatted(discount),taxes_and_platform_15_5_percent:formatted(fees),estimated_total:formatted(subtotal-discount+fees),pending_prices:selected.some(i=>i.estimated_usd===null)?'Yes':'No',selected_items:selected.map(i=>JSON.stringify(i)).join('\n'),consent:'Yes'};
}
const hasPublicLink=v=>{
 if(typeof v!=='string')return false;
 const s=v.normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g,'').replace(/\[\s*\.\s*\]|\(\s*\.\s*\)/g,'.');
 return /https?\s*:|(?:^|[^a-z0-9])www\s*\.|drshare\s*\.\s*online|(?:[a-z0-9-]+\.)+[a-z]{2,63}(?=[/:?#])/i.test(s);
};
export function requestLinkError(language){
 return ({es:'Por seguridad, elimina los enlaces de tu solicitud. Escribe los lugares y detalles directamente.',fr:'Pour votre sécurité, retirez les liens de votre demande et indiquez directement les lieux et détails.',en:'For security, remove links from your request and enter locations and details directly.'})[language]||'For security, remove links from your request.';
}
export async function sendWebRequest(payload,ref){
 const items=payload.selected_items.split('\n').map(s=>JSON.parse(s));
 if([payload.full_name,payload.phone,payload.receptionist_name].some(hasPublicLink)||items.some(i=>['service','note','pickup','dropoff','room','coverage','variant','time','end'].some(k=>hasPublicLink(i[k]))))throw Error('LINK_NOT_ALLOWED');
 const fingerprint=JSON.stringify(payload);
 if(ref.current?.fingerprint!==fingerprint)ref.current={fingerprint,id:'WEB-'+crypto.randomUUID().slice(0,12).toUpperCase()};
 const response=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({...payload,request_reference:ref.current.id}),signal:AbortSignal.timeout(30000)});
 const result=await response.json();
 if(!response.ok||result.success!==true)throw Error(result.code||'Request failed');
 ref.current=null;return result;
}
