// World topology, shared by the portable map and teleportation shrines.
// Add new zones and their links here as the overworld expands. Coordinates are
// world-map positions, not individual zone-local scene coordinates.
export const WORLD_MAP_NODES=Object.freeze([
 {id:'lupen',label:'Lupen Sanctuary',x:645,y:250,kind:'town',shrine:true},
 {id:'forest',label:'Route I · Outskirts',x:465,y:250,kind:'forest'},
 {id:'lokinRoad',label:'Route II · Withered Woods',x:285,y:250,kind:'woods'},
 {id:'lokinTown',label:'Lokin Sanctuary',x:110,y:250,kind:'town',shrine:true},
 {id:'frost',label:'Frost Peak Mountains',x:645,y:65,kind:'blocked'},
 {id:'kingdom',label:'Lupen Kingdom',x:850,y:250,kind:'blocked'},
 {id:'verto',label:'Verto Pico',x:645,y:445,kind:'blocked'}
]);
export const WORLD_MAP_LINKS=Object.freeze([
 ['lupen','forest'],['forest','lokinRoad'],['lokinRoad','lokinTown'],
 ['lupen','frost',true],['lupen','kingdom',true],['lupen','verto',true]
]);
export function worldMapZone(inside){
 if(['forest','lokinRoad','lokinTown'].includes(inside))return inside;
 if(['chapel','chapelBasement','chapelBoss','halaChamber','chapelRest','shevaHouse','keyHouse'].includes(inside))return 'lokinTown';
 return 'lupen';
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function townArt(){return '<path d="M-24 15H24V-5L0-27-24-5Z" fill="#d5c195" stroke="#66543c" stroke-width="2"/><path d="M-29-5 0-32 29-5Z" fill="#805f49" stroke="#66543c" stroke-width="2"/><path d="M-7 15V1Q0-7 7 1V15" fill="#4b5145"/><path d="M-17-1h7v9h-7m27-9h7v9h-7" fill="#f8d77d"/>'}
function trees(dead){return dead?'<g fill="none" stroke="#635047" stroke-width="4" stroke-linecap="round"><path d="M-16 16V-21m0 14-10-9m10 13 9-12M7 16V-26M7-8l-10-8M7-14l12-10M24 16V-10l-7-8"/></g>':'<g stroke="#4a5941" stroke-width="1.5"><path d="M-23 16V-8M0 16V-16M23 16V-8" stroke="#816344" stroke-width="5"/><path d="M-38 5-23-24-8 5Z M-19 5 0-34 19 5Z M8 5 23-24 38 5Z" fill="#637a50"/></g>'}
export function mountWorldMap(dialog,{onTeleport,onClose}){
 const svg=dialog.querySelector('svg'),status=dialog.querySelector('[data-map-status]'),title=dialog.querySelector('h2');
 const dest=dialog.querySelector('[data-map-destinations]');
 function close(){if(dialog.open)dialog.close();}
 dialog.querySelector('[data-map-close]').onclick=close;
 dialog.addEventListener('close',()=>onClose?.());
 function open({inside,shrine=false,repaired=false,escort=false,story=true}={}){
 const current=worldMapZone(inside),here=WORLD_MAP_NODES.find(n=>n.id===current);
 title.textContent='World Map';
 const lines=WORLD_MAP_LINKS.map(([a,b,locked])=>{const p=WORLD_MAP_NODES.find(n=>n.id===a),q=WORLD_MAP_NODES.find(n=>n.id===b);const mx=(p.x+q.x)/2,my=(p.y+q.y)/2;return '<path d="M'+p.x+' '+p.y+'L'+q.x+' '+q.y+'" stroke="'+(locked?'#9e8060':'#a88754')+'" stroke-width="13" opacity=".45" fill="none"/><path d="M'+p.x+' '+p.y+'L'+q.x+' '+q.y+'" stroke="'+(locked?'#87694e':'#f1d8a0')+'" stroke-width="5" '+(locked?'stroke-dasharray="8 9"':'')+' stroke-linecap="round" fill="none"/>'+(locked?'<g transform="translate('+mx+' '+my+')" stroke="#9d473e" stroke-width="5" stroke-linecap="round"><path d="M-9-9 9 9M9-9-9 9"/></g>':'')}).join('');
 const marks=WORLD_MAP_NODES.map(n=>{const town=n.kind==='town',locked=n.kind==='blocked',active=n.id===current;const labelY=n.id==='verto'?39:42;return '<g transform="translate('+n.x+' '+n.y+')">'+(active?'<circle r="44" fill="#e7d08a" opacity=".35"/><circle r="38" fill="none" stroke="#a06b20" stroke-width="3" stroke-dasharray="5 4"/>':'')+(town?townArt():locked?'<circle r="18" fill="#b5a185" stroke="#8e7458" stroke-width="2"/><path d="M-6-2V-8a6 6 0 0 1 12 0v6M-9-2h18v15H-9Z" fill="#8d7560" stroke="#584735" stroke-width="2"/>':trees(n.kind==='woods'))+'<text y="'+labelY+'" text-anchor="middle" class="map-label">'+esc(n.label)+'</text>'+(locked?'<text y="'+(labelY+17)+'" text-anchor="middle" class="map-small">Blocked</text>':'')+(active?'<text y="-50" text-anchor="middle" class="map-current">YOU ARE HERE</text>':'')+(n.shrine?'<g transform="translate(30 -27)"><circle r="10" fill="'+(n.id==='lupen'||repaired?'#4b8c92':'#87786b')+'" stroke="#e8d3a7" stroke-width="2"/><path d="M0-6 5 0 0 6-5 0Z" fill="#f7e7b4"/></g>':'')+'</g>'}).join('');
 svg.innerHTML='<defs><pattern id="mapPaper" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M0 30 30 0" stroke="#957749" stroke-opacity=".055"/></pattern></defs><rect x="4" y="4" width="952" height="522" rx="15" fill="#e8d7af" stroke="#a78b5b" stroke-width="2"/><rect x="8" y="8" width="944" height="514" rx="12" fill="url(#mapPaper)"/><g fill="#b9c29a" opacity=".6"><path d="M36 193Q130 112 220 177T397 190L470 320Q283 365 55 317Z"/><path d="M542 174Q660 102 746 177L793 323Q656 387 548 324Z"/></g><g transform="translate(73 75)" stroke="#806842" fill="none"><path d="M0-23 6-5 22 0 6 5 0 23-6 5-22 0-6-5Z" fill="#c6ad7d"/><path d="M0-23V23M-22 0H22"/><text y="-30" text-anchor="middle" class="map-small">N</text></g>'+lines+marks;
 status.textContent=(shrine?(escort?'Teleportation unavailable while escorting Sheva.':!repaired?'Lokin’s shrine is damaged. Travel there on foot and restore it.':'Select a linked shrine to teleport.'):'Current location: '+here.label+' · Solid paths are open; crossed paths are blocked.');
 dest.replaceChildren();
 if(shrine){for(const n of WORLD_MAP_NODES.filter(n=>n.shrine)){const b=document.createElement('button');b.type='button';b.textContent=n.label+(n.id===current?' (Current location)':!repaired?' (Not linked)':'');b.disabled=n.id===current||!repaired||escort||!story;b.onclick=()=>{if(b.disabled)return;close();onTeleport?.(n.id==='lokinTown'?'teleportLokin':'teleportLupen');};dest.append(b);}}
 if(!dialog.open)dialog.showModal();
 }
 return {open,close};
}
