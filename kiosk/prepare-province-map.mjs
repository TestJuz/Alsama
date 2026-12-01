import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
const url='https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/8ce2700661a28ee944350e2b329bbabb58d2ff83/releaseData/gbOpen/CRI/ADM1/geoBoundaries-CRI-ADM1_simplified.geojson';
const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
if(!response.ok)throw Error('Province map download failed: '+response.status);
const bytes=Buffer.from(await response.arrayBuffer());
if(createHash('sha256').update(bytes).digest('hex')!=='1783b0d18e41b312fd32bf8df279a7103f5c3a6d0465952838782fb75eb9bcd4')throw Error('Unexpected province map hash');
const data=JSON.parse(bytes.toString('utf8'));
const anchors={'San José':[-84.0907,9.9281],Alajuela:[-84.2116,10.0163],Cartago:[-83.9194,9.8644],Heredia:[-84.1165,9.9986],Guanacaste:[-85.4377,10.6346],Puntarenas:[-84.838,9.9778],'Limón':[-83.0339,9.9907]};
const names=Object.keys(anchors);
const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function contains(ring,[x,y]){
 let inside=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [xi,yi]=ring[i],[xj,yj]=ring[j];
  if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
 }
 return inside;
}
const grouped=new Map(names.map(n=>[n,[]]));
for(const f of data.features||[]){
 const g=f.geometry;
 const polygons=g?.type==='Polygon'?[g.coordinates]:g?.type==='MultiPolygon'?g.coordinates:[];
 const rings=polygons.map(p=>p[0]).filter(p=>Array.isArray(p)&&p.length>3&&p.some(([x,y])=>x>=-86&&x<=-82&&y>=8&&y<=11.5));
 const properties=f.properties||{};
 const values=[properties.shapeName,properties.NAME_1,properties.name,properties.NAME,properties.shapeISO].map(norm);
 const matches=names.filter(n=>values.some(v=>(' '+v+' ').includes(' '+norm(n)+' ')));
 const spatial=names.filter(n=>rings.some(r=>contains(r,anchors[n])));
 const iso={'cr sj':'San José','cr a':'Alajuela','cr c':'Cartago','cr h':'Heredia','cr g':'Guanacaste','cr p':'Puntarenas','cr l':'Limón'};
 const label=matches.length===1?matches[0]:values.map(v=>iso[v]).find(Boolean)||(spatial.length===1?spatial[0]:null);
 console.log('Province feature:',JSON.stringify({name:properties.shapeName,iso:properties.shapeISO,geometry:g?.type,rings:rings.length,matched:label,spatial}));
 if(!rings.length)continue;
 if(!label)throw Error('Unable to identify province: '+JSON.stringify(properties));
 grouped.get(label).push(...rings.map(p=>p.map(c=>c.slice(0,2).map(x=>+x.toFixed(4)))));
}
const provinces=names.map(name=>({name,rings:grouped.get(name)}));
const missing=provinces.filter(p=>!p.rings.length).map(p=>p.name);
if(missing.length)throw Error('Missing provinces: '+missing.join(', '));
await writeFile(new URL('./provinces.generated.json',import.meta.url),JSON.stringify(provinces));
console.log('Prepared 7 provinces for offline use (geoBoundaries gbOpen, CC BY 4.0).');
