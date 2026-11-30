import * as T from 'three';
import {mesh,box,group,tree,lantern,rock,batchStatic} from './sanctuary-3d-props.mjs?v=0.355.135';
import {configureWizardModel} from './wizard-3d-model.mjs?v=0.355.135';
import {randomWizardLook} from './wizard-3d-battle.mjs?v=0.355.135';
export const FIELD_SLOTS=[[[265,410],[130,475],[180,550],[330,605]],[[735,390],[870,455],[820,530],[670,590]]];
export const FOREST_LOOT=[['huliburRoot','Hulibur Root',-3,-10],['redRooSap','Red Roo Sap',3,-5],['picoRoot','Pico Root',-4,2],['blueRooSap','Blue Roo Sap',4,8],['huliburRoot','Hulibur Root',-3,13],['redRooSap','Red Roo Sap',3,17]];
export function buildForest(asset,storageKey){
 const root=new T.Group(),staticRoot=group(root),vegetation=group(root),actors=group(root),colliders=[],points=[],loot=[],rogues=[];
 let seed=1951;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const land=new T.PlaneGeometry(90,100,45,50);land.rotateX(-Math.PI/2);
 const pos=land.getAttribute('position'),colors=[];for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),v=.5+.25*Math.sin(x*.61+z*.34)+.17*Math.cos(z*.87);const c=new T.Color(0x354f3d).lerp(new T.Color(0x6d8050),v);colors.push(c.r,c.g,c.b)}
 land.setAttribute('color',new T.Float32BufferAttribute(colors,3));staticRoot.add(new T.Mesh(land,new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true})));
 // A continuous dirt road with a gradually thinning remnant of sanctuary paving.
 const verts=[],cols=[];for(let i=0;i<96;i++){const z=-24+i*.5;const center=q=>Math.sin((q+20)*.16)*.55;const w=q=>2.0+.20*Math.sin(q*.67);for(const [x,zz] of [[center(z)-w(z),z],[center(z)+w(z),z],[center(z+.5)+w(z+.5),z+.5],[center(z)-w(z),z],[center(z+.5)+w(z+.5),z+.5],[center(z+.5)-w(z+.5),z+.5]]){verts.push(x,.026,zz);const c=new T.Color(0x92734c).lerp(new T.Color(0x695438),rand()*.5);cols.push(c.r,c.g,c.b)}}
 const road=new T.BufferGeometry();road.setAttribute('position',new T.Float32BufferAttribute(verts,3));road.setAttribute('color',new T.Float32BufferAttribute(cols,3));road.computeVertexNormals();staticRoot.add(new T.Mesh(road,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1})));
 for(let row=0;row<11;row++){const z=-22+row*.46;for(let i=-3;i<=3;i++)if(rand()>row/11){const m=mesh(staticRoot,new T.CylinderGeometry(.26,.29,.045,6),0x858c81,i*.47+(row%2)*.23,.055,z);m.rotation.y=Math.PI/6}}
 // Broad navigable clearings on either side of the road; trees frame the battlefield.
 for(let i=0;i<110;i++){const x=(rand()-.5)*48,z=(rand()-.5)*65;if(Math.abs(x)<8.5&&Math.abs(z)<25)continue;const size=.8+rand()*.75;tree(vegetation,x,z,size);if(Math.abs(x)<15&&Math.abs(z)<23)colliders.push({x,z,w:.48*size,d:.48*size})}
 for(let i=0;i<95;i++){const x=(rand()-.5)*29,z=(rand()-.5)*48;if(Math.abs(x)<2.5||Math.abs(x)<7.8&&Math.abs(z)<17)continue;rock(vegetation,x,z,.13+rand()*.25)}
 for(const z of [-19,-11,-3,5,13,20]){const x=(Math.floor((z+19)/8)%2?1:-1)*2.9;lantern(staticRoot,x,z);colliders.push({x,z,w:.32,d:.32})}
 batchStatic(vegetation);
 function readCooldown(id){try{return Number(localStorage.getItem(storageKey+'.'+id))||0}catch{return 0}}
 function setCooldown(id,ms){try{localStorage.setItem(storageKey+'.'+id,String(Date.now()+ms))}catch{}}
 for(let i=0;i<FOREST_LOOT.length;i++){
  const [item,label,x,z]=FOREST_LOOT[i],id='loot'+i,g=group(root,x,0,z);
  const color=item==='redRooSap'?0xf25f49:item==='blueRooSap'?0x62c9ff:0xe0bb65;
  const model=group(g,0,.24,0);
  if(item.endsWith('Sap')){const m=mesh(model,new T.OctahedronGeometry(.20),color,0,0,0,true);m.scale.set(.72,1.35,.72)}
  else{for(let n=0;n<3;n++){const m=mesh(model,new T.ConeGeometry(.10,.43,5),0xb68346,(n-1)*.12,0,0,true);m.rotation.z=(n-1)*.48}}
  const ring=mesh(g,new T.RingGeometry(.25,.36,20),color,0,.06,0,true);ring.rotation.x=-Math.PI/2;
  const halo=new T.Mesh(new T.SphereGeometry(.30,12,8),new T.MeshBasicMaterial({color,transparent:true,opacity:.13,depthWrite:false}));halo.position.y=.22;g.add(halo);
  loot.push({id,item,label,x,z,g,model,ring,ready:readCooldown(id),pending:false});
 }
 // Clone the uncustomized rig before applying any player-specific look.
 const bases=new Set();asset.scene.traverse(n=>{if(n.isMesh)bases.add(n.geometry)});
 function spawnRogue(i){
  const rig=asset.scene.clone(true),materials=new Map();rig.traverse(n=>{if(n.isMesh){const copy=m=>{if(!materials.has(m))materials.set(m,m.clone());return materials.get(m)};n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material)}});
  const look=randomWizardLook();look.robe=['#69534d','#4d4548','#635c42','#505b56','#5e4559'][Math.floor(Math.random()*5)];look.trim=['#9a815d','#4c4440','#aaa08a'][Math.floor(Math.random()*3)];
  const fields={};for(const [k,v] of Object.entries(look))fields[k]={value:v};for(const k of ['robeOn','bootsOn','staff'])fields[k]={checked:true};configureWizardModel(T,{scene:rig},k=>fields[k]||(fields[k]={}));for(const f of Object.values(fields))f.oninput?.();
  const actor=group(actors);actor.add(rig);const anchor=[[-4,-4],[4,5],[-4,15]][i];actor.position.set(anchor[0],0,anchor[1]);actor.rotation.y=i*2.1;
  const cone=new T.Mesh(new T.CircleGeometry(4.1,28,Math.PI/2-.55,1.10),new T.MeshBasicMaterial({color:0xe7a74b,opacity:.15,transparent:true,side:T.DoubleSide,depthWrite:false}));cone.rotation.x=Math.PI/2;cone.position.y=.065;actor.add(cone);
  const mixer=new T.AnimationMixer(rig);let current=null,clip='';const play=name=>{if(clip===name)return;const next=mixer.clipAction(T.AnimationClip.findByName(asset.animations,name));next.reset().play();if(current)current.crossFadeTo(next,.18,false);current=next;clip=name};
  return {id:'rogue'+i,actor,rig,cone,look,anchor,mixer,play,goal:null,wait:0,ready:readCooldown('rogue'+i)};
 }
 for(let i=0;i<3;i++)rogues.push(spawnRogue(i));
 const clear=(x,z)=>Math.abs(x)<7.8&&Math.abs(z)<21&&!colliders.some(c=>Math.abs(x-c.x)<c.w+.35&&Math.abs(z-c.z)<c.d+.35);
 const visible=(a,b)=>!colliders.some(c=>{for(let i=1;i<10;i++){const t=i/10;if(Math.abs(a.x+(b.x-a.x)*t-c.x)<c.w&&Math.abs(a.z+(b.z-a.z)*t-c.z)<c.d)return true}return false});
 function update(dt,player,allow,detect,time){
  points.length=0;points.push({id:'forestReturn',label:'Return to Lupen’s Sanctuary',x:0,z:-21,r:1.4,door:true});
  for(const l of loot){l.g.visible=!l.pending&&Date.now()>=l.ready;if(l.g.visible){l.model.position.y=.23+.065*Math.sin(time*3);l.model.rotation.y=time*.7;l.ring.scale.setScalar(1+.12*Math.sin(time*3));points.push({id:l.id,label:l.label,x:l.x,z:l.z,r:1.35,loot:l})}}
  for(const r of rogues){r.actor.visible=Date.now()>=r.ready;if(!r.actor.visible)continue;
   const p=r.actor.position;r.wait-=dt;if(!r.goal||r.wait<0){const x=r.anchor[0]+(Math.random()-.5)*4,z=r.anchor[1]+(Math.random()-.5)*5;r.goal=clear(x,z)?[x,z]:r.anchor;r.wait=3+Math.random()*4}
   const dx=r.goal[0]-p.x,dz=r.goal[1]-p.z,d=Math.hypot(dx,dz);let walking=false;
   if(d>.15){const yaw=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(yaw-r.actor.rotation.y),Math.cos(yaw-r.actor.rotation.y));r.actor.rotation.y+=delta*Math.min(1,dt*5);const x=p.x+dx/d*dt*.85,z=p.z+dz/d*dt*.85;if(clear(x,z)){p.x=x;p.z=z;walking=true}else r.goal=null}
   r.play(walking?'Walk':'Idle');r.mixer.update(dt);
   const px=player.x-p.x,pz=player.z-p.z,dist=Math.hypot(px,pz),dot=(px*Math.sin(r.actor.rotation.y)+pz*Math.cos(r.actor.rotation.y))/Math.max(dist,.001);
   if(allow&&dist<4.1&&(dist<.65||dot>Math.cos(.55))&&visible(p,player)){detect(r);return}
  }
 }
 return {root,actors,colliders,points,rogues,loot,bounds:{x:12,z:22},spawn:[0,-19],title:'Road to Lokin · Outskirts',tick:()=>{},update,collect(l){l.pending=false;l.ready=Date.now()+45000;setCooldown(l.id,45000)},dispose(){for(const r of rogues){r.mixer.stopAllAction();r.rig.traverse(n=>{if(n.isMesh){if(!bases.has(n.geometry))n.geometry.dispose();for(const m of Array.isArray(n.material)?n.material:[n.material])m.dispose()}});r.cone.geometry.dispose();r.cone.material.dispose()}root.remove(actors)}};
}
