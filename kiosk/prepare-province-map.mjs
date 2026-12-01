import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
const url='https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/8ce2700661a28ee944350e2b329bbabb58d2ff83/releaseData/gbOpen/CRI/ADM1/geoBoundaries-CRI-ADM1_simplified.geojson';
const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
if(!response.ok)throw Error('Province map download failed: '+response.status);
const bytes=Buffer.from(await response.arrayBuffer());
if(createHash('sha256').update(bytes).digest('hex')!=='1783b0d18e41b312fd32bf8df279a7103f5c3a6d0465952838782fb75eb9bcd4')throw Error('Unexpected province map hash');
const data=JSON.parse(bytes.toString('utf8'));
const names=['San José','Alajuela','Cartago','Heredia','Guanacaste','Puntarenas','Limón'];
const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const provinces=data.features.map(f=>{
 const label=names.find(n=>norm(f.properties.shapeName)===norm(n));
 const coords=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
 return {name:label,rings:coords.map(p=>p[0]).filter(p=>p.length>3&&p.some(([x,y])=>x>=-86&&x<=-82&&y>=8&&y<=11.5)).map(p=>p.map(c=>c.slice(0,2).map(x=>+x.toFixed(4))))};
});
if(provinces.length!==7||new Set(provinces.map(p=>p.name)).size!==7||provinces.some(p=>!p.name||!p.rings.length))throw Error('Invalid province data');
await writeFile(new URL('./provinces.generated.json',import.meta.url),JSON.stringify(provinces));
console.log('Prepared 7 provinces for offline use (geoBoundaries gbOpen, CC BY 4.0).');