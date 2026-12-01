import * as T from 'three';
import {mesh,group,rock,tree,lantern,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
import {deadTree,forestGrass,forestDirtColor} from './sanctuary-3d-routes.mjs?v=0.355.174';
import {earthMaterial,FOREST_OFFSET} from './sanctuary-3d-road.mjs?v=0.355.173';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.135';
import {CORRUPT_VARIANTS,corruptWizardModel} from './wizard-3d-corrupt.mjs?v=0.355.159';
import {fieldProp,sceneClearer,fieldGrassMaterial,insideField} from './sanctuary-3d-field.mjs?v=0.355.174';

// Keep the authored map and its terrain UVs in local space, then rotate
// the entire scenery 90 degrees about Y: (x,z) -> (z,-x).
// Entry is now on the east side, continuing west from Withered Woods.
export const LOKIN_LAYOUT=2;
export const rotateLokinPoint=(x,z)=>[z,-x];
export const LOKIN_SPAWN=rotateLokinPoint(2.45,26.5);
export const LOKIN_RETURN=rotateLokinPoint(2.6,29.3);
export const LOKIN_ENTRY_YAW=-Math.PI/2;
const stem=[[2.6,45],[2.6,29],[2.35,16],[1.65,5],[.1,-7],[-1.75,-17],[-2.4,-21]];
const cross=[[-55,-20],[-32,-20.2],[-17,-21],[-2.4,-21],[13,-21.6],[28,-20.7],[55,-20.7]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function segmentDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}
function pathDistance(x,z,path){let d=Infinity;for(let i=1;i<path.length;i++)d=Math.min(d,segmentDistance(x,z,path[i-1],path[i]));return d}
const softMin=(a,b,k)=>Math.min(a,b)-Math.max(0,k-Math.abs(a-b))**2/(4*k);
function localRoadDistance(x,z){
 const a=pathDistance(x,z,stem)-(2.15+.10*Math.sin(z*.27));
 const b=pathDistance(x,z,cross)-(2.75+.12*Math.sin(x*.24));
 return softMin(a,b,1.55)+.045*Math.sin(x*3.7+z*2.6)+.035*Math.cos(x*5.3-z*3.8);
}
function localWalkable(x,z){return Math.abs(x)<=28.5&&z>=-27&&z<=30}
export function lokinWalkable(x,z){return localWalkable(-z,x)}
export function lokinRoadDistance(x,z){return localRoadDistance(-z,x)}
// Rotate the previous westbound route's world coordinates into this northbound
// map so the palette and mottling continue across the shared entrance.
const worldX=z=>-30.05+(z-29.3),worldZ=x=>3.85-(x-2.6);
function grassColor(x,z){return forestGrass(worldX(z),worldZ(x),1)}
function roadColor(x,z,d){return forestDirtColor(worldX(z),worldZ(x),d,1,grassColor(x,z))}
const hash=(x,z,n=0)=>{const v=Math.sin(x*127.1+z*311.7+n*74.7)*43758.5453;return v-Math.floor(v)};
function addRoad(root){
 const step=.25,verts=[],colors=[],indices=[],cache=new Map();
 function vertex(ix,iz){const key=ix+','+iz;if(cache.has(key))return cache.get(key);const x=ix*step,z=iz*step,d=localRoadDistance(x,z),c=roadColor(x,z,d),i=verts.length/3;verts.push(x,.059,z);colors.push(c.r,c.g,c.b);cache.set(key,i);return i}
 // One triangulated surface, not overlapping road rectangles at the T.
 for(let iz=-112;iz<184;iz++)for(let ix=-222;ix<222;ix++){
  if(localRoadDistance((ix+.5)*step,(iz+.5)*step)>.64)continue;
  const a=vertex(ix,iz),b=vertex(ix,iz+1),c=vertex(ix+1,iz+1),d=vertex(ix+1,iz);indices.push(a,b,c,a,c,d);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 root.add(new T.Mesh(geo,earthMaterial(geo,(x,z)=>[worldX(z),worldZ(x)+FOREST_OFFSET],true)));
 // The original route has real low-poly dirt pebbles. Add the same details
 // on the continuous road surface without creating collectible nodes.
 const pebbles=group(root);
 for(let iz=-111;iz<183;iz++)for(let ix=-222;ix<222;ix++){
  if(hash(ix,iz,1)>.019)continue;
  const x=(ix+hash(ix,iz,2))*step,z=(iz+hash(ix,iz,3))*step,d=localRoadDistance(x,z);
  if(d>-.15||d<-2.6)continue;
  const r=.035+.065*hash(ix,iz,4),m=mesh(pebbles,new T.DodecahedronGeometry(r,0),[0x9b8c72,0x716d60,0xb1a084,0x826b4d][Math.floor(hash(ix,iz,5)*4)],x,.086,z);
  m.scale.set(1.4,.38,.9);m.rotation.y=hash(ix,iz,6)*6.28;
 }
 batchStatic(pebbles);
}
export function buildLokinRoad(asset,storageKey='wizardry.lokinroad.test'){
 const root=new T.Group(),scenery=group(root),actors=group(root),colliders=[],points=[{id:'lokinReturn',label:'Return to the Withered Woods',x:LOKIN_RETURN[0],z:LOKIN_RETURN[1],r:1.55,door:true},{id:'lokinTown',label:'Enter Lokin',x:-20.5,z:27.8,r:1.65,door:true},{id:'manorApproach',label:'Path to Fana’s Manor',x:-20.7,z:-27.8,r:1.65,door:true}];
 const rogues=[],loot=[],lamps=[],individual=[],uniforms={center:{value:new T.Vector2()},fade:{value:0}},clearer=sceneClearer(root,uniforms,loot);
 const anchors=[[-11,18],[13,12],[-14,1],[14,-7],[-18,-19],[17,-19]];
 const propParent=(x,z)=>{if(Math.abs(x)>40||z<-39||z>46)return scenery;const g=fieldProp(root,x,z);individual.push(g);return g};
 const clearing=(x,z)=>anchors.some(a=>Math.hypot(x-a[0],z-a[1])<4.1);
 let seed=84123;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const ground=new T.PlaneGeometry(166,168,166,168);ground.rotateX(-Math.PI/2);ground.translate(0,0,5);const pos=ground.getAttribute('position'),colors=[];
 for(let i=0;i<pos.count;i++){const c=grassColor(pos.getX(i),pos.getZ(i));colors.push(c.r,c.g,c.b)}
 ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));root.add(new T.Mesh(ground,earthMaterial(ground,(x,z)=>[worldX(z),worldZ(x)+FOREST_OFFSET])));addRoad(root);
 // Sparse dead grass and scattered rocks, leaving the road shoulders clear.
 const blades=[],bladeColors=[];
 // Separate decoration RNG so the approved tree and patrol placements stay put.
 let grassSeed=39071;const gr=()=>{grassSeed=(Math.imul(grassSeed,1664525)+1013904223)>>>0;return grassSeed/4294967296};
 for(let i=0;i<15500;i++){const x=-54+gr()*108,z=-45+gr()*98;if(localRoadDistance(x,z)<.10||gr()<.70)continue;
  const n=3+Math.floor(gr()*4),c=new T.Color([0x4b7750,0x628953,0x375f4b,0x74985c,0x517e60][Math.floor(gr()*5)]).lerp(new T.Color(0x62574b),.9);
  for(let j=0;j<n;j++){const a=gr()*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a),h=.10+gr()*.26,w=.035+gr()*.035,bx=x+(gr()-.5)*.20,bz=z+(gr()-.5)*.20;
   blades.push(bx-dz*w,.014,bz+dx*w,bx+dz*w,.014,bz-dx*w,bx+dx*h*.30,h,bz+dz*h*.30);for(let k=0;k<3;k++)bladeColors.push(c.r,c.g,c.b);
  }
 }
 // Consume the former grass sequence to preserve existing tree/rock RNG.
 for(let i=0;i<7600;i++){const x=-54+rand()*108,z=-45+rand()*98;const a=pathDistance(x,z,stem)-(2.15+.10*Math.sin(z*.27)),b=pathDistance(x,z,cross)-(2.75+.12*Math.sin(x*.24));if(softMin(a,b,1.55)<.40)continue;rand();rand();rand()}
 const grass=new T.BufferGeometry();grass.setAttribute('position',new T.Float32BufferAttribute(blades,3));grass.setAttribute('color',new T.Float32BufferAttribute(bladeColors,3));grass.computeVertexNormals();root.add(new T.Mesh(grass,fieldGrassMaterial(uniforms)));
 // Open dead woodland with scattered trees, not a road-shaped movement corridor.
 const trunks=[];
 for(let i=0;i<560;i++){const x=-55+rand()*110,z=-44+rand()*97,dist=localRoadDistance(x,z),playable=localWalkable(x,z);
  if(dist<1.35||Math.hypot(x+2.4,z+21)<5.5||clearing(x,z)||Math.hypot(x-2.45,z-26.5)<5||trunks.some(t=>Math.hypot(t[0]-x,t[1]-z)<(playable?3.1:1.9)))continue;
  if(playable&&rand()<.28)continue;
  const size=.85+rand()*.7;trunks.push([x,z]);deadTree(propParent(x,z),x,z,size,i+600);
  if(Math.abs(x)<29.6&&z>-28.2&&z<31.2)colliders.push({x,z,w:.44*size,d:.44*size});
 }
 for(let i=0;i<120;i++){const x=-43+rand()*86,z=-36+rand()*82;if(localRoadDistance(x,z)<.85||clearing(x,z)||Math.hypot(x-2.45,z-26.5)<4)continue;const size=.12+rand()*.31;rock(propParent(x,z),x,z,size);if(size>.31&&localWalkable(x,z))colliders.push({x,z,w:size*.85,d:size*.8})}
 batchStatic(scenery);for(const g of individual)batchStatic(g);
 // Familiar forest lamps mark the stem and both arms of the junction.
 for(const [x,z] of [[5.9,24],[-1,15],[4.65,5],[-3.3,-5],[1.1,-14],[-13,-24.8],[12,-17.7],[-24,-17],[24,-24.2]]){
  if(localRoadDistance(x,z)<.35)continue;const l=lantern(fieldProp(root,x,z),x,z),flicker=l.userData.flicker;lamps.push(l);
  const flame=l.children.find(n=>n.isGroup&&n.position.y===2.23),glow=l.children.find(n=>n.isMesh&&n.material?.blending===T.AdditiveBlending);
  // Opaque road is at .059 with depth bias. Put the ground light physically
  // above it and render as a transparent decal, still respecting actor/prop depth.
  if(glow){glow.position.y=.135;glow.scale.set(1.50,1.50,1);glow.renderOrder=2;glow.material.depthTest=true;glow.material.depthWrite=false;glow.material.polygonOffset=true;glow.material.polygonOffsetFactor=-2;glow.material.polygonOffsetUnits=-4;}
  l.userData.flicker=t=>{flicker(t);const f=.65+.22*Math.sin(t*1.6+x)*Math.sin(t*2.7+z);if(flame)flame.scale.multiplyScalar(f);if(glow)glow.material.opacity*=f};
  colliders.push({x,z,w:.43,d:.43});
 }

 // Rotate only static scenery; player and enemies continue using world axes.
 // Keep all collision and patrol data in those same world axes.
 const staticChildren=root.children.filter(n=>n!==actors);
 const rotatedScenery=group(root);rotatedScenery.rotation.y=Math.PI/2;
 for(const n of staticChildren)rotatedScenery.add(n);
 for(const c of colliders){[c.x,c.z]=rotateLokinPoint(c.x,c.z);[c.w,c.d]=[c.d,c.w]}
 for(let i=0;i<anchors.length;i++)anchors[i]=rotateLokinPoint(...anchors[i]);
 root.updateMatrixWorld(true);
 const bases=new Set();asset.scene.traverse(n=>{if(n.isMesh)bases.add(n.geometry)});
 const readCooldown=id=>{try{return Number(localStorage.getItem(storageKey+'.'+id))||0}catch{return 0}};
 const setCooldown=(id,ms)=>{try{localStorage.setItem(storageKey+'.'+id,String(Date.now()+ms))}catch{}};
 const clear=(x,z)=>lokinWalkable(x,z)&&!colliders.some(c=>Math.abs(x-c.x)<c.w+.4&&Math.abs(z-c.z)<c.d+.4);
 const lineClear=(a,b)=>!colliders.some(c=>{for(let i=1;i<12;i++){const t=i/12;if(Math.abs(a.x+(b.x-a.x)*t-c.x)<c.w&&Math.abs(a.z+(b.z-a.z)*t-c.z)<c.d)return true}return false});
 function spawnCorrupt(i,anchor){
  const rig=asset.scene.clone(true),materials=new Map();rig.traverse(n=>{if(n.isMesh){const copy=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m)};n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material)}});
  const look={...CORRUPT_VARIANTS[i%CORRUPT_VARIANTS.length].look},fields={};for(const [k,v] of Object.entries(look))fields[k]={value:v};for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};
  const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();corruptWizardModel(T,rig,cfg.staffNode,look.corruptStyle);
  const actor=group(actors);actor.add(rig);actor.position.set(anchor[0],0,anchor[1]);actor.rotation.y=i*1.7+Math.PI/2;
  const cone=new T.Mesh(new T.CircleGeometry(4.1,28,Math.PI/2-.55,1.10),new T.MeshBasicMaterial({color:0xbc69df,opacity:.15,transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3}));cone.rotation.x=Math.PI/2;cone.position.y=.17;cone.renderOrder=3;actor.add(cone);
  const mixer=new T.AnimationMixer(rig);let current=null,clip='';const play=name=>{if(clip===name)return;const next=mixer.clipAction(T.AnimationClip.findByName(asset.animations,name));next.reset().play();if(current)current.crossFadeTo(next,.18,false);current=next;clip=name};
  const id='corrupt'+(i+3);return {id,corrupt:true,actor,rig,cone,look,anchor:anchor.slice(),mixer,play,goal:null,wait:0,ready:readCooldown(id)};
 }
 for(let i=0;i<anchors.length;i++)rogues.push(spawnCorrupt(i,anchors[i]));
 function patrol(r,dt){
  const p=r.actor.position;r.wait-=dt;
  if(!r.goal||r.wait<0){const x=r.anchor[0]+(Math.random()-.5)*9,z=r.anchor[1]+(Math.random()-.5)*9;r.goal=clear(x,z)?[x,z]:r.anchor;r.wait=3+Math.random()*4}
  const dx=r.goal[0]-p.x,dz=r.goal[1]-p.z,d=Math.hypot(dx,dz);let walking=false;
  if(d>.15){const yaw=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(yaw-r.actor.rotation.y),Math.cos(yaw-r.actor.rotation.y));r.actor.rotation.y+=delta*Math.min(1,dt*5);const distance=Math.min(d,dt*.85),x=p.x+dx/d*distance,z=p.z+dz/d*distance;if(clear(x,z)){p.x=x;p.z=z;walking=true}else r.goal=null}
  r.play(walking?'Walk':'Idle');r.mixer.update(dt);
 }
 function update(dt,player,allow,detect){
  for(const r of rogues){r.actor.visible=Date.now()>=r.ready;r.cone.visible=true;if(!r.actor.visible)continue;patrol(r,dt);
   const p=r.actor.position,px=player.x-p.x,pz=player.z-p.z,dist=Math.hypot(px,pz),dot=(px*Math.sin(r.actor.rotation.y)+pz*Math.cos(r.actor.rotation.y))/Math.max(dist,.001);
   if(allow&&dist<4.1&&(dist<.65||dot>Math.cos(.55))&&lineClear(p,player)){detect(r);return}
  }
 }
 function fieldPatrol(dt,center,joined,admit){
  for(const r of rogues){r.cone.visible=false;if(joined.has(r.id)){r.actor.visible=false;continue}r.actor.visible=Date.now()>=r.ready;if(!r.actor.visible)continue;patrol(r,dt);if(insideField(r.actor.position.x,r.actor.position.z,center)){admit(r);r.actor.visible=false}}
 }
 return {root,actors,colliders,points,rogues,loot,bounds:{x:30,z:28.5},walkBounds:lokinWalkable,spawn:LOKIN_SPAWN.slice(),title:'Road to Lokin · Route II',tick:()=>{},update,fieldPatrol,
  prepareBattle(center,camera,slots){clearer.begin(center,camera,slots)},fadeBattle(amount){clearer.fade(amount)},
  restoreBattle(rogue,won,joined=new Set([rogue.id])){clearer.finish();for(const l of lamps)l.visible=true;actors.visible=true;for(const r of rogues){r.cone.visible=true;if(joined.has(r.id)){r.actor.position.set(r.anchor[0],0,r.anchor[1]);r.goal=null;r.wait=0;if(won){r.ready=Date.now()+60000;setCooldown(r.id,60000)}}r.actor.visible=Date.now()>=r.ready}},
  dispose(){clearer.finish();for(const r of rogues){r.mixer.stopAllAction();r.rig.traverse(n=>{if(n.isMesh){if(!bases.has(n.geometry))n.geometry.dispose();for(const m of Array.isArray(n.material)?n.material:[n.material])m.dispose()}});r.cone.geometry.dispose();r.cone.material.dispose()}root.remove(actors)}
 };

}
