export const moveKey=e=>({KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',KeyE:'e',KeyI:'i',ShiftLeft:'shift',ShiftRight:'shift',ArrowUp:'arrowup',ArrowDown:'arrowdown',ArrowLeft:'arrowleft',ArrowRight:'arrowright',Space:' '})[e.code]||String(e.key||'').toLowerCase();
export const routeIds=new Set(['footExit','forestReturn','lokinRoad','lokinReturn','lokinTown','townReturn','manorApproach','manorRoadReturn']);
export function routeCrossing(inside,x,z,dx,dz){
 if(!inside&&z>=11.25&&Math.abs(x)<1.35&&dz>.1)return 'forest';
 if(inside==='forest'&&z<=-21&&Math.abs(x)<1.4&&dz<-.1)return 'forestReturn';
 if(inside==='forest'&&x<=-30.05&&Math.abs(z-3.85)<1.65&&dx<-.1)return 'lokinRoad';
 if(inside==='lokinRoad'&&z>=27.8&&Math.abs(x+20.5)<1.65&&dz>.1)return 'lokinTown';
 if(inside==='lokinRoad'&&x>=29.3&&Math.abs(z+2.6)<1.55&&dx>.1)return 'lokinReturn';
 if(inside==='lokinRoad'&&z<=-27.8&&Math.abs(x+20.7)<1.7&&dz<-.1)return 'manorApproach';
 if(inside==='manorApproach'&&z>=23&&Math.abs(x)<1.6&&dz>.1)return 'manorRoadReturn';
 if(inside==='lokinTown'&&z<=-38&&Math.abs(x)<1.6&&dz<-.1)return 'townReturn';
 return null;
}
export function doorwayCrossing(inside,x,z,dx,dz,points,bounds){
 for(const q of points){
  if(!q.door||routeIds.has(q.id))continue;
  if(inside==='manorApproach'&&q.id==='manorGround'&&Math.abs(x)<1.8&&z<=q.z+1.4&&z>=q.z-1.4&&dz<-.05)return q.id;
  if(['manorGround','manorSecond','manorThird'].includes(inside)&&Math.hypot(x-q.x,z-q.z)<Math.min(1.25,q.r)&& (!/^manorSecond(?:Left|Right)?$/.test(q.id)||dz<-.05)&&(!/^manorGroundReturn(?:Left|Right)?$/.test(q.id)||dz>.05)&&(!['manorThird','manorSecondReturn'].includes(q.id)||dz>.05))return q.id;
  if(inside==='lokinTown'&&['shevaHouse','keyHouse'].includes(q.id)&&dz<-.1&&Math.hypot(x-q.x,z-q.z)<1.05)return q.id;
  if(['shevaHouse','keyHouse'].includes(inside)&&q.id==='houseExit'&&dz>.1&&Math.hypot(x-q.x,z-q.z)<1.05)return q.id;
  if(inside==='lokinTown'&&q.id==='cathedral'&&dx<-.1&&Math.hypot(x-q.x,z-q.z)<1.15)return 'chapel';
  if(['chapel','chapelBasement','chapelBoss','halaChamber','chapelRest'].includes(inside)&&Math.hypot(x-q.x,z-q.z)<.78)return q.id;
  if(!inside&&q.id==='lorenzoShop'&&Math.hypot(x-q.x,z-q.z)<1.05&&dz<-.05)return 'lorenzoShop';
  if(!inside&&q.id==='tailor'&&Math.hypot(x-q.x,z-q.z)<.95&&(dx+dz)<-.05)return 'tailor';
  if(inside==='forest'&&q.id==='vertoPico'&&Math.hypot(x-q.x,z-q.z)<1.1&&dz>.05)return 'vertoPico';
  if(inside==='vertoPico'&&q.id==='amuletShop'&&dz<-.05&&Math.hypot(x-q.x,z-q.z)<.9)return 'amuletShop';
  if(inside==='amuletShop'&&q.id==='amuletExit'&&dz>.05&&Math.hypot(x-q.x,z-q.z)<1.05)return 'amuletExit';
  if(inside==='vertoPico'&&q.id==='vertoReturn'&&dz<-.05&&Math.hypot(x-q.x,z-q.z)<1.05)return 'vertoReturn';
  if(!inside&&['shop','library'].includes(q.id)&&dz<-.1&&Math.abs(x-q.x)<.85&&z<=q.z-.48&&z>=q.z-.72)return q.id;
  if(['shop','library','tailor','lorenzoShop'].includes(inside)&&q.id==='exit'&&dz>.1&&Math.abs(x-q.x)<.82&&z>=bounds.z-.20)return 'exit';
  if(inside==='library'&&q.id==='libraryBasement'&&dz<-.1&&Math.abs(x-q.x)<.55&&z<=q.z+.08&&z>=q.z-.3)return q.id;
  if(inside==='libraryBasement'&&q.id==='library'&&dz<-.1&&Math.abs(x-q.x)<.55&&z<=q.z+.04&&z>=q.z-.14)return q.id;
 }
 return null;
}
export function withinInteraction(q,p){return Math.hypot(p.x-q.x,p.z-q.z)<=q.r+.18}

// Arrival hitboxes remain disarmed until the character completely exits them.
export function manorArrivalLocks(points,x,z){return new Set(points.filter(q=>q.door&&Math.hypot(x-q.x,z-q.z)<=q.r+.35));}
export function releaseManorArrivalLocks(locks,x,z){for(const q of locks)if(Math.hypot(x-q.x,z-q.z)>q.r+.35)locks.delete(q);return locks;}
