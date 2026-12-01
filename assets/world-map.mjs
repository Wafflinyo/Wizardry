// North is up (+Z is south). Zone origins align the actual transition gates.
// The map is a stitched cartographic overview of authored playable terrain.
export const WORLD_MAP_NODES=Object.freeze([
 {id:'lupen',label:'Lupen Sanctuary',x:0,z:0,shrine:true},
 {id:'forest',label:'Route I · Outskirts',x:0,z:33},
 {id:'lokinRoad',label:'Route II · Withered Woods',x:-59.35,z:39.45},
 {id:'lokinTown',label:'Lokin Sanctuary',x:-79.85,z:105.25,shrine:true},
 {id:'manorApproach',label:'Fana’s Manor',x:-80.05,z:-12.35},
 {id:'frost',label:'Frost Peak Mountains',kind:'blocked'},
 {id:'kingdom',label:'Lupen Kingdom',kind:'blocked'},
 {id:'verto',label:'Verto Pico',kind:'blocked',x:5,z:70}
]);
export const WORLD_MAP_LINKS=Object.freeze([['lupen','forest'],['forest','lokinRoad'],['lokinRoad','lokinTown'],['lokinRoad','manorApproach'],['forest','frost',true],['forest','kingdom',true],['forest','verto',true]]);
export function worldMapZone(inside){
 if(['vertoPico','amuletShop'].includes(inside))return 'verto';
 if(['manorApproach','manorGround','manorSecond','manorThird'].includes(inside))return 'manorApproach';
 if(['forest','lokinRoad','lokinTown'].includes(inside))return inside;
 if(['chapel','chapelBasement','chapelBoss','halaChamber','chapelRest','shevaHouse','keyHouse'].includes(inside))return 'lokinTown';
 return 'lupen';
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const forestOffset=33, road2Origin=[-59.35,39.45], townOrigin=[-79.85,105.25];
const add=(pts,x,z)=>pts.map(([a,b])=>[a+x,b+z]);
const road2=pts=>pts.map(([x,z])=>[road2Origin[0]+z,road2Origin[1]-x]);
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const roadCenter=z=>smooth(12,21,z)*Math.sin((z-13)*.16)*.55+smooth(55,85,z)*10*Math.sin((z-55)*.045);
const mainRoad=Array.from({length:22},(_,i)=>{const z=10+i*2;return [roadCenter(z),z]});
const forestWest=add([[roadCenter(37),4],[-4.2,4.2],[-9.4,5.5],[-15,6.6],[-22,6.2],[-30.05,3.85]],0,forestOffset);
const road2Stem=road2([[2.6,29.3],[2.35,16],[1.65,5],[.1,-7],[-1.75,-17],[-2.4,-21]]);
const road2South=road2([[-2.4,-21],[-17,-21],[-27.8,-20.5]]);
const road2North=road2([[-2.4,-21],[13,-21.6],[28,-20.7]]);
const frostRoad=add([[roadCenter(25),-8],[3.8,-8.6],[7.4,-9.8],[8.9,-10]],0,forestOffset);
const kingdomRoad=add([[roadCenter(46),13],[4,13.1],[8,14],[9.3,14.2]],0,forestOffset);
const blockedSpurs=[{path:frostRoad,end:[8.9,23],label:'Frost Peak Mountains',to:[38,21]},{path:kingdomRoad,end:[9.3,47.2],label:'Lupen Kingdom',to:[38,49]},{path:[],end:[roadCenter(52),52],label:'Verto Pico',to:[5,70]}];
const lupenPaths=[[[0,12],[0,11.5],[-.4,7],[.2,4],[0,1]],[[0,1],[-3.6,1.4],[-6.2,0],[-9,-1.15]],[[0,1],[1.1,-2.6],[3,-5.1]],[[0,1],[4.1,.9],[8,-.6],[12,-1.7]],[[0,1],[3.1,3.4],[6,5.5],[8.5,7.2]],[[0,1],[-1.8,.1],[-2.6,-1.6]]];
const houses=[[-15,-21,6.2,7.2,'#514347'],[15,-27,7,7,'#3b4959'],[16,-8,8.6,6,'#615345'],[-16,26,7.5,7,'#414a43'],[16,26,7,8,'#4b3f52']];
const townPaths=[[[0,-39],[0,39]],...houses.map(([x,z,w,d])=>[[0,z+d/2+1.85],[x,z+d/2+1.85]]),[[-11.85,11],[-6,11]]].map(p=>add(p,...townOrigin));
const manorOrigin=[-80.05,-12.35],manorRoad=add([[0,24],[0,10],[0,-8.4]],...manorOrigin);
const dirtPaths=[mainRoad,forestWest,road2Stem,road2South,road2North,manorRoad,frostRoad,kingdomRoad];
const stonePaths=[...lupenPaths,...townPaths];
// Paint the complete road network's edges before any road surfaces. This avoids internal outlines at every intersection.
const px=x=>495+x*4.25,py=z=>182+z*4.25;
const pt=([x,z])=>px(x).toFixed(1)+','+py(z).toFixed(1);
const poly=(pts,stroke,width,extra='')=>'<polyline points="'+pts.map(pt).join(' ')+'" fill="none" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" '+extra+'/>';
// Round the intermediate bends while preserving the precise entrance and junction coordinates.
const roadStroke=(pts,stroke,width)=>{const p=pts.map(([x,z])=>[px(x),py(z)]);let d='M'+p[0].join(',');for(let i=1;i<p.length-1;i++){const a=p[i-1],b=p[i],q=p[i+1],da=Math.hypot(b[0]-a[0],b[1]-a[1]),db=Math.hypot(q[0]-b[0],q[1]-b[1]),r=Math.min(7,da*.25,db*.25),u=da?r/da:0,v=db?r/db:0;d+='L'+(b[0]+(a[0]-b[0])*u)+','+(b[1]+(a[1]-b[1])*u)+'Q'+b.join(',')+' '+(b[0]+(q[0]-b[0])*v)+','+(b[1]+(q[1]-b[1])*v);}d+='L'+p.at(-1).join(',');return '<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>';};
const circle=(x,z,r,fill,stroke='',w=1)=>'<circle cx="'+px(x)+'" cy="'+py(z)+'" r="'+r*4.25+'" fill="'+fill+'" '+(stroke?'stroke="'+stroke+'" stroke-width="'+w+'"':'')+'/>';
const rect=(x,z,w,d,fill,stroke='#30352f')=>'<rect x="'+px(x-w/2)+'" y="'+py(z-d/2)+'" width="'+w*4.25+'" height="'+d*4.25+'" rx="1.5" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.5"/>';
const label=(x,z,s,cls='map-label',anchor='middle')=>'<text x="'+px(x)+'" y="'+py(z)+'" text-anchor="'+anchor+'" class="'+cls+'">'+esc(s)+'</text>';
function segmentDist(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}
function nearRoad(x,z,paths,margin){return paths.some(p=>p.some((b,i)=>i>0&&segmentDist(x,z,p[i-1],b)<margin))}
function roof(x,z,w,d,color,rotate=false){const ww=rotate?d:w,dd=rotate?w:d;let s=rect(x+.45,z+.55,ww+.8,dd+.8,'#252e2a','#252e2a')+rect(x,z,ww,dd,color,'#403b32');const a=rotate?[[x-ww/2,z],[x+ww/2,z]]:[[x,z-dd/2],[x,z+dd/2]];s+=poly(a,'#c1b393',1.8);return s}
function shrine(x,z,repaired){return circle(x,z,2.8,'#8e9993','#465451',1.5)+circle(x,z,1.8,'#bac0ae','#596761')+'<path d="M'+px(x)+' '+(py(z)-8)+'l6 8-6 8-6-8Z" fill="'+(repaired?'#6ee6df':'#8b8273')+'" stroke="#e2d5ad" stroke-width="1.5"/>'}
function tree(x,z,size,dead){let a=px(x),b=py(z),r=size*4.25;return dead?'<g transform="translate('+a+' '+b+')" fill="none" stroke="#79695a" stroke-width="1.4" stroke-linecap="round"><path d="M0 '+r+'V'+(-r)+'M0-1L'+(-r*.8)+' '+(-r*.5)+'M0 2L'+(r*.7)+' '+(-r*.6)+'"/></g>':'<g><circle cx="'+(a+1.5)+'" cy="'+(b+2)+'" r="'+r+'" fill="#263e32" opacity=".7"/><circle cx="'+a+'" cy="'+b+'" r="'+r+'" fill="#52734f" stroke="#344c39" stroke-width=".8"/><circle cx="'+(a-r*.23)+'" cy="'+(b-r*.25)+'" r="'+(r*.58)+'" fill="#68875b"/></g>'}
function drawMap(current,repaired,position,vertoOpen=false){
 let seed=91;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 // Continuous terrain patches trace each zone boundary rather than drawing nodes.
 let s='<defs><pattern id="mapGrain" width="17" height="19" patternUnits="userSpaceOnUse"><path d="M2 3l2 1M11 13l2-2M6 17l1-1" stroke="#d5cb92" stroke-opacity=".12"/></pattern></defs><rect x="3" y="3" width="886" height="838" rx="10" fill="#354d3d" stroke="#9d946d" stroke-width="2"/><rect x="5" y="5" width="882" height="834" rx="8" fill="url(#mapGrain)"/>';
 const patch=(p,fill,stroke)=>'<polygon points="'+p.map(pt).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2"/>';
 s+=patch([[-18,-14],[18,-14],[18,13],[10,16],[11,55],[5,56],[-10,54],[-34,47],[-38,25],[-15,18],[-18,12]],'#718460','#465c45');
 s+=patch([[-37,26],[-26,25],[-14,28],[-10,44],[-30,47],[-48,52],[-90,68],[-111,66],[-111,5],[-72,5],[-30,21]],'#5d5f53','#474d43');
 s+=patch(add([[-19,-24],[19,-24],[19,24],[-19,24]],...manorOrigin),'#5d5147','#4c453c');
 s+=patch(add([[-31,-39],[31,-39],[34,-32],[33,34],[26,40],[-30,40],[-33,28],[-34,-25]],...townOrigin),'#65675b','#424b42');
 // Vegetation follows the road exclusions; the westward woods progressively decay.
 for(let i=0;i<2150;i++){const x=-115+rand()*158,z=-39+rand()*186;if(nearRoad(x,z,[...dirtPaths,...stonePaths],3.0))continue;const inLupen=Math.abs(x)<15.8&&z>-12&&z<12,inTown=Math.abs(x-townOrigin[0])<28&&Math.abs(z-townOrigin[1])<38;if(inLupen||inTown||Math.abs(x-manorOrigin[0])<12&&z<manorOrigin[1]-9&&z>manorOrigin[1]-23)continue;const dead=x<-15&&z>20||Math.abs(x-manorOrigin[0])<19&&Math.abs(z-manorOrigin[1])<24; if(rand()<(dead?.52:.2))continue;s+=tree(x,z,.55+rand()*1.25,dead)}
 // Real roads, with blocked extensions shown as faint unfinished tracks.
 // Render every outline, including plazas, in a single background pass.
 const stoneWidth=i=>i===0||i===lupenPaths.length?14:9;
 for(const p of dirtPaths)s+=roadStroke(p,'#5b5040',20);
 for(const [i,p] of stonePaths.entries())s+=roadStroke(p,'#5c6258',stoneWidth(i)+5);
 s+=circle(0,1,2.65,'#727769')+circle(townOrigin[0],townOrigin[1]+11,10.8,'#555d57');
 // All fills go on top of all outlines, so shared junctions have no caps or dividing lines.
 for(const p of dirtPaths)s+=roadStroke(p,'#b39a70',14);
 s+=circle(0,1,2.48,'#b5b1a0')+circle(townOrigin[0],townOrigin[1]+11,10.55,'#b5b1a0');
 for(const [i,p] of stonePaths.entries())s+=roadStroke(p,'#b5b1a0',stoneWidth(i));
 // Blend paving into dirt at both gates instead of a visible rounded cap.
 s+='<defs><linearGradient id="lupenRoadBlend" gradientUnits="userSpaceOnUse" x1="0" y1="224.5" x2="0" y2="245.75"><stop offset="0" stop-color="#b5b1a0"/><stop offset="1" stop-color="#b39a70"/></linearGradient><linearGradient id="lokinRoadBlend" gradientUnits="userSpaceOnUse" x1="0" y1="455.0625" x2="0" y2="480.5625"><stop offset="0" stop-color="#b39a70"/><stop offset="1" stop-color="#b5b1a0"/></linearGradient></defs>';
 s+=roadStroke([[0,10],[roadCenter(15),15]],'url(#lupenRoadBlend)',14);
 s+=roadStroke([[-79.85,64.25],[-79.85,70.25]],'url(#lokinRoadBlend)',14);
 for(const q of blockedSpurs){if(q.label==='Verto Pico'&&vertoOpen){s+=poly([q.end,q.to],'#baa781',5,'');s+=label(q.to[0],q.to[1]-2,q.label,'map-small','start')+label(q.to[0],q.to[1]+2,'Open','map-small','start');continue;}s+=poly([q.end,q.to],'#baa781',5,'stroke-dasharray="7 7" opacity=".55"');const [x,z]=q.end;s+='<g transform="translate('+px(x)+' '+py(z)+')" stroke="#a83e32" stroke-width="4" stroke-linecap="round"><path d="M-7-7L7 7M7-7L-7 7"/></g>';s+=label(q.to[0],q.to[1]-2,q.label,'map-small','start')+label(q.to[0],q.to[1]+2,'Blocked','map-blocked','start')}
 // Lupen: library, potions, shrine, quest board and battle grounds.
 s+=roof(-9,-4.5,5.1,4.6,'#784b73')+roof(3,-9,7.6,5.7,'#485c8e')+shrine(12,-4,true);
 s+=circle(8.5,7.2,4.65,'#a19f8c','#6e756a',2)+circle(8.5,7.2,3.6,'#758f9d','#d5c49d',2)+circle(8.5,7.2,2.9,'#8e9b94','#5c7069');
 s+=rect(-2.6,-2.9,2,.5,'#795c3e')+label(-9,-8.2,'Potions','map-small')+label(3,-13,'Library','map-small')+label(12,-8,'Shrine','map-small')+label(9,13.5,'Battle Grounds','map-small');
 // Lokin: all five actual buildings, cathedral, plaza fountain, shrine.
 for(const [x,z,w,d,color] of houses)s+=roof(townOrigin[0]+x,townOrigin[1]+z,w,d,color);
 const cx=townOrigin[0]-18,cz=townOrigin[1]+11;
 s+=roof(cx,cz,12,10,'#3d4149',true)+circle(cx-2.5,cz-4.68,1.8,'#575e64','#383e40')+circle(cx-2.5,cz+4.68,1.8,'#575e64','#383e40')+label(cx,cz+9,'Cathedral','map-small');
 s+=circle(townOrigin[0],townOrigin[1]+11,3.1,'#b1aea0','#686d67',1.5)+circle(townOrigin[0],townOrigin[1]+11,2.2,'#586a66','#767f77')+circle(townOrigin[0],townOrigin[1]+11,.7,'#94988d');
 s+=shrine(townOrigin[0]-7,townOrigin[1]-34,repaired);
 // Fana’s manor is north of the Route II junction; footprint mirrors the exterior.
 s+=roof(manorOrigin[0],manorOrigin[1]-16,22,12,'#42303b')+roof(manorOrigin[0]-10,manorOrigin[1]-10.4,3.9,4.5,'#382c36')+roof(manorOrigin[0]+10,manorOrigin[1]-10.4,3.9,4.5,'#382c36');
 for(const [x,z] of [[-7,-4],[8,5],[-10,12],[6,18],[-12,20]]){s+=tree(manorOrigin[0]+x,manorOrigin[1]+z,1.2,true)+circle(manorOrigin[0]+x,manorOrigin[1]+z,.65,'#e36d30','#a44123');}
 s+=label(manorOrigin[0],manorOrigin[1]-25,'Fana’s Manor','map-region');
 // Place nameplates on open ground, not over the streets.
 s+=label(-17,-18,'Lupen Sanctuary','map-region','start')+label(4,18,'Route I · Outskirts','map-region','start')+label(-64,30,'Route II · Withered Woods','map-region')+label(townOrigin[0],townOrigin[1]-43,'Lokin Sanctuary','map-region');
 const node=WORLD_MAP_NODES.find(n=>n.id===current);
 const local=position&&Number.isFinite(position.x)&&Number.isFinite(position.z)?[position.x,position.z]:null;
 let [x,z]=[node.x,node.z];if(local){x+=local[0];z+=local[1]}else if(current==='forest')z-=10;else if(current==='lokinRoad')x+=10;else if(current==='lokinTown')z-=30;else z+=4;
 s+='<g transform="translate('+px(x)+' '+py(z)+')"><circle r="11" fill="#f6d77e" opacity=".32"/><circle r="5.5" fill="#ffdd75" stroke="#332b1b" stroke-width="2"/><path d="M0-10V-18" stroke="#f8e5ab" stroke-width="2"/><text y="-22" class="map-current" text-anchor="middle">YOU ARE HERE</text></g>';
 s+='<g transform="translate(828 58)" fill="#f0ddb2" stroke="#ccb986"><path d="M0-20 5-5 18 0 5 5 0 20-5 5-18 0-5-5Z" fill="#7e8b6f"/><path d="M0-20L5-5 0 0-5-5Z"/><text y="-26" text-anchor="middle" class="map-small">N</text></g>';
 return s;
}
export function mountWorldMap(dialog,{onTeleport,onClose}){
 const svg=dialog.querySelector('svg'),status=dialog.querySelector('[data-map-status]'),title=dialog.querySelector('h2'),dest=dialog.querySelector('[data-map-destinations]');
 function close(){if(dialog.open)dialog.close();}
 dialog.querySelector('[data-map-close]').onclick=close;
 dialog.addEventListener('close',()=>onClose?.());
 function open({inside,shrine=false,repaired=false,escort=false,story=true,position,vertoOpen=false}={}){
 const current=worldMapZone(inside),here=WORLD_MAP_NODES.find(n=>n.id===current);
 title.textContent='World Map';svg.setAttribute('viewBox','0 0 892 844');
 svg.innerHTML=drawMap(current,repaired,position,vertoOpen);
 status.textContent=shrine?(escort?'Teleportation unavailable while escorting Sheva.':!repaired?'Lokin’s shrine is damaged. Travel there on foot and restore it.':'Select a linked shrine to teleport.'):'Current location: '+here.label;
 dest.replaceChildren();
 if(shrine)for(const n of WORLD_MAP_NODES.filter(n=>n.shrine)){const b=document.createElement('button');b.type='button';b.textContent=n.label+(n.id===current?' (Current location)':!repaired?' (Not linked)':'');b.disabled=n.id===current||!repaired||escort||!story;b.onclick=()=>{if(b.disabled)return;close();onTeleport?.(n.id==='lokinTown'?'teleportLokin':'teleportLupen');};dest.append(b);}
 if(!dialog.open)dialog.showModal();
 }
 return {open,close};
}
