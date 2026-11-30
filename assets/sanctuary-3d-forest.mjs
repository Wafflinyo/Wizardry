import * as T from 'three';
import {mesh,box,group,tree,lantern,rock,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.135';
import {CORRUPT_VARIANTS,corruptWizardModel} from './wizard-3d-corrupt.mjs?v=0.355.159';
import {randomWizardLook} from './wizard-3d-battle.mjs?v=0.355.159';
import {FOREST_OFFSET,roadCenter,roadWidth,grassColor,addConnectingRoad,addEntranceScenery,earthMaterial} from './sanctuary-3d-road.mjs?v=0.355.173';
import {branchDistance,trailClearance,forestGrass,corruption,deadTree,addRouteHub,routeWalkable} from './sanctuary-3d-routes.mjs?v=0.355.174';
import {fieldProp,sceneClearer,fieldGrassMaterial,insideField} from './sanctuary-3d-field.mjs?v=0.355.174';
export const FIELD_SLOTS=[[[290,365],[185,440],[185,520],[290,595]],[[710,365],[815,440],[815,520],[710,595]]];
export const FOREST_LOOT=[['huliburRoot','Hulibur Root',-3,-10],['redRooSap','Red Roo Sap',3,-5],['picoRoot','Pico Root',-4,2],['blueRooSap','Blue Roo Sap',4,8],['huliburRoot','Hulibur Root',-3,13],['redRooSap','Red Roo Sap',3,17]];
export function buildForest(asset,storageKey){
 const root=new T.Group(),staticRoot=group(root),vegetation=group(root),actors=group(root),lamps=[],rocks=[],colliders=[],points=[],loot=[],rogues=[];
 const grassUniforms={center:{value:new T.Vector2()},fade:{value:0}},clearer=sceneClearer(root,grassUniforms,loot),individual=[];
 const propParent=(x,z)=>{if(x<-43||x>18||z<-24||z>43)return vegetation;const g=fieldProp(root,x,z);individual.push(g);return g};
 let seed=1951;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const land=new T.PlaneGeometry(142,160,142,160);land.rotateX(-Math.PI/2);land.translate(-13,0,14);
 const pos=land.getAttribute('position'),colors=[];for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),c=forestGrass(x,z);colors.push(c.r,c.g,c.b)}
 land.setAttribute('color',new T.Float32BufferAttribute(colors,3));staticRoot.add(new T.Mesh(land,earthMaterial(land,(x,z)=>[x,z+FOREST_OFFSET])));
 // World-aligned road continues well past the playable trail in both directions.
 const center=z=>roadCenter(z+FOREST_OFFSET),width=z=>roadWidth(z+FOREST_OFFSET),roadDist=(x,z)=>Math.abs(x-center(z));
 addConnectingRoad(root,FOREST_OFFSET,0,105,3,false);
 const routePoints=addRouteHub(root,colliders,lamps);
 // Same grass blades and small blossoms as Lupen Sanctuary.
 const grass=[],grassColors=[],flowers=[],flowerColors=[];
 function triangle(target,cs,a,b,c,color){target.push(...a,...b,...c);for(let i=0;i<3;i++)cs.push(color.r,color.g,color.b)}
 for(let i=0;i<15500;i++){const x=-60+rand()*86,z=-44+rand()*119;if(roadDist(x,z)<width(z)+.14||branchDistance(x,z)<2.06)continue;const decay=corruption(x);if(rand()<decay*.70)continue;const n=3+Math.floor(rand()*4),color=new T.Color([0x4b7750,0x628953,0x375f4b,0x74985c,0x517e60][Math.floor(rand()*5)]).lerp(new T.Color(0x62574b),decay*.9);for(let j=0;j<n;j++){const a=rand()*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a),h=.10+rand()*.26,w=.035+rand()*.035,bx=x+(rand()-.5)*.20,bz=z+(rand()-.5)*.20;triangle(grass,grassColors,[bx-dz*w,.014,bz+dx*w],[bx+dz*w,.014,bz-dx*w],[bx+dx*h*.30,h,bz+dz*h*.30],color)}
 if(i%17===0&&decay<.3){const c=new T.Color(i%2?0xd7c6ed:0xf0d8a0),h=.23;for(let j=0;j<5;j++){const a=j*2*Math.PI/5,b=a+.7;triangle(flowers,flowerColors,[x,h,z],[x+Math.cos(a)*.09,h+.04,z+Math.sin(a)*.09],[x+Math.cos(b)*.09,h+.04,z+Math.sin(b)*.09],c)}}}
 for(const [v,c] of [[grass,grassColors],[flowers,flowerColors]]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();root.add(new T.Mesh(g,fieldGrassMaterial(grassUniforms)))}
 // Broad navigable clearings on either side of the road; trees frame the battlefield.
 for(let i=0;i<430;i++){const x=-63+rand()*97,z=-43+rand()*120;if((z<-8&&z>-25&&Math.abs(x)<10)||(Math.abs(x)<8.5&&Math.abs(z)<25)||roadDist(x,z)<width(z)+2.6||branchDistance(x,z)<3.6)continue;const size=.8+rand()*.75;if(rand()<corruption(x))deadTree(propParent(x,z),x,z,size,i);else tree(propParent(x,z),x,z,size);if(x>-32&&x<15&&Math.abs(z)<23)colliders.push({x,z,w:.48*size,d:.48*size})}
 for(let i=0;i<190;i++){const x=(rand()-.5)*36,z=-40+rand()*110;if((z<-8&&z>-25&&Math.abs(x)<10)||roadDist(x,z)<width(z)+.7||branchDistance(x,z)<2.5||Math.abs(x)<7.8&&Math.abs(z)<17)continue;const size=.13+rand()*.25;rock(propParent(x,z),x,z,size);rocks.push({x,z,r:size*1.2})}
 addEntranceScenery(root,FOREST_OFFSET,colliders,lamps,trailClearance,(x,z)=>fieldProp(root,x,z));
 // Keep the far trail looking inhabited instead of ending at a bare boundary.
 for(const z of [-3,5,13,20,28,36,44,52]){const x=center(z)+(Math.floor((z+19)/8)%2?1:-1)*(width(z)+.9);if(trailClearance(x,z))continue;const lamp=group(fieldProp(root,x,z),x,0,z);lantern(lamp,0,0);lamps.push({x,z,root:lamp});if(z<=22)colliders.push({x,z,w:.43,d:.43})}
 // Layer additional trees beyond the southern play limit, leaving the winding path visible.
 for(let row=0;row<5;row++)for(const side of [-1,1])for(let col=0;col<5;col++){const z=26+row*7+rand()*2.5,x=center(z)+side*(width(z)+3.4+col*3.4+rand()*1.1);tree(propParent(x,z),x,z,1+rand()*.65)}
 // Deliberately frame the Lokin trail with increasingly leafless woodland,
 // while keeping the full road and its shoulders clear of trunks.
 for(let i=0;i<13;i++){const x=-12-i*3.2,z=6.2-Math.max(0,-x-22)*.29;
  for(const side of [-1,1])for(let row=0;row<2;row++){const xx=x+(rand()-.5)*1.4,zz=z+side*(3.9+row*3.2+rand()*1.1);if(branchDistance(xx,zz)<3.4)continue;const size=.85+rand()*.46;
   if(rand()<corruption(xx))deadTree(propParent(xx,zz),xx,zz,size,100+i*4+row+side);else tree(propParent(xx,zz),xx,zz,size);
   if(xx>-31&&Math.abs(zz)<22)colliders.push({x:xx,z:zz,w:.44*size,d:.44*size});
  }
 }
 batchStatic(vegetation);for(const g of individual)batchStatic(g);
 function readCooldown(id){try{return Number(localStorage.getItem(storageKey+'.'+id))||0}catch{return 0}}
 function setCooldown(id,ms){try{localStorage.setItem(storageKey+'.'+id,String(Date.now()+ms))}catch{}}
 // Find reachable positions well beyond the road edge, never inside props.
 function chooseLoot(l){
  const valid=(x,z)=>Math.abs(x)<10.7&&Math.abs(z)<19&&z>-16.5&&roadDist(x,z)>width(z)+2.1&&branchDistance(x,z)>2.7&&routeWalkable(x,z)
   &&!colliders.some(c=>Math.abs(x-c.x)<c.w+1.05&&Math.abs(z-c.z)<c.d+1.05)
   &&!rocks.some(r=>Math.hypot(x-r.x,z-r.z)<r.r+.65)
   &&!loot.some(o=>o!==l&&Number.isFinite(o.x)&&Math.hypot(x-o.x,z-o.z)<2.3);
  const reachable=(x,z)=>{const sign=Math.sign(x);for(let dz=-1.2;dz<=1.2;dz+=.6){let ok=true;for(let xx=2.4;xx<Math.abs(x);xx+=.6){if(colliders.some(c=>Math.abs(sign*xx-c.x)<c.w+.4&&Math.abs(z+dz-c.z)<c.d+.4)){ok=false;break}}if(ok)return true}return false};
  const candidates=[];for(let n=0;n<160;n++){const x=(Math.random()<.5?-1:1)*(4.5+Math.random()*6),z=-16+Math.random()*34;if(valid(x,z)&&reachable(x,z))candidates.push([x,z])}
  if(!candidates.length)for(let z=-16;z<19;z+=1.2)for(let x=-10;x<=10;x+=1.2)if(valid(x,z)&&reachable(x,z))candidates.push([x,z]);
  if(!candidates.length){l.x=NaN;l.z=NaN;return false}const [x,z]=candidates[Math.floor(Math.random()*candidates.length)];l.x=x;l.z=z;l.g.position.set(x,0,z);return true
 }
 function taperedRoot(parent,pts,radii,color){const v=[],idx=[];for(let i=0;i<pts.length;i++){const [x,y,z]=pts[i],r=radii[i];for(let k=0;k<6;k++){const a=k*Math.PI/3;v.push(x+r*Math.cos(a),y,z+r*Math.sin(a))}}for(let i=0;i<pts.length-1;i++)for(let k=0;k<6;k++){const a=i*6+k,b=i*6+(k+1)%6;idx.push(a,b,a+6,b,b+6,a+6)}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();return mesh(parent,geo,color)}
 for(let i=0;i<FOREST_LOOT.length;i++){
  const [item,label]=FOREST_LOOT[i],id='loot'+i,g=group(root);
  const color=item==='redRooSap'?0xf25f49:item==='blueRooSap'?0x62c9ff:0xe0bb65;
  const model=group(g,0,.24,0);
  if(item.endsWith('Sap')){
   const geo=new T.LatheGeometry([[0,-.18],[.15,-.14],[.21,-.025],[.17,.10],[.08,.22],[0,.34]].map(([x,y])=>new T.Vector2(x,y)),9);
   const sap=new T.Mesh(geo,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.32,roughness:.26,metalness:.06,flatShading:true}));model.add(sap);sap.rotation.z=-.20;
   const small=mesh(model,new T.IcosahedronGeometry(.085,1),color,.20,-.10,.07,true);small.scale.set(.8,1.25,.8);
  }else{
   const rootColor=item==='picoRoot'?0x936f50:0xb38b55;
   taperedRoot(model,[[.10,.25,0],[.01,.10,0],[-.06,-.03,.03],[.03,-.18,.02],[.18,-.24,.09]],[.105,.12,.10,.055,.006],rootColor);
   for(const sign of [-1,1]){taperedRoot(model,[[.01,.08,0],[sign*.15,.005,.02],[sign*.22,-.12,.10],[sign*.30,-.21,.14]],[.070,.054,.034,.004],rootColor);taperedRoot(model,[[sign*.13,.02,.04],[sign*.20,-.02,-.06],[sign*.29,-.09,-.12]],[.036,.025,.004],0x805d3c)}
   for(const sign of [-1,1]){const leaf=mesh(model,new T.OctahedronGeometry(.13),item==='picoRoot'?0x688958:0x8da35e,sign*.085,.25,.015);leaf.scale.set(.50,1.2,.30);leaf.rotation.z=-sign*.65}
  }
  const ring=mesh(g,new T.RingGeometry(.25,.32,24),color,0,.045,0,true);ring.rotation.x=-Math.PI/2;
  const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=64;const gc=glowCanvas.getContext('2d'),gradient=gc.createRadialGradient(32,32,1,32,32,32);gradient.addColorStop(0,'rgba(255,255,255,.85)');gradient.addColorStop(.35,'rgba(255,255,255,.35)');gradient.addColorStop(1,'rgba(255,255,255,0)');gc.fillStyle=gradient;gc.fillRect(0,0,64,64);const texture=new T.CanvasTexture(glowCanvas);
  const halo=new T.Mesh(new T.PlaneGeometry(1.65,1.65),new T.MeshBasicMaterial({map:texture,color,transparent:true,opacity:.67,depthWrite:false,blending:T.AdditiveBlending}));halo.rotation.x=-Math.PI/2;halo.position.y=.041;halo.userData.ownedTexture=texture;g.add(halo);
  const sparkles=[];for(let n=0;n<4;n++){const star=mesh(g,new T.OctahedronGeometry(.035),color,0,.35,0,true);sparkles.push(star)}
  const node={id,item,label,x:NaN,z:NaN,g,model,ring,halo,sparkles,ready:readCooldown(id),pending:false};chooseLoot(node);loot.push(node);
 }
 // Clone the uncustomized rig before applying any player-specific look.
 const bases=new Set();asset.scene.traverse(n=>{if(n.isMesh)bases.add(n.geometry)});
 function spawnRogue(i,corrupt=false){
  const rig=asset.scene.clone(true),materials=new Map();rig.traverse(n=>{if(n.isMesh){const copy=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m)};n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material)}});
  const look=corrupt?{...CORRUPT_VARIANTS[i].look}:randomWizardLook();if(!corrupt){look.robe=['#69534d','#4d4548','#635c42','#505b56','#5e4559'][Math.floor(Math.random()*5)];look.trim=['#9a815d','#4c4440','#aaa08a'][Math.floor(Math.random()*3)];}
  const fields={};for(const [k,v] of Object.entries(look))fields[k]={value:v};for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};const cfg=configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();if(corrupt)corruptWizardModel(T,rig,cfg.staffNode,look.corruptStyle);
  const actor=group(actors);actor.add(rig);const desired=(corrupt?[[-15,6.6],[-22,6.2],[-28.6,4.4]]:[[-4,-4],[4,5],[-4,15]])[i],anchor=desired.slice();if(corrupt){for(let k=0;k<60;k++){const x=desired[0]+(k===0?0:Math.sin(k*2.4)*1.5),z=desired[1]+(k===0?0:Math.cos(k*2.4)*2.4);if(routeWalkable(x,z)&&!colliders.some(c=>Math.abs(x-c.x)<c.w+.5&&Math.abs(z-c.z)<c.d+.5)){anchor[0]=x;anchor[1]=z;break}}}actor.position.set(anchor[0],0,anchor[1]);actor.rotation.y=i*2.1;
  const cone=new T.Mesh(new T.CircleGeometry(4.1,28,Math.PI/2-.55,1.10),new T.MeshBasicMaterial({color:corrupt?0xbc69df:0xe7a74b,opacity:.15,transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3}));cone.rotation.x=Math.PI/2;cone.position.y=.17;cone.renderOrder=3;actor.add(cone);
  const mixer=new T.AnimationMixer(rig);let current=null,clip='';const play=name=>{if(clip===name)return;const next=mixer.clipAction(T.AnimationClip.findByName(asset.animations,name));next.reset().play();if(current)current.crossFadeTo(next,.18,false);current=next;clip=name};
  const id=(corrupt?'corrupt':'rogue')+i;return {id,corrupt,actor,rig,cone,look,anchor,mixer,play,goal:null,wait:0,ready:readCooldown(id)};
 }
 for(let i=0;i<3;i++)rogues.push(spawnRogue(i));for(let i=0;i<3;i++)rogues.push(spawnRogue(i,true));
 const clear=(x,z,r)=> (r?.corrupt?x<-12&&x>-30.5&&branchDistance(x,z)<5.8:Math.abs(x)<10.3)&&Math.abs(z)<21&&routeWalkable(x,z)&&!colliders.some(c=>Math.abs(x-c.x)<c.w+.35&&Math.abs(z-c.z)<c.d+.35);
 const visible=(a,b)=>!colliders.some(c=>{for(let i=1;i<10;i++){const t=i/10;if(Math.abs(a.x+(b.x-a.x)*t-c.x)<c.w&&Math.abs(a.z+(b.z-a.z)*t-c.z)<c.d)return true}return false});
 function fieldPatrol(dt,center,joined,admit){
  for(const r of rogues){
   if(joined.has(r.id)){r.actor.visible=false;continue}
   r.actor.visible=Date.now()>=r.ready;r.cone.visible=false;if(!r.actor.visible)continue;
   const p=r.actor.position;r.wait-=dt;
   if(!r.goal||r.wait<0){const x=r.anchor[0]+(Math.random()-.5)*8,z=r.anchor[1]+(Math.random()-.5)*8;r.goal=clear(x,z,r)?[x,z]:r.anchor;r.wait=3+Math.random()*4}
   const dx=r.goal[0]-p.x,dz=r.goal[1]-p.z,d=Math.hypot(dx,dz);let walking=false;
   if(d>.15){const yaw=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(yaw-r.actor.rotation.y),Math.cos(yaw-r.actor.rotation.y));r.actor.rotation.y+=delta*Math.min(1,dt*5);const x=p.x+dx/d*dt*.85,z=p.z+dz/d*dt*.85;if(clear(x,z,r)){p.x=x;p.z=z;walking=true}else r.goal=null}
   r.play(walking?'Walk':'Idle');r.mixer.update(dt);
   if(insideField(p.x,p.z,center)){if(admit(r))r.actor.visible=false;else r.actor.visible=false;}
  }
 }
 function update(dt,player,allow,detect,time,spectating=null){
  points.length=0;points.push(...routePoints);points.push({id:'forestReturn',label:'Return to Lupen’s Sanctuary',x:0,z:-21,r:1.4,door:true});
  for(const l of loot){if(!Number.isFinite(l.x)&&Date.now()>=l.ready&&!l.pending)chooseLoot(l);l.g.visible=!l.pending&&Date.now()>=l.ready&&Number.isFinite(l.x);if(l.g.visible){l.model.position.y=.27+.045*Math.sin(time*2.4);l.model.rotation.y=time*.38;l.ring.scale.setScalar(1+.08*Math.sin(time*3));l.halo.material.opacity=.55+.12*Math.sin(time*2.7);l.sparkles.forEach((s,i)=>{const a=time*.85+i*Math.PI/2;s.position.set(Math.cos(a)*.32,.25+.14*Math.sin(time*2+i),Math.sin(a)*.32)});points.push({id:l.id,label:l.label,x:l.x,z:l.z,r:1.35,loot:l})}}
  for(const r of rogues){if(spectating?.has(r.id))continue;r.actor.visible=Date.now()>=r.ready;if(!r.actor.visible)continue;
   const p=r.actor.position;r.wait-=dt;if(!r.goal||r.wait<0){const x=r.anchor[0]+(Math.random()-.5)*8,z=r.anchor[1]+(Math.random()-.5)*8;r.goal=clear(x,z,r)?[x,z]:r.anchor;r.wait=3+Math.random()*4}
   const dx=r.goal[0]-p.x,dz=r.goal[1]-p.z,d=Math.hypot(dx,dz);let walking=false;
   if(d>.15){const yaw=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(yaw-r.actor.rotation.y),Math.cos(yaw-r.actor.rotation.y));r.actor.rotation.y+=delta*Math.min(1,dt*5);const x=p.x+dx/d*dt*.85,z=p.z+dz/d*dt*.85;if(clear(x,z,r)){p.x=x;p.z=z;walking=true}else r.goal=null}
   r.play(walking?'Walk':'Idle');r.mixer.update(dt);
   const px=player.x-p.x,pz=player.z-p.z,dist=Math.hypot(px,pz),dot=(px*Math.sin(r.actor.rotation.y)+pz*Math.cos(r.actor.rotation.y))/Math.max(dist,.001);
   if(allow&&dist<4.1&&(dist<.65||dot>Math.cos(.55))&&visible(p,player)){detect(r);return}
  }
 }
 return {root,actors,colliders,points,rogues,loot,bounds:{x:31,z:22},walkBounds:routeWalkable,spawn:[0,-19],title:'Road to Lokin · Outskirts',tick:()=>{},update,fieldPatrol,beginSpectate(center){clearer.begin(center);clearer.fade(1)},endSpectate(keys,won){clearer.finish();for(const r of rogues)if(keys.has(r.id)){r.actor.position.set(r.anchor[0],0,r.anchor[1]);r.goal=null;r.wait=0;r.cone.visible=true;if(won){r.ready=Date.now()+60000;setCooldown(r.id,60000)}r.actor.visible=Date.now()>=r.ready}},prepareBattle(center,camera,slots){clearer.begin(center,camera,slots);for(const l of loot)if(clearer.contains(l.x,l.z))l.g.visible=false},fadeBattle(amount){clearer.fade(amount)},restoreBattle(rogue,won,joined=new Set([rogue.id])){clearer.finish();for(const l of lamps)l.root.visible=true;for(const l of loot)l.g.visible=!l.pending&&Date.now()>=l.ready&&Number.isFinite(l.x);actors.visible=true;for(const r of rogues){r.cone.visible=true;if(joined.has(r.id)){r.actor.position.set(r.anchor[0],0,r.anchor[1]);r.goal=null;r.wait=0;if(won){r.ready=Date.now()+60000;setCooldown(r.id,60000)}}r.actor.visible=Date.now()>=r.ready}},collect(l){l.pending=false;l.ready=Date.now()+45000;l.g.visible=false;setCooldown(l.id,45000);l.x=NaN;l.z=NaN},dispose(){clearer.finish();for(const r of rogues){r.mixer.stopAllAction();r.rig.traverse(n=>{if(n.isMesh){if(!bases.has(n.geometry))n.geometry.dispose();for(const m of Array.isArray(n.material)?n.material:[n.material])m.dispose()}});r.cone.geometry.dispose();r.cone.material.dispose()}root.remove(actors)}};
}
