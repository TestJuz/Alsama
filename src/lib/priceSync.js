import { tourOrigins, sanJoseFeaturedTours, jacoFeaturedTours, getAllTours } from './site';
import { shuttleRoutes } from './shuttles';
import { privateTransportRoutes, getPrivateTransportPrice } from './privateTransportRates';
import { hotelZones } from './hotels';
import { rentACarRates, getRentalRateBreakdown } from './rentacarRates';
import { limitedPromotions } from './promotions';

export const PRICE_API='https://alsama-service-prices.alsama-digital-id.workers.dev/prices';
const key=(category,service,variant)=>JSON.stringify([category,service,variant]);
let loaded=false;
let loading=true;
export const isPriceLoading=()=>loading;
export const hasLivePrices=()=>loaded;

// Build an explicit mapping for every price-bearing field. The built-in values
// remain a labeled emergency fallback; a complete validated snapshot replaces them.
function targets(){
 const entries=[];
 const add=(category,service,variant,obj,field,nullable=false)=>entries.push({key:key(category,service,variant),obj,field,nullable});
 for(const origin of tourOrigins)for(const tour of origin.tours)add('tour',origin.value+'|'+tour.title,'per_person',tour,'price');
 for(const [origin,tours] of [['san-jose',sanJoseFeaturedTours],['jaco',jacoFeaturedTours]])for(const tour of tours)add('tour',origin+'|'+tour.title,'per_person',tour,'price');
 for(const route of shuttleRoutes)add('shuttle',route.id,'per_person',route,'price');
 for(const route of privateTransportRoutes)for(const variant of (route.base==='JACO'?['pax_1_5','pax_extra']:['pax_1_5','pax_6_mas']))add('private',route.base+'|'+route.lugar,variant,route,variant,true);
 for(const zone of hotelZones)for(const hotel of zone.hotels)for(const room of hotel.habitaciones)for(const variant of ['alta','verde'])add('hotel',zone.id+'|'+hotel.hotel+'|'+room.tipo,variant,room,variant,true);
 for(const [period,list] of Object.entries(rentACarRates))for(const rate of list)for(const variant of ['seguro_basico','full_cover'])add('car',rate.categoria+'|'+(rate.transmision??''),period+'|'+variant,rate,variant);
 for(const promotion of limitedPromotions)for(const pack of promotion.packages)for(const rate of pack.prices)add('promotion',promotion.id+'|'+pack.id,rate.room,rate,'price');
 return entries;
}
export function applyPriceSnapshot(data){
 if(data?.schema!==1||data.currency!=='USD'||!Array.isArray(data.prices)||data.prices.length>10000)throw Error('Invalid price schema');
 const map=new Map();
 for(const row of data.prices){
  if(!row||typeof row.category!=='string'||typeof row.service_key!=='string'||typeof row.variant!=='string')throw Error('Invalid price row');
  const k=key(row.category,row.service_key,row.variant),n=row.amount_cents;
  if(map.has(k)||!(n===null||(Number.isSafeInteger(n)&&n>=0&&n<=100000000)))throw Error('Invalid price amount');
  map.set(k,n);
 }
 const entries=targets();
 // Never mix partially loaded current and old rates.
 for(const t of entries)if(!map.has(t.key)||(!t.nullable&&map.get(t.key)===null))throw Error('Missing or unsupported rate '+t.key);
 for(const t of entries){const n=map.get(t.key);t.obj[t.field]=n===null?null:n/100;}
 loaded=true;
 return true;
}
export async function loadCatalogPrices(){
 try{
  const res=await fetch(PRICE_API,{method:'GET',cache:'no-store',signal:AbortSignal.timeout(6000),redirect:'error',credentials:'omit'});
  if(!res.ok)throw Error('HTTP '+res.status);
  return applyPriceSnapshot(await res.json());
 }catch(err){console.warn('Alsama live prices unavailable:',err?.message);return false;}finally{loading=false;if(typeof window!=='undefined')window.dispatchEvent(new Event('alsama:prices'));}
}
export function priceStatusMessage(lang){
 return ({en:'Live prices unavailable. Displayed prices are estimates and must be confirmed by our agents.',es:'Tarifas en línea no disponibles. Los precios mostrados son estimados y deben confirmarse con nuestros agentes.',fr:'Tarifs en ligne indisponibles. Les prix affichés sont estimatifs et doivent être confirmés par nos agents.'})[lang]||'Live prices unavailable. Displayed prices are estimates.';
}
// Reprice a saved website cart once per page load against the same snapshot.
// Unknown/retired services become quote requests instead of silently retaining a stale amount.
export function repriceStoredItem(item){
 const d={...item.details},result={...item,details:d};let price;
 const finite=v=>typeof v==='number'&&Number.isFinite(v);
 const count=Math.max(1,Number(d.adults)||1)+Math.max(0,Number(d.children)||0);
 if(String(item.id).startsWith('promotion-'))return result;
 if(item.type==='Tour'){
  const t=getAllTours().find(t=>t.slug===d.slug&&(!d.origin||t.origin===d.origin));
  if(t){d.basePrice=t.price;price=t.price*count;}
 }else if(item.type==='Shuttle'){
  const r=shuttleRoutes.find(r=>r.id===d.routeId);if(r)price=r.price;
 }else if(item.type==='Private transport'){
  const r=privateTransportRoutes.find(r=>r.id===d.routeId);
  if(r){d.rates={pax_1_5:r.pax_1_5,pax_6_mas:r.pax_6_mas,pax_extra:r.pax_extra};price=getPrivateTransportPrice(r,d.passengers);}
 }else if(item.type==='Hotel'){
  const z=hotelZones.find(z=>z.name===d.zone||z.id===d.zone),h=z?.hotels.find(h=>h.hotel===item.title),r=h?.habitaciones.find(r=>r.tipo===d.roomType);
  if(h&&r){d.rooms=h.habitaciones;d.nightlyRate=r.alta??r.verde;const nights=Number(d.nights);if(finite(d.nightlyRate)&&Number.isFinite(nights)&&nights>0)price=d.nightlyRate*nights;}
 }else if(item.type==='Rent a car'){
  const r=rentACarRates[d.period]?.find(r=>r.categoria===d.category&&r.transmision===d.transmissionCode);
  const days=Number(d.rentalDays);
  if(r&&['seguro_basico','full_cover'].includes(d.coverage)&&Number.isFinite(days)&&days>0){d.rates={seguro_basico:r.seguro_basico,full_cover:r.full_cover};d.pricingBreakdown=getRentalRateBreakdown(d.category,d.transmissionCode,d.coverage,days);price=d.pricingBreakdown.total;}
 }else return result;
 result.price=finite(price)?price:undefined;
 // Remove standalone old price metadata so email summaries cannot contradict the new amount.
 result.meta=Array.isArray(item.meta)?item.meta.filter(m=>typeof m!=='string'||!/^\s*\$[\d,.]+\s*$/.test(m)):[];
 return result;
}

export function priceLoadingMessage(lang){return ({en:'Updating live rates. Displayed prices are estimates until the update finishes.',es:'Actualizando tarifas. Los precios mostrados son estimados hasta finalizar la actualización.',fr:'Actualisation des tarifs. Les prix affichés restent estimatifs pendant la mise à jour.'})[lang]||'Updating live rates. Displayed prices are estimates.';}
