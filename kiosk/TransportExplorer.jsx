import React,{useState,useMemo} from 'react';
import {shuttleRoutes} from '../src/lib/shuttles';
import provinces from './provinces.generated.json';
import {ui,tr} from './copy';
import {defaultDetails,minDate,validDetails} from './catalog';
const provinceNames=['San José','Alajuela','Cartago','Heredia','Guanacaste','Puntarenas','Limón'];
const stopProvince={'San Jose':'San José','SJO Airport':'Alajuela','San Ramon':'Alajuela','La Fortuna':'Alajuela','Arenal':'Alajuela','Arenal / La Fortuna':'Alajuela','Atenas':'Alajuela','Tarcoles':'Puntarenas','Jaco':'Puntarenas','Quepos':'Puntarenas','Manuel Antonio':'Puntarenas','Santa Elena':'Puntarenas','Monteverde':'Puntarenas','Puntarenas':'Puntarenas','Santa Teresa':'Puntarenas','Mal Pais':'Puntarenas','Montezuma':'Puntarenas','Tambor':'Puntarenas','Santo Domingo':'Heredia','Guapiles':'Limón','Siquirres':'Limón','Limon':'Limón','Cahuita':'Limón','Puerto Viejo':'Limón','Punta Uva':'Limón','Manzanillo':'Limón'};
const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const canonical=n=>n==='Arenal / La Fortuna'?'La Fortuna':n;
const displayNames={'San Jose':'San José','San Ramon':'San Ramón','SJO Airport':'SJO Airport','Tarcoles':'Tárcoles','Jaco':'Jacó','Guapiles':'Guápiles','Limon':'Limón','Mal Pais':'Mal País'};
const nameOf=n=>displayNames[n]||n;
const project=(lng,lat)=>[(lng+86)*155+14,(11.3-lat)*155+10];
const routeByStop=new Map();
for(const route of shuttleRoutes)for(const s of route.stops){const id=canonical(s.name);if(!routeByStop.has(id))routeByStop.set(id,{...s,name:id,province:stopProvince[s.name],routes:[]});const entry=routeByStop.get(id);if(!entry.routes.includes(route.id))entry.routes.push(route.id)}
const stops=[...routeByStop.values()].sort((a,b)=>nameOf(a.name).localeCompare(nameOf(b.name)));
const aliases={'La Fortuna':'Arenal / La Fortuna','SJO Airport':'Juan Santamaría Aeropuerto Airport San Jose','Manuel Antonio':'Manuel Antonio Quepos'};
const cents=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);
const pLabels={'San José':[-84.02,9.58],Alajuela:[-84.49,10.55],Cartago:[-83.65,9.77],Heredia:[-84.00,10.50],Guanacaste:[-85.35,10.65],Puntarenas:[-84.15,9.05],'Limón':[-83.25,10.27]};
function MapPanel({selected,visible,onProvince,onStop,active,t}){
 const keys=new Set(visible.map(s=>s.name));
 return <div className="shuttle-map"><svg viewBox="0 0 565 530" role="group" aria-label={t('mapTitle')}>
 <rect width="565" height="530" rx="18" fill="#e7f0ef"/>
 <text x="40" y="310" fill="#73958e" fontSize="14" transform="rotate(-22 40 310)">{t('pacific')}</text><text x="416" y="70" fill="#73958e" fontSize="14">{t('caribbean')}</text>
 {provinces.map(p=><path key={p.name} role="button" tabIndex="0" aria-label={p.name} aria-pressed={selected===p.name} onClick={()=>onProvince(p.name)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onProvince(p.name)}}} className={'province-shape '+(selected===p.name?'active':'')} d={p.rings.map(r=>r.map(([lng,lat],i)=>(i?'L':'M')+project(lng,lat).join(',')).join(' ')+'Z').join(' ')} />)}
 {provinceNames.map(n=>{const [x,y]=project(...pLabels[n]);return <text key={n} x={x} y={y} textAnchor="middle" className="province-label" pointerEvents="none">{n}</text>})}
 {stops.map(s=>{if(!keys.has(s.name))return null;const [x,y]=project(s.lng,s.lat);return <g key={s.name} role="button" tabIndex="0" aria-label={nameOf(s.name)} aria-pressed={active===s.name} onClick={()=>onStop(s)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onStop(s)}}} className="stop-pin"><circle cx={x} cy={y} r="14" fill="transparent"/><circle cx={x} cy={y} r={active===s.name?8:5} fill={active===s.name?'#b58126':'#205e4a'} stroke="white" strokeWidth="2"/><title>{nameOf(s.name)}</title></g>})}
 </svg><div className="map-legend"><span className="legend-dot"/>{t('coveredStop')} <small>geoBoundaries · CC BY 4.0</small></div></div>
}
export function TransportExplorer({lang,items,onOpen,onQuote}){
 const t=k=>ui(k,lang),tx=v=>tr(v,lang);
 const [province,setProvince]=useState(''),[search,setSearch]=useState(''),[active,setActive]=useState('');
 const filtered=useMemo(()=>stops.filter(s=>(!province||s.province===province)&&(!search||norm(nameOf(s.name)+' '+(aliases[s.name]||'')).includes(norm(search)))),[province,search]);
 const chosen=filtered.find(s=>s.name===active);
 const routes=chosen?shuttleRoutes.filter(r=>chosen.routes.includes(r.id)):[];
 function changeProvince(p){setProvince(old=>old===p?'':p);setSearch('');setActive('')}
 function chooseStop(s){setActive(s.name)}
 return <section className="transport-page"><div className="transport-head"><div><p className="eyebrow">COSTA RICA / SHUTTLE</p><h1>{t('shuttleTitle')}</h1><p>{t('shuttleIntro')}</p></div><button className="primary quote-cta" onClick={()=>onQuote('shuttles',chosen?nameOf(chosen.name):search.trim())}>{t('requestQuote')}</button></div>
 <div className="transport-grid"><div><MapPanel t={t} selected={province} visible={filtered} active={active} onProvince={changeProvince} onStop={chooseStop}/><div className="province-buttons"><button aria-pressed={!province} className={!province?'chosen':''} onClick={()=>{setProvince('');setSearch('');setActive('')}}>{t('allProvinces')}</button>{provinceNames.map(p=><button key={p} className={province===p?'chosen':''} aria-pressed={province===p} onClick={()=>changeProvince(p)}>{p}</button>)}</div></div><div className="panel transport-list"><label className="destination-search">{t('findDestination')}<input value={search} onChange={e=>{setSearch(e.target.value);setProvince('');setActive('')}} placeholder={t('destinationExample')} /></label><div className="sectionHead"><h2>{province||t('destinations')}</h2><b>{filtered.length}</b></div><div className="destinations">{filtered.map(s=><button key={s.name} className={active===s.name?'chosen':''} aria-pressed={active===s.name} onClick={()=>chooseStop(s)}><span>{nameOf(s.name)}</span><small>{s.province} · {s.routes.length} {t('routeCount')}</small></button>)}</div>{!filtered.length&&<p className="notice">{t('noCoveredStop')}</p>}{chosen&&<><h2 className="route-heading">{t('routesAt')} {nameOf(chosen.name)}</h2><div className="shuttle-routes">{routes.map(r=>{const item=items.find(x=>x.id==='shuttle-'+r.id);return <button key={r.id} onClick={()=>item&&onOpen(item,{dropoff:canonical(r.stops[0]?.name)===chosen.name?'':nameOf(chosen.name)})}><div><strong>{tx(r.service)}</strong><small>{t('schedule')}: {r.schedule}</small></div><b>{cents(r.price)}<small>{t('person')}</small></b></button>})}</div><p className="notice">{t('shuttleRateNote')}</p></>}<button className="primary big" onClick={()=>onQuote('shuttles',chosen?nameOf(chosen.name):search.trim())}>{t('requestQuote')}</button><p className="quote-note">{t('agentContact')}</p></div></div></section>
}
export function PrivateQuote({lang,item,onSubmit}){
 const t=k=>ui(k,lang);
 const [draft,setDraft]=useState(()=>defaultDetails(item));
 const [error,setError]=useState(false);
 const update=(k,v)=>setDraft(d=>({...d,[k]:v}));
 function submit(e){e.preventDefault();if(!validDetails(item,draft)){setError(true);return}onSubmit(item,draft)}
 return <section className="transport-page"><div className="transport-head"><div><p className="eyebrow">COSTA RICA / PRIVATE TRANSFER</p><h1>{t('privateTitle')}</h1><p>{t('privateIntro')}</p></div></div><div className="private-quote-layout"><form className="panel fields" onSubmit={submit}><label className="wide">{t('pickup')}<input required maxLength={120} value={draft.pickup} onChange={e=>update('pickup',e.target.value)} placeholder={t('pickupExample')}/></label><label className="wide">{t('dropoff')}<input required maxLength={120} value={draft.dropoff} onChange={e=>update('dropoff',e.target.value)} placeholder={t('destinationExample')}/></label><label>{t('date')}<input type="date" required min={minDate('private')} value={draft.date} onChange={e=>update('date',e.target.value)}/></label><label>{t('time')}<input type="time" required value={draft.time} onChange={e=>update('time',e.target.value)}/></label><label>{t('adults')}<input type="number" required min="1" max="99" value={draft.adults} onChange={e=>update('adults',e.target.value)}/></label><label>{t('children')}<input type="number" required min="0" max="99" value={draft.children} onChange={e=>update('children',e.target.value)}/></label><label className="wide">{t('note')}<textarea maxLength={500} value={draft.note} onChange={e=>update('note',e.target.value)}/></label>{error&&<p className="error wide">{t('invalid')}</p>}<button className="primary big wide" type="submit">{t('requestQuote')}</button></form><aside className="panel quote-explanation"><div className="quote-symbol">➜</div><h2>{t('privateTitle')}</h2><p>{t('agentContact')}</p><div className="quote-flow"><div>1 · {t('tripInfo')}</div><div>2 · {t('contact')}</div><div>3 · {t('agentQuote')}</div></div><p className="notice">{t('quoteOnly')}</p></aside></div></section>
}
